import { DIVISION_LABELS, PRIORITY_LABELS } from './constants';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MAX_QUANTITY = 1_000_000;

function parseDate(value) {
  if (!DATE_PATTERN.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function text(formData, name) {
  return String(formData.get(name) ?? '').trim();
}

/**
 * Validasi input form work order di sisi server.
 * Mengembalikan { errors, values } jika gagal, atau { data, values } jika valid.
 * `values` dikembalikan agar isian form tidak hilang saat ada error.
 */
export function parseWorkOrderForm(formData) {
  const values = {
    product: text(formData, 'product'),
    quantity: text(formData, 'quantity'),
    division: text(formData, 'division'),
    priority: text(formData, 'priority'),
    startDate: text(formData, 'startDate'),
    dueDate: text(formData, 'dueDate'),
    notes: text(formData, 'notes'),
  };

  const errors = {};

  if (!values.product) {
    errors.product = 'Nama produk wajib diisi.';
  } else if (values.product.length > 100) {
    errors.product = 'Nama produk maksimal 100 karakter.';
  }

  const quantity = Number(values.quantity);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
    errors.quantity = 'Jumlah harus bilangan bulat antara 1 dan 1.000.000.';
  }

  if (!Object.hasOwn(DIVISION_LABELS, values.division)) {
    errors.division = 'Pilih divisi yang valid.';
  }

  if (!Object.hasOwn(PRIORITY_LABELS, values.priority)) {
    errors.priority = 'Pilih prioritas yang valid.';
  }

  const startDate = parseDate(values.startDate);
  const dueDate = parseDate(values.dueDate);

  if (!startDate) errors.startDate = 'Tanggal mulai tidak valid.';
  if (!dueDate) {
    errors.dueDate = 'Tenggat tidak valid.';
  } else if (startDate && dueDate < startDate) {
    errors.dueDate = 'Tenggat tidak boleh sebelum tanggal mulai.';
  }

  if (values.notes.length > 500) {
    errors.notes = 'Catatan maksimal 500 karakter.';
  }

  if (Object.keys(errors).length > 0) {
    return { errors, values };
  }

  return {
    values,
    data: {
      product: values.product,
      quantity,
      division: values.division,
      priority: values.priority,
      startDate,
      dueDate,
      notes: values.notes || null,
    },
  };
}

export function parseId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}
