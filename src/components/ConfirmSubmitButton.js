'use client';

import { useFormStatus } from 'react-dom';

/**
 * Tombol submit dengan konfirmasi. Jika pengguna menekan "Batal" pada dialog,
 * klik dibatalkan sehingga form tidak terkirim.
 */
export default function ConfirmSubmitButton({ message, className = 'btn', children, pendingText = 'Memproses…' }) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      className={className}
      disabled={pending}
      onClick={(event) => {
        if (message && !window.confirm(message)) event.preventDefault();
      }}
    >
      {pending ? pendingText : children}
    </button>
  );
}
