import { prisma } from '@/lib/prisma';
import { DIVISION_LABELS, PRIORITY_LABELS, STATUS_LABELS } from '@/lib/constants';
import { isOverdue, progressPercent, toInputDate, todayUTC } from '@/lib/format';
import { buildWorkOrderWhere } from '@/lib/queries';

export const dynamic = 'force-dynamic';

// Excel versi Indonesia memakai titik koma sebagai pemisah kolom
const SEPARATOR = ';';

function cell(value) {
  const text = value === null || value === undefined ? '' : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const where = buildWorkOrderWhere({
    q: searchParams.get('q') ?? '',
    status: searchParams.get('status') ?? '',
    division: searchParams.get('division') ?? '',
  });

  const workOrders = await prisma.workOrder.findMany({ where, orderBy: { createdAt: 'desc' } });

  const header = [
    'No. WO',
    'Produk',
    'Jumlah',
    'Hasil Produksi',
    'Progres (%)',
    'Divisi',
    'Prioritas',
    'Status',
    'Tanggal Mulai',
    'Tenggat',
    'Terlambat',
    'Catatan',
  ];

  const rows = workOrders.map((wo) => [
    wo.number,
    wo.product,
    wo.quantity,
    wo.producedQty,
    progressPercent(wo),
    DIVISION_LABELS[wo.division],
    PRIORITY_LABELS[wo.priority],
    STATUS_LABELS[wo.status],
    toInputDate(wo.startDate),
    toInputDate(wo.dueDate),
    isOverdue(wo) ? 'Ya' : 'Tidak',
    wo.notes ?? '',
  ]);

  const lines = [header, ...rows].map((row) => row.map(cell).join(SEPARATOR));
  // BOM (﻿) agar Excel membaca file sebagai UTF-8
  const csv = `﻿${lines.join('\r\n')}`;
  const filename = `work-order-${toInputDate(todayUTC())}.csv`;

  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  });
}
