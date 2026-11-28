import { DIVISION_LABELS, STATUS_LABELS } from './constants';

/**
 * Membangun filter Prisma untuk daftar work order.
 * Dipakai bersama oleh halaman daftar dan endpoint ekspor CSV
 * agar hasil ekspor selalu sama dengan yang tampil di layar.
 */
export function buildWorkOrderWhere({ q = '', status = '', division = '' } = {}) {
  const where = { deletedAt: null };

  const keyword = q.trim();
  if (keyword) {
    where.OR = [
      { number: { contains: keyword, mode: 'insensitive' } },
      { product: { contains: keyword, mode: 'insensitive' } },
    ];
  }

  if (Object.hasOwn(STATUS_LABELS, status)) {
    where.status = status;
  }

  if (Object.hasOwn(DIVISION_LABELS, division)) {
    where.division = division;
  }

  return where;
}

// Ambil nilai string dari searchParams (bisa berupa array jika parameter ganda)
export function readParam(searchParams, key) {
  const value = searchParams?.[key];
  if (Array.isArray(value)) return value[0] ?? '';
  return typeof value === 'string' ? value : '';
}
