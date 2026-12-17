<div align="center">

# Andima: Web Gabungan Angkatan (HRMS · MID · CRM · CCR)

[![Next.js](https://img.shields.io/badge/Next.js-16.4-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19.2.8-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Prisma](https://img.shields.io/badge/Prisma-7.10.1-2D3748?logo=prisma&logoColor=white)](https://www.prisma.io)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Aiven-4169E1?logo=postgresql&logoColor=white)](https://aiven.io/postgresql)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.x-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Node.js](https://img.shields.io/badge/Node.js-20.x%20%7C%2022.x-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org)

</div>

---

## Daftar Isi

1. [Tentang Sistem](#1-tentang-sistem)
2. [Modul & Fitur Utama](#2-modul--fitur-utama)
3. [Arsitektur Singkat](#3-arsitektur-singkat)
4. [Tech Stack & Versi Software](#4-tech-stack--versi-software)
5. [Struktur Direktori](#5-struktur-direktori)
6. [Menjalankan di Komputer Lokal](#6-menjalankan-di-komputer-lokal)
7. [Environment Variables](#7-environment-variables)
8. [Database](#8-database)
9. [Login, Modul & Hak Akses](#9-login-modul--hak-akses) (termasuk [lupa password & ganti password profil MID](#94-lupa-password-scan-wajah--ganti-password-profil-mid))
10. [Script NPM & Pengujian](#10-script-npm--pengujian)
11. [Integrasi API MID](#11-integrasi-api-mid)
12. [CI GitHub Actions](#12-ci-github-actions)
13. [Deploy ke Vercel](#13-deploy-ke-vercel)
14. [Deploy ke Server Sendiri (Nginx + PM2)](#14-deploy-ke-server-sendiri-nginx--pm2)
15. [Alur Kerja Git Tim](#15-alur-kerja-git-tim)
16. [Troubleshooting](#16-troubleshooting)
17. [Referensi Dokumentasi Tambahan](#17-referensi-dokumentasi-tambahan)

---

## 1. Tentang Sistem

Repository ini menggabungkan empat sistem angkatan menjadi **satu aplikasi Next.js 16 (App Router)** dengan:

- **satu database PostgreSQL** bersama (saat ini di **Aiven**),
- **satu login** (tabel `b2_register` milik MID) dan satu cookie sesi,
- **satu landing page** (`/`) yang menampilkan kartu modul sesuai jabatan dan departemen akun,
- bahasa **EN/ID** di setiap modul.

| Kartu di landing page | Sistem | Asal kode | URL awal |
| --- | --- | --- | --- |
| **MID** | Management Information Dashboard | Andima-MID | `/mid/dashboard` |
| **Commercial** & **Customer Success** | CRM (Customer Relationship Management) | Andima-CRM | `/crm` (diarahkan ke beranda sesuai role CRM) |
| **Human Resources** | HRMS (Human Resource Management System) | Andima-HRMS | HR → `/face-biometric-attendance`, lainnya → `/employees` |
| **Finance** | CCR (Customer Credit Risk, Cost & Tax) | Andima-POS / Andima-CCR | Hanya manager FAT (`*-MGR`) dan Director of Finance (`DIR-FAT`). Semua masuk ke `/ccr/sales-overview` (Customer Credit Risk) |

Alur pengguna: **`/login` → landing page (`/`) → kartu modul yang boleh dibuka** (lihat [bagian 9](#9-login-modul--hak-akses)). Pengguna yang lupa password bisa memakai tautan **Forgot password?** di halaman login untuk reset lewat scan wajah (lihat [9.4](#94-lupa-password-scan-wajah--ganti-password-profil-mid)). SMKI sudah dipisah menjadi aplikasi sendiri, jadi akun departemen IT tidak punya modul di web ini dan login-nya ditolak.

---

## 2. Modul & Fitur Utama

### 2.1 HRMS (Human Resources)

| Fitur | Isi | Halaman utama |
| --- | --- | --- |
| **Manajemen Posisi & Kompetensi** | Departemen, posisi jabatan, requirement & sertifikasi posisi, definisi KPI beserta riwayatnya, Gap Analysis (opsi data dummy), laporan & ekspor (CSV/Excel/PDF + email terjadwal), log aktivitas | `/manajemen-posisi-dan-kompetensi/*` |
| **Recruitment** | Portal lowongan publik, form pendaftaran pelamar, kanban kandidat, Fit & Proper, buka/tutup lowongan, email kandidat, pembuatan Employee ID dari kode jabatan `d3_positions`, integrasi MID | `/jobs`, `/registration-form`, `/kanban`, `/fit-proper`, `/job-openings` |
| **Manajemen Karyawan** | Direktori & profil pegawai, registrasi & presensi biometrik wajah, riwayat & koreksi presensi, presensi & produktivitas, feedback & reward, laporan & tiket karyawan, logout otomatis saat idle | `/employees`, `/biometric-enrollment`, `/face-biometric-attendance`, `/attendance`, `/attendance-productivity`, `/feedback-reward`, `/employee-report-ticket` |
| **Performance & Training** | People Dashboard, Performance Review & scorecard, KPI bulanan & Daily KPI, Competency Gap, Development Requirement, Training Tracking (termasuk bulk), profil | `/dashboard`, `/performance`, `/kpi`, `/daily-kpi`, `/competency`, `/development`, `/training`, `/profile` |

Satu lonceng notifikasi di navbar HRMS menggabungkan notifikasi tiket karyawan, Feedback & Reward, dan pengingat Performance & Training ([`components/notifications/`](components/notifications)).

### 2.2 MID (Management Information Dashboard)

| Halaman | Isi |
| --- | --- |
| `/mid/dashboard` | Ringkasan lintas departemen: metrik penjualan (revenue, cost, profit, outstanding), rata-rata KPI, tabel isu |
| `/mid/dashboard/sales-performance` | Tren Sales & Cost Performance dan tabel outstanding payment |
| `/mid/dashboard/issue-board` | Papan isu lintas modul dengan grafik prioritas, aging, departemen, dan jatuh tempo |
| `/mid/dashboard/profile` | Profil pengguna MID (nama, departemen, posisi, email, nomor telepon), dibuka dari nama/avatar di header MID |
| `/mid/dashboard/profile/update-password` | Ganti password dari profil MID (lihat [9.4](#94-lupa-password-scan-wajah--ganti-password-profil-mid)) |

Data dibaca lewat `/api/mid/*` dengan cookie sesi. Terjemahan teks dinamis memakai **Azure Translator** (opsional, `/api/mid/translate`). Aktivitas pengguna dicatat ke tabel `b1_activity` lewat `/api/activity`, dan login harian dicatat ke `b3_log_login` (keduanya dibaca SMKI).

### 2.3 CRM (Commercial & Customer Success)

Tiga role CRM: **Manager of Customer Success**, **Sales Executive**, dan **Field Agent** ([`modules/crm/lib/auth/route-access.ts`](modules/crm/lib/auth/route-access.ts)).

| Halaman | Role |
| --- | --- |
| `/crm/manager-customer-success` | Dashboard manajer (semua tim) |
| `/crm/sales-executive` | Dashboard Sales Executive |
| `/crm/field-agent` | Aplikasi Field Agent (tugas lapangan, foto kamera, unggah bukti) |
| `/crm/company-list`, `/crm/meeting-schedule`, `/crm/record-conversation`, `/crm/task-of-field-agent`, `/crm/field-agent-management`, `/crm/field-agent-access` | Manajer & Sales Executive |
| `/crm/need-backup` | Manajer (tiket permintaan backup) |

API CRM ada di `/api/crm/*` (customer, meeting, record conversation, tugas Field Agent, dashboard, ekspor).

### 2.4 CCR (Finance)

| Bagian | Halaman | Isi |
| --- | --- | --- |
| **Customer Credit Risk** | `/ccr/sales-overview` | Kartu metrik makro & pajak, grafik tren, Customer Cost Breakdown, ekspor PDF/Excel/CSV |
| | `/ccr/uploaded-documents` | Unggah & validasi *Company Sales Report* / *Outstanding Report* (`.xlsx`, `.xls`, `.pdf`) |
| | `/ccr/customer-analytics` | Analitik per pelanggan, faktur, tren & catatan pembayaran |
| | `/ccr/overdue-alert` | Pemantauan faktur jatuh tempo, log tindak lanjut, eskalasi ke MID |
| | `/ccr/tax-tracing` | Tax Component Tracing |

Halaman sisa Cost & Tax dari CCR lama (`/ccr/dashboard`, `/ccr/data-upload`, `/ccr/evidence`, `/ccr/validation`, `/ccr/export-report`) tidak dipakai di web gabungan. Filenya masih ada, tetapi [`next.config.ts`](next.config.ts) mengalihkan setiap akses ke `/ccr/sales-overview` di server, jadi halaman itu tidak pernah tampil. API `/api/ccr/v1/cost-tax/*` tetap dipakai oleh Tax Component Tracing.

**Lonceng notifikasi.** Lonceng di navbar Customer Credit Risk menampilkan tiga jenis notifikasi yang dihitung langsung dari data CCR setiap kali diminta, tanpa tabel baru:

| Notifikasi | Sumber data | Kapan muncul |
| --- | --- | --- |
| Faktur terlambat | Faktur outstanding (Overdue Alert) | Saat faktur mulai terlambat, lalu sekali lagi ketika melewati 30 hari dan 60 hari |
| Janji bayar | Log tindak lanjut terbaru per faktur yang punya tanggal janji bayar | Hari jatuh tempo janji, lalu "terlewat" bila faktur belum lunas setelah tanggal itu |
| Pembayaran tercatat | `c1_payment_transaction` | Selama 7 hari setelah pembayaran dicatat |

Daftar diambil dari `GET /api/ccr/v1/notifications` (paling banyak 20 item, terbaru di atas), dimuat ulang tiap 5 menit dan saat tab kembali aktif. Status "sudah dibaca" disimpan di `localStorage` browser per akun, jadi tidak ikut pindah ke browser atau perangkat lain. Semua halaman CCR memakai satu sidebar dan satu header CCR yang sama, jadi lonceng ini tampil di setiap halaman CCR.

API CCR ada di `/api/ccr/*`. File unggahan CCR disimpan di object storage S3-compatible (RustFS atau S3 lain, lihat [bagian 7](#7-environment-variables)).

---

## 3. Arsitektur Singkat

```text
Browser
  │
  ▼
proxy.ts  (Next.js 16 "proxy", pengganti middleware) → utils/supabase/middleware.ts
  │  • cek sesi login, halaman/API modul wajib login
  │  • hitung modul akun (lib/landing-modules.ts) → tolak HRMS/CRM/CCR bila bukan modulnya
  │  • HRMS: logout otomatis (idle) + tolak halaman/API khusus HR & Manager (lib/access-rules.ts)
  │  • HRMS Manajemen Posisi: rate limit, CSRF, CSP ber-nonce (utils/d1Security.ts)
  │  • CRM: header x-pathname
  ▼
Next.js App Router
  ├── Halaman: HRMS (app/…, app/(d4)), /mid, /crm, /ccr
  ├── API modul: /api/d1, /api/squad-d2, /api/d4 (HRMS), /api/mid, /api/crm, /api/ccr,
  │              /api/activity, /api/login-log, /api/modules/me, /api/v1/integrations/mid/metrics
  └── /api/db/*  ── lapisan database bersama (lib/db/)
        • meniru API Supabase: PostgREST (/rest/v1), Auth/GoTrue (/auth/v1), Storage (/storage/v1)
        • aturan baris HRMS ditegakkan di sini (lib/db/postgrest.ts, ported-functions.ts, d4-rules.ts)
  │
  ▼
PostgreSQL (Aiven)  ◀── juga dipakai langsung oleh Prisma (lib/db/prisma.ts, modules/ccr/lib/prisma.ts) dan SQL Recruitment
```

Hal penting yang perlu dipahami:

- **Kode lama memakai `supabase-js`, tetapi tidak ada Supabase.** Semua panggilan `supabase-js` diarahkan ke alamat buatan `http://db.local/api/db` dan dilayani aplikasi ini sendiri di `/api/db` ([`lib/db/handler.ts`](lib/db/handler.ts)). Di server, `fetch` ke alamat itu dicegat tanpa lewat jaringan ([`instrumentation.ts`](instrumentation.ts), [`lib/db/server-fetch.ts`](lib/db/server-fetch.ts)).
- **Satu koneksi database** untuk semua modul: pool `pg` di [`lib/db/pool.ts`](lib/db/pool.ts). Prisma HRMS ([`lib/db/prisma.ts`](lib/db/prisma.ts)), Prisma CCR, dan SQL mentah Recruitment memakai pengaturan SSL yang sama.
- **Satu login untuk semua modul.** Login memakai tabel bersama `b2_register`. Token berupa JWT yang ditandatangani `AUTH_SECRET`, disimpan di cookie `sb-neon-auth-token` ([`lib/db/auth.ts`](lib/db/auth.ts)). Password lama berupa teks biasa, akun baru di-hash bcrypt (`pgcrypto`). CRM, CCR, dan MID membaca user dari sesi ini ([`lib/module-access.ts`](lib/module-access.ts)), bukan dari login asli masing-masing.
- **Logout otomatis (idle)** berlaku di halaman HRMS: sesi berakhir setelah 30 menit tanpa aktivitas (tabel `private.d3_idle_logout_policy`). Akun HRMS yang pegawainya belum punya **lokasi kerja** tidak bisa masuk (pesan *Work location is not configured*). Logout dari modul lain kembali ke landing page.
- **Bahasa EN/ID** HRMS disimpan di cookie `andima-hrms-language` (default English, [`lib/language.ts`](lib/language.ts)). MID, CRM, dan CCR memakai provider bahasa masing-masing.
- **Akses tabel lewat `/api/db`** juga dibatasi per modul: tabel `d1_`–`d4_` hanya untuk akun HRMS, tabel `a1_`–`a3_` hanya untuk akun CRM ([`lib/access-rules.ts`](lib/access-rules.ts)).

---

## 4. Tech Stack & Versi Software

### 4.1 Kebutuhan Software

| Software | Versi | Keterangan |
| --- | --- | --- |
| **Node.js** | **20.x atau 22.x** (CI memakai 20 dan 22) | Runtime Next.js |
| **npm** | ≥ 10 | Memakai `package-lock.json` (`npm ci`) |
| **PostgreSQL** | **17/18** (Aiven 18.7, minimal 16) | Database tunggal semua modul |
| **`psql` / `pg_dump`** | ≥ 16 | Menjalankan file SQL dari terminal |
| **Object storage S3-compatible** | opsional | File pelamar Recruitment dan dokumen CCR. Tanpa S3, upload HRMS disimpan di disk (`STORAGE_DIR`) |
| **Docker** | opsional | Hanya untuk tes pgTAP HRMS (`npm run test:rls:d3`, `test:session-idle`) |

### 4.2 Dependencies Utama (`package.json`)

| Kategori | Paket | Versi | Fungsi |
| --- | --- | --- | --- |
| Framework | `next` | `^16.4.6` | App Router, Route Handlers, Turbopack |
| Core UI | `react` / `react-dom` | `19.2.8` | Antarmuka |
| Bahasa | `typescript` | `^5` | Type checking (`tsc --noEmit`) |
| Styling | `tailwindcss` / `@tailwindcss/postcss` | `^4` | Utility-first CSS |
| Database & ORM | `prisma`, `@prisma/client`, `@prisma/adapter-pg`, `pg` | `7.10.1` / `^8.23.1` | 2 skema Prisma + pool `pg` bersama |
| Klien DB lama | `@supabase/supabase-js`, `@supabase/ssr` | `^2.117.2` / `^0.12.7` | Diarahkan ke `/api/db`, bukan Supabase |
| Auth | `jose`, `bcryptjs` | `^6.3.1` / `^3.0.3` | JWT sesi & hashing password |
| Biometrik | `@vladmandic/human` | `3.3.6` | Pengenalan wajah untuk presensi HRMS (browser, WebGL) |
| Grafik & ikon | `recharts`, `lucide-react` | `^3.11.3` / `^1.47.0` | Grafik MID/CRM/CCR, ikon |
| Ekspor & parsing | `jspdf`, `jspdf-autotable`, `exceljs`, `xlsx`, `papaparse`, `pdfjs-dist` | lihat `package.json` | Laporan PDF/Excel/CSV, parsing dokumen CCR |
| Storage | `@aws-sdk/client-s3`, `s3-presigned-post`, `s3-request-presigner`, `files-sdk` | `^3.1181.0`, `^3.2.2` | Upload Recruitment & CCR |
| Email | `nodemailer` | `^10.1.0` | Laporan Manajemen Posisi & email kandidat Recruitment |
| Validasi & UI | `zod`, `sweetalert2`, `ua-parser-js` | lihat `package.json` | Validasi input, dialog, info perangkat log login |
| Linting | `eslint`, `eslint-config-next` | `^9` / `^16.4.6` | Aturan kualitas kode |

> **Catatan disk:** jangan menaruh proyek di partisi NTFS/exFAT yang dipasang di Linux. `node_modules` dan cache `.next` berisi ribuan file kecil yang mudah rusak di sana (lihat [Troubleshooting](#16-troubleshooting)).

---

## 5. Struktur Direktori

```text
ANDIMA-GABUNGAN/
├── app/                                   # Halaman & API (App Router)
│   ├── page.tsx                           #   landing page: kartu modul sesuai akun
│   ├── login/, register/                  #   login & registrasi akun (b2_register)
│   ├── forgot-password/                   #   lupa password: input email → scan wajah → password baru
│   ├── manajemen-posisi-dan-kompetensi/   #   HRMS: Manajemen Posisi & Kompetensi
│   ├── squad-d2/src/                      #   HRMS: Recruitment, URL pendek lewat rewrite di next.config.ts
│   ├── employees/, attendance/, feedback-reward/, employee-report-ticket/, …   # HRMS: Manajemen Karyawan
│   ├── (d4)/                              #   HRMS: Performance & Training (/dashboard, /performance, /kpi, …)
│   ├── mid/dashboard/                     #   halaman MID
│   ├── crm/                               #   halaman CRM
│   ├── ccr/                               #   halaman CCR
│   └── api/
│       ├── d1/, squad-d2/, d4/            #   API HRMS
│       ├── mid/, crm/, ccr/               #   API MID, CRM, CCR
│       ├── db/[...path]/                  #   lapisan database bersama (/api/db)
│       ├── activity/, login-log/          #   log aktivitas & log login (dibaca SMKI)
│       ├── password-reset/                #   API lupa password (scan wajah), tanpa login
│       ├── modules/me/                    #   modul yang boleh dibuka akun aktif
│       └── v1/integrations/mid/metrics/   #   endpoint integrasi MID (API key)
├── components/                            # Komponen HRMS bersama: Sidebar, AppShell, navbar, notifikasi, landing, UI
├── modules/
│   ├── d4/                                #   domain, server, dan UI HRMS Performance & Training
│   ├── mid/                               #   komponen, i18n (Azure Translator), query MID
│   ├── crm/                               #   komponen, layanan, role & i18n CRM
│   └── ccr/                               #   komponen, lib, dan Prisma CCR (prisma/schema.prisma)
├── lib/
│   ├── db/                                #   pool, Prisma, auth, PostgREST, storage, aturan baris HRMS
│   ├── access-rules.ts                    #   aturan halaman/API/tabel per role & modul
│   ├── landing-modules.ts                 #   modul yang boleh dibuka per jabatan/departemen
│   ├── module-access.ts                   #   user login + cek akses modul untuk API MID/CRM/CCR
│   ├── login-log.ts, idle-activity.ts, language.ts, d2-roles.ts, …
│   └── generated/prisma/                  #   hasil prisma generate (jangan diedit)
├── utils/                                 # Helper HRMS (keamanan & laporan, klien supabase → /api/db, Feedback & Reward)
├── database/
│   ├── schema/                            #   SQL untuk database baru (bagian 8.3)
│   └── aiven/                             #   SQL pelengkap & pembatalan untuk Aiven (bagian 8.2)
├── prisma/schema.prisma                   # Skema HRMS + tabel bersama: 68 model + 3 enum
├── scripts/                               # generator aturan baris HRMS, seeder, tes HRMS
├── supabase/                              # riwayat migrasi Supabase lama & tes pgTAP (referensi)
├── docs/d4/                               # dokumentasi HRMS Performance & Training (alur, API, test plan, runbook)
├── proxy.ts                               # proxy Next.js 16: sesi, modul, role, keamanan
├── instrumentation.ts                     # mencegat fetch ke /api/db di server + penjadwal email laporan HRMS
├── next.config.ts                         # security header, rewrite URL Recruitment, alias Turbopack
├── prisma.config.ts                       # membaca DATABASE_URL dari env atau .env.local
├── .github/workflows/                     # CI
├── .env.example                           # template env
├── peraturan.txt                          # aturan penamaan branch tim
└── vercel.json                            # region Vercel (sin1)
```

---

## 6. Menjalankan di Komputer Lokal

```bash
git clone https://github.com/PISD-X-ANDIMA/Andima-HRMS.git andima-gabungan
cd andima-gabungan
npm ci                      # otomatis menjalankan "npm run generate:prisma" (postinstall, 2 skema Prisma)
cp .env.example .env.local  # lalu isi nilainya, lihat bagian 7
npm run dev                 # http://localhost:3000
```

Untuk database Aiven, simpan juga sertifikat CA dari console Aiven sebagai `ca.pem` di folder proyek (lihat [8.1](#81-menghubungkan-ke-aiven)). File `.env.local` dan `*.pem` sudah diabaikan git.

Mode production di lokal:

```bash
npm run build
npm run start               # http://localhost:3000 (ubah port: npm run start -- -p 3124)
```

> **Tips:** untuk menguji dua akun sekaligus, buka satu di `http://localhost:3000` dan satu lagi di `http://127.0.0.1:3000`. Cookie sesinya terpisah, dan `127.0.0.1` sudah diizinkan di `allowedDevOrigins`.

---

## 7. Environment Variables

Template ada di [`.env.example`](.env.example). Lokal → `.env.local`, Vercel → *Settings → Environment Variables*.

### 7.1 Wajib

| Variabel | Contoh | Keterangan |
| --- | --- | --- |
| `DATABASE_URL` | `postgres://avnadmin:PASSWORD@pg-xxxx.aivencloud.com:PORT/defaultdb?sslmode=require` | Koneksi PostgreSQL. Lokal tanpa SSL: tambahkan `?sslmode=disable`. |
| `DATABASE_CA_CERT_PATH` | `ca.pem` | **Lokal/server:** path ke sertifikat CA Aiven (relatif ke folder proyek). |
| `DATABASE_CA_CERT` | isi lengkap `ca.pem` | **Vercel:** isi sertifikatnya (dari `-----BEGIN CERTIFICATE-----` s/d `-----END CERTIFICATE-----`). Pakai salah satu: `…_PATH` atau ini. |
| `AUTH_SECRET` | 48 byte acak | Kunci tanda tangan token login. Buat: `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` |
| `NEXT_PUBLIC_SUPABASE_URL` | `http://db.local/api/db` | Alamat buatan untuk `supabase-js`. **Jangan** diisi URL Supabase. (Nilai lama `http://neon.local/api/neon` masih dikenali.) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `neon-public` | Kunci publik lapisan `/api/db` (bukan rahasia). |
| `SUPABASE_SERVICE_ROLE_KEY` | string acak rahasia | Kunci server untuk API Manajemen Posisi & Recruitment. Jangan diberi awalan `NEXT_PUBLIC_`. |

### 7.2 Sesuai Fitur

| Variabel | Sistem | Dipakai untuk |
| --- | --- | --- |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | HRMS | Email laporan Manajemen Posisi dan email kandidat Recruitment (`nodemailer`). |
| `NEXT_PUBLIC_APP_URL` | HRMS | URL aplikasi untuk tautan di email kandidat (default `http://localhost:3000`). |
| `AWS_ENDPOINT_URL_S3`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION` | HRMS, CCR | Penyimpanan CV & sertifikat pelamar Recruitment. Juga dipakai CCR bila `RUSTFS_*` kosong. |
| `STORAGE_BUCKET` (default `d2-applicant-resumes`), `STORAGE_BUCKET_CERTIFICATES` (default `d2-certificates`) | HRMS | Nama bucket Recruitment. |
| `RUSTFS_ENDPOINT`, `RUSTFS_ACCESS_KEY`, `RUSTFS_SECRET_KEY`, `RUSTFS_BUCKET`, `RUSTFS_REGION` | CCR | Object storage dokumen CCR (RustFS/S3). `RUSTFS_ACCESS_KEY_ID` / `RUSTFS_SECRET_ACCESS_KEY` juga dibaca. |
| `STORAGE_DIR` (default `.neon-storage`) | HRMS, CRM | Folder lokal untuk file yang diunggah lewat `/api/db/storage` (lampiran tiket, sampel wajah, dokumen CRM). Harus bisa ditulis proses Node. |
| `PUBLIC_BUCKETS` | semua | Daftar bucket yang boleh dibaca tanpa login (dipisah koma). |
| `NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET` | CRM | Bucket dokumen record conversation (default `a2-record-documents`). |
| `DB_POOL_MAX` | semua | Jumlah maksimal koneksi database per server. Default **3 di Vercel**, 10 di server biasa. Turunkan bila slot koneksi Aiven sering penuh. |
| `MID_INTEGRATION_API_KEY` | HRMS → MID | API key endpoint `/api/v1/integrations/mid/metrics` (juga menerima `MID_API_KEY` / `INTEGRATION_API_KEY`). |
| `CCR_API_BASE_URL` | MID | Opsional. Bila diisi, metrik penjualan dashboard MID diambil dari CCR eksternal. Bila kosong, dihitung langsung dari tabel CCR. |
| `AZURE_TRANSLATOR_KEY`, `AZURE_TRANSLATOR_REGION` | MID | Terjemahan otomatis teks dinamis MID. Tanpa ini, teks tampil apa adanya. |
| `AZURE_TRANSLATOR_RESOURCE_ID`, `AZURE_MONITOR_TENANT_ID`, `AZURE_MONITOR_CLIENT_ID`, `AZURE_MONITOR_CLIENT_SECRET` | MID | Opsional, untuk membaca kuota pemakaian Azure Translator (`/api/mid/translate/usage`). |
| `NEXT_PUBLIC_D4_DATA_MODE=fixture`, `NEXT_PUBLIC_D4_FIXTURE_ROLE`, `…_ROWS`, `…_ALERTS` | HRMS | **Hanya** untuk pratinjau Performance & Training dengan data contoh di `next dev`. Jangan diisi di production. |
| `NEXT_PUBLIC_NEON_SALES_PREVIEW=1` | MID | **Hanya** `next dev`: pratinjau halaman Sales Performance MID. |

Nama env lama `NEON_STORAGE_DIR`, `NEON_STORAGE_BUCKET`, `NEON_STORAGE_BUCKET_CERTIFICATES`, `NEON_PUBLIC_BUCKETS`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, dan `SUPABASE_STORAGE_BUCKET` masih dibaca sebagai cadangan, tetapi sebaiknya diganti ke nama baru. `JWT_SECRET` milik CCR asli **tidak** dipakai lagi karena CCR memakai login gabungan.

---

## 8. Database

Semua sistem memakai **satu database PostgreSQL bersama**: tabel berawalan `d1_`–`d4_` (HRMS), `a1_`–`a3_` (CRM), `c1_`/`c2_` (CCR), `b1_`–`b3_` (MID/SMKI, termasuk `b2_register`), plus tabel referensi bersama seperti `d3_positions`, `d3_departments`, dan `position_requirements`. Setiap tabel dimiliki tim sistemnya masing-masing. **Tabel bersama (`b2_register` dll.) jangan diubah tanpa izin pemiliknya (MID)**.

### 8.1 Menghubungkan ke Aiven

1. Di console Aiven, buka service PostgreSQL → **Overview**.
2. Salin **Service URI** ke `DATABASE_URL` (diakhiri `?sslmode=require`).
3. Unduh **CA certificate**, simpan sebagai `ca.pem` di folder proyek, isi `DATABASE_CA_CERT_PATH=ca.pem`.
4. **Allowed IP addresses**: izinkan IP server/laptop. Untuk Vercel, biarkan `0.0.0.0/0` (koneksi tetap wajib SSL + password).

[`lib/db/pool.ts`](lib/db/pool.ts) membuang `sslmode` dari URL dan mengatur SSL dari kode: sertifikat dan nama host **selalu diverifikasi** (setara `verify-full`), memakai CA dari `DATABASE_CA_CERT` / `DATABASE_CA_CERT_PATH`, atau CA bawaan Node bila keduanya kosong (cukup untuk Neon). `?sslmode=disable` mematikan SSL untuk PostgreSQL lokal.

Uji koneksi:

```bash
PGSSLMODE=verify-full PGSSLROOTCERT=ca.pem psql "SERVICE_URI_AIVEN" -c "select current_database(), version();"
```

### 8.2 Melengkapi database Aiven yang sudah ada (`database/aiven/`)

Database Aiven tim sudah berisi tabel HRMS, tetapi tanpa fungsi, trigger, default, dan constraint. File di [`database/aiven/`](database/aiven) melengkapinya (dibuat dari database lokal yang benar). **Status 15 Des 2026: 01, 02, 03, dan 05 sudah dijalankan di Aiven.**

| File | Isi | Wajib? |
| --- | --- | --- |
| `01_struktur_d1_d4.sql` | ekstensi `pgcrypto`/`uuid-ossp` + fungsi `crypt` (login), schema `private` & `auth` (fungsi saja), 81 fungsi HRMS, tabel/view HRMS yang kurang, 3 kolom baru | ✅ |
| `02_lengkapi_tabel_lama.sql` | default, NOT NULL, identity, unique, check & foreign key (`NOT VALID`), index untuk tabel HRMS yang sudah ada | ✅ |
| `03_data_tabel_baru.sql` | data `d2_job_openings` & pengaturan idle *(diabaikan git)* | ✅ |
| `04_data_sinkron_opsional.sql` | menambah baris data lama dari lokal yang belum ada di Aiven *(diabaikan git, berisi data pegawai)* | opsional |
| `05_trigger_tabel_d.sql` | 31 trigger tabel HRMS (audit, riwayat tiket, notifikasi, validasi presensi) | ✅ |
| `06_trigger_b2_register.sql` | 3 trigger pada `b2_register` (sinkron akun baru → data pegawai HRMS) | **butuh izin MID** |
| `07_view_sertifikat_d3.sql` | view `view_employee_certifications` yang dibaca Manajemen Posisi (Gap Analysis & cek sertifikasi posisi). Jalankan bila muncul pesan *Sertifikat karyawan dari D3 tidak dapat dibaca*. | bila perlu |
| `00_BATALKAN_01_02_03_05.sql` | membatalkan 01, 02, 03, 05 (kembali ke kondisi awal Aiven) | darurat |

Jalankan berurutan dari terminal (setiap file satu transaksi, gagal = dibatalkan):

```bash
PGSSLMODE=verify-full PGSSLROOTCERT=ca.pem psql "SERVICE_URI_AIVEN" -v ON_ERROR_STOP=1 -f database/aiven/01_struktur_d1_d4.sql
```

**SQL editor Aiven** membatasi 10 query per eksekusi. Pakai versi di [`database/aiven/editor-aiven/`](database/aiven/editor-aiven): setiap file hanya satu perintah (isi dikodekan base64), tinggal salin seluruh isi file lalu **Run**. File 04 dipecah menjadi 8 bagian.

### 8.3 Database baru dari nol (`database/schema/`)

Untuk PostgreSQL kosong (lokal/staging), jalankan berurutan:

```bash
for f in 01_tabel 03_relasi_index 04_fungsi_trigger_view 05_b2_register 08_d3_feedback_audit \
         09_d3_sync_concurrency 10_d3_attendance_and_ticket_guards 11_d2_job_openings \
         12_d4_tables 13_d4_rules_views; do
  psql -X "$DATABASE_URL" -v ON_ERROR_STOP=1 -f "database/schema/$f.sql"
done
```

- `06_relasi_ke_b2_register.sql` dan `07_trigger_di_b2_register.sql` **opsional** (menyentuh `b2_register` milik MID). Tanpa keduanya aplikasi tetap jalan karena relasi ditangani di [`lib/db/schema.ts`](lib/db/schema.ts).
- **Jangan jalankan `90_ditunda_auth.sql`.** File itu butuh `auth.uid()`/`auth.users` Supabase. Isinya dipakai sebagai sumber generator aturan baris HRMS (lihat 8.5).
- `supabase/migrations*` adalah **riwayat** migrasi Supabase lama. Skrip awalnya butuh `auth.users`, jadi tidak untuk PostgreSQL biasa.
- `12_d4_tables.sql` dan `13_d4_rules_views.sql` (Performance & Training) butuh tabel bersama `b2_register`, `d1_job_positions`, `d1_kpi_definitions`, `d3_positions`, `d3_d1_position_mappings`. Detail: [`docs/d4/README.md`](docs/d4/README.md) dan [`docs/d4/MIGRATION-RUNBOOK-D4.md`](docs/d4/MIGRATION-RUNBOOK-D4.md).
- Folder ini hanya berisi skema HRMS. Tabel MID, CRM, dan CCR (`a*_`, `b*_`, `c*_`) dibuat oleh repository asli masing-masing sistem dan sudah ada di database Aiven tim.

### 8.4 Prisma

Ada **dua skema Prisma** yang di-generate sekaligus oleh `npm run generate:prisma`:

| Skema | Output | Isi |
| --- | --- | --- |
| [`prisma/schema.prisma`](prisma/schema.prisma) | `lib/generated/prisma` | Tabel HRMS, `b2_register`, tabel CRM (`a1_`–`a3_`, `job_verifications`, `job_history`), 68 model + 3 enum |
| [`modules/ccr/prisma/schema.prisma`](modules/ccr/prisma/schema.prisma) | `modules/ccr/generated/prisma` | Tabel CCR (`c1_`, `c2_`), MID (`b1_`, `b3_`), dan referensi bersama yang dipakai CCR, 84 model |

```bash
npm run generate:prisma     # setelah salah satu schema.prisma berubah (otomatis saat npm ci)
npx prisma validate
npx prisma studio           # melihat isi tabel (skema HRMS)
```

`prisma.config.ts` membaca `DATABASE_URL` dari environment atau `.env.local`. Di aplikasi, Prisma Client memakai pool `pg` bersama, jadi otomatis ikut pengaturan SSL Aiven. **Jangan** menjalankan `prisma db push` ke database tim: skema Prisma di sini hanya cermin tabel yang sudah ada.

### 8.5 Aturan baris HRMS (`generate:d3-rules`)

Aturan akses baris Manajemen Karyawan (HR semua, Manager diri + bawahan, Employee diri sendiri) aslinya berupa RLS Supabase. Generator [`scripts/generate-d3-rules.mjs`](scripts/generate-d3-rules.mjs) mengubah `database/schema/90_ditunda_auth.sql` menjadi [`lib/db/ported-functions.ts`](lib/db/ported-functions.ts) (fungsi sementara `pg_temp` + aturan per tabel yang ditegakkan `/api/db`). Jalankan ulang bila aturan ini berubah:

```bash
npm run generate:d3-rules
```

Aturan baris Performance & Training ada di [`lib/db/d4-rules.ts`](lib/db/d4-rules.ts) (ditulis tangan).

### 8.6 Data dummy (seeder)

| Script | Isi | Hapus |
| --- | --- | --- |
| [`scripts/seed-d1-dummy.sql`](scripts/seed-d1-dummy.sql) | 10 pegawai dummy (`DUMMY-001`…`010`) × KPI aktif posisinya × 3 bulan terakhir, di tabel khusus `d1_kpi_scores_dummy`. Tampil hanya saat tombol **Show dummy data** di Gap Analysis dinyalakan. Aman dijalankan ulang. | [`scripts/unseed-d1-dummy.sql`](scripts/unseed-d1-dummy.sql) |
| [`scripts/seed-d3-profile-demo.sql`](scripts/seed-d3-profile-demo.sql) | Data demo profil pegawai (sertifikat, presensi, reward) untuk `HCC-HR-MGR-003`. | Tidak ada |

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f scripts/seed-d1-dummy.sql
```

Versi satu-perintah untuk SQL editor Aiven: `database/aiven/editor-aiven/seed-d1-dummy.sql` dan `unseed-d1-dummy.sql`.

---

## 9. Login, Modul & Hak Akses

### 9.1 Modul per akun (landing page)

Modul yang boleh dibuka dihitung dari **kode jabatan** (`d3_positions.code`) dan **kode departemen** (`d3_departments.code`) akun di `b2_register` ([`lib/landing-modules.ts`](lib/landing-modules.ts)). Kartu yang tidak boleh dibuka tidak ditampilkan, dan aturan yang sama ditegakkan lagi di proxy, layout, dan API tiap modul.

| Akun | Modul |
| --- | --- |
| Director of Finance (`DIR-FAT`) | MID, Commercial, Customer Success, Finance |
| Direktur lain (`DIR-*`) | MID, Commercial, Customer Success |
| Departemen IT | Tidak ada (login ditolak, SMKI aplikasi terpisah) |
| Sales Executive (`COM-SLS`), Manager of Customer Success (`COM-CS-MGR`) | Commercial, Customer Success |
| Field Agent (`COM-FA`) | Commercial |
| Departemen HCC (Human Capital & Culture) | Human Resources (HRMS) |
| Manager departemen FAT (kode jabatan berakhiran `-MGR`) | Finance (CCR) |
| Staf departemen FAT (bukan `-MGR`) | Tidak ada (kartu Finance tidak tampil dan login ditolak) |
| Departemen COM lainnya | Commercial, Customer Success |

Membuka modul yang bukan haknya diarahkan ke `/?akses=modul`, sedangkan API-nya menjawab `403`.

### 9.2 Hak akses di dalam HRMS

Role dasar HRMS diambil dari **`b2_register.app_role`** (`HR`, `MANAGER`, `EMPLOYEE`). Aturan pusat: [`lib/access-rules.ts`](lib/access-rules.ts), ditegakkan di proxy (halaman & API) dan sidebar.

| Fitur | Siapa yang bisa membuka | Aturan di dalam fitur |
| --- | --- | --- |
| **Manajemen Posisi & Kompetensi** | HR & Manager | Manager: tambah, ubah, hapus (soft delete), pulihkan. HR: tambah & ubah. Lainnya baca saja ([`utils/d1AccessRules.ts`](utils/d1AccessRules.ts)). |
| **Recruitment** | HR & Manager (portal `/jobs` & `/registration-form` publik) | **HR Manager** (jabatan `HCC-HR-MGR`) satu-satunya yang memutuskan Lolos/Tolak Fit & Proper. Staf HR/Manager lain = HR Recruiter ([`lib/d2-roles.ts`](lib/d2-roles.ts)). |
| **Manajemen Karyawan** | Semua pegawai HCC, kecuali **Presensi & Produktivitas** (hanya HR & Manager) | Isi dibatasi per baris: HR melihat semua, Manager diri + bawahan, Employee hanya dirinya. |
| **Performance & Training** | Semua pegawai HCC | Role dari **jabatan**: `DIR-*` = Management (baca saja, tanpa Daily KPI), HR Manager & staf HR (`HCC-*`) = HR, `*-MGR` lainnya = Manager, dan sisanya Employee (hanya data sendiri). **Hanya HR yang dapat memfinalisasi Daily KPI.** |

### 9.3 Hak akses di dalam MID, CRM, dan CCR

| Sistem | Aturan |
| --- | --- |
| **MID** | Semua halaman untuk akun bermodul MID (Direktur). |
| **CRM** | Role CRM dari jabatan: Direktur & Manager of Customer Success → `manager_customer_success` (melihat semua tim), Sales Executive → `sales_executive`, Field Agent → `field_agent`. Daftar resmi di [`modules/crm/lib/auth/crm-role-map.ts`](modules/crm/lib/auth/crm-role-map.ts) menang bila data HR berbeda. Halaman yang tidak terdaftar di `route-access.ts` ditolak. |
| **CCR** | Hanya manager FAT (`*-MGR`) dan Director of Finance (`DIR-FAT`) yang bisa membuka CCR. Keduanya dianggap `MANAGEMENT` di dalam CCR ([`lib/landing-modules.ts`](lib/landing-modules.ts) `isCcrManagerPosition`, dipakai di landing page, layout `/ccr`, proxy `/api/ccr/*`, dan [`modules/ccr/lib/server/authorization.ts`](modules/ccr/lib/server/authorization.ts)). Staf FAT dan direktur lain ditolak. Halaman sisa Cost & Tax dialihkan ke Sales Overview ([`next.config.ts`](next.config.ts)). |

Contoh mengubah role HRMS (tabel bersama MID, konfirmasi dulu ke pemiliknya):

```sql
UPDATE public.b2_register SET app_role = 'HR' WHERE lower(email) = 'nama@andima.co.id';
```

Setelah itu logout lalu login lagi.

### 9.4 Lupa password (scan wajah) & ganti password profil MID

Ada tiga cara mengganti password, dan ketiganya memperbarui kolom `password` di **`b2_register` (Aiven)** dengan hash bcrypt (`crypt(..., gen_salt('bf'))`). Tidak ada yang dikirim ke Supabase.

| Cara | Halaman | Siapa | Syarat password baru |
| --- | --- | --- | --- |
| **Lupa password (scan wajah)** | `/forgot-password` (tautan *Forgot password?* di `/login`) | Semua akun `@andima.co.id` yang sudah registrasi wajah | 8–15 karakter, ada huruf, angka, dan karakter khusus; tidak boleh sama dengan password sekarang |
| **Ganti password profil MID** | `/mid/dashboard/profile` → *Ganti Kata Sandi?* | Akun bermodul MID (sudah login) | Sama dengan di atas |
| **Ganti password profil HRMS** | `/profile` (Performance & Training) | Akun HRMS (sudah login) | Minimal 10 karakter dan wajib memasukkan password saat ini ([`lib/db/auth.ts`](lib/db/auth.ts) `updatePassword`) |

**Alur lupa password (scan wajah)** — disalin dari PISD-B, desain dan pesan error sama:

1. **Input email** (`/forgot-password`). Email harus berakhiran `@andima.co.id` dan terdaftar di `b2_register`. Model AI pengenal wajah mulai diunduh begitu halaman ini dibuka, lalu disimpan di cache browser (IndexedDB).
2. **Scan wajah** (`/forgot-password/face-verification`). Wajah dari kamera dicocokkan dengan template wajah akun itu di `d3_face_biometric_templates` (berdasarkan `auth_user_id`). Ambang kecocokan **0.50** (cosine similarity, median 3 descriptor terdekat). Jika cocok, server mengeluarkan token verifikasi yang berlaku **5 menit**.
3. **Password baru** (`/forgot-password/face-verification/update-password`). Halaman ini hanya bisa dibuka dengan token verifikasi tersebut. Setelah berhasil, pengguna otomatis diarahkan ke `/login` dalam 3 detik.

Hal yang perlu diketahui:

- **Halaman dan API lupa password tidak butuh login** (`/forgot-password`, `POST /api/password-reset`). Ketiga halamannya tampil tanpa sidebar/navbar ([`components/AppShell.tsx`](components/AppShell.tsx)).
- **Akun harus sudah registrasi wajah** di HRMS (`/biometric-enrollment`) dengan model `insightface-mobilenet-swish` (5–30 descriptor). Akun tanpa template wajah mendapat pesan *Face template is not registered for this email.*
- **Kamera hanya bisa dipakai di `localhost` atau HTTPS** (lihat [14.3](#143-https-wajib-untuk-presensi-wajah--kamera-field-agent)).
- **Batas percobaan per IP**: cek email 12 kali dan aksi lain 6 kali per 10 menit. Scan wajah tidak dibatasi. Batas ini disimpan di memori server, jadi di Vercel berlaku per instance.
- **Bahasa EN/ID** mengikuti bahasa HRMS (cookie `andima-hrms-language`). Terjemahan semua teks dan pesan ada di [`app/forgot-password/i18n.tsx`](app/forgot-password/i18n.tsx).
- **Tidak ada env tambahan.** Token verifikasi ditandatangani dengan `AUTH_SECRET` yang sudah ada.

**Ganti password profil MID** — disalin dari Andima-MID (`/profile/update-password2`):

- Nama/avatar di header MID membuka profil MID (`/mid/dashboard/profile`), bukan profil HRMS. Perubahan ini hanya di header MID ([`app/mid/dashboard/dashboard-shell.tsx`](app/mid/dashboard/dashboard-shell.tsx)).
- Profil memakai sidebar dan header MID. Datanya dari `b2_register` + `d3_positions` + `d3_departments`, dan tidak bisa diubah kecuali password.
- Form ganti password berisi *New Password* dan *Confirm Password* (tanpa password lama). Tombol **BACK** kembali ke profil MID, **CONFIRM** menyimpan. Kedua tombol nonaktif selama menyimpan dan setelah sukses.
- Setelah sukses, pesan hijau tampil di atas tombol, lalu pengguna otomatis kembali ke profil MID setelah 3 detik. Sesi login tetap berlaku.
- **Tidak ada batas ganti password 30 hari** seperti di Andima-MID, karena `b2_register` tidak punya kolom tanggal terakhir ganti password. Menambahkannya butuh kolom/tabel baru di Aiven dan persetujuan tim.

| File | Isi |
| --- | --- |
| [`app/forgot-password/`](app/forgot-password) | Tiga halaman lupa password, [`resetFlow.ts`](app/forgot-password/resetFlow.ts) (aturan email/password & kunci session storage), [`human-model.ts`](app/forgot-password/human-model.ts) (konfigurasi model wajah), [`i18n.tsx`](app/forgot-password/i18n.tsx) |
| [`app/api/password-reset/route.ts`](app/api/password-reset/route.ts) | Aksi `check-email`, `check-password`, `verify-face`, `complete` |
| [`app/mid/dashboard/profile/`](app/mid/dashboard/profile) | Halaman profil MID dan halaman ganti password |
| [`modules/mid/components/profile/ProfileContent.tsx`](modules/mid/components/profile/ProfileContent.tsx) | Isi halaman profil MID |
| [`app/api/mid/profile/route.ts`](app/api/mid/profile/route.ts), [`app/api/mid/profile-password/route.ts`](app/api/mid/profile-password/route.ts) | API data profil dan ganti password MID |

---

## 10. Script NPM & Pengujian

| Script | Fungsi |
| --- | --- |
| `npm run dev` | Server development (Turbopack) di port 3000 |
| `npm run build` | Build production |
| `npm run start` | Menjalankan hasil build |
| `npm run lint` | ESLint seluruh proyek (CI mewajibkan **0 error**) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run generate:prisma` | Generate kedua Prisma Client (HRMS & CCR) |
| `npm run generate:d1-prisma` | Generate Prisma Client HRMS saja |
| `npm run generate:d3-rules` | Bangun ulang `lib/db/ported-functions.ts` (lihat 8.5) |
| `npm run test:d4:migration` | Uji migrasi Performance & Training dua kali di PostgreSQL sementara (butuh `initdb`, `pg_ctl`, `psql` di `PATH`, tidak memakai `DATABASE_URL`). Sukses jika mencetak `PASS repeated migrations preserve records, catalog and totals`. |
| `npm run test:rls:d3` | Uji pgTAP aturan profil pegawai di container Docker sementara |
| `npm run test:session-idle` | Uji pgTAP logout otomatis di container Docker sementara |

Sebelum push, jalankan urutan yang sama dengan CI:

```bash
npm run lint && npm run typecheck && npm run build
```

Untuk Performance & Training (workflow kedua): `npx eslint 'app/(d4)' app/api/d4 modules/d4 lib/db/d4-rules.ts scripts/d4 --max-warnings 0`.

---

## 11. Integrasi API MID

| Endpoint | Autentikasi | Isi |
| --- | --- | --- |
| `GET /api/v1/integrations/mid/metrics` | `Authorization: Bearer <MID_INTEGRATION_API_KEY>` atau header `x-api-key` | Metrik Recruitment HRMS untuk MID |
| `GET /api/ccr/v1/mid/escalations`, `…/sales-overview/macro`, `…/sales-overview/trend`, `…/finance-overview`, `…/overdue-invoices` | sesi login akun Finance | Data CCR untuk MID (alias `/api/ccr/v1/integrations/mid/*`) |
| `GET /api/mid/dashboard`, `/api/mid/issue-board` | sesi login akun MID | Data halaman dashboard MID |
| `GET /api/mid/profile`, `POST /api/mid/profile-password` | sesi login akun MID (`Authorization: Bearer <token login>`) | Data profil MID dan ganti password dari profil MID (lihat 9.4) |
| `POST /api/password-reset` | tanpa login (dibatasi per IP) | Lupa password lewat scan wajah: `check-email`, `check-password`, `verify-face`, `complete` (lihat 9.4) |
| `POST /api/activity`, `/api/login-log` | sesi login | Log aktivitas (`b1_activity`) dan log login (`b3_log_login`) yang dibaca SMKI |

---

## 12. CI GitHub Actions

| Workflow | Kapan jalan | Langkah |
| --- | --- | --- |
| [`ci.yml`](.github/workflows/ci.yml) (job `validate`) | push & pull request ke `development`, `staging`, `main` | `npm ci` → `npm run lint` → `npm run typecheck` → `npm run build` (Node 20) |
| [`d4-migration.yml`](.github/workflows/d4-migration.yml) | pull request ke `main` yang menyentuh file Performance & Training | lint `--max-warnings 0` → typecheck → `npm run test:d4:migration` (Node 22) |

Lint gagal = typecheck dan build tidak dijalankan. Peringatan (*warning*) tidak menggagalkan `ci.yml`.

---

## 13. Deploy ke Vercel

1. **Import** repo di Vercel (framework Next.js terdeteksi otomatis, region di [`vercel.json`](vercel.json): `sin1` Singapura).
2. Isi **Environment Variables** (bagian 7) untuk *Production* dan *Preview*:
   - `DATABASE_URL` = Service URI Aiven.
   - `DATABASE_CA_CERT` = **isi** `ca.pem`. Jangan isi `DATABASE_CA_CERT_PATH` (file `ca.pem` tidak ikut ter-push).
   - `AUTH_SECRET`, `NEXT_PUBLIC_SUPABASE_URL=http://db.local/api/db`, `NEXT_PUBLIC_SUPABASE_ANON_KEY=neon-public`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=neon-public`, `SUPABASE_SERVICE_ROLE_KEY`.
   - Sesuai fitur: SMTP, AWS/S3, `RUSTFS_*` (CCR), `AZURE_TRANSLATOR_*` (MID), `MID_INTEGRATION_API_KEY`.
   - Jangan isi `NEXT_PUBLIC_D4_DATA_MODE` dan `NEXT_PUBLIC_NEON_SALES_PREVIEW`.
3. Aiven → **Allowed IP addresses** `0.0.0.0/0`.
4. **Redeploy** setiap kali env berubah (`NEXT_PUBLIC_*` baru berlaku setelah build ulang).

**Keterbatasan di Vercel (serverless).** Aplikasi tetap jalan, tetapi:

- **Upload lewat `/api/db/storage`** (lampiran tiket & sampel wajah HRMS, dokumen CRM) disimpan di disk lokal (`STORAGE_DIR`). Di Vercel disk tidak permanen (hanya `/tmp`), jadi file bisa hilang. Upload Recruitment dan CCR aman bila S3/RustFS diisi.
- **Email laporan otomatis Manajemen Posisi** memakai timer di server ([`utils/d1ReportMailer.ts`](utils/d1ReportMailer.ts), `setInterval` tiap menit) yang tidak berjalan andal di serverless.
- **Batas koneksi Aiven** paket gratis 20 untuk semua server sekaligus (Vercel, laptop, server lain). Di Vercel pool dibatasi 3 koneksi per instance, koneksi menganggur ditutup setelah 5 detik, dan transaksi tertinggal diputus setelah 30 detik (lihat `lib/db/pool.ts`). Bila masih penuh, isi `DB_POOL_MAX=2`.

Untuk ketiganya, server sendiri (bagian 14) adalah pilihan paling aman.

---

## 14. Deploy ke Server Sendiri (Nginx + PM2)

```text
Browser (HTTPS :443) ──▶ Nginx ──▶ Next.js (127.0.0.1:3000) ──▶ PostgreSQL (Aiven)
```

### 14.1 Build & jalankan dengan PM2

```bash
cd /path/to/andima-gabungan
npm ci
npm run build
sudo npm install -g pm2
NODE_ENV=production PORT=3000 pm2 start npm --name andima-hrms -- start
pm2 save && pm2 startup
pm2 logs andima-hrms
```

Taruh `.env.local` dan `ca.pem` di folder proyek server (`DATABASE_CA_CERT_PATH=ca.pem`).

### 14.2 Konfigurasi Nginx

`/etc/nginx/sites-available/andima-hrms`:

```nginx
server {
    listen 80;
    listen [::]:80;
    server_name hrms.domain-anda.com;

    # Upload CV pelamar, lampiran tiket & foto biometrik, dokumen CCR & CRM
    client_max_body_size 20M;

    gzip on;
    gzip_vary on;
    gzip_proxied any;
    gzip_comp_level 6;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml text/javascript image/svg+xml;

    location /_next/static/ {
        proxy_pass http://127.0.0.1:3000;
        expires 365d;
        add_header Cache-Control "public, immutable";
    }

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_read_timeout 60s;
        proxy_buffering off;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/andima-hrms /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

### 14.3 HTTPS (wajib untuk presensi wajah & kamera Field Agent)

Browser hanya mengizinkan **kamera** dan **lokasi** (presensi biometrik HRMS, foto Field Agent CRM) di HTTPS:

```bash
sudo apt install certbot python3-certbot-nginx -y
sudo certbot --nginx -d hrms.domain-anda.com
```

### 14.4 Update

```bash
cd /path/to/andima-gabungan
git pull
npm ci
npm run build
pm2 restart andima-hrms
```

---

## 15. Alur Kerja Git Tim

Repo tim: `https://github.com/PISD-X-ANDIMA/Andima-HRMS.git` (di lokal biasanya remote `andima`, sedangkan salinan pribadi bisa di remote `origin`).

1. **Buat branch per tiket** dengan format `sistem-nomor-fitur`, contoh `HRMS-001-login` (aturan tim di [`peraturan.txt`](peraturan.txt)).
2. Sebelum push: `npm run lint && npm run typecheck && npm run build`.
3. Push branch, lalu buat **Pull Request** ke `main` (template di [`.github/pull_request_template.md`](.github/pull_request_template.md)).

```bash
git switch -c HRMS-002-nama-fitur
git add -A
git commit -m "Pesan singkat perubahan"
git fetch andima && git merge andima/main
git push -u andima HRMS-002-nama-fitur
```

Jangan `git push --force` ke `main` (menghapus commit anggota lain). Jangan commit `.env.local`, `ca.pem`, atau file data (`database/aiven/03_*`, `04_*`) karena semuanya sudah ada di `.gitignore`.

---

## 16. Troubleshooting

| Gejala | Penyebab & solusi |
| --- | --- |
| `self-signed certificate in certificate chain` | CA Aiven belum dipasang. Isi `DATABASE_CA_CERT_PATH=ca.pem` (lokal) atau `DATABASE_CA_CERT` (Vercel). Pastikan `ca.pem` diawali `-----BEGIN CERTIFICATE-----` dan diakhiri `-----END CERTIFICATE-----` pada baris sendiri. |
| `ENOENT … -----BEGIN CERTIFICATE-----` | Isi sertifikat dimasukkan ke `DATABASE_CA_CERT_PATH`. Pindahkan ke `DATABASE_CA_CERT`. |
| `function crypt(...) does not exist` saat login | Ekstensi `pgcrypto` belum ada di database. Jalankan `database/aiven/01_struktur_d1_d4.sql`. |
| Diarahkan ke `/login?reason=akses` | Akun tidak punya modul di web ini (mis. akun IT, karena SMKI aplikasi terpisah) atau jabatan/departemennya kosong di `b2_register`. |
| Diarahkan ke `/?akses=modul` | Membuka modul yang bukan hak akun (mis. akun Finance membuka HRMS, atau staf FAT dan direktur selain `DIR-FAT` membuka CCR). Lihat [9.1](#91-modul-per-akun-landing-page). |
| Diarahkan ke `/login?reason=idle` | Sesi HRMS berakhir karena tidak aktif 30 menit. Login ulang. |
| `Work location is not configured for automatic logout` / `reason=location` | Data pegawai akun HRMS itu belum punya lokasi kerja. Isi lokasi kerja di profil pegawai atau tabel `d3_employee.work_location`. |
| `/?akses=ditolak` ("That page is only available to HR or Managers") | Akun bukan HR/Manager di `b2_register.app_role`. Jika akunnya HR, cek apakah database sedang penuh/tidak terhubung (lihat baris di bawah) dan login ulang setelah role diubah. |
| *Sertifikat karyawan dari D3 tidak dapat dibaca* di Manajemen Posisi | View `view_employee_certifications` belum ada. Jalankan `database/aiven/07_view_sertifikat_d3.sql`. |
| `too many connections` / `remaining connection slots are reserved for roles with the SUPERUSER attribute` | Slot koneksi Aiven (paket gratis 20) habis, biasanya oleh instance Vercel. Deploy ulang (instance lama dimatikan), matikan dev server yang tidak dipakai, atau turunkan `DB_POOL_MAX`. Saat database penuh, proxy memakai data dari token login sehingga akun tidak salah ditolak, tetapi data halaman tetap gagal dimuat sampai slot tersedia. |
| SQL editor Aiven: *Maximum 10 queries allowed* | Pakai file di `database/aiven/editor-aiven/`, atau jalankan lewat `psql`. |
| Dev server error `TurbopackInternalError … TaskId no longer exists` / build `Failed to open database … Invalid argument` | Cache `.next` rusak (sering terjadi di partisi NTFS). Hentikan server, pindahkan/hapus folder `.next`, jalankan ulang. Jangka panjang: pindahkan proyek ke partisi Linux. |
| `Cannot find module './Function.js'` saat `npx prisma …` | File `node_modules` rusak (disk NTFS). Perbaiki disk (`chkdsk /f` di Windows atau `ntfsfix`), lalu `rm -rf node_modules && npm ci`. |
| CI `validate` gagal di **Lint** | Jalankan `npm run lint` di lokal dan perbaiki semua *error* sebelum push. |

---

## 17. Referensi Dokumentasi Tambahan

- [`docs/d4/README.md`](docs/d4/README.md): ringkasan fitur Performance & Training, lalu dokumen pendukung di folder yang sama: alur penggunaan, kontrak API, test plan, akun uji, dan runbook migrasi.
- [`modules/d4/*/README.md`](modules/d4): catatan domain Performance & Training per fitur (competency, development, kpi, performance, training).
- [`RELEASE_NOTES.md`](RELEASE_NOTES.md): catatan rilis Manajemen Karyawan.
- [`.env.example`](.env.example): template environment variable.
