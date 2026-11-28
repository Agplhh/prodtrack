'use client';

import { useActionState } from 'react';

export default function ProgressForm({ action, producedQty, quantity }) {
  const [state, formAction, pending] = useActionState(action, { value: String(producedQty) });

  return (
    <form action={formAction} className="progress-form">
      <label htmlFor="producedQty">Hasil produksi (unit)</label>
      <div className="inline-input">
        <input
          id="producedQty"
          name="producedQty"
          type="number"
          min={0}
          max={quantity}
          step={1}
          inputMode="numeric"
          defaultValue={state?.value ?? String(producedQty)}
          aria-describedby="progress-feedback"
        />
        <span className="inline-suffix">/ {quantity}</span>
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? 'Menyimpan…' : 'Simpan'}
        </button>
      </div>
      <p
        id="progress-feedback"
        className={state?.error ? 'field-error' : 'field-hint'}
        role={state?.error ? 'alert' : undefined}
      >
        {state?.error ?? state?.message ?? 'Perbarui jumlah unit yang sudah selesai diproduksi.'}
      </p>
    </form>
  );
}
