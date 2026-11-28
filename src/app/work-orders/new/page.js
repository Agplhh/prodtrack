import Link from 'next/link';
import { createWorkOrder } from '@/app/actions';
import WorkOrderForm from '@/components/WorkOrderForm';
import { addDays, toInputDate, todayUTC } from '@/lib/format';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Buat Work Order' };

export default function NewWorkOrderPage() {
  const today = todayUTC();

  const initialValues = {
    product: '',
    quantity: '',
    division: 'PRODUKSI',
    priority: 'SEDANG',
    startDate: toInputDate(today),
    dueDate: toInputDate(addDays(today, 7)),
    notes: '',
  };

  return (
    <>
      <header className="page-header">
        <div>
          <Link href="/work-orders" className="back-link">
            ← Kembali ke daftar
          </Link>
          <h1>Buat Work Order</h1>
          <p className="muted">Nomor work order dibuat otomatis setelah disimpan.</p>
        </div>
      </header>

      <WorkOrderForm
        action={createWorkOrder}
        initialValues={initialValues}
        submitLabel="Simpan Work Order"
        cancelHref="/work-orders"
      />
    </>
  );
}
