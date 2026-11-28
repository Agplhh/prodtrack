'use server';

import { randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { parseId, parseWorkOrderForm } from '@/lib/validation';
import {
  DIVISION_LABELS,
  FINAL_STATUSES,
  PRIORITY_LABELS,
  REQUIRES_COMPLETE_QTY,
  STATUS_LABELS,
  TRANSITIONS,
} from '@/lib/constants';
import { formatDate, formatNumber, toInputDate } from '@/lib/format';

function revalidateAll(id) {
  revalidatePath('/');
  revalidatePath('/work-orders');
  revalidatePath('/activity');
  revalidatePath('/trash');
  if (id) revalidatePath(`/work-orders/${id}`);
}

function findActive(id) {
  return prisma.workOrder.findFirst({ where: { id, deletedAt: null } });
}

/* ------------------------------------------------------------------ */
/* Buat work order                                                     */
/* ------------------------------------------------------------------ */

export async function createWorkOrder(prevState, formData) {
  const parsed = parseWorkOrderForm(formData);
  if (parsed.errors) return { errors: parsed.errors, values: parsed.values };

  let created;
  try {
    created = await prisma.$transaction(async (tx) => {
      // Nomor WO dibentuk dari id agar dijamin unik: WO-2026-0001
      const draft = await tx.workOrder.create({
        data: { ...parsed.data, number: `TMP-${randomUUID()}` },
      });
      const year = parsed.data.startDate.getUTCFullYear();
      const workOrder = await tx.workOrder.update({
        where: { id: draft.id },
        data: { number: `WO-${year}-${String(draft.id).padStart(4, '0')}` },
      });
      await tx.activityLog.create({
        data: {
          workOrderId: workOrder.id,
          action: 'CREATE',
          description: `Work order dibuat untuk ${workOrder.product} sebanyak ${formatNumber(workOrder.quantity)} unit.`,
        },
      });
      return workOrder;
    });
  } catch (error) {
    console.error('createWorkOrder', error);
    return { errors: { form: 'Gagal menyimpan work order. Silakan coba lagi.' }, values: parsed.values };
  }

  revalidateAll(created.id);
  redirect(`/work-orders/${created.id}`);
}

/* ------------------------------------------------------------------ */
/* Ubah data work order                                                */
/* ------------------------------------------------------------------ */

function describeChanges(before, after) {
  const changes = [];
  if (before.product !== after.product) changes.push(`produk (${before.product} → ${after.product})`);
  if (before.quantity !== after.quantity) {
    changes.push(`jumlah (${formatNumber(before.quantity)} → ${formatNumber(after.quantity)})`);
  }
  if (before.division !== after.division) {
    changes.push(`divisi (${DIVISION_LABELS[before.division]} → ${DIVISION_LABELS[after.division]})`);
  }
  if (before.priority !== after.priority) {
    changes.push(`prioritas (${PRIORITY_LABELS[before.priority]} → ${PRIORITY_LABELS[after.priority]})`);
  }
  if (toInputDate(before.startDate) !== toInputDate(after.startDate)) {
    changes.push(`tanggal mulai (${formatDate(before.startDate)} → ${formatDate(after.startDate)})`);
  }
  if (toInputDate(before.dueDate) !== toInputDate(after.dueDate)) {
    changes.push(`tenggat (${formatDate(before.dueDate)} → ${formatDate(after.dueDate)})`);
  }
  if ((before.notes ?? '') !== (after.notes ?? '')) changes.push('catatan');
  return changes;
}

export async function updateWorkOrder(id, prevState, formData) {
  const parsed = parseWorkOrderForm(formData);
  if (parsed.errors) return { errors: parsed.errors, values: parsed.values };

  const current = await findActive(id);
  if (!current) {
    return { errors: { form: 'Work order tidak ditemukan atau sudah dihapus.' }, values: parsed.values };
  }
  if (FINAL_STATUSES.includes(current.status)) {
    return {
      errors: { form: 'Work order yang sudah selesai atau dibatalkan tidak dapat diubah.' },
      values: parsed.values,
    };
  }
  if (parsed.data.quantity < current.producedQty) {
    return {
      errors: {
        quantity: `Jumlah tidak boleh kurang dari hasil produksi saat ini (${formatNumber(current.producedQty)} unit).`,
      },
      values: parsed.values,
    };
  }

  const changes = describeChanges(current, parsed.data);

  if (changes.length > 0) {
    try {
      await prisma.$transaction([
        prisma.workOrder.update({ where: { id }, data: parsed.data }),
        prisma.activityLog.create({
          data: { workOrderId: id, action: 'UPDATE', description: `Data diperbarui: ${changes.join(', ')}.` },
        }),
      ]);
    } catch (error) {
      console.error('updateWorkOrder', error);
      return { errors: { form: 'Gagal menyimpan perubahan. Silakan coba lagi.' }, values: parsed.values };
    }
    revalidateAll(id);
  }

  redirect(`/work-orders/${id}`);
}

/* ------------------------------------------------------------------ */
/* Ubah status (alur produksi)                                         */
/* ------------------------------------------------------------------ */

export async function changeStatus(formData) {
  const id = parseId(formData.get('id'));
  const nextStatus = String(formData.get('to') ?? '');
  if (!id) return;

  const workOrder = await findActive(id);
  if (!workOrder) return;

  // Validasi ulang di server walaupun tombolnya sudah dibatasi di UI
  const allowed = TRANSITIONS[workOrder.status] ?? [];
  if (!allowed.includes(nextStatus)) return;
  if (REQUIRES_COMPLETE_QTY.includes(nextStatus) && workOrder.producedQty < workOrder.quantity) return;

  await prisma.$transaction([
    prisma.workOrder.update({ where: { id }, data: { status: nextStatus } }),
    prisma.activityLog.create({
      data: {
        workOrderId: id,
        action: 'STATUS',
        description: `Status diubah dari ${STATUS_LABELS[workOrder.status]} ke ${STATUS_LABELS[nextStatus]}.`,
      },
    }),
  ]);

  revalidateAll(id);
}

/* ------------------------------------------------------------------ */
/* Perbarui jumlah hasil produksi                                      */
/* ------------------------------------------------------------------ */

export async function updateProgress(id, prevState, formData) {
  const raw = String(formData.get('producedQty') ?? '').trim();
  const producedQty = Number(raw);

  const workOrder = await findActive(id);
  if (!workOrder) return { error: 'Work order tidak ditemukan.', value: raw };
  if (workOrder.status !== 'PROSES') {
    return { error: 'Progres hanya dapat diperbarui saat status Proses.', value: raw };
  }
  if (!Number.isInteger(producedQty) || producedQty < 0 || producedQty > workOrder.quantity) {
    return {
      error: `Isi bilangan bulat antara 0 dan ${formatNumber(workOrder.quantity)}.`,
      value: raw,
    };
  }
  if (producedQty === workOrder.producedQty) {
    return { message: 'Tidak ada perubahan.', value: raw };
  }

  await prisma.$transaction([
    prisma.workOrder.update({ where: { id }, data: { producedQty } }),
    prisma.activityLog.create({
      data: {
        workOrderId: id,
        action: 'PROGRESS',
        description: `Hasil produksi diperbarui: ${formatNumber(workOrder.producedQty)} → ${formatNumber(producedQty)} dari ${formatNumber(workOrder.quantity)} unit.`,
      },
    }),
  ]);

  revalidateAll(id);
  return { message: 'Progres berhasil disimpan.', value: String(producedQty) };
}

/* ------------------------------------------------------------------ */
/* Soft delete & restore                                               */
/* ------------------------------------------------------------------ */

export async function softDeleteWorkOrder(formData) {
  const id = parseId(formData.get('id'));
  if (!id) return;

  const workOrder = await findActive(id);
  if (!workOrder) return;

  await prisma.$transaction([
    prisma.workOrder.update({ where: { id }, data: { deletedAt: new Date() } }),
    prisma.activityLog.create({
      data: { workOrderId: id, action: 'DELETE', description: 'Work order dipindahkan ke sampah.' },
    }),
  ]);

  revalidateAll(id);
  redirect('/work-orders');
}

export async function restoreWorkOrder(formData) {
  const id = parseId(formData.get('id'));
  if (!id) return;

  const workOrder = await prisma.workOrder.findFirst({ where: { id, deletedAt: { not: null } } });
  if (!workOrder) return;

  await prisma.$transaction([
    prisma.workOrder.update({ where: { id }, data: { deletedAt: null } }),
    prisma.activityLog.create({
      data: { workOrderId: id, action: 'RESTORE', description: 'Work order dipulihkan dari sampah.' },
    }),
  ]);

  revalidateAll(id);
}
