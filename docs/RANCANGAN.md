# Rancangan Arsip Digital SMP Negeri 3 Suwawa

## 1. Arsitektur

```mermaid
flowchart LR
  B[Browser: HTML/CSS/JS di Vercel] -- "POST text/plain JSON" --> G[Google Apps Script Web App]
  G --> S[(Spreadsheet: database)]
  G --> D[(Google Drive: file arsip)]
```

- Frontend statis di Vercel (tahap 2, setelah backend selesai).
- Backend satu Web App GAS dengan satu endpoint `doPost` dan router berbasis `action`.
- Database: satu Spreadsheet, satu sheet per tabel. Semua kolom bertipe teks.
- File: Drive, folder privat per modul. File tidak dibagikan publik; unduhan lewat API dengan cek role.

## 2. Role dan hak akses

| Fitur | Admin | Guru / Pihak Sekolah |
|---|---|---|
| Dashboard | Semua data + statistik user + log aktivitas | Statistik sesuai data yang boleh dilihat |
| Arsip Modul | Lihat, tambah, ubah, hapus semua | Lihat semua; tambah; ubah/hapus milik sendiri |
| Arsip Nilai | Lihat, tambah, ubah, hapus semua | Hanya milik sendiri (data sensitif) |
| Surat Masuk | CRUD | Lihat dan unduh saja |
| Surat Keluar | CRUD | Lihat dan unduh saja |
| Manajemen User | CRUD, reset password | Tidak ada (hanya ganti password sendiri) |
| Log aktivitas | Lihat | Tidak ada |

Asumsi: surat dikelola admin (tata usaha). Aturan ini hanya konfigurasi di `Config.gs` (`read`, `write`, `ownOnly`) dan mudah diubah.

## 3. Skema database (Spreadsheet)

Kolom bersama untuk semua arsip: `id, ..., file_id, file_name, mime, size, uploader_id, uploader_nama, created_at, updated_at`.

| Sheet | Kolom khusus |
|---|---|
| Users | id, username, nama, nip, role, aktif, password_hash, salt, created_at, last_login |
| Modul | judul, mapel, kelas, semester, tahun_ajaran, deskripsi |
| Nilai | mapel, kelas, semester, tahun_ajaran, jenis, keterangan |
| SuratMasuk | no_agenda, no_surat, tanggal_surat, tanggal_terima, pengirim, perihal, sifat, keterangan |
| SuratKeluar | no_surat, tanggal_surat, tujuan, perihal, sifat, keterangan |
| Log | id, waktu, user_id, username, aksi, target, detail |

## 4. Struktur Drive

```
ARSIP DIGITAL - SMP NEGERI 3 SUWAWA/
  Arsip Modul/  Arsip Nilai/  Surat Masuk/  Surat Keluar/
  DB Arsip Digital - SMPN 3 Suwawa (spreadsheet)
```

## 5. Keamanan

- Password: SHA-256 + salt unik, 1000 putaran. Kebijakan: min 8 karakter, huruf + angka.
- Sesi: token acak di CacheService, TTL 6 jam. Tiap request baca ulang user, jadi akun nonaktif langsung ditolak.
- Brute force: 5 gagal login per username, kunci 15 menit.
- Role dicek di server pada setiap action. Klien tidak dipercaya.
- Upload: whitelist ekstensi (pdf, doc/docx, xls/xlsx, ppt/pptx, jpg, png), mime ditentukan server, maks 8 MB.
- Semua sel berformat teks, jadi input berawalan `=` tidak jadi formula.
- Id file Drive tidak dikirim ke klien.
- Audit log untuk login, tambah, ubah, hapus, unduh.

## 6. Kontrak API

Request: `POST <WEB_APP_URL>` dengan header `Content-Type: text/plain;charset=utf-8` (menghindari preflight CORS).

```json
{ "action": "modul.list", "token": "<token>", "data": { "q": "", "page": 1, "pageSize": 10, "filters": { "kelas": "VII" } } }
```

Respon: `{ "ok": true, "data": ... }` atau `{ "ok": false, "error": { "code": "FORBIDDEN", "message": "..." } }`.
Kode error: `AUTH, FORBIDDEN, VALIDATION, NOT_FOUND, LOCKED, BUSY, BAD_REQUEST, SERVER`.

| Action | Keterangan |
|---|---|
| `auth.login` `{username,password}` | Return `{token, expires_in, user}` |
| `auth.logout`, `auth.me`, `auth.changePassword` `{old_password,new_password}` | Sesi |
| `dashboard.summary` | Hitungan, per-bulan 6 bulan, terbaru, storage, (admin) user + aktivitas |
| `{modul|nilai|suratmasuk|suratkeluar}.list` | `{q,page,pageSize,filters}` |
| `....get / .options` | Detail satu data / nilai unik untuk dropdown filter |
| `....create` | Field arsip + `file: {name, base64}` (wajib) |
| `....update` | `{id, ...field, file?}` (file opsional, mengganti file lama) |
| `....delete` | `{id}` (file masuk trash Drive) |
| `....download` | `{id}` return `{file_name, mime, base64}` |
| `users.list/create/update/resetPassword/delete` | Admin |
| `log.list` | Admin |

## 7. Struktur berkas

```n backend/
  appsscript.json  Manifest + deployment web app
  Kode.gs          Seluruh backend, dipisah bagian: Config, Utils, Db, Drive, Auth,
                   Users, Resources, Dashboard, Router, Setup
```n
## 8. Batasan yang diketahui

- Upload 1 request, maks 8 MB (batas praktis payload GAS). Cukup untuk dokumen sekolah.
- Spreadsheet baca penuh per request. Aman sampai beberapa ribu baris; lebih dari itu perlu pengindeksan/cache.
- Kuota GAS harian akun gratis berlaku (sekitar 20.000 panggilan URL fetch/hari; web app umumnya cukup untuk satu sekolah).
- Akses web app `ANYONE_ANONYMOUS` diperlukan agar Vercel bisa memanggil; keamanan ada di token aplikasi.


