import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="card empty">
      <h1>Halaman tidak ditemukan</h1>
      <p className="muted">Work order mungkin sudah dihapus atau alamatnya salah.</p>
      <Link href="/work-orders" className="btn btn-primary">
        Ke daftar work order
      </Link>
    </div>
  );
}
