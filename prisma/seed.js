/* eslint-disable no-console */
// Data contoh agar aplikasi langsung terlihat terisi saat demo.
// Jalankan dengan: npm run db:seed

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// Tanggal relatif terhadap hari ini (tengah malam UTC)
function day(offset) {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + offset);
  return date;
}

// Waktu aktivitas: tanggal tertentu ditambah beberapa jam
function at(offset, hour) {
  const date = day(offset);
  date.setUTCHours(hour);
  return date;
}

const STATUS_LABELS = {
  DIRENCANAKAN: 'Direncanakan',
  PROSES: 'Proses',
  QC: 'Quality Control',
  SELESAI: 'Selesai',
  DIBATALKAN: 'Dibatalkan',
};

const FLOW = ['DIRENCANAKAN', 'PROSES', 'QC', 'SELESAI'];

const samples = [
  { product: 'Oil Seal TC 35x52x7', quantity: 1200, producedQty: 1200, division: 'PRODUKSI', priority: 'TINGGI', status: 'SELESAI', start: -30, due: -18 },
  { product: 'O-Ring NBR 20x2.5', quantity: 5000, producedQty: 5000, division: 'PRODUKSI', priority: 'SEDANG', status: 'SELESAI', start: -26, due: -12 },
  { product: 'Valve Stem Seal 7 mm', quantity: 800, producedQty: 800, division: 'QC', priority: 'TINGGI', status: 'QC', start: -14, due: -1 },
  { product: 'Gasket Karet Pompa Air 50 mm', quantity: 600, producedQty: 420, division: 'PRODUKSI', priority: 'TINGGI', status: 'PROSES', start: -10, due: -2, notes: 'Material karet EPDM, cek kekerasan 70 Shore A.' },
  { product: 'Rubber Bushing Lengan Ayun', quantity: 1500, producedQty: 900, division: 'PRODUKSI', priority: 'SEDANG', status: 'PROSES', start: -6, due: 5 },
  { product: 'Seal Shock Absorber 12 mm', quantity: 2000, producedQty: 350, division: 'PRODUKSI', priority: 'RENDAH', status: 'PROSES', start: -3, due: 10 },
  { product: 'Dust Cover Karet CV Joint', quantity: 700, producedQty: 700, division: 'QC', priority: 'SEDANG', status: 'QC', start: -9, due: 3 },
  { product: 'Grommet Kabel 12 mm', quantity: 3000, producedQty: 0, division: 'PPIC', priority: 'SEDANG', status: 'DIRENCANAKAN', start: 2, due: 14, notes: 'Menunggu konfirmasi ketersediaan material dari Gudang.' },
  { product: 'Oil Seal TB 40x62x8', quantity: 1000, producedQty: 0, division: 'PPIC', priority: 'TINGGI', status: 'DIRENCANAKAN', start: 1, due: 9 },
  { product: 'Packing Karet Tutup Tangki', quantity: 400, producedQty: 0, division: 'GUDANG', priority: 'RENDAH', status: 'DIRENCANAKAN', start: 5, due: 20 },
  { product: 'Karet Peredam Mesin Tipe B', quantity: 250, producedQty: 60, division: 'PRODUKSI', priority: 'RENDAH', status: 'DIBATALKAN', start: -20, due: -5, notes: 'Dibatalkan karena perubahan spesifikasi dari pelanggan.' },
  { product: 'O-Ring Viton 15x2', quantity: 900, producedQty: 0, division: 'PPIC', priority: 'SEDANG', status: 'DIRENCANAKAN', start: 3, due: 12, deleted: true },
];

// Offset hari saat work order dibuat (selalu di masa lalu)
function createdOffset(sample) {
  return Math.min(sample.start - 1, -1);
}

function buildActivities(sample) {
  const steps = [];
  const units = (n) => n.toLocaleString('id-ID');

  steps.push({
    action: 'CREATE',
    description: `Work order dibuat untuk ${sample.product} sebanyak ${units(sample.quantity)} unit.`,
  });

  const progressStep = {
    action: 'PROGRESS',
    description: `Hasil produksi diperbarui: 0 → ${units(sample.producedQty)} dari ${units(sample.quantity)} unit.`,
  };

  if (sample.status === 'DIBATALKAN') {
    steps.push({ action: 'STATUS', description: 'Status diubah dari Direncanakan ke Proses.' });
    if (sample.producedQty > 0) steps.push(progressStep);
    steps.push({ action: 'STATUS', description: 'Status diubah dari Proses ke Dibatalkan.' });
  } else {
    const target = FLOW.indexOf(sample.status);
    for (let i = 1; i <= target; i += 1) {
      if (FLOW[i] === 'QC' && sample.producedQty > 0) steps.push(progressStep);
      steps.push({
        action: 'STATUS',
        description: `Status diubah dari ${STATUS_LABELS[FLOW[i - 1]]} ke ${STATUS_LABELS[FLOW[i]]}.`,
      });
    }
    if (sample.status === 'PROSES' && sample.producedQty > 0) steps.push(progressStep);
  }

  if (sample.deleted) {
    steps.push({ action: 'DELETE', description: 'Work order dipindahkan ke sampah.' });
  }

  // Sebar waktu aktivitas dari tanggal dibuat sampai paling lambat kemarin
  const first = createdOffset(sample);
  const last = Math.max(first, Math.min(sample.due, -1));
  const span = last - first;

  return steps.map((step, index) => {
    const offset = steps.length > 1 ? first + Math.round((span * index) / (steps.length - 1)) : first;
    return { ...step, createdAt: at(offset, 2 + index) };
  });
}

async function main() {
  // Kosongkan tabel dan reset nomor id agar nomor WO dimulai dari 0001
  await prisma.$executeRaw`TRUNCATE TABLE "ActivityLog", "WorkOrder" RESTART IDENTITY CASCADE`;

  for (const sample of samples) {
    const startDate = day(sample.start);
    const workOrder = await prisma.workOrder.create({
      data: {
        number: `TMP-${Date.now()}-${Math.random()}`,
        product: sample.product,
        quantity: sample.quantity,
        producedQty: sample.producedQty,
        division: sample.division,
        priority: sample.priority,
        status: sample.status,
        startDate,
        dueDate: day(sample.due),
        notes: sample.notes ?? null,
        createdAt: at(createdOffset(sample), 1),
      },
    });

    await prisma.workOrder.update({
      where: { id: workOrder.id },
      data: { number: `WO-${startDate.getUTCFullYear()}-${String(workOrder.id).padStart(4, '0')}` },
    });

    const activities = buildActivities(sample);
    await prisma.activityLog.createMany({
      data: activities.map((log) => ({ ...log, workOrderId: workOrder.id })),
    });

    if (sample.deleted) {
      await prisma.workOrder.update({
        where: { id: workOrder.id },
        data: { deletedAt: activities[activities.length - 1].createdAt },
      });
    }
  }

  console.log(`Seed selesai: ${samples.length} work order dibuat.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
