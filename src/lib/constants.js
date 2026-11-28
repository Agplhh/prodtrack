export const STATUS_LABELS = {
  DIRENCANAKAN: 'Direncanakan',
  PROSES: 'Proses',
  QC: 'Quality Control',
  SELESAI: 'Selesai',
  DIBATALKAN: 'Dibatalkan',
};

export const STATUS_ORDER = ['DIRENCANAKAN', 'PROSES', 'QC', 'SELESAI', 'DIBATALKAN'];

// Status akhir: work order tidak bisa diubah lagi
export const FINAL_STATUSES = ['SELESAI', 'DIBATALKAN'];

// Alur status yang diizinkan (aturan bisnis)
export const TRANSITIONS = {
  DIRENCANAKAN: ['PROSES', 'DIBATALKAN'],
  PROSES: ['QC', 'DIBATALKAN'],
  QC: ['SELESAI', 'PROSES'],
  SELESAI: [],
  DIBATALKAN: [],
};

const TRANSITION_LABELS = {
  'DIRENCANAKAN>PROSES': 'Mulai Produksi',
  'PROSES>QC': 'Kirim ke QC',
  'QC>SELESAI': 'Lolos QC & Selesaikan',
  'QC>PROSES': 'Kembalikan ke Produksi',
};

export function transitionLabel(from, to) {
  if (to === 'DIBATALKAN') return 'Batalkan';
  return TRANSITION_LABELS[`${from}>${to}`] ?? STATUS_LABELS[to];
}

// Transisi yang mensyaratkan seluruh unit sudah diproduksi
export const REQUIRES_COMPLETE_QTY = ['QC', 'SELESAI'];

export const PRIORITY_LABELS = {
  RENDAH: 'Rendah',
  SEDANG: 'Sedang',
  TINGGI: 'Tinggi',
};

export const DIVISION_LABELS = {
  PPIC: 'PPIC',
  PRODUKSI: 'Produksi',
  QC: 'QC',
  GUDANG: 'Gudang',
};

export const ACTION_LABELS = {
  CREATE: 'Dibuat',
  UPDATE: 'Diubah',
  STATUS: 'Status',
  PROGRESS: 'Progres',
  DELETE: 'Dihapus',
  RESTORE: 'Dipulihkan',
};

export const PAGE_SIZE = 10;
