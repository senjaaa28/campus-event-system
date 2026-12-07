# Tasks

## 1. Setup
- [x] Inisialisasi /server (Express, mysql2, bcrypt, jsonwebtoken, dotenv) dan /client (Vite React)
- [x] .env.example, .gitignore, db.js (pool)

## 2. Database
- [x] schema.sql: users, events, tickets + constraint
- [x] Seed: 1 panitia, 3 mahasiswa, 1 event kuota 5

## 3. Auth
- [x] POST /api/auth/login (bcrypt + JWT)
- [x] Middleware auth dan requireRole

## 4. Event
- [x] GET /api/events, GET /api/events/:id
- [x] POST /api/events (panitia, validasi)

## 5. Tiket (inti)
- [x] POST /api/events/:id/claim (transaksi atomik)
- [x] GET /api/tickets/me
- [x] POST /api/checkin

## 6. Tes
- [x] Tes klaim: sukses, habis, duplikat, event tidak ada
- [x] Tes check-in: sukses, kode dipakai, kode tidak ada
- [x] Tes konkurensi: 100 klaim paralel, kuota 5 -> tepat 5 sukses, kuota akhir 0

## 7. Client
- [x] Halaman login
- [x] Daftar event + tombol Klaim (tampilkan pesan "kuota habis")
- [x] Halaman Tiket Saya (QR dari ticket_code)
- [x] Halaman Panitia: buat event + check-in

## 8. Final
- [ ] README (cara install dan jalankan)
- [ ] Siapkan demo: jalankan tes konkurensi di depan dosen

## 9. Registrasi
- [x] Backend: POST /api/auth/register (validasi, bcrypt, role selalu mahasiswa, 409 email duplikat)
- [x] Tes registrasi: sukses, email duplikat, password pendek, email tidak valid, role panitia diabaikan
- [x] Halaman client: Daftar (tautan dari/ke login, pesan sukses dan error)

## 10. Edit Event
- [x] Backend: PUT /api/events/:id (panitia, validasi, UPDATE kuota bersyarat atomik, 409 jika di bawah tiket terklaim)
- [x] Tes edit: sukses, kuota naik, kuota turun aman, di bawah terklaim, mahasiswa, tidak ada, judul kosong, konkurensi
- [x] Client: tombol Edit di kartu event untuk panitia, form terisi, pesan error jelas

## 11. Batal Tiket
- [x] Backend: DELETE /api/tickets/:id (mahasiswa, transaksi: DELETE bersyarat ACTIVE lalu kuota +1)
- [x] Tes batal: sukses + kuota +1, tiket orang lain 404, sudah check-in 409, batal paralel, klaim ulang
- [x] Client: tombol Batalkan Tiket + dialog konfirmasi, kartu hilang beranimasi, toast

## 12. Hapus Event
- [x] Backend: DELETE /api/events/:id (panitia, 404 tidak ada, 409 masih punya tiket)
- [x] Tes hapus: event kosong sukses, event bertiket 409, mahasiswa 403, event tidak ada 404
- [x] Client: tombol Hapus di samping Edit + dialog konfirmasi berisi judul event, pesan 409 jelas

## 13. Scan QR
- [x] Dokumen: FR-11, BR-11, BR-12, acceptance criteria, kolom checked_in_by, event_id opsional
- [x] Database: kolom tickets.checked_in_by (nullable, FK users.id)
- [x] Backend: POST /api/checkin dengan event_id opsional, catat checked_in_by, 409 event lain, respons berisi nama mahasiswa + judul event
- [x] Tes: checked_in_by tercatat, event lain 409 + tetap ACTIVE, check-in paralel 1x 200 1x 409, kode tidak ada 404, mahasiswa 403
- [x] Client: kartu Scan QR (html5-qrcode) di samping check-in manual, anti kirim ganda, kartu hasil, error izin kamera, kamera berhenti saat keluar

## 14. Data Pemilik Tiket dan Riwayat Check-in
- [x] Dokumen: FR-12, FR-13, BR-13, acceptance criteria, respons check-in, GET /api/events/:id/checkins
- [x] Backend: respons check-in (200 dan 409) memuat data pemilik tanpa password_hash, endpoint riwayat check-in (panitia, 404, terbaru di atas, jumlah hadir vs terklaim)
- [x] Tes: data pemilik benar tanpa password_hash, 409 sudah dipakai memuat nama + waktu pertama, riwayat benar dan terurut, mahasiswa 403, event tidak ada 404
- [x] Client: kartu identitas hasil check-in (avatar inisial, tetap tampil sampai berikutnya/ditutup), panel Riwayat Check-in dengan penghitung hadir, muat ulang otomatis
