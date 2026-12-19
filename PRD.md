# Product Requirements Document (PRD)

## Portal Layanan & Administrasi Desa Digital

| Metadata | Detail |
| :--- | :--- |
| **Versi Dokumen** | 1.1.0 |
| **Tanggal** | 19 Desember 2026 |
| **Status** | Draft / Siap untuk Pengembangan |
| **Tech Stack** | Next.js (App Router), Tailwind CSS, Node.js (Express / Fastify), SQLite (File Database) |

---

## 1. Ringkasan Eksekutif & Latar Belakang

### 1.1 Masalah (Problem Statement)

Pengelolaan administrasi dan surat-menyurat di tingkat Desa/Kelurahan saat ini masih bergantung pada proses manual. Warga harus datang langsung dan bolak-balik ke kantor desa pada jam kerja hanya untuk mengurus surat pengantar, domisili, atau Surat Keterangan Tidak Mampu (SKTM) akibat lambatnya verifikasi berkas fisik dan ketersediaan tanda tangan perangkat desa/Kepala Desa.

### 1.2 Solusi (Proposed Solution)

Membangun **Portal Layanan & Administrasi Desa Digital** berbasis web yang memungkinkan warga untuk:

1. Mengajukan permohonan surat secara *online* dari mana saja (24/7) dengan mengunggah dokumen pendukung (KTP/KK).
2. Memantau status pengajuan secara *real-time* (`Menunggu Verifikasi` → `Diproses` → `Selesai` / `Ditolak`).
3. Mengunduh surat resmi dalam format PDF yang telah diverifikasi dan dilengkapi tanda tangan elektronik/QR Code validasi.

---

## 2. Tujuan Produk & Metrik Keberhasilan (KPI)

* **Efisiensi Waktu:** Memangkas waktu pengurusan surat dari hitungan hari menjadi hitungan jam (atau di bawah 1 hari kerja).
* **Pengurangan Antrean:** Mengurangi kunjungan fisik warga ke kantor desa untuk urusan surat-menyurat hingga **70%**.
* **Transparansi:** 100% pengajuan surat tercatat dengan nomor resi/tiket yang dapat dilacak statusnya oleh warga.

---

## 3. Target Pengguna & Peran (User Roles)

1. **Warga (Masyarakat)**
   * Mendaftar/masuk ke sistem menggunakan Email/No. HP atau NIK.
   * Mengajukan berbagai jenis surat.
   * Mengunggah berkas persyaratan (KTP, KK, surat pengantar RT/RW jika perlu).
   * Melihat riwayat, status pengajuan, dan mengunduh surat PDF yang sudah selesai.
2. **Admin / Operator Desa (Kasi Pelayanan/Sekdes)**
   * Menerima notifikasi pengajuan masuk.
   * Memverifikasi kelengkapan dan keabsahan dokumen (KTP/KK).
   * Menyetujui (lanjut ke tanda tangan) atau menolak pengajuan (disertai alasan revisi).
   * Mengelola data master warga dan template surat.
3. **Kepala Desa / Lurah (Approver)**
   * Melihat daftar surat yang sudah lolos verifikasi admin.
   * Memberikan persetujuan akhir / Tanda Tangan Elektronik (TTE) / QR Code.
   * Memantau statistik dan laporan bulanan pelayanan desa.

---

## 4. Fitur Utama (Functional Requirements)

### 4.1 Modul Autentikasi & Profil

* **FR-01:** Login dan Registrasi Warga menggunakan REST API Node.js dengan enkripsi password (`bcrypt`) dan autentikasi sesi berbasis **JWT (JSON Web Token)** yang disimpan di `HttpOnly Cookie`.
* **FR-02:** Warga dapat melengkapi profil biodata (NIK, No. KK, Nama Lengkap, Alamat, Tempat/Tanggal Lahir, Jenis Kelamin, Agama, Pekerjaan) agar tidak perlu mengetik ulang saat mengajukan surat.

### 4.2 Modul Pengajuan Surat (Warga)

* **FR-03:** Pilihan jenis surat:
  * Surat Pengantar (KTP/KK/Nikah/Kepolisian)
  * Surat Keterangan Domisili
  * Surat Keterangan Tidak Mampu (SKTM)
  * Surat Keterangan Usaha (SKU)
* **FR-04:** Form dinamis sesuai jenis surat yang dipilih (misalnya: SKTM memerlukan input keperluan/tujuan; SKU memerlukan input nama & jenis usaha).
* **FR-05:** Fitur unggah dokumen pendukung (JPG/PNG/PDF, maks. 2MB) menggunakan `multer` di Node.js dan disimpan pada direktori lokal server (`./storage/uploads`).

### 4.3 Modul Pelacakan & Riwayat (Warga)

