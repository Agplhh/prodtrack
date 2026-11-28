import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { updateWorkOrder } from '@/app/actions';
import WorkOrderForm from '@/components/WorkOrderForm';
import { FINAL_STATUSES, STATUS_LABELS } from '@/lib/constants';
import { formatNumber, toInputDate } from '@/lib/format';
import { parseId } from '@/lib/validation';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Edit Work Order' };

export default async function EditWorkOrderPage({ params }) {
  const { id: idParam } = await params;
  const id = parseId(idParam);
  if (!id) notFound();

  const wo = await prisma.workOrder.findFirst({ where: { id, deletedAt: null } });
  if (!wo) notFound();

  const backHref = `/work-orders/${wo.id}`;

  if (FINAL_STATUSES.includes(wo.status)) {
    return (
      <>
        <header className="page-header">
          <div>
            <Link href={backHref} className="back-link">
              ← Kembali ke detail
            </Link>
            <h1>Edit {wo.number}</h1>
          </div>
        </header>
        <div className="alert alert-muted">
          Work order berstatus {STATUS_LABELS[wo.status]} sehingga datanya tidak dapat diubah lagi.
        </div>
      </>
    );
  }

  const initialValues = {
    product: wo.product,
    quantity: String(wo.quantity),
    division: wo.division,
    priority: wo.priority,
    startDate: toInputDate(wo.startDate),
    dueDate: toInputDate(wo.dueDate),
    notes: wo.notes ?? '',
  };

  return (
    <>
      <header className="page-header">
        <div>
          <Link href={backHref} className="back-link">
            ← Kembali ke detail
          </Link>
          <h1>Edit {wo.number}</h1>
          <p className="muted">
            Hasil produksi saat ini {formatNumber(wo.producedQty)} unit, jadi jumlah tidak boleh kurang dari angka itu.
          </p>
        </div>
      </header>

      <WorkOrderForm
        action={updateWorkOrder.bind(null, wo.id)}
        initialValues={initialValues}
        submitLabel="Simpan Perubahan"
        cancelHref={backHref}
      />
    </>
  );
}
