# ProdTrack: Sistem Work Order Produksi

Aplikasi web untuk mengelola **work order (perintah kerja) produksi**, mulai dari perencanaan, proses produksi, quality control, hingga selesai. Setiap perubahan tercatat otomatis di log aktivitas sebagai jejak audit.

Proyek portofolio yang dibangun dengan **Next.js (App Router)**, **Prisma ORM**, dan **PostgreSQL**.

## Fitur

- **Dashboard**: jumlah work order aktif, sedang diproduksi, menunggu QC, dan yang terlambat; distribusi status; capaian unit; tenggat terdekat; aktivitas terbaru.
- **CRUD work order**: buat, lihat, ubah, dan hapus dengan validasi di sisi server.
- **Nomor otomatis**: format `WO-2026-0001`, dijamin unik.
- **Alur status produksi**: Direncanakan → Proses → Quality Control → Selesai, dengan opsi Batalkan dan rework (QC kembali ke Proses).
- **Pencatatan progres**: jumlah unit yang sudah diproduksi beserta persentasenya.
- **Pencarian, filter, dan paginasi**: berdasarkan nomor WO atau produk, status, dan divisi.
- **Soft delete**: data yang dihapus masuk ke halaman Sampah dan bisa dipulihkan.
- **Log aktivitas (audit trail)**: setiap pembuatan, perubahan data, status, progres, hapus, dan pulihkan tercatat beserta detail perubahannya.
- **Ekspor CSV**: mengikuti filter yang sedang aktif, siap dibuka di Excel.
- **Responsif**: nyaman dipakai di desktop maupun HP.

## Aturan bisnis

| Aturan | Keterangan |
|---|---|
| Alur status | Hanya transisi yang valid yang diizinkan, dan divalidasi ulang di server. |
| Kirim ke QC / Selesai | Hanya jika seluruh unit sudah diproduksi. |
| Update progres | Hanya saat status **Proses**, nilainya antara 0 dan jumlah target. |
| Edit data | Tidak bisa dilakukan pada status **Selesai** atau **Dibatalkan**. Jumlah target tidak boleh lebih kecil dari hasil produksi. |
| Tenggat | Tidak boleh sebelum tanggal mulai. Work order yang belum selesai dan melewati tenggat ditandai **Terlambat**. |
| Hapus | Soft delete: data hanya ditandai `deletedAt` dan bisa dipulihkan. |

## Teknologi

- **Next.js 15 (App Router)**: Server Components, Server Actions, Route Handler
- **React 19**: `useActionState` dan `useFormStatus` untuk form
- **Prisma ORM** dan **PostgreSQL**
- **JavaScript** dan **CSS** tanpa framework UI

## Struktur database

```mermaid
erDiagram
  WorkOrder ||--o{ ActivityLog : "memiliki"
  WorkOrder {
    int id PK
    string number UK
    string product
    int quantity
    int producedQty
    enum division
    enum priority
    enum status
    date startDate
    date dueDate
    string notes
    datetime deletedAt
  }
  ActivityLog {
    int id PK
    int workOrderId FK
    enum action
    string description
    datetime createdAt
  }
```

## Struktur folder

```
prisma/
  schema.prisma          # skema database
  seed.js                # data contoh
src/
  app/
    actions.js           # Server Actions (logika bisnis)
    page.js              # dashboard
    work-orders/         # daftar, buat, detail, edit
    activity/            # log aktivitas
    trash/               # sampah (soft delete)
    api/work-orders/export/route.js   # ekspor CSV
  components/            # komponen UI
  lib/                   # Prisma client, konstanta, validasi, format
```

## Menjalankan di komputer sendiri

**Kebutuhan:** Node.js 18.18 atau lebih baru, dan PostgreSQL (lokal atau online, misalnya [Neon](https://neon.tech)).

```bash
# 1. Install dependency
npm install

# 2. Siapkan koneksi database
cp .env.example .env
# lalu isi DATABASE_URL di file .env

# 3. Buat tabel di database
npm run db:migrate -- --name init

# 4. (Opsional) Isi data contoh
npm run db:seed

# 5. Jalankan aplikasi
npm run dev
```

Buka http://localhost:3000.

## Deploy ke Vercel

1. Buat database PostgreSQL di Neon dan salin connection string-nya.
2. Push proyek ini ke GitHub, lalu import repository-nya di Vercel.
3. Di **Settings → Environment Variables**, tambahkan `DATABASE_URL`.
4. Dari komputer sendiri, isi `.env` dengan URL database Neon, lalu jalankan `npm run db:deploy` dan (opsional) `npm run db:seed`.
5. Deploy. Build otomatis menjalankan `prisma generate` lalu `next build`.

## Pengembangan berikutnya

- Login dan hak akses per peran (Admin, PPIC, Produksi, QC)
- Ekspor ke format Excel (.xlsx)
- Grafik tren produksi per minggu
- Unit test untuk validasi dan aturan transisi status