* **FR-06:** Dashboard warga menampilkan daftar pengajuan dengan indikator status berwarna (Badge):
  * `PENDING` (Kuning): Menunggu verifikasi admin.
  * `PROCESSING` (Biru): Dokumen valid, sedang diproses/menunggu tanda tangan Kades.
  * `REJECTED` (Merah): Ditolak (menampilkan catatan alasan dari admin + tombol ajukan ulang).
  * `COMPLETED` (Hijau): Selesai dan siap diunduh.
* **FR-07:** Tombol **Unduh PDF** untuk surat berstatus `COMPLETED` yang disajikan melalui *protected endpoint* Node.js.

### 4.4 Modul Verifikasi & Manajemen (Admin & Kades)

* **FR-08:** Dashboard ringkasan (Total pengajuan hari ini, menunggu verifikasi, selesai bulan ini).
* **FR-09:** Halaman detail pengajuan dengan *document viewer* (preview KTP/KK melalui *authenticated API route*).
* **FR-10:** Aksi **Terima / Lanjutkan ke Kades** dan **Tolak dengan Alasan**.
* **FR-11:** Generasi Nomor Surat otomatis sesuai format standar desa (contoh: `470/012/DS/XII/2026`).
* **FR-12:** Generasi Dokumen PDF otomatis dilengkapi **QR Code** yang mengarah ke halaman publik validasi keaslian surat.

### 4.5 Modul Validasi Publik

* **FR-13:** Halaman `/verify/[id]` tanpa perlu login. Ketika QR Code pada surat cetak/PDF dipindai, halaman akan menampilkan informasi keaslian surat (Nomor Surat, Jenis Surat, Nama Pemohon yang disensor sebagian, Tanggal Terbit, Status: **ASLI / VALID**).

---

## 5. Persyaratan Non-Fungsional (Non-Functional Requirements)

* **Responsivitas:** Antarmuka *mobile-first* menggunakan Tailwind CSS karena mayoritas warga mengakses layanan melalui *smartphone*.
* **Keamanan Data & File:**
  * Password di-hash menggunakan `bcryptjs`.
  * *Role-Based Access Control (RBAC)* via middleware Express/Fastify untuk memastikan warga hanya dapat mengakses data dan file miliknya sendiri.
  * File KTP/KK disimpan di luar folder `public/` agar tidak bisa diakses langsung melalui URL statis tanpa autentikasi.
* **Portabilitas & Backup Database:** Karena menggunakan **SQLite file** (`database.sqlite`), backup seluruh data desa dapat dilakukan dengan mudah hanya dengan menyalin file database dan folder `./storage/` secara berkala (*cron job*).

---

## 6. Arsitektur Teknis & Tech Stack

* **Frontend:** Next.js 14/15 (App Router), Tailwind CSS, `lucide-react` (ikon), komponen UI (`shadcn/ui`).
* **Backend:** Node.js dengan **Express.js** (atau Fastify) sebagai REST API server.
* **Database:** **SQLite** (file lokal `./data/desa.sqlite`) menggunakan driver `better-sqlite3` (sangat cepat dan sinkronus untuk SQLite) atau ORM ringan seperti **Drizzle ORM** / **Prisma**.
* **Autentikasi:** `jsonwebtoken` (JWT) + `bcryptjs` + `cookie-parser`.
* **File Storage:** Local Filesystem Storage (`./storage/uploads` untuk KTP/KK dan `./storage/letters` untuk PDF akhir) dengan middleware `multer`.
* **PDF Generator:** `pdfkit` atau `@react-pdf/renderer` untuk menghasilkan file PDF surat di sisi server Node.js.
* **QR Code:** `qrcode` untuk menyematkan kode validasi ke dalam PDF.

---

## 7. Rancangan Skema Database (SQLite)

### 7.1 Tabel `users`

Menyimpan data akun dan profil warga/perangkat desa.

| Kolom | Tipe | Keterangan |
| :--- | :--- | :--- |
| `id` | `TEXT` (PK) | UUID v4 |
| `email` | `TEXT` | Unique, untuk login |
| `password_hash` | `TEXT` | Password terenkripsi (`bcrypt`) |
| `role` | `TEXT` | `'warga'`, `'admin'`, `'kades'` (default: `'warga'`) |
| `nik` | `TEXT` | Unique, 16 digit Nomor Induk Kependudukan |
| `no_kk` | `TEXT` | 16 digit Nomor Kartu Keluarga |
| `full_name` | `TEXT` | Nama lengkap sesuai KTP |
| `phone` | `TEXT` | Nomor WhatsApp/HP aktif |
| `address` | `TEXT` | Alamat lengkap (RT/RW/Dusun) |
| `created_at` | `DATETIME` | Default `CURRENT_TIMESTAMP` |

