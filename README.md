# KosKita – REST API Manajemen Kos dan Penghuni (PWS)

Project Akhir **Pengembangan Web Service 2026** – Universitas Muhammadiyah Yogyakarta

| | |
|---|---|
| Nama | Fadlan Nasrizal Parma |
| NIM | 20240140224 |
| Repository | [`0224_KosKita_PWS`](https://github.com/fadlan243/0224_KosKita_PWS) |
| Deployment Vercel | [https://0224-kos-kita-pws.vercel.app](https://0224-kos-kita-pws.vercel.app) |
| Swagger UI | [https://0224-kos-kita-pws.vercel.app/api-docs](https://0224-kos-kita-pws.vercel.app/api-docs) |
| ERD (Google Docs) | [ERD & USECASE Fadlan Nasrizal Parma](https://docs.google.com/document/d/1CobWtm7-1lxImEfz1Rkw3SeS40wIz2cADby_Z6G4Yak/edit?usp=sharing) |
| Use Case Diagram | [ERD & USECASE Fadlan Nasrizal Parma](https://docs.google.com/document/d/1CobWtm7-1lxImEfz1Rkw3SeS40wIz2cADby_Z6G4Yak/edit?usp=sharing) |
| Tema | Bisnis |

## Deskripsi

KosKita REST API adalah backend web service berbasis **Express.js**, **Sequelize**, dan **PostgreSQL (Supabase)** untuk mendukung aplikasi manajemen kos (**KosKita**) dalam mengelola kamar, data penghuni, pencatatan pembayaran sewa bulanan, keluhan penghuni, dan pengumuman dalam satu layanan API.

Layanan ini dilengkapi autentikasi JWT (Access Token & Refresh Token), Role-Based Access Control (`Pemilik` dan `Penghuni`), upload file gambar menggunakan `multer` (foto kamar dan bukti transfer), serta dokumentasi interaktif Swagger/OpenAPI yang dapat diakses melalui `/api-docs` dan `/openapi.json`.

## Revisi / Penyesuaian dari SRS PAM

Pada implementasi backend PWS ini dilakukan beberapa penyempurnaan dari SRS awal (PAM) agar konsistensi data dan alur pengujian lebih baik:

- **Penambahan `alasanPenolakan` pada Pembayaran:** Saat Pemilik menolak bukti transfer (`Menunggu` → `Belum`), alasan penolakan wajib diisi dan disimpan agar dapat dilihat Penghuni sebelum mengunggah ulang bukti transfer (otomatis di-reset saat bukti baru diunggah).
- **Pencarian Tagihan (`?q=`):** Menambahkan dukungan pencarian teks pada `GET /api/pembayaran?q=` berdasarkan nama penghuni maupun nomor kamar.
- **Proteksi *Hard Delete* Penghuni:** Penghuni yang sudah memiliki riwayat pembayaran atau keluhan tidak dapat dihapus permanen (`409 Conflict`) dan diarahkan menggunakan endpoint `PUT /api/penghuni/:id/keluar`.
- **Seeder Akun Pemilik Default:** Menyediakan script `npm run seed` (`seeders/seedPemilik.js`) untuk membuat akun Pemilik awal (`owner@koskita.local`) secara otomatis pada database lokal maupun Supabase.
- **Kompatibilitas Serverless Vercel (`dialectModule: pg`):** Menambahkan impor eksplisit `pg` pada `config/db.js` agar Sequelize berjalan normal pada environment serverless Vercel.

## Fitur Berdasarkan Role

**Pemilik**
- Dashboard ringkasan (total kamar, kamar kosong/terisi, penghuni aktif, pembayaran menunggu, keluhan baru)
- Kelola kamar: lihat, tambah (dengan foto opsional), ubah, hapus, dan cari
- Kelola penghuni: lihat, cari, tambah (kamar otomatis `Terisi`), pindah kamar (transaksi database), tandai keluar (kamar otomatis `Kosong`), dan hapus
- Pembayaran: lihat tagihan, buat tagihan bulanan, ubah, hapus, dan verifikasi atau tolak bukti transfer
- Keluhan: lihat, cari, tanggapi, ubah status (`Diproses` / `Selesai`), dan hapus
- Pengumuman: buat, ubah, hapus, dan cari

**Penghuni**
- Beranda: ringkasan kamar saya, tagihan belum dibayar, keluhan aktif, dan pengumuman terbaru
- Lihat daftar kamar dan pengumuman
- Pembayaran: lihat tagihan sendiri dan unggah bukti transfer
- Keluhan: kirim, ubah (saat status `Baru`), cari, dan hapus keluhan sendiri

## Teknologi

- **Runtime & Framework:** Node.js, Express.js
- **Database:** PostgreSQL (Supabase Cloud)
- **ORM:** Sequelize & Sequelize CLI (`pg`, `pg-hstore`)
- **Autentikasi & Keamanan:** JWT (`jsonwebtoken`) Access Token + Refresh Token, `bcrypt` (password hashing), RBAC (`Pemilik` & `Penghuni`)
- **Upload File:** Multer (JPG/PNG, maks. 2 MB)
- **Dokumentasi API:** Swagger / OpenAPI 3.0.3 (via jsDelivr CDN di `docs/swagger.js`)
- **Testing:** Node.js built-in test runner (`node --test tests/swagger.test.js`)
- **Deployment:** Vercel

## Status Fitur

Keterangan: ✅ Selesai · 🚧 Sedang dikerjakan · ⏳ Belum

| Fitur | Status | Update terakhir |
|---|---|---|
| Inisialisasi repository, struktur direktori, `.gitignore`, `.env.example`, dan `package.json` | ✅ Selesai | 15/12/2026 |
| Konfigurasi database PostgreSQL/Supabase (`config/db.js`, `config/config.js`, `.sequelizerc`) | ✅ Selesai | 28/12/2026 |
| Model 7 entitas KosKita dan relasi (`models/`) | ✅ Selesai | 26/12/2026 |
| Middleware (JWT Auth, Role RBAC, Upload Multer) | ✅ Selesai | 26/12/2026 |
| Autentikasi API (Register, Login, Refresh Token, Logout) | ✅ Selesai | 26/12/2026 |
| CRUDS Kamar + upload foto | ✅ Selesai | 26/12/2026 |
| CRUDS Penghuni + transaksi pindah kamar & tandai keluar | ✅ Selesai | 26/12/2026 |
| CRUDS Pembayaran + upload bukti & verifikasi | ✅ Selesai | 26/12/2026 |
| CRUDS Keluhan & tanggapan Pemilik | ✅ Selesai | 26/12/2026 |
| CRUDS Pengumuman | ✅ Selesai | 26/12/2026 |
| Dashboard Pemilik dan Beranda Penghuni | ✅ Selesai | 26/12/2026 |
| Routing terpusat (`routes/api.js`) & entry point (`index.js`) | ✅ Selesai | 28/12/2026 |
| Dokumentasi Swagger UI & OpenAPI (`docs/swagger.js`, `docs/openapi.json`) | ✅ Selesai | 28/12/2026 |
| Smoke Test (`tests/swagger.test.js`) | ✅ Selesai | 28/12/2026 |
| Deployment Vercel & pengujian online | ✅ Selesai | 28/12/2026 |
| Pembaruan ERD (`AlasanPenolakan`) & dokumentasi Google Docs | ✅ Selesai | 28/12/2026 |

## Progress Mingguan

### Minggu 1 (15-21 Desember 2026)
**Yang dikerjakan:**
- Inisialisasi repository GitHub `0224_KosKita_PWS`, setup `package.json`, `.gitignore`, dan `.env.example`
- Penyesuaian struktur direktori proyek mengikuti standar `Example_Final_Project` (`config/`, `controller/`, `docs/`, `middleware/`, `models/`, `routes/`, `tests/`)
- Perancangan kerangka file `config/`, `models/` (7 entitas KosKita), dan `.sequelizerc`
- Penyiapan kerangka `middleware/` (auth, role, upload) dan `controller/` untuk seluruh modul
- Penyiapan kerangka `routes/api.js`, `index.js`, serta dokumentasi `docs/swagger.js` + `docs/openapi.json`
- Penyiapan kerangka `tests/swagger.test.js` untuk smoke test dokumentasi dan proteksi JWT
- Finalisasi struktur direktori awal, update `README.md` progres mingguan, dan push ke GitHub

**Rencana berikutnya:** Mengisi implementasi konfigurasi database, model Sequelize, middleware, controller CRUDS, routing, Swagger, dan deployment ke Vercel

---

### Minggu 2 (22-28 Desember 2026)
**Yang dikerjakan:**
- Mengimplementasikan konfigurasi koneksi PostgreSQL/Supabase (`config/config.js`, `config/db.js`, dan `.sequelizerc`)
- Membuat 7 model entitas (`user`, `refreshToken`, `kamar`, `penghuni`, `pembayaran`, `keluhan`, `pengumuman`) beserta relasinya di `models/index.js`
- Mengimplementasikan middleware autentikasi JWT, role RBAC (`Pemilik`/`Penghuni`), dan upload file `multer` (JPG/PNG maks. 2 MB)
- Mengimplementasikan controller untuk seluruh modul: Auth, Kamar, Penghuni (dengan transaksi database), Pembayaran, Keluhan, Pengumuman, dan Dashboard
- Melengkapi `routes/api.js`, entry point `index.js`, dokumentasi Swagger/OpenAPI (`docs/swagger.js`, `docs/openapi.json`), serta menjalankan smoke test (`tests/swagger.test.js`)
- Memperbaiki kompatibilitas serverless Vercel dengan menambahkan `dialectModule: pg` eksplisit pada `config/db.js`
- Melakukan deployment ke Vercel, mengatur Environment Variables (`POSTGRES_URL`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `JWT_EXPIRES`, `JWT_REFRESH_EXPIRES`), dan menguji endpoint online (`/api-docs`, `/openapi.json`, `/api/dashboard`, `/api/kamar`) dengan hasil `200 OK`
- Memperbarui ERD (menambahkan atribut revisi `AlasanPenolakan` pada entitas `Pembayaran`) dan melengkapi tautan Google Docs ERD & Use Case Diagram

**Status:** Seluruh implementasi backend, dokumentasi Swagger, deployment Vercel, dan berkas pengumpulan telah selesai dan siap didemokan.

---

## Struktur Folder

```text
0224_KosKita_PWS/
├── config/
│   ├── config.js               # Konfigurasi Sequelize CLI
│   └── db.js                   # Koneksi PostgreSQL (Supabase) + dialectModule pg
├── controller/
│   ├── authController.js
│   ├── dashboardController.js
│   ├── kamarController.js
│   ├── keluhanController.js
│   ├── pembayaranController.js
│   ├── penghuniController.js
│   └── pengumumanController.js
├── docs/
│   ├── openapi.json            # OpenAPI 3.0.3
│   └── swagger.js              # Swagger UI via jsDelivr CDN
├── middleware/
│   ├── authMiddleware.js
│   ├── roleMiddleware.js
│   └── uploadMiddleware.js
├── models/
│   ├── index.js
│   ├── kamar.js
│   ├── keluhan.js
│   ├── pembayaran.js
│   ├── penghuni.js
│   ├── pengumuman.js
│   ├── refreshToken.js
│   └── user.js
├── routes/
│   └── api.js                  # Semua endpoint dipusatkan di /api
├── tests/
│   └── swagger.test.js         # Smoke test OpenAPI & proteksi JWT
├── uploads/
│   └── .gitkeep
├── .env.example
├── .gitignore
├── .sequelizerc
├── index.js                    # Entry point (export app untuk Vercel)
├── package.json
└── README.md
```

```
Cara Menjalankan
Clone repository dan buka folder 0224_KosKita_PWS di VS Code:

Bash
git clone [https://github.com/fadlan243/0224_KosKita_PWS.git](https://github.com/fadlan243/0224_KosKita_PWS.git)
Install dependencies:

Bash
npm ci
(atau npm install)

Salin .env.example menjadi .env, lalu isi konfigurasi PostgreSQL (POSTGRES_URL) dan JWT (JWT_SECRET, JWT_REFRESH_SECRET, JWT_EXPIRES, JWT_REFRESH_EXPIRES).

Jalankan server:

Bash
npm start
(atau node index.js)

Buka dokumentasi API di http://localhost:3000/api-docs. JSON OpenAPI tersedia di http://localhost:3000/openapi.json.
```

```
Pengujian melalui Swagger UI
Buka POST /api/auth/register, klik Try it out, isi data akun, kemudian Execute.

Buka POST /api/auth/login, isi email/password yang sama (atau akun Pemilik default owner@koskita.local), lalu salin nilai accessToken dari response.

Klik Authorize, masukkan token saja (tanpa awalan Bearer ), klik Authorize, lalu Close.

Uji endpoint modul Kamar, Penghuni, Pembayaran, Keluhan, Pengumuman, dan Dashboard sesuai hak akses (Pemilik / Penghuni).
```

```
Deployment Vercel
Commit dan push perubahan ke GitHub, lalu hubungkan/redeploy di project Vercel. Pastikan environment variables (POSTGRES_URL, JWT_SECRET, JWT_REFRESH_SECRET, JWT_EXPIRES, JWT_REFRESH_EXPIRES) sudah diisi di dashboard Vercel. Express app diekspor melalui module.exports = app.

Base URL API: https://0224-kos-kita-pws.vercel.app

Dokumentasi Swagger: https://0224-kos-kita-pws.vercel.app/api-docs

OpenAPI JSON: https://0224-kos-kita-pws.vercel.app/openapi.json

Aset Swagger UI versi 5.36.0 dimuat dari jsDelivr sehingga tidak memerlukan dependensi npm tambahan.
```

```
Smoke Test
Jalankan perintah berikut untuk memeriksa dokumentasi OpenAPI dan proteksi endpoint JWT:

Bash
npm test
```

```
Dokumen
ERD (Google Docs): https://docs.google.com/document/d/1CobWtm7-1lxImEfz1Rkw3SeS40wIz2cADby_Z6G4Yak/edit?usp=sharing

Use Case Diagram (Google Docs): https://docs.google.com/document/d/1CobWtm7-1lxImEfz1Rkw3SeS40wIz2cADby_Z6G4Yak/edit?usp=sharing

Frontend Mobile Repository: https://github.com/fadlan243/0224_KosKita.git
```
