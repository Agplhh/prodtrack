import { FINAL_STATUSES } from './constants';

const TIME_ZONE = 'Asia/Jakarta';

// Kolom tanggal (@db.Date) disimpan sebagai tengah malam UTC,
// jadi ditampilkan dengan zona UTC agar tanggalnya tidak bergeser.
const dateFormatter = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

const dateTimeFormatter = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: TIME_ZONE,
});

const numberFormatter = new Intl.NumberFormat('id-ID');

export function formatDate(value) {
  if (!value) return '-';
  return dateFormatter.format(new Date(value));
}

export function formatDateTime(value) {
  if (!value) return '-';
  return `${dateTimeFormatter.format(new Date(value))} WIB`;
}

export function formatNumber(value) {
  return numberFormatter.format(value ?? 0);
}

// Date -> "YYYY-MM-DD" untuk <input type="date">
export function toInputDate(value) {
  if (!value) return '';
  return new Date(value).toISOString().slice(0, 10);
}

// Tanggal hari ini (zona WIB) sebagai tengah malam UTC
export function todayUTC() {
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
  return new Date(`${today}T00:00:00.000Z`);
}

export function addDays(date, days) {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}

export function isOverdue(workOrder) {
  if (FINAL_STATUSES.includes(workOrder.status)) return false;
  return new Date(workOrder.dueDate) < todayUTC();
}

export function progressPercent(workOrder) {
  if (!workOrder.quantity) return 0;
  return Math.min(100, Math.round((workOrder.producedQty / workOrder.quantity) * 100));
}
