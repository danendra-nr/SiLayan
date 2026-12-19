# SiLayan — Portal Layanan & Administrasi Desa Digital

Sistem informasi pelayanan administrasi dan surat-menyurat desa berbasis web dengan arsitektur terpisah (`backend/` dan `frontend/`). Mengacu pada spesifikasi di [PRD.md](./PRD.md).

![Tampilan SiLayan](./sc.webp)

## Fitur Utama

- **Autentikasi & RBAC** — Login/registrasi warga menggunakan Email atau NIK dengan `bcryptjs` dan JWT di `HttpOnly Cookie` untuk 3 peran (`warga`, `admin`, `kades`).
- **Profil Biodata Warga** — Penyimpanan NIK, No. KK, tempat/tanggal lahir, jenis kelamin, agama, pekerjaan, dan alamat agar otomatis terisi di surat resmi.
- **Pengajuan Surat Dinamis** — Mendukung Surat Keterangan Domisili (`470`), Surat Pengantar (`474`), SKTM (`460`), dan Surat Keterangan Usaha / SKU (`503`) dengan formulir dinamis sesuai jenis surat.
- **Unggah Dokumen Aman** — Upload KTP & KK (JPG/PNG/PDF, maks. 2MB) disimpan di luar folder `public/` (`backend/storage/uploads/`) dan hanya dapat diakses melalui endpoint terautentikasi dengan pengecekan kepemilikan/role.
- **Pelacakan Status Real-Time** — `PENDING` (Kuning), `PROCESSING` (Biru), `REJECTED` (Merah + alasan & ajukan ulang), `COMPLETED` (Hijau + unduh PDF).
- **Panel Admin & Kepala Desa** — Dashboard ringkasan KPI, preview dokumen KTP/KK terproteksi, verifikasi/penolakan dengan alasan, serta CRUD penuh data master warga dan jenis surat (khusus Admin; Kepala Desa read-only untuk data warga).
- **Penomoran Surat & PDF Ber-QR Code** — Nomor surat otomatis (contoh: `470/001/DS/XII/2026`), PDF resmi dibuat di server dengan `pdfkit`, dilengkapi QR Code (`qrcode`).
- **Validasi Publik (`/verify/[id]`)** — Halaman tanpa login untuk memindai QR Code dan memverifikasi keaslian surat dengan nama pemohon yang disensor sebagian.

## Struktur Direktori

```text
SiLayan/
├── PRD.md                  # Dokumen kebutuhan produk
├── .gitignore
├── README.md
├── backend/                # REST API Node.js + Express + SQLite
│   ├── src/
│   │   ├── index.js        # Entrypoint Express server
│   │   ├── config.js       # Konfigurasi environment & path
│   │   ├── db.js           # Skema & koneksi SQLite (better-sqlite3)
│   │   ├── seed.js         # Seeder akun demo & jenis surat
│   │   ├── middleware/     # JWT auth, RBAC, Multer upload
│   │   ├── routes/         # auth, letterTypes, requests, admin, verify
│   │   └── services/       # Generator nomor surat & PDF + QR Code
│   ├── data/               # File database SQLite (gitignored)
│   └── storage/
│       ├── uploads/        # Upload KTP/KK terproteksi (gitignored)
│       └── letters/        # PDF surat resmi terbitan (gitignored)
└── frontend/               # Next.js 15 (App Router) + Tailwind CSS
    ├── public/
    │   └── images/         # Asset gambar hero desa terkompres (WebP)
    └── src/
        ├── app/            # Halaman landing, auth, warga, admin/kades, verify
        ├── components/     # Navbar, StatusBadge, ProtectedDocPreview
        └── lib/            # API wrapper, AuthContext, TypeScript types
```

## Prasyarat

- Node.js >= 20
- npm >= 10

## Cara Menjalankan di Lokal

### 1. Backend API (Port `4000`)

```bash
cd backend
cp .env.example .env    # jika belum ada
npm install
npm run seed            # membuat akun demo & master jenis surat
npm run dev             # menjalankan server di http://localhost:4000
```

### 2. Frontend Next.js (Port `3000`)

Buka terminal baru:

```bash
cd frontend
cp .env.example .env.local   # jika belum ada
npm install
npm run dev                  # menjalankan aplikasi di http://localhost:3000
```

> Catatan: `frontend/next.config.mjs` meneruskan `/api/*` ke `http://localhost:4000/api/*` sehingga autentikasi `HttpOnly Cookie` berjalan lancar di lingkungan lokal tanpa kendala lintas-origin.

## Akun Demo (Hasil `npm run seed`)

| Peran | Email | Password |
| :--- | :--- | :--- |
| **Admin Desa** | `admin@desa.id` | `password123` |
| **Kepala Desa** | `kades@desa.id` | `password123` |
| **Warga** | `warga@desa.id` | `password123` |

## Backup Data (SQLite)

Seluruh data desa dan berkas tersimpan secara lokal di folder `backend/`. Untuk backup berkala:

```bash
tar -czf backup-silayan-$(date +%F).tar.gz backend/data backend/storage
```

## Endpoint API Utama

| Method | Endpoint | Akses | Keterangan |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Publik | Registrasi akun warga |
| `POST` | `/api/auth/login` | Publik | Login (Email atau NIK) |
| `POST` | `/api/auth/logout` | Publik | Hapus cookie sesi |
| `GET` | `/api/auth/me` | Auth | Profil pengguna aktif |
| `PUT` | `/api/auth/profile` | Auth | Perbarui biodata warga |
| `GET` | `/api/letter-types` | Publik | Daftar jenis surat aktif (`?all=1` untuk semua) |
| `POST` | `/api/letter-types` | Admin | Tambah jenis surat baru |
| `PUT` | `/api/letter-types/:id` | Admin | Ubah / aktifkan / nonaktifkan jenis surat |
| `DELETE` | `/api/letter-types/:id` | Admin | Hapus jenis surat (jika belum terpakai) |
| `POST` | `/api/requests` | Warga | Ajukan surat + upload KTP/KK |
| `GET` | `/api/requests` | Warga | Riwayat pengajuan milik sendiri |
| `PUT` | `/api/requests/:id/resubmit` | Warga | Ajukan ulang surat ditolak |
| `GET` | `/api/requests/:id/file/:type` | Owner/Admin/Kades | Preview dokumen KTP/KK |
| `GET` | `/api/requests/:id/pdf` | Owner/Admin/Kades | Unduh PDF surat resmi |
| `GET` | `/api/admin/stats` | Admin/Kades | Statistik dashboard |
| `GET` | `/api/admin/requests` | Admin/Kades | Daftar semua pengajuan |
| `POST` | `/api/admin/requests/:id/verify` | Admin | Verifikasi & teruskan ke Kades |
| `POST` | `/api/admin/requests/:id/reject` | Admin/Kades | Tolak pengajuan dengan alasan |
| `POST` | `/api/admin/requests/:id/approve` | Kades | Setujui, penomoran otomatis, generate PDF + QR |
| `GET` | `/api/admin/users` | Admin/Kades | Data master warga |
| `POST` | `/api/admin/users` | Admin | Tambah akun warga baru |
| `PUT` | `/api/admin/users/:id` | Admin | Edit data / reset password warga |
| `DELETE` | `/api/admin/users/:id` | Admin | Hapus akun warga |
| `GET` | `/api/verify/:id` | Publik | Validasi keaslian surat via QR Code |
