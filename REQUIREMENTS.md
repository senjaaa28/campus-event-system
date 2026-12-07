# Requirements - Campus Event System

## Ringkasan
Sistem pendaftaran event kampus dengan tiket berkuota terbatas dan check-in QR.
Pengguna: Mahasiswa, Panitia.

## Functional Requirements
- FR-01: Login (email + password). Role: `mahasiswa` atau `panitia`.
- FR-02: Semua pengguna login dapat melihat daftar event dan detail event (termasuk sisa kuota).
- FR-03: Panitia dapat membuat event (judul, deskripsi, lokasi, tanggal, kuota).
- FR-04: Mahasiswa dapat mengklaim 1 tiket per event.
- FR-05: Mahasiswa dapat melihat tiket miliknya beserta kode tiket (ditampilkan sebagai QR).
- FR-06: Panitia dapat check-in tiket dengan memilih event lalu memasukkan atau memindai kode tiket.
- FR-07: Registrasi mahasiswa: pengguna baru dapat membuat akun dengan nama, email, dan password.
- FR-08: Panitia dapat mengedit event (judul, deskripsi, lokasi, tanggal, kuota total).
- FR-09: Mahasiswa dapat membatalkan tiket miliknya.
- FR-10: Panitia dapat menghapus event.
- FR-11: Panitia dapat memindai QR tiket dengan kamera untuk check-in, setelah memilih event yang
  sedang dilayani. Hasil scan menampilkan nama mahasiswa dan judul event.
- FR-12: Setelah check-in atau scan, panitia melihat data pemilik tiket (nama, email, kode tiket,
  judul event, waktu check-in, panitia yang memindai). Jika ditolak karena sudah dipakai, panitia
  melihat siapa pemiliknya, kapan check-in sebelumnya, dan siapa yang memindai waktu itu. Jika
  ditolak karena tiket event lain, panitia melihat nama pemilik dan judul event asli tiket itu.
- FR-13: Panitia melihat riwayat check-in per event (nama, email, waktu, panitia yang memindai,
  terbaru di atas) beserta jumlah hadir dibanding jumlah tiket terklaim.

## Business Rules
- BR-01: Kuota tidak pernah boleh kurang dari 0.
- BR-02: Satu mahasiswa maksimal 1 tiket per event.
- BR-03: Klaim ditolak jika kuota habis.
- BR-04: Satu tiket hanya bisa check-in sekali.
- BR-05: Hanya `panitia` yang boleh membuat event dan check-in.
- BR-06: Pengurangan kuota dan pembuatan tiket harus atomik (all-or-nothing).
- BR-07: Registrasi hanya membuat akun mahasiswa, role panitia tidak bisa dibuat lewat registrasi.
- BR-08: Saat edit, kuota total baru tidak boleh lebih kecil dari jumlah tiket yang sudah terklaim
  (total_quota - available_quota). Sisa kuota disesuaikan dengan selisihnya, sehingga
  available_quota baru = kuota total baru - tiket terklaim. Perubahan ini atomik.
- BR-09: Hanya tiket berstatus ACTIVE milik sendiri yang bisa dibatalkan. Penghapusan tiket dan
  pengembalian kuota (+1) terjadi atomik dalam satu transaksi, dan kuota hanya bertambah sekali
  walaupun pembatalan dikirim berulang/bersamaan.
- BR-10: Event yang masih punya tiket (ACTIVE maupun CHECKED_IN) tidak boleh dihapus.
- BR-11: Setiap check-in (scan QR maupun manual) wajib menyebut event yang dipilih panitia
  (event_id), dan tiket hanya sah untuk event itu. Tiket event lain ditolak dan statusnya tetap
  ACTIVE. Check-in tanpa event_id ditolak (400).
- BR-12: Setiap check-in mencatat panitia yang melakukannya (tickets.checked_in_by).
- BR-13: Data pemilik tiket hanya untuk panitia, dan respons tidak pernah memuat password_hash.

## Non-Functional Requirements
- NFR-01: Konkurensi: 100 request klaim bersamaan untuk sisa kuota 5 menghasilkan tepat 5 sukses.
- NFR-02: Password disimpan sebagai hash (bcrypt).
- NFR-03: Semua query memakai parameterized query.
- NFR-04: Error tidak membocorkan SQL atau stack trace.

## Acceptance Criteria
| Endpoint | Kondisi | Status |
|---|---|---|
| POST /api/auth/login | kredensial benar | 200 + token |
| POST /api/auth/login | kredensial salah | 401 |
| POST /api/auth/register | data valid | 201, role mahasiswa, tanpa password_hash |
| POST /api/auth/register | body berisi role panitia | 201, role tetap mahasiswa |
| POST /api/auth/register | email sudah terdaftar | 409 |
| POST /api/auth/register | nama kosong, email tidak valid, atau password < 8 karakter | 400 |
| POST /api/events | bukan panitia | 403 |
| POST /api/events | data tidak valid (kuota < 1, judul kosong) | 400 |
| PUT /api/events/:id | panitia, data valid | 200, sisa kuota = kuota baru - tiket terklaim |
| PUT /api/events/:id | tanpa token | 401 |
| PUT /api/events/:id | bukan panitia | 403 |
| PUT /api/events/:id | event tidak ada | 404 |
| PUT /api/events/:id | data tidak valid (kuota < 1, judul kosong) | 400 |
| PUT /api/events/:id | kuota baru lebih kecil dari tiket terklaim | 409 |
| DELETE /api/events/:id | panitia, event tanpa tiket | 200, event terhapus |
| DELETE /api/events/:id | event masih punya tiket | 409 |
| DELETE /api/events/:id | event tidak ada | 404 |
| DELETE /api/events/:id | bukan panitia | 403 |
| POST /api/events/:id/claim | berhasil | 201, kuota -1 |
| POST /api/events/:id/claim | event tidak ada | 404 |
| POST /api/events/:id/claim | kuota habis | 409 |
| POST /api/events/:id/claim | sudah punya tiket event ini | 409 |
| DELETE /api/tickets/:id | tiket ACTIVE milik sendiri | 200, tiket terhapus, kuota +1 |
| DELETE /api/tickets/:id | tiket tidak ada atau milik orang lain | 404 |
| DELETE /api/tickets/:id | tiket sudah CHECKED_IN | 409 |
| DELETE /api/tickets/:id | bukan mahasiswa | 403 |
| DELETE /api/tickets/:id | dua pembatalan bersamaan | 1x 200, kuota hanya +1 |
| POST /api/checkin | kode valid, belum dipakai | 200, status CHECKED_IN, checked_in_by = panitia, berisi nama + email pemilik, kode tiket, judul event, waktu check-in, nama panitia; tanpa password_hash |
| POST /api/checkin | tiket milik event lain | 409 "Tiket ini untuk event lain" + nama pemilik dan judul event asli, tiket tetap ACTIVE |
| POST /api/checkin | dua check-in bersamaan untuk kode yang sama | 1x 200, 1x 409 |
| POST /api/checkin | bukan panitia | 403 |
| POST /api/checkin | tanpa event_id | 400 |
| POST /api/checkin | event_id bukan bilangan bulat positif | 400 |
| POST /api/checkin | kode sudah dipakai | 409 + nama pemilik, waktu check-in pertama, nama panitia yang memindai |
| POST /api/checkin | kode tidak ada | 404 |
| GET /api/events/:id/checkins | panitia | 200, tiket CHECKED_IN terbaru di atas (nama, email, waktu, panitia) + jumlah hadir dan jumlah terklaim |
| GET /api/events/:id/checkins | bukan panitia | 403 |
| GET /api/events/:id/checkins | event tidak ada | 404 |
| Tes konkurensi | 100 klaim, kuota 5 | 5x 201, 95x 409, kuota akhir 0 |

## Di luar ruang lingkup
Pembayaran, email, refresh token, pagination.