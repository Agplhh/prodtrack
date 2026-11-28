'use client';

import { useEffect } from 'react';

export default function Error({ error, reset }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="card empty">
      <h1>Terjadi kesalahan</h1>
      <p className="muted">
        Data tidak dapat dimuat. Pastikan database sudah berjalan dan variabel DATABASE_URL sudah benar.
      </p>
      <button type="button" className="btn btn-primary" onClick={() => reset()}>
        Coba lagi
      </button>
    </div>
  );
}
