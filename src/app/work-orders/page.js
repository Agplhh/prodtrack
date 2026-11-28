import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { DIVISION_LABELS, PAGE_SIZE, STATUS_LABELS } from '@/lib/constants';
import { formatDate, formatNumber, isOverdue, progressPercent } from '@/lib/format';
import { buildWorkOrderWhere, readParam } from '@/lib/queries';
import { PriorityBadge, ProgressBar, StatusBadge } from '@/components/Badges';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Work Order' };

function buildQuery(params) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) query.set(key, String(value));
  }
  const text = query.toString();
  return text ? `?${text}` : '';
}

export default async function WorkOrdersPage({ searchParams }) {
  const params = await searchParams;
  const q = readParam(params, 'q');
  const status = readParam(params, 'status');
  const division = readParam(params, 'division');
  const requestedPage = Math.max(1, Number.parseInt(readParam(params, 'page'), 10) || 1);

  const where = buildWorkOrderWhere({ q, status, division });
  const total = await prisma.workOrder.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(requestedPage, totalPages);

  const workOrders = await prisma.workOrder.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
  });

  const filters = { q, status, division };
  const hasFilter = Boolean(q || status || division);
  const firstRow = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const lastRow = Math.min(page * PAGE_SIZE, total);

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Work Order</h1>
          <p className="muted">Kelola seluruh perintah kerja produksi.</p>
        </div>
        <div className="header-actions">
          <a href={`/api/work-orders/export${buildQuery(filters)}`} className="btn" download>
            Ekspor CSV
          </a>
          <Link href="/work-orders/new" className="btn btn-primary">
            + Buat Work Order
          </Link>
        </div>
      </header>

      <form className="card filters" action="/work-orders" method="get">
        <div className="field">
          <label htmlFor="q">Cari</label>
          <input id="q" name="q" defaultValue={q} placeholder="No. WO atau nama produk" />
        </div>
        <div className="field">
          <label htmlFor="status">Status</label>
          <select id="status" name="status" defaultValue={status}>
            <option value="">Semua status</option>
            {Object.entries(STATUS_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="division">Divisi</label>
          <select id="division" name="division" defaultValue={division}>
            <option value="">Semua divisi</option>
            {Object.entries(DIVISION_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-actions">
          <button type="submit" className="btn btn-primary">
            Terapkan
          </button>
          {hasFilter ? (
            <Link href="/work-orders" className="btn btn-ghost">
              Reset
            </Link>
          ) : null}
        </div>
      </form>

      <section className="card table-card">
        {workOrders.length === 0 ? (
          <div className="empty">
            <p>{hasFilter ? 'Tidak ada work order yang cocok dengan filter.' : 'Belum ada work order.'}</p>
            {!hasFilter ? (
              <Link href="/work-orders/new" className="btn btn-primary">
                Buat work order pertama
              </Link>
            ) : null}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>No. WO</th>
                  <th>Produk</th>
                  <th>Divisi</th>
                  <th>Prioritas</th>
                  <th>Progres</th>
                  <th>Tenggat</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {workOrders.map((wo) => {
                  const overdue = isOverdue(wo);
                  return (
                    <tr key={wo.id}>
                      <td>
                        <Link href={`/work-orders/${wo.id}`} className="link strong nowrap">
                          {wo.number}
                        </Link>
                      </td>
                      <td className="col-product">{wo.product}</td>
                      <td>{DIVISION_LABELS[wo.division]}</td>
                      <td>
                        <PriorityBadge priority={wo.priority} />
                      </td>
                      <td className="col-progress">
                        <ProgressBar
                          percent={progressPercent(wo)}
                          label={`${formatNumber(wo.producedQty)}/${formatNumber(wo.quantity)}`}
                        />
                      </td>
                      <td className={overdue ? 'text-danger nowrap' : 'nowrap'}>
                        {formatDate(wo.dueDate)}
                        {overdue ? <span className="small block">Terlambat</span> : null}
                      </td>
                      <td>
                        <StatusBadge status={wo.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {total > 0 ? (
          <footer className="pagination">
            <span className="muted small">
              Menampilkan {firstRow}–{lastRow} dari {formatNumber(total)} work order
            </span>
            <div className="pagination-links">
              {page > 1 ? (
                <Link href={`/work-orders${buildQuery({ ...filters, page: page - 1 })}`} className="btn btn-sm">
                  ← Sebelumnya
                </Link>
              ) : null}
              <span className="small">
                Halaman {page} / {totalPages}
              </span>
              {page < totalPages ? (
                <Link href={`/work-orders${buildQuery({ ...filters, page: page + 1 })}`} className="btn btn-sm">
                  Berikutnya →
                </Link>
              ) : null}
            </div>
          </footer>
        ) : null}
      </section>
    </>
  );
}
