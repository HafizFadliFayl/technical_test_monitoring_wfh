\# WFH Attendance \& HRD Monitoring System



Aplikasi absensi Work From Home (WFH) berbasis web untuk pencatatan kehadiran karyawan, bukti foto, durasi jam kerja, serta pemantauan dan manajemen data karyawan oleh HRD.



\## Tech Stack

\- \*\*Frontend:\*\* React, TypeScript, Vite, Tailwind CSS

\- \*\*Backend:\*\* NestJS, TypeORM, JWT Authentication, Multer

\- \*\*Database:\*\* MySQL (`dbdexa`)



\## Fitur Utama

Autentikasi & Role-Based Access:Login terpisah untuk peran `EMPLOYEE` dan `HRD`.

Absensi WFH (Employee):Check-in 1x per hari dengan upload foto bukti dan catatan opsional, tombol Selesaikan Pekerjaan (check-out), serta riwayat absensi pribadi.

Monitoring & Rekap (HRD): Filter riwayat absensi (Semua, Hari Ini, Rentang Tanggal), pencarian nama/NIP, pagination, download laporan CSV/Excel (UTF-8 BOM), serta manajemen data karyawan.



Cara Menjalankan Project



1. Setup Database

1. Buat database baru di MySQL bernama `dbdexa`.

2. Import file `database/dbdexa.sql` ke dalam database tersebut.



2. Menjalankan Backend (`wfh-attendance-api`)

```bash

cd wfh-attendance-api

npm install

cp .env.example .env

Sesuaikan konfigurasi database & JWT_SECRET di file .env

npm run start:dev

