import { cache } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { changeStatus, softDeleteWorkOrder, updateProgress } from '@/app/actions';
import {
  ACTION_LABELS,
  DIVISION_LABELS,
  FINAL_STATUSES,
  REQUIRES_COMPLETE_QTY,
  STATUS_LABELS,
  STATUS_ORDER,
  TRANSITIONS,
  transitionLabel,
} from '@/lib/constants';
import { formatDate, formatDateTime, formatNumber, isOverdue, progressPercent } from '@/lib/format';
import { parseId } from '@/lib/validation';
import { PriorityBadge, ProgressBar, StatusBadge } from '@/components/Badges';
import ConfirmSubmitButton from '@/components/ConfirmSubmitButton';
import ProgressForm from '@/components/ProgressForm';

export const dynamic = 'force-dynamic';

// cache() mencegah query ganda karena generateMetadata dan halaman
// sama-sama membutuhkan data work order yang sama dalam satu request.
const getWorkOrder = cache(async (idParam) => {
  const id = parseId(idParam);
  if (!id) return null;
  return prisma.workOrder.findFirst({
    where: { id, deletedAt: null },
    include: { activities: { orderBy: { createdAt: 'desc' } } },
  });
});

export async function generateMetadata({ params }) {
  const { id } = await params;
  const workOrder = await getWorkOrder(id);
  return { title: workOrder ? workOrder.number : 'Work order tidak ditemukan' };
}

const FLOW = STATUS_ORDER.filter((status) => status !== 'DIBATALKAN');

export default async function WorkOrderDetailPage({ params }) {
  const { id } = await params;
  const wo = await getWorkOrder(id);
  if (!wo) notFound();

  const isFinal = FINAL_STATUSES.includes(wo.status);
  const overdue = isOverdue(wo);
  const percent = progressPercent(wo);
  const isComplete = wo.producedQty >= wo.quantity;
  const transitions = TRANSITIONS[wo.status];
  const currentStep = FLOW.indexOf(wo.status);

  return (
    <>
      <header className="page-header">
        <div>
          <Link href="/work-orders" className="back-link">
            ← Kembali ke daftar
          </Link>
          <h1>
            {wo.number} <StatusBadge status={wo.status} />
          </h1>
          <p className="muted">{wo.product}</p>
        </div>
        <div className="header-actions">
          {!isFinal ? (
            <Link href={`/work-orders/${wo.id}/edit`} className="btn">
              Edit
            </Link>
          ) : null}
          <form action={softDeleteWorkOrder}>
            <input type="hidden" name="id" value={wo.id} />
            <ConfirmSubmitButton
              className="btn btn-danger-ghost"
              message={`Pindahkan ${wo.number} ke sampah? Data masih bisa dipulihkan.`}
              pendingText="Menghapus…"
            >
              Hapus
            </ConfirmSubmitButton>
          </form>
        </div>
      </header>

      {wo.status === 'DIBATALKAN' ? (
        <div className="alert alert-muted">Work order ini sudah dibatalkan.</div>
      ) : (
        <ol className="stepper" aria-label="Alur status produksi">
          {FLOW.map((status, index) => {
            const state = index < currentStep ? 'done' : index === currentStep ? 'current' : 'todo';
            return (
              <li key={status} className={`step step-${state}`}>
                <span className="step-dot">{state === 'done' ? '✓' : index + 1}</span>
                <span className="step-label">{STATUS_LABELS[status]}</span>
              </li>
            );
          })}
        </ol>
      )}

      <section className="grid-2">
        <div className="card">
          <h2>Informasi Work Order</h2>
          <dl className="info-grid">
            <div>
              <dt>Produk</dt>
              <dd>{wo.product}</dd>
            </div>
            <div>
              <dt>Jumlah</dt>
              <dd>{formatNumber(wo.quantity)} unit</dd>
            </div>
            <div>
              <dt>Divisi</dt>
              <dd>{DIVISION_LABELS[wo.division]}</dd>
            </div>
            <div>
              <dt>Prioritas</dt>
              <dd>
                <PriorityBadge priority={wo.priority} />
              </dd>
            </div>
            <div>
              <dt>Tanggal Mulai</dt>
              <dd>{formatDate(wo.startDate)}</dd>
            </div>
            <div>
              <dt>Tenggat</dt>
              <dd className={overdue ? 'text-danger' : undefined}>
                {formatDate(wo.dueDate)}
                {overdue ? ' · Terlambat' : ''}
              </dd>
            </div>
            <div className="info-full">
              <dt>Catatan</dt>
              <dd className="pre-line">{wo.notes || '-'}</dd>
            </div>
            <div>
              <dt>Dibuat</dt>
              <dd className="small">{formatDateTime(wo.createdAt)}</dd>
            </div>
            <div>
              <dt>Terakhir diubah</dt>
              <dd className="small">{formatDateTime(wo.updatedAt)}</dd>
            </div>
          </dl>
        </div>

        <div className="stack">
          <div className="card">
            <h2>Progres Produksi</h2>
            <ProgressBar
              percent={percent}
              label={`${formatNumber(wo.producedQty)} / ${formatNumber(wo.quantity)} unit (${percent}%)`}
            />
            {wo.status === 'PROSES' ? (
              <ProgressForm
                action={updateProgress.bind(null, wo.id)}
                producedQty={wo.producedQty}
                quantity={wo.quantity}
              />
            ) : (
              <p className="field-hint">Progres dapat diperbarui ketika status work order adalah Proses.</p>
            )}
          </div>

          <div className="card">
            <h2>Ubah Status</h2>
            {transitions.length === 0 ? (
              <p className="muted">Work order sudah berstatus akhir ({STATUS_LABELS[wo.status]}).</p>
            ) : (
              <div className="status-actions">
                {transitions.map((to) => {
                  const blocked = REQUIRES_COMPLETE_QTY.includes(to) && !isComplete;
                  const isCancel = to === 'DIBATALKAN';
                  return (
                    <form key={to} action={changeStatus}>
                      <input type="hidden" name="id" value={wo.id} />
                      <input type="hidden" name="to" value={to} />
                      {isCancel ? (
                        <ConfirmSubmitButton
                          className="btn btn-danger-ghost"
                          message={`Batalkan ${wo.number}? Status Dibatalkan tidak bisa diubah kembali.`}
                        >
                          {transitionLabel(wo.status, to)}
                        </ConfirmSubmitButton>
                      ) : (
                        <button type="submit" className="btn btn-primary" disabled={blocked}>
                          {transitionLabel(wo.status, to)}
                        </button>
                      )}
                    </form>
                  );
                })}
              </div>
            )}
            {transitions.some((to) => REQUIRES_COMPLETE_QTY.includes(to)) && !isComplete ? (
              <p className="field-hint">
                Lengkapi hasil produksi ({formatNumber(wo.producedQty)}/{formatNumber(wo.quantity)} unit) sebelum
                melanjutkan ke tahap berikutnya.
              </p>
            ) : null}
          </div>
        </div>
      </section>

      <section className="card">
        <h2>Riwayat Aktivitas</h2>
        <ul className="timeline">
          {wo.activities.map((log) => (
            <li key={log.id}>
              <span className={`timeline-dot action-${log.action.toLowerCase()}`} />
              <div>
                <p>
                  <strong>{ACTION_LABELS[log.action]}</strong> · {log.description}
                </p>
                <span className="muted small">{formatDateTime(log.createdAt)}</span>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