### 7.2 Tabel `letter_types`

Data master jenis surat yang tersedia.

| Kolom | Tipe | Keterangan |
| :--- | :--- | :--- |
| `id` | `TEXT` (PK) | UUID v4 |
| `code` | `TEXT` | Kode klasifikasi surat (mis: `470` untuk Domisili) |
| `name` | `TEXT` | Nama surat (mis: `Surat Keterangan Domisili`) |
| `description` | `TEXT` | Penjelasan singkat & persyaratan |
| `is_active` | `INTEGER` | `1` (aktif) atau `0` (nonaktif) |

### 7.3 Tabel `letter_requests`

Menyimpan semua transaksi pengajuan surat dari warga.

| Kolom | Tipe | Keterangan |
| :--- | :--- | :--- |
| `id` | `TEXT` (PK) | UUID v4 (digunakan juga untuk QR Code) |
| `user_id` | `TEXT` (FK) | Referensi ke `users(id)` |
| `letter_type_id` | `TEXT` (FK) | Referensi ke `letter_types(id)` |
| `letter_number` | `TEXT` | Nullable, diisi otomatis saat disetujui |
| `purpose` | `TEXT` | Keperluan pengajuan surat |
| `extra_data` | `TEXT` | JSON string untuk data dinamis (mis: nama usaha SKU) |
| `ktp_file_path` | `TEXT` | Path relatif file KTP di `./storage/uploads/` |
| `kk_file_path` | `TEXT` | Path relatif file KK di `./storage/uploads/` |
| `status` | `TEXT` | `'PENDING'`, `'PROCESSING'`, `'REJECTED'`, `'COMPLETED'` |
| `admin_note` | `TEXT` | Alasan penolakan atau catatan verifikator |
| `pdf_file_path` | `TEXT` | Path relatif file PDF akhir di `./storage/letters/` |
| `verified_by` | `TEXT` (FK) | ID Admin yang memverifikasi (`users.id`) |
| `approved_by` | `TEXT` (FK) | ID Kades yang menandatangani (`users.id`) |
| `created_at` | `DATETIME` | Default `CURRENT_TIMESTAMP` |
| `updated_at` | `DATETIME` | Default `CURRENT_TIMESTAMP` |

---

## 8. Alur Kerja Sistem (User Flow)

```text
[Warga]                       [Admin Desa]                   [Kepala Desa]
   │                               │                               │
   ├─ 1. Login & Lengkapi Profil   │                               │
   ├─ 2. Pilih Jenis Surat         │                               │
   ├─ 3. Isi Form & Upload KTP/KK  │                               │
   ▼                               │                               │
(Status: PENDING) ────────────────►│                               │
                                   ├─ 4. Cek Kelengkapan Berkas    │
                                   ├─ [Jika Salah] ─► REJECTED     │
                                   │  (+ Catatan Alasan ke Warga)  │
                                   ├─ [Jika Valid]                 │
                                   ▼                               │
                           (Status: PROCESSING) ──────────────────►│
                                                                   ├─ 5. Tinjau Surat
                                                                   ├─ 6. Setujui & Generate PDF + QR
                                                                   ▼
(Warga Download PDF) ◄──────────────────────────────────── (Status: COMPLETED)
```

---

## 9. Roadmap Pengembangan (MVP Stages)

* **Fase 1: Fondasi Backend & Auth (Minggu 1)**
  * Inisialisasi server Node.js (Express) + koneksi database SQLite (`better-sqlite3`).
  * Pembuatan skrip migrasi tabel SQLite & *seeder* akun Admin/Kades dan `letter_types`.
  * Implementasi REST API Register/Login (JWT) dan middleware autentikasi.
* **Fase 2: Frontend & Alur Pengajuan Warga (Minggu 2)**
  * Inisialisasi Next.js + Tailwind CSS dan integrasi ke API Node.js.
  * Pembuatan halaman pilih layanan surat & form pengajuan dinamis.
  * Implementasi upload KTP/KK (`multer`) dan Dashboard Riwayat status.
* **Fase 3: Panel Admin & Kepala Desa (Minggu 3)**
  * Pembuatan Dashboard Admin dengan *document preview* (protected file stream).
  * Fitur verifikasi (terima/tolak dengan catatan) & persetujuan Kepala Desa.
  * Penomoran surat otomatis.
* **Fase 4: Generasi PDF, QR Code & Deployment (Minggu 4)**
  * Pembuatan template PDF otomatis dengan `pdfkit` / `@react-pdf/renderer` + QR Code.
  * Pembuatan halaman publik `/verify/[id]` untuk validasi QR Code.
  * Pengujian menyeluruh (*end-to-end testing*), setup backup otomatis file SQLite, dan deployment ke VPS (menggunakan PM2 & Nginx).