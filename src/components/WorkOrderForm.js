'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { DIVISION_LABELS, PRIORITY_LABELS } from '@/lib/constants';

function Field({ label, name, error, hint, full = false, children }) {
  return (
    <div className={`field${full ? ' field-full' : ''}${error ? ' has-error' : ''}`}>
      <label htmlFor={name}>{label}</label>
      {children}
      {error ? (
        <p className="field-error" id={`${name}-error`}>
          {error}
        </p>
      ) : hint ? (
        <p className="field-hint">{hint}</p>
      ) : null}
    </div>
  );
}

export default function WorkOrderForm({ action, initialValues, submitLabel, cancelHref }) {
  const [state, formAction, pending] = useActionState(action, { errors: {}, values: initialValues });

  const values = state?.values ?? initialValues;
  const errors = state?.errors ?? {};

  const describedBy = (name) => (errors[name] ? `${name}-error` : undefined);

  return (
    <form action={formAction} className="card form" noValidate>
      {errors.form ? <div className="alert alert-error">{errors.form}</div> : null}

      <div className="form-grid">
        <Field label="Nama Produk" name="product" error={errors.product} full>
          <input
            id="product"
            name="product"
            defaultValue={values.product}
            maxLength={100}
            placeholder="Contoh: Oil Seal TC 35x52x7"
            aria-invalid={Boolean(errors.product)}
            aria-describedby={describedBy('product')}
          />
        </Field>

        <Field label="Jumlah (unit)" name="quantity" error={errors.quantity}>
          <input
            id="quantity"
            name="quantity"
            type="number"
            min={1}
            step={1}
            inputMode="numeric"
            defaultValue={values.quantity}
            placeholder="0"
            aria-invalid={Boolean(errors.quantity)}
            aria-describedby={describedBy('quantity')}
          />
        </Field>

        <Field label="Divisi Penanggung Jawab" name="division" error={errors.division}>
          <select
            id="division"
            name="division"
            defaultValue={values.division}
            aria-invalid={Boolean(errors.division)}
            aria-describedby={describedBy('division')}
          >
            {Object.entries(DIVISION_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Prioritas" name="priority" error={errors.priority}>
          <select
            id="priority"
            name="priority"
            defaultValue={values.priority}
            aria-invalid={Boolean(errors.priority)}
            aria-describedby={describedBy('priority')}
          >
            {Object.entries(PRIORITY_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Tanggal Mulai" name="startDate" error={errors.startDate}>
          <input
            id="startDate"
            name="startDate"
            type="date"
            defaultValue={values.startDate}
            aria-invalid={Boolean(errors.startDate)}
            aria-describedby={describedBy('startDate')}
          />
        </Field>

        <Field label="Tenggat" name="dueDate" error={errors.dueDate}>
          <input
            id="dueDate"
            name="dueDate"
            type="date"
            defaultValue={values.dueDate}
            aria-invalid={Boolean(errors.dueDate)}
            aria-describedby={describedBy('dueDate')}
          />
        </Field>

        <Field label="Catatan" name="notes" error={errors.notes} hint="Opsional, maksimal 500 karakter." full>
          <textarea
            id="notes"
            name="notes"
            rows={4}
            maxLength={500}
            defaultValue={values.notes}
            placeholder="Instruksi khusus, spesifikasi material, dan sebagainya"
            aria-invalid={Boolean(errors.notes)}
            aria-describedby={describedBy('notes')}
          />
        </Field>
      </div>

      <div className="form-actions">
        <Link href={cancelHref} className="btn btn-ghost">
          Batal
        </Link>
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? 'Menyimpan…' : submitLabel}
        </button>
      </div>
    </form>
  );
}
