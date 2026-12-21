KosKita REST API (Final Project PWS)Project backend Express.js dan Sequelize dengan PostgreSQL (Supabase) untuk manajemen kos (KosKita), lengkap dengan autentikasi JWT (Access & Refresh Token), Role-Based Access Control (Pemilik dan Penghuni), upload file (multer), serta dokumentasi Swagger/OpenAPI.Repository: 0224_KosKita_PWSDeployment Vercel: (isi link Vercel Anda setelah deploy)ERD (Google Docs): (isi link G-Docs ERD)Use Case Diagram (Google Docs): (isi link G-Docs Use Case)Struktur Direktori0224_KosKita_PWS/
├── config/
│   ├── config.js               # Konfigurasi Sequelize CLI
│   └── db.js                   # Koneksi PostgreSQL (Supabase)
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
├── .env.example
├── .gitignore
├── .sequelizerc
├── index.js                    # Entry point (export app untuk Vercel)
├── package.json
└── README.md
Progres Mingguan (15 – 21 Desember 2026)TanggalTarget / AktivitasStatus15 Des 2026Inisialisasi repository GitHub 0224_KosKita_PWS, setup package.json, .gitignore, dan .env.example.Selesai16 Des 2026Penyesuaian struktur direktori proyek mengikuti standar Example_Final_Project (config/, controller/, docs/, middleware/, models/, routes/, tests/).Selesai17 Des 2026Perancangan kerangka file config/, models/ (7 entitas KosKita), dan .sequelizerc.Selesai18 Des 2026Penyiapan kerangka middleware/ (auth, role, upload) dan controller/ untuk seluruh modul.Selesai19 Des 2026Penyiapan kerangka routes/api.js, index.js, dan dokumentasi docs/swagger.js + docs/openapi.json.Selesai20 Des 2026Penyiapan kerangka tests/swagger.test.js untuk smoke test dokumentasi dan proteksi JWT.Selesai21 Des 2026Finalisasi struktur direktori awal, update README.md progres mingguan, dan push ke GitHub.SelesaiMenjalankan di LokalClone repository dan buka folder 0224_KosKita_PWS di VS Code.Jalankan npm ci (atau npm install).Salin .env.example menjadi .env, lalu isi konfigurasi PostgreSQL (POSTGRES_URL) dan JWT (JWT_SECRET, JWT_REFRESH_SECRET, JWT_EXPIRES, JWT_REFRESH_EXPIRES).Jalankan npm start (atau node index.js).Buka http://localhost:3000/api-docs. JSON OpenAPI tersedia di http://localhost:3000/openapi.json.Pengujian melalui Swagger UIBuka POST /api/auth/register, klik Try it out, isi data akun, kemudian Execute.Buka POST /api/auth/login, isi email/password yang sama, lalu salin nilai accessToken dari response.Klik Authorize, masukkan token saja (tanpa awalan Bearer ), klik Authorize, lalu Close.Uji endpoint modul Kamar, Penghuni, Pembayaran, Keluhan, Pengumuman, dan Dashboard sesuai hak akses (Pemilik / Penghuni).Deployment VercelCommit dan push perubahan ke GitHub, lalu hubungkan/redeploy di project Vercel. Pastikan environment variables (POSTGRES_URL, JWT_SECRET, JWT_REFRESH_SECRET, JWT_EXPIRES, JWT_REFRESH_EXPIRES) sudah diisi di dashboard Vercel. Express app diekspor melalui module.exports = app. Akses https://DOMAIN-VERCEL-ANDA/api-docs dan /openapi.json. Aset Swagger UI versi 5.36.0 dimuat dari jsDelivr sehingga tidak memerlukan dependensi npm tambahan.Smoke TestJalankan perintah berikut untuk memeriksa dokumentasi OpenAPI dan proteksi endpoint JWT:npm test
