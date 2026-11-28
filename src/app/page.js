import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { FINAL_STATUSES, STATUS_LABELS, STATUS_ORDER } from '@/lib/constants';
import { formatDate, formatDateTime, formatNumber, isOverdue, progressPercent, todayUTC } from '@/lib/format';
import { PriorityBadge, ProgressBar, StatusBadge } from '@/components/Badges';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const today = todayUTC();

  const [grouped, overdueCount, inProgressTotals, upcoming, activities] = await Promise.all([
    prisma.workOrder.groupBy({
      by: ['status'],
      where: { deletedAt: null },
      _count: { _all: true },
    }),
    prisma.workOrder.count({
      where: { deletedAt: null, status: { notIn: FINAL_STATUSES }, dueDate: { lt: today } },
    }),
    prisma.workOrder.aggregate({
      where: { deletedAt: null, status: { in: ['PROSES', 'QC'] } },
      _sum: { quantity: true, producedQty: true },
    }),
    prisma.workOrder.findMany({
      where: { deletedAt: null, status: { notIn: FINAL_STATUSES } },
      orderBy: [{ dueDate: 'asc' }, { priority: 'desc' }],
      take: 5,
    }),
    prisma.activityLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 6,
      include: { workOrder: { select: { id: true, number: true, deletedAt: true } } },
    }),
  ]);

  const counts = Object.fromEntries(STATUS_ORDER.map((status) => [status, 0]));
  for (const row of grouped) counts[row.status] = row._count._all;
  const total = STATUS_ORDER.reduce((sum, status) => sum + counts[status], 0);
  const active = total - counts.SELESAI - counts.DIBATALKAN;

  const plannedUnits = inProgressTotals._sum.quantity ?? 0;
  const producedUnits = inProgressTotals._sum.producedQty ?? 0;
  const unitPercent = plannedUnits ? Math.round((producedUnits / plannedUnits) * 100) : 0;

  const stats = [
    { label: 'Work Order Aktif', value: active, note: `dari ${formatNumber(total)} total` },
    { label: 'Sedang Diproduksi', value: counts.PROSES, note: 'status Proses' },
    { label: 'Menunggu QC', value: counts.QC, note: 'siap diperiksa' },
    { label: 'Terlambat', value: overdueCount, note: 'melewati tenggat', tone: overdueCount ? 'danger' : '' },
  ];

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Dashboard Produksi</h1>
          <p className="muted">Ringkasan work order per {formatDate(today)}.</p>
        </div>
        <Link href="/work-orders/new" className="btn btn-primary">
          + Buat Work Order
        </Link>
      </header>

      <section className="stats">
        {stats.map((stat) => (
          <div key={stat.label} className={`card stat${stat.tone ? ` stat-${stat.tone}` : ''}`}>
            <span className="stat-label">{stat.label}</span>
            <strong className="stat-value">{formatNumber(stat.value)}</strong>
            <span className="stat-note">{stat.note}</span>
          </div>
        ))}
      </section>

      <section className="grid-2">
        <div className="card">
          <h2>Distribusi Status</h2>
          {total === 0 ? (
            <p className="muted">Belum ada work order.</p>
          ) : (
            <>
              <div className="stacked-bar" role="img" aria-label="Distribusi status work order">
                {STATUS_ORDER.filter((status) => counts[status] > 0).map((status) => (
                  <div
                    key={status}
                    className={`stacked-seg seg-${status.toLowerCase()}`}
                    style={{ width: `${(counts[status] / total) * 100}%` }}
                    title={`${STATUS_LABELS[status]}: ${counts[status]}`}
                  />
                ))}
              </div>
              <ul className="legend">
                {STATUS_ORDER.map((status) => (
                  <li key={status}>
                    <span className={`dot seg-${status.toLowerCase()}`} />
                    {STATUS_LABELS[status]}
                    <strong>{counts[status]}</strong>
                  </li>
                ))}
              </ul>
            </>
          )}

          <div className="divider" />
          <h3>Capaian Unit (Proses &amp; QC)</h3>
          <ProgressBar
            percent={unitPercent}
            label={`${formatNumber(producedUnits)} / ${formatNumber(plannedUnits)} unit (${unitPercent}%)`}
          />
        </div>

        <div className="card">
          <div className="card-head">
            <h2>Tenggat Terdekat</h2>
            <Link href="/work-orders" className="link">
              Lihat semua
            </Link>
          </div>
          {upcoming.length === 0 ? (
            <p className="muted">Tidak ada work order aktif.</p>
          ) : (
            <ul className="list">
              {upcoming.map((wo) => (
                <li key={wo.id} className="list-item">
                  <div>
                    <Link href={`/work-orders/${wo.id}`} className="link strong">
                      {wo.number}
                    </Link>
                    <span className="muted small block">{wo.product}</span>
                  </div>
                  <div className="list-meta">
                    <span className={isOverdue(wo) ? 'text-danger small' : 'muted small'}>
                      {isOverdue(wo) ? 'Terlambat · ' : ''}
                      {formatDate(wo.dueDate)}
                    </span>
                    <div className="badge-row">
                      <PriorityBadge priority={wo.priority} />
                      <StatusBadge status={wo.status} />
                    </div>
                    <ProgressBar percent={progressPercent(wo)} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="card">
        <div className="card-head">
          <h2>Aktivitas Terbaru</h2>
          <Link href="/activity" className="link">
            Lihat semua
          </Link>
        </div>
        {activities.length === 0 ? (
          <p className="muted">Belum ada aktivitas.</p>
        ) : (
          <ul className="timeline">
            {activities.map((log) => (
              <li key={log.id}>
                <span className={`timeline-dot action-${log.action.toLowerCase()}`} />
                <div>
                  <p>
                    {log.workOrder.deletedAt ? (
                      <strong>{log.workOrder.number}</strong>
                    ) : (
                      <Link href={`/work-orders/${log.workOrder.id}`} className="link strong">
                        {log.workOrder.number}
                      </Link>
                    )}{' '}
                    · {log.description}
                  </p>
                  <span className="muted small">{formatDateTime(log.createdAt)}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
