import { prisma } from '@/lib/prisma';
import { restoreWorkOrder } from '@/app/actions';
import { DIVISION_LABELS } from '@/lib/constants';
import { formatDateTime, formatNumber } from '@/lib/format';
import { StatusBadge } from '@/components/Badges';
import ConfirmSubmitButton from '@/components/ConfirmSubmitButton';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Sampah' };

export default async function TrashPage() {
  const deleted = await prisma.workOrder.findMany({
    where: { deletedAt: { not: null } },
    orderBy: { deletedAt: 'desc' },
  });

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Sampah</h1>
          <p className="muted">
            Work order yang dihapus tidak benar-benar hilang (soft delete) dan dapat dipulihkan kapan saja.
          </p>
        </div>
      </header>

      <section className="card table-card">
        {deleted.length === 0 ? (
          <div className="empty">
            <p>Sampah kosong.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>No. WO</th>
                  <th>Produk</th>
                  <th>Divisi</th>
                  <th>Jumlah</th>
                  <th>Status</th>
                  <th>Dihapus</th>
                  <th aria-label="Aksi" />
                </tr>
              </thead>
              <tbody>
                {deleted.map((wo) => (
                  <tr key={wo.id}>
                    <td className="strong nowrap">{wo.number}</td>
                    <td>{wo.product}</td>
                    <td>{DIVISION_LABELS[wo.division]}</td>
                    <td>{formatNumber(wo.quantity)}</td>
                    <td>
                      <StatusBadge status={wo.status} />
                    </td>
                    <td className="small nowrap">{formatDateTime(wo.deletedAt)}</td>
                    <td className="align-right">
                      <form action={restoreWorkOrder}>
                        <input type="hidden" name="id" value={wo.id} />
                        <ConfirmSubmitButton className="btn btn-sm" pendingText="Memulihkan…">
                          Pulihkan
                        </ConfirmSubmitButton>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
