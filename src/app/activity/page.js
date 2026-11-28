import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { ACTION_LABELS } from '@/lib/constants';
import { formatDateTime } from '@/lib/format';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Log Aktivitas' };

const LIMIT = 100;

export default async function ActivityPage() {
  const logs = await prisma.activityLog.findMany({
    orderBy: { createdAt: 'desc' },
    take: LIMIT,
    include: { workOrder: { select: { id: true, number: true, product: true, deletedAt: true } } },
  });

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Log Aktivitas</h1>
          <p className="muted">
            Jejak audit setiap perubahan work order: pembuatan, perubahan data, status, progres, hapus, dan pulihkan.
            Menampilkan {LIMIT} aktivitas terbaru.
          </p>
        </div>
      </header>

      <section className="card">
        {logs.length === 0 ? (
          <p className="muted">Belum ada aktivitas.</p>
        ) : (
          <ul className="timeline">
            {logs.map((log) => (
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
                    <span className="muted">({log.workOrder.product})</span>
                    {log.workOrder.deletedAt ? <span className="badge badge-muted">di sampah</span> : null}
                  </p>
                  <p>
                    <strong>{ACTION_LABELS[log.action]}</strong> · {log.description}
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
