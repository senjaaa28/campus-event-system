1. Baca @REQUIREMENTS.md @ARCHITECTURE.md @RULES.md @TASKS.md, lalu kerjakan hanya Task 1 (Setup) dengan struktur folder sesuai ARCHITECTURE.md. Pastikan server dan client bisa dijalankan, centang di TASKS.md, commit, lalu berhenti.

2. Lanjut ke Task 2 (Database). Buat schema.sql dan seed sesuai skema di ARCHITECTURE.md: 1 panitia, mhs1 sampai mhs3 (password password123, di-hash bcrypt), dan beberapa event contoh. Saya pakai MySQL Laragon (root tanpa password). Jalankan lalu tunjukkan tabelnya. Centang dan commit.

3. Kerjakan Task 3 (Auth) dan Task 9 (Registrasi): login dengan bcrypt + JWT, middleware auth dan requireRole, serta register yang role-nya selalu mahasiswa (password minimal 8 karakter, respons tanpa password_hash). Pisahkan route, service, dan repository sesuai RULES.md. Uji dengan curl untuk kasus sukses dan gagal (401, 400, 409), tampilkan status code-nya. Centang dan commit.

4. Kerjakan Task 4, 10, dan 12 (Event): daftar, detail, buat, edit, dan hapus event. Buat, edit, dan hapus hanya untuk panitia. Saat edit, kuota total tidak boleh di bawah jumlah tiket terklaim dan available_quota disesuaikan dengan satu UPDATE bersyarat. Event yang masih punya tiket tidak boleh dihapus (409). Uji dengan curl termasuk 401, 403, 404, 400, dan 409. Centang dan commit.

5. Sekarang bagian inti: Task 5 (klaim tiket dan GET /api/tickets/me) dan Task 11 (batal tiket). Ikuti "Alur klaim tiket" di ARCHITECTURE.md: satu transaksi dengan UPDATE kuota bersyarat, bukan SELECT lalu UPDATE. Batal tiket hanya untuk tiket ACTIVE dan mengembalikan kuota +1 secara atomik. Pastikan /tickets/me mengembalikan id tiket, bukan id event. Uji klaim sukses, klaim ulang, kuota habis, batal, dan batal dua kali dengan curl. Centang dan commit.

6. Kerjakan check-in di backend (bagian dari Task 5, Task 13, dan Task 14): POST /api/checkin dengan event_id wajib, tiket event lain ditolak, kode yang sudah dipakai ditolak, dan checked_in_by dicatat dalam satu UPDATE bersyarat. Respons memuat nama dan email pemilik tiket (tanpa password_hash). Tambahkan juga GET /api/events/:id/checkins untuk riwayat. Uji dengan curl semua kasusnya. Centang dan commit.

7. Kerjakan Task 6 (Tes) memakai node:test, plus script npm test dan dev. Tes membuat dan membersihkan datanya sendiri. Cakup klaim, batal, check-in, registrasi, edit, dan hapus, serta tes konkurensi: 100 mahasiswa klaim paralel untuk event berkuota 5, hasilnya harus tepat 5 sukses, 95 ditolak, dan kuota akhir 0. Jalankan npm test dan tampilkan hasilnya. Centang dan commit.

8. Kerjakan Task 7 (Client) bagian dasar: login, daftar akun, daftar event dengan tombol Klaim, Tiket Saya (QR dari ticket_code), dan halaman Panitia untuk membuat event. React dengan CSS biasa, satu library tambahan qrcode.react, proxy Vite ke backend, menu sesuai role. Jangan ubah backend. Pastikan npm run build lolos, centang, dan commit.

9. Lengkapi client untuk Task 9 sampai 12: penanda "Tiket Anda" pada event yang sudah diklaim, tombol Batalkan Tiket, serta Edit dan Hapus event untuk panitia. Pakai dialog konfirmasi bergaya modal, tombol nonaktif untuk event yang kuotanya habis, dan toast untuk pesan error. Backend jangan diubah. Pastikan build lolos, centang, dan commit.

10. Kerjakan sisi client Task 13 dan 14 di halaman Panitia: dropdown pilih event, Scan QR lewat kamera (library html5-qrcode), form check-in manual, kartu identitas hasil scan (hijau jika berhasil, merah jika ditolak), dan panel Riwayat Check-in. Cegah pengiriman ganda dan tangani error izin kamera. Backend jangan diubah. Pastikan build lolos, centang, dan commit.

11. Percantik tampilan client tanpa mengubah logika: gaya cerah, soft, dan ceria dengan animasi halus, layout penuh seperti landing page (hero, statistik, grid kartu, footer), dan progress bar kuota berwarna. Pasang juga client/public/logo-uinsi.png di navbar, login, footer, dan favicon dengan rasio aslinya. Pastikan responsif dan npm test masih lulus. Commit.

12. Terakhir Task 8 (Final): tulis README.md (stack, instalasi, setup database, .env, cara menjalankan, akun uji, fitur, endpoint, npm test) dan DEMO.md berisi skrip demo 5 menit yang fokus ke edge case. Hapus client/README.md bawaan, kode mati, dan console.log debug, lalu pastikan semua checkbox di TASKS.md tercentang. Commit.