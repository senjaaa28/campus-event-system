# Campus Event System

Sistem pendaftaran event kampus dengan tiket berkuota terbatas dan check-in QR.
Mahasiswa mengklaim tiket (satu per event) dan menunjukkan QR-nya di pintu masuk. Panitia membuat
dan mengelola event, lalu melakukan check-in dengan memindai QR atau mengetik kode tiket.

Fokus utama proyek ini adalah **kebenaran kuota di bawah beban bersamaan**: 100 klaim yang datang
bersamaan untuk sisa kuota 5 menghasilkan tepat 5 tiket, tidak lebih dan kuota tidak pernah minus.

Dokumen pendukung: [REQUIREMENTS.md](REQUIREMENTS.md) (FR, BR, acceptance criteria),
[ARCHITECTURE.md](ARCHITECTURE.md) (struktur, skema, alur transaksi), [RULES.md](RULES.md),
[TASKS.md](TASKS.md).

## Stack

| Lapisan | Teknologi |
|---|---|
| Client | React 19 + Vite, `qrcode.react` (QR tiket), `html5-qrcode` (scan kamera) |
| Server | Node.js + Express 5, arsitektur berlapis route → controller → service → repository |
| Database | MySQL 8 (InnoDB), driver `mysql2` dengan connection pool |
| Keamanan | `bcrypt` (hash password), `jsonwebtoken` (JWT), `dotenv` (secret di `.env`) |
| Tes | `node:test` bawaan Node (tanpa library tambahan) |

## Kebutuhan instalasi

- **Node.js 22 LTS atau lebih baru** (dikembangkan dengan Node 24). Diperlukan oleh Vite 8 dan
  opsi `--test-concurrency` pada `node --test`.
- **MySQL 8**. Paling mudah lewat **Laragon** (dikembangkan dengan MySQL 8.0.30 dari Laragon,
  user `root` tanpa password). XAMPP atau MySQL biasa juga bisa, sesuaikan isi `.env`.
- Browser modern. Scan QR butuh kamera dan halaman yang dibuka lewat `localhost` atau HTTPS.

## Setup

### 1. Pasang dependensi

```bash
cd server && npm install
cd ../client && npm install
```

### 2. Siapkan database

Nyalakan MySQL di Laragon (**Start All**), lalu jalankan `server/sql/schema.sql`. File ini membuat
database `campus_event`, semua tabel beserta constraint, dan data seed.

> **Perhatian:** schema.sql menghapus lalu membuat ulang tabel `users`, `events`, dan `tickets`.
> Menjalankannya lagi akan mengembalikan database ke kondisi seed.

Lewat terminal (sesuaikan path Laragon jika berbeda):

```bash
"C:/laragon/bin/mysql/mysql-8.0.30-winx64/bin/mysql.exe" -u root < server/sql/schema.sql
```

Atau buka HeidiSQL/phpMyAdmin dari Laragon, lalu jalankan isi file tersebut.

### 3. Konfigurasi `.env`

Salin contoh konfigurasi lalu isi nilainya:

```bash
cp server/.env.example server/.env
```

| Variabel | Contoh | Keterangan |
|---|---|---|
| `PORT` | `3000` | Port API. Proxy Vite mengarah ke 3000; ubah `client/vite.config.js` jika diganti. |
| `DB_HOST` / `DB_PORT` | `localhost` / `3306` | Alamat MySQL |
| `DB_USER` / `DB_PASSWORD` | `root` / *(kosong)* | Default Laragon |
| `DB_NAME` | `campus_event` | Dibuat oleh schema.sql |
| `JWT_SECRET` | string acak panjang | **Wajib diisi.** Server menolak start jika kosong. |
| `JWT_EXPIRES_IN` | `1d` | Masa berlaku token login |

`.env` sudah masuk `.gitignore` dan tidak boleh di-commit. Contoh membuat secret acak:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## Menjalankan

Buka dua terminal.

```bash
# Terminal 1: API di http://localhost:3000
cd server
npm run dev      # restart otomatis saat kode berubah (node --watch)
# atau: npm start

# Terminal 2: client di http://localhost:5173
cd client
npm run dev
```

Buka **http://localhost:5173**. Vite meneruskan semua request `/api` ke `http://localhost:3000`,
jadi browser hanya berbicara dengan satu origin (tanpa CORS).

Build produksi client: `cd client && npm run build` (hasil di `client/dist`).

## Akun uji

Semua akun seed memakai password **`password123`**.

| Peran | Email |
|---|---|
| Panitia | `panitia@kampus.ac.id` |
| Mahasiswa | `mhs1@kampus.ac.id` |
| Mahasiswa | `mhs2@kampus.ac.id` |
| Mahasiswa | `mhs3@kampus.ac.id` |

Seed juga berisi 7 event. **Seminar Teknologi 2026** berkuota 5, dan **Lomba Coding Antar Prodi**
berkuota 2 sehingga cocok untuk mencoba kondisi kuota habis.

## Fitur

**Akun**
- Registrasi mahasiswa (nama, email, password minimal 8 karakter). Akun baru selalu ber-role
  mahasiswa, walaupun request mengirim `role: "panitia"`.
- Login dengan email dan password, menghasilkan JWT. Menu dan halaman menyesuaikan role.

**Event**
- Semua pengguna yang login melihat daftar dan detail event beserta sisa kuota.
- Panitia membuat event (judul, deskripsi, lokasi, tanggal, kuota).
- Panitia mengedit event. Kuota total boleh naik atau turun, asal tidak di bawah jumlah tiket yang
  sudah terklaim; sisa kuota disesuaikan otomatis.
- Panitia menghapus event yang belum punya tiket, dengan dialog konfirmasi.

**Tiket (mahasiswa)**
- Klaim tiket: satu tiket per event, ditolak bila kuota habis. Event yang sudah diklaim ditandai
  "Tiket Anda".
- Halaman Tiket Saya menampilkan setiap tiket sebagai QR beserta kodenya.
- Batal tiket: tiket ACTIVE bisa dibatalkan dan kuotanya kembali +1. Tiket yang sudah check-in tidak
  bisa dibatalkan.

**Check-in (panitia)**
- Panitia selalu memilih event yang sedang dilayani lebih dulu. Pilihan ini dipakai bersama oleh
  scan, input manual, dan riwayat.
- **Scan QR** dengan kamera (html5-qrcode). Kode yang terbaca langsung dikirim. Kode yang sama
  diabaikan selama 3 detik, dan tidak ada kiriman ganda selama request masih berjalan. Kamera
  berhenti saat halaman ditinggalkan, dan ada pesan jelas jika izin kamera ditolak.
- **Check-in manual** sebagai cadangan: ketik kode tiket atau pakai pemindai QR USB.
- **Kartu identitas pemilik** setelah check-in: avatar inisial, nama, email, event, kode tiket, waktu,
  dan panitia yang memindai.
  - Hijau bila berhasil.
  - Merah bila ditolak, dengan keterangan: sudah dipakai (oleh siapa dan kapan), tiket event lain
    (event aslinya), atau kode tidak dikenal.
  - Kartu tetap tampil sampai check-in berikutnya atau ditutup.
- **Riwayat check-in** per event: penghitung "X dari Y hadir", daftar nama, email, jam, dan panitia,
  terbaru di atas. Daftar dimuat ulang otomatis setelah setiap check-in berhasil.

## Aturan bisnis penting

Daftar lengkap ada di [REQUIREMENTS.md](REQUIREMENTS.md). Yang paling menentukan:

| Aturan | Cara dijamin |
|---|---|
| Kuota tidak pernah < 0 (BR-01) | `UPDATE ... SET available_quota = available_quota - 1 WHERE id = ? AND available_quota >= 1` dalam satu pernyataan, tanpa SELECT lalu UPDATE. Diperkuat `CHECK (available_quota >= 0 AND available_quota <= total_quota)`. |
| Satu tiket per mahasiswa per event (BR-02) | `UNIQUE (event_id, user_id)` di tabel tickets. Duplikat → rollback, 409. |
| Klaim atomik (BR-06) | Pengurangan kuota dan INSERT tiket dalam satu transaksi; gagal salah satu → ROLLBACK. |
| Check-in hanya sekali (BR-04) | `UPDATE tickets ... WHERE ticket_code = ? AND status = 'ACTIVE' AND event_id = ?`. Dua scan bersamaan: hanya satu yang mengubah baris. |
| Tiket hanya sah untuk event yang dipilih (BR-11) | `event_id` wajib pada check-in; tiket event lain → 409, status tetap ACTIVE. |
| Pencatatan panitia (BR-12) | Kolom `tickets.checked_in_by` (FK ke users). |
| Edit kuota aman (BR-08) | Satu UPDATE bersyarat: kuota baru harus ≥ tiket terklaim; sisa kuota = kuota baru − terklaim. |
| Batal tiket sekali saja (BR-09) | Transaksi: DELETE bersyarat (ACTIVE dan milik sendiri), lalu kuota +1. Pembatalan ganda bersamaan hanya menambah kuota sekali. |
| Event bertiket tidak bisa dihapus (BR-10) | `DELETE ... WHERE NOT EXISTS (tiket)`, ditambah FK tanpa CASCADE sebagai pengaman terakhir. |
| Registrasi hanya mahasiswa (BR-07) | Role tidak dibaca dari body request. |
| Keamanan | Password di-hash bcrypt. Semua query parameterized (`?`). Error tidak membocorkan SQL atau stack trace. Respons tidak pernah memuat `password_hash`. |

## Tes

Tes otomatis memakai `node:test` dan menjalankan API sungguhan terhadap database MySQL (bukan mock).

```bash
cd server
npm test
```

Syarat: MySQL menyala, schema.sql sudah dijalankan, dan `server/.env` sudah diisi. Setiap file tes
membuat user dan event sendiri dengan email berawalan unik (`test-<waktu>-<pid>-...`), lalu
menghapusnya kembali di akhir. Data seed dan data Anda tidak tersentuh. File tes dijalankan satu per
satu (`--test-concurrency=1`) agar tidak saling berebut data.

| File | Yang diuji |
|---|---|
| `claim.test.js` | Klaim sukses (kuota −1), kuota habis, klaim ganda, event tidak ada |
| `concurrency.test.js` | 100 klaim paralel untuk kuota 5 (lihat di bawah) |
| `checkin.test.js` | Sukses + data pemilik tanpa password_hash, sudah dipakai, tiket event lain, check-in paralel, tanpa/tidak valid event_id, kode tidak ada, mahasiswa 403 |
| `checkinHistory.test.js` | Riwayat terurut terbaru di atas, jumlah hadir vs terklaim, mahasiswa 403, event tidak ada 404 |
| `cancelTicket.test.js` | Batal sukses + kuota +1, tiket orang lain, sudah check-in, batal paralel, klaim ulang, regresi ID dari `/tickets/me` |
| `editEvent.test.js` | Edit kuota naik/turun, di bawah terklaim, validasi, role, konkurensi edit + klaim |
| `deleteEvent.test.js` | Hapus event kosong, event bertiket 409, role, event tidak ada |
| `register.test.js` | Registrasi sukses, email duplikat, validasi, role panitia diabaikan |

### Tes konkurensi: 100 klaim, kuota 5

`tests/concurrency.test.js` membuat satu event berkuota 5 dan 100 akun mahasiswa. Lalu tes mengirim
**100 request `POST /api/events/:id/claim` sekaligus** (`Promise.all`) ke server yang sedang
berjalan. Hasil yang diharapkan dan diperiksa:

- tepat **5** respons `201 Created` dan **95** respons `409 Kuota habis`;
- `available_quota` akhir **0** (tidak pernah minus);
- jumlah baris di tabel tickets untuk event itu tepat **5**.

Hasilnya benar karena kuota dikurangi dengan satu UPDATE bersyarat (`... AND available_quota >= 1`).
InnoDB mengunci baris event selama UPDATE, sehingga request berikutnya menunggu lalu membaca nilai
terbaru. Setelah kuota 0, UPDATE tidak mengubah baris apa pun (`affectedRows = 0`) dan request
dijawab 409.

Kalau kodenya "baca kuota dulu, lalu kurangi" (SELECT lalu UPDATE), beberapa request bisa membaca
sisa kuota yang sama sebelum ada yang mengurangi. Akibatnya tiket yang terbit lebih banyak dari kuota.
Tes ini membuktikan race condition tersebut tidak terjadi. Ringkasan hasilnya tercetak di output tes
sebagai baris diagnostik.

Menjalankan tes konkurensi saja:

```bash
cd server
node --test tests/concurrency.test.js
```

## Endpoint API

Base URL `http://localhost:3000/api`. Endpoint selain login dan registrasi wajib membawa header
`Authorization: Bearer <token>`. Error selalu berbentuk `{ "error": "pesan" }`. Khusus 409
check-in, error juga membawa objek `ticket` berisi data pemilik.

| Method | Path | Role | Fungsi | Status penting |
|---|---|---|---|---|
| POST | `/auth/login` | publik | Login `{ email, password }` → `{ token, user }` | 200, 401 |
| POST | `/auth/register` | publik | Registrasi mahasiswa `{ name, email, password }` | 201, 400, 409 |
| GET | `/events` | login | Daftar event | 200 |
| GET | `/events/:id` | login | Detail event | 200, 404 |
| POST | `/events` | panitia | Buat event `{ title, description, venue, event_date, quota }` | 201, 400, 403 |
| PUT | `/events/:id` | panitia | Edit event `{ title, description, venue, event_date, total_quota }` | 200, 400, 403, 404, 409 |
| DELETE | `/events/:id` | panitia | Hapus event tanpa tiket | 200, 403, 404, 409 |
| POST | `/events/:id/claim` | mahasiswa | Klaim tiket | 201, 404, 409 |
| GET | `/events/:id/checkins` | panitia | Riwayat check-in + jumlah hadir vs terklaim | 200, 403, 404 |
| GET | `/tickets/me` | mahasiswa | Tiket milik sendiri | 200 |
| DELETE | `/tickets/:id` | mahasiswa | Batalkan tiket ACTIVE milik sendiri | 200, 403, 404, 409 |
| POST | `/checkin` | panitia | Check-in `{ ticket_code, event_id }` (keduanya wajib) | 200, 400, 403, 404, 409 |

Contoh cepat dengan curl:

```bash
# Login sebagai mahasiswa, simpan token
TOKEN=$(curl -s -X POST localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"mhs1@kampus.ac.id","password":"password123"}' | node -pe "JSON.parse(require('fs').readFileSync(0)).token")

# Klaim tiket event 1
curl -s -X POST localhost:3000/api/events/1/claim -H "Authorization: Bearer $TOKEN"
```

## Struktur proyek

```
client/                  React app (Vite)
  src/pages/             Login, Registrasi, Daftar Event, Tiket Saya, Panitia
  src/components/        Modal, toast, kartu scan, kartu identitas, riwayat, dll.
server/
  src/routes/            definisi endpoint saja
  src/controllers/       baca request, panggil service, kirim response
  src/services/          aturan bisnis + transaksi DB
  src/repositories/      query SQL (parameterized)
  src/middleware/        auth (JWT), requireRole, errorHandler
  sql/schema.sql         tabel, constraint, seed
  tests/                 tes node:test
```
