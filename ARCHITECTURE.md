# Architecture - Campus Event System

## Stack
React (Vite) -> Express REST API (MVC berlapis) -> MySQL (InnoDB)

## Struktur
```
/client                 React app
/server
  /src
    /routes             definisi endpoint saja
    /controllers        baca request, panggil service, kirim response
    /services           aturan bisnis + transaksi DB
    /repositories       query SQL (parameterized)
    /middleware         auth (JWT), requireRole, errorHandler
    db.js               connection pool
  /sql/schema.sql       tabel + seed
  /tests/concurrency.test.js
```
Alur: route -> controller -> service -> repository -> MySQL.

## Skema Database
- users(id PK, name, email UNIQUE, password_hash, role ENUM('mahasiswa','panitia'))
- events(id PK, title, description, venue, event_date, total_quota, available_quota,
  created_by FK users.id,
  CHECK (available_quota >= 0 AND available_quota <= total_quota))
- tickets(id PK, event_id FK events.id, user_id FK users.id,
  ticket_code CHAR(36) UNIQUE, status ENUM('ACTIVE','CHECKED_IN') DEFAULT 'ACTIVE',
  created_at, checked_in_at NULL, checked_in_by NULL FK users.id (panitia yang check-in),
  UNIQUE (event_id, user_id))

## Kontrak API
| Method | Path | Role | Fungsi |
|---|---|---|---|
| POST | /api/auth/login | publik | login |
| POST | /api/auth/register | publik | registrasi mahasiswa `{ "name", "email", "password" }` (role selalu mahasiswa) |
| GET | /api/events | login | daftar event |
| GET | /api/events/:id | login | detail event |
| POST | /api/events | panitia | buat event |
| PUT | /api/events/:id | panitia | edit event `{ "title", "description", "venue", "event_date", "total_quota" }` |
| DELETE | /api/events/:id | panitia | hapus event (hanya jika belum punya tiket) |
| POST | /api/events/:id/claim | mahasiswa | klaim tiket |
| GET | /api/tickets/me | mahasiswa | tiket saya |
| DELETE | /api/tickets/:id | mahasiswa | batalkan tiket milik sendiri (hanya ACTIVE) |
| POST | /api/checkin | panitia | check-in `{ "ticket_code": "...", "event_id": 1 }` (event_id wajib, baik scan QR maupun manual) |
| GET | /api/events/:id/checkins | panitia | riwayat check-in event: jumlah hadir, jumlah terklaim, daftar check-in |

Error format: `{ "error": "pesan singkat" }`. Khusus 409 check-in, error boleh membawa
`"ticket": { ... }` berisi data pemilik (lihat Alur check-in).

## Alur klaim tiket (inti 30%)
Dalam satu transaksi (`BEGIN ... COMMIT`):
1. `UPDATE events SET available_quota = available_quota - 1 WHERE id = ? AND available_quota >= 1`
2. Jika `affectedRows = 0`: cek event ada (404) atau habis (409), lalu ROLLBACK.
3. `INSERT INTO tickets (...)`. Jika error duplikat (UNIQUE event_id+user_id): ROLLBACK, kirim 409.
4. COMMIT, kirim 201 + data tiket.
Jangan baca kuota dulu lalu update (SELECT lalu UPDATE) karena rawan race condition.

## Alur edit event (kuota)
Satu UPDATE bersyarat, tanpa SELECT lebih dulu (aman jika ada klaim bersamaan):
```
UPDATE events
SET title = ?, description = ?, venue = ?, event_date = ?,
    available_quota = available_quota + ? - total_quota,   -- memakai total_quota lama
    total_quota = ?
WHERE id = ? AND ? >= total_quota - available_quota       -- kuota baru >= tiket terklaim
```
`available_quota` di-SET sebelum `total_quota` karena MySQL mengevaluasi SET dari kiri ke kanan.
Hasilnya `available_quota` baru = kuota baru - tiket terklaim.
`affectedRows = 0` -> cek event ada (404) atau kuota baru lebih kecil dari tiket terklaim (409).

## Alur hapus event
`DELETE FROM events WHERE id = ? AND NOT EXISTS (SELECT 1 FROM tickets WHERE event_id = ?)`
- `affectedRows = 0` -> cek event ada (409, masih punya tiket) atau tidak ada (404).
- Foreign key `tickets.event_id` (tanpa ON DELETE CASCADE) menjadi pengaman terakhir: jika ada
  klaim yang masuk bersamaan, MySQL menolak penghapusan (ER_ROW_IS_REFERENCED_2) dan dikirim 409.

## Alur batal tiket
Dalam satu transaksi (`BEGIN ... COMMIT`):
1. `DELETE FROM tickets WHERE id = ? AND user_id = ? AND status = 'ACTIVE'`
2. Jika `affectedRows = 0`: cek tiket ada dan milik user ini (404 jika tidak) atau sudah
   CHECKED_IN (409), lalu ROLLBACK.
3. `UPDATE events SET available_quota = available_quota + 1 WHERE id = ? AND available_quota < total_quota`
4. COMMIT, kirim 200.

`event_id` tiket dibaca lebih dulu hanya untuk mengetahui event mana yang kuotanya dikembalikan
(nilainya tidak pernah berubah). Keputusan boleh batal atau tidak ditentukan oleh DELETE bersyarat
di langkah 1: jika dua pembatalan datang bersamaan, DELETE kedua menunggu kunci baris lalu
mendapat `affectedRows = 0`, sehingga kuota hanya bertambah sekali.

## Alur check-in
`event_id` wajib; tanpa event_id atau bukan bilangan bulat positif -> 400.
Satu UPDATE bersyarat (aman jika kode yang sama dipindai dua kali bersamaan):
```
UPDATE tickets SET status='CHECKED_IN', checked_in_at=NOW(), checked_in_by=?
WHERE ticket_code = ? AND status='ACTIVE' AND event_id = ?
```
`affectedRows = 0` -> cek kode: tidak ada (404), milik event lain (409 "Tiket ini untuk event lain"),
atau sudah dipakai (409).

Data pemilik diambil dengan JOIN tickets + users (pemilik) + events + users (panitia, LEFT JOIN).
Kolom dipilih satu per satu, jadi password_hash tidak pernah ikut.
- 200: `{ id, event_id, user_id, ticket_code, status, created_at, checked_in_at, checked_in_by,
  student_name, student_email, event_title, checked_in_by_name }`
- 409 sudah dipakai: `{ "error": "Tiket sudah dipakai untuk check-in", "ticket": { student_name,
  student_email, ticket_code, event_title, checked_in_at, checked_in_by_name } }`
- 409 event lain: `{ "error": "Tiket ini untuk event lain", "ticket": { student_name, event_title } }`
  (event_title = event asli tiket itu)

## Riwayat check-in
`GET /api/events/:id/checkins` (panitia). Event tidak ada -> 404.
```
{ "event_id", "event_title", "claimed_count", "checked_in_count",
  "checkins": [ { ticket_id, ticket_code, student_name, student_email,
                  checked_in_at, checked_in_by_name } ] }   -- urut checked_in_at DESC, id DESC
```

Client: kartu Scan QR dan form check-in manual sama-sama punya dropdown pilih event, jadi kedua
jalur selalu mengirim event_id. Scan QR (html5-qrcode): kamera membaca kode lalu dikirim otomatis
dengan event_id tersebut. Kode yang sama diabaikan selama 3 detik dan tidak dikirim selama request
masih berjalan. Kamera dihentikan saat halaman ditinggalkan. Pilihan event dipakai bersama oleh
kartu Scan QR, form manual, dan panel Riwayat Check-in. Kartu hasil berupa kartu identitas pemilik
dan tetap tampil sampai check-in berikutnya atau ditutup. Riwayat dimuat ulang setelah setiap
check-in berhasil.