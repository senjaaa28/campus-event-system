# Skrip Demo 5 Menit: Campus Event System

Fokus demo: sistem tetap benar pada **kasus-kasus sulit**, yaitu kuota habis, klaim ganda, 100 klaim
bersamaan, check-in ganda, dan tiket event lain. Fitur dasar cukup terlihat sambil lalu.

Kolom **Ucapkan** adalah contoh kalimat; tidak perlu dihafal kata per kata.

---

## Persiapan (sebelum dosen datang, ±10 menit)

1. **Reset database** agar ID dan kuota sesuai skrip ini:
   ```bash
   "C:/laragon/bin/mysql/mysql-8.0.30-winx64/bin/mysql.exe" -u root < server/sql/schema.sql
   ```
   Hasil: event **Seminar Teknologi 2026** (id 1, kuota 5) dan **Lomba Coding Antar Prodi** (id 4,
   kuota 2) masih kosong.
2. **Jalankan aplikasi** di dua terminal: `cd server && npm run dev` dan `cd client && npm run dev`.
3. **Siapkan 4 sesi login.** Token disimpan per browser, jadi pakai dua browser, masing-masing dengan
   jendela biasa dan jendela privat:

   | Jendela | Akun |
   |---|---|
   | Chrome biasa | `mhs1@kampus.ac.id` |
   | Chrome Incognito | `mhs2@kampus.ac.id` |
   | Edge biasa | `mhs3@kampus.ac.id` |
   | Edge InPrivate | `panitia@kampus.ac.id` |

   Semua password: `password123`.
4. **Untuk scan QR**, QR tiket harus berada di layar lain karena webcam laptop tidak bisa memindai
   layarnya sendiri. Pilih salah satu cara berikut, lalu uji sekali:
   - buka akun mhs1 di HP (`cd client && npm run dev -- --host`, lalu buka alamat Network dari HP);
   - atau, setelah langkah 1 demo, foto/screenshot QR mhs1 ke HP.

   **Rencana cadangan:** pakai kartu **Check-in Manual** dan tempel kode tiket yang tampil di bawah
   QR di halaman Tiket Saya. Hasil dan kartunya sama persis dengan scan.
5. Siapkan terminal ketiga di folder `server` untuk tes konkurensi dan curl. Simpan token mhs1:
   ```bash
   TOKEN=$(curl -s -X POST localhost:3000/api/auth/login -H "Content-Type: application/json" \
     -d '{"email":"mhs1@kampus.ac.id","password":"password123"}' \
     | node -pe "JSON.parse(require('fs').readFileSync(0)).token")
   ```
6. **Jendela mhs3** (Edge biasa): buka Daftar Event dan biarkan terbuka. Kartu *Lomba Coding* harus
   menampilkan **sisa 2** saat demo dimulai. Jangan di-refresh sampai langkah 1c.

---

## 0:00 – 0:30 · Pembuka

| Langkah | Ucapkan | Hasil yang diharapkan |
|---|---|---|
| Tampilkan Daftar Event di jendela mhs1. | "Ini sistem tiket event kampus. Mahasiswa klaim tiket berkuota, panitia check-in dengan scan QR. Yang ingin saya tunjukkan adalah sistem tetap benar di kasus sulit: kuota rebutan, klaim ganda, dan check-in ganda." | Daftar event dengan sisa kuota per event. |

## 0:30 – 1:30 · Kuota habis

| Langkah | Ucapkan | Hasil yang diharapkan |
|---|---|---|
| **1a.** mhs1: klik **Klaim** di *Lomba Coding* (kuota 2). | "Lomba Coding kuotanya cuma 2." | Konfeti dan toast "Tiket berhasil diklaim!". Kartu berubah jadi **✅ Tiket Anda**, sisa 1. |
| **1b.** mhs2: klaim *Lomba Coding*. | "Mahasiswa kedua mengambil kuota terakhir." | Berhasil, sisa **0**. |
| **1c.** mhs3: halamannya masih menampilkan sisa 2 karena dibuka sebelum kuota habis. Klik **Klaim**. | "Mahasiswa ketiga melihat data lama, jadi tombolnya masih aktif. Yang menentukan adalah server, bukan tampilan." | Toast merah **"Maaf, kuota event ini sudah habis."** Kartu otomatis berubah jadi **Kuota Habis**. |
| Jelaskan singkat. | "Pengurangan kuota memakai satu UPDATE bersyarat `available_quota >= 1`, bukan baca-dulu-lalu-kurangi. Database juga punya CHECK supaya kuota tidak pernah minus." | — |

## 1:30 – 2:00 · Klaim ganda

| Langkah | Ucapkan | Hasil yang diharapkan |
|---|---|---|
| **2a.** mhs1: klaim *Seminar Teknologi 2026*. | "Di UI, event yang sudah diklaim tidak bisa diklaim lagi. Tapi orang bisa saja memanggil API langsung." | Berhasil, kartu jadi **✅ Tiket Anda**. |
| **2b.** Terminal: `curl -s -X POST localhost:3000/api/events/1/claim -H "Authorization: Bearer $TOKEN"` | "Saya kirim klaim kedua langsung ke API, melewati UI." | `{"error":"Anda sudah punya tiket untuk event ini"}` (409). |
| Jelaskan singkat. | "Ada UNIQUE (event_id, user_id) di tabel tiket. Klaim dan pengurangan kuota satu transaksi, jadi saat INSERT gagal, kuota yang sempat dikurangi ikut di-rollback." | Refresh: sisa Seminar tetap **4**, bukan 3. |

## 2:00 – 3:00 · Tes konkurensi 100 klaim

| Langkah | Ucapkan | Hasil yang diharapkan |
|---|---|---|
| **3.** Terminal: `node --test tests/concurrency.test.js` | "Ini kasus terberat: 100 mahasiswa menekan Klaim di detik yang sama untuk event berkuota 5. Tes ini membuat 100 akun dan menembak 100 request sekaligus ke server sungguhan, dengan database MySQL asli." | Baris diagnostik: **`hasil: 5x 201, 95x 409, available_quota akhir 0, tiket di tabel 5`**, lalu `✔ 100 klaim paralel, kuota 5: tepat 5 sukses`. |
| Jelaskan singkat. | "Kalau kodenya baca-dulu-lalu-kurangi, beberapa request membaca sisa 1 bersamaan dan tiket yang terbit lebih dari 5. Di sini InnoDB mengunci baris event saat UPDATE, jadi tepat 5 yang lolos. Data tes dihapus otomatis setelah selesai." | — |

*(Opsional bila ada waktu: `npm test` menjalankan semua 47 tes, ±7 detik.)*

## 3:00 – 4:30 · Check-in: sukses, ganda, dan tiket event lain

Gunakan jendela panitia → menu **Panitia**. Pilih event **Lomba Coding Antar Prodi** di kartu Scan QR
(pilihan ini otomatis berlaku juga untuk form manual dan panel riwayat).

| Langkah | Ucapkan | Hasil yang diharapkan |
|---|---|---|
| **4a.** Klik **Mulai Scan** dan izinkan kamera. Pindai QR tiket **Lomba Coding** milik mhs1. | "Panitia memilih event yang sedang dilayani, lalu memindai." | Kartu identitas **hijau ✅ Check-in berhasil**: avatar inisial, **Mahasiswa Satu**, email, Lomba Coding, kode singkat, waktu, "oleh Panitia Kampus". Riwayat: **1 dari 2 hadir**. |
| **4b.** Pindai QR yang sama lagi (tunggu 3 detik). | "Bagaimana kalau tiket yang sama dipakai dua kali, misalnya di-screenshot dan dibagikan ke teman?" | Kartu **merah ❌ Check-in ditolak**: "Tiket sudah dipakai untuk check-in", dengan keterangan **sudah check-in jam … oleh Panitia Kampus**. Riwayat tetap 1. |
| Jelaskan singkat. | "Check-in adalah satu UPDATE bersyarat `status = 'ACTIVE'`. Dua scan bersamaan pun hanya satu yang lolos, dan ada tesnya. Di client, kode yang sama juga diabaikan 3 detik agar tidak terkirim berkali-kali." | — |
| **4c.** Masih di event *Lomba Coding*, pindai QR tiket **Seminar Teknologi** milik mhs1. | "Sekarang tiketnya sah, tapi untuk event lain. Misalnya mahasiswa salah antre di pintu." | Kartu **merah**: **"Tiket ini untuk event lain."**, nama **Mahasiswa Satu**, event **Seminar Teknologi 2026 (event asli tiket ini)**. |
| **4d.** Ganti pilihan event ke *Seminar Teknologi 2026*, lalu pindai tiket Seminar yang sama. | "Tiketnya tidak ikut hangus. Statusnya tetap ACTIVE, jadi di event yang benar tetap bisa masuk." | Kartu **hijau** dan riwayat Seminar: **1 dari 1 hadir**. |

Bila kamera bermasalah: lakukan 4a–4d lewat **Check-in Manual** dengan menempel kode tiket dari
halaman Tiket Saya mhs1. Pesan dan kartunya identik.

## 4:30 – 5:00 · Riwayat dan penutup

| Langkah | Ucapkan | Hasil yang diharapkan |
|---|---|---|
| Tunjuk panel **Riwayat Check-in**. | "Panitia bisa memantau kehadiran per event: siapa, jam berapa, dan dipindai oleh panitia mana. Panel ini diperbarui otomatis setelah setiap check-in." | Daftar nama, email, jam, "oleh Panitia Kampus", terbaru di atas. |
| Penutup. | "Ringkasnya: semua aturan penting dijaga di database dan backend, bukan hanya di tampilan. Kuota dengan UPDATE bersyarat dan CHECK, klaim ganda dengan UNIQUE dan transaksi, check-in dengan UPDATE bersyarat per event. Semuanya dibuktikan oleh 47 tes otomatis." | — |

---

## Cadangan jika ditanya

| Pertanyaan | Jawaban singkat |
|---|---|
| "Kalau server mati di tengah klaim?" | Pengurangan kuota dan INSERT tiket ada dalam satu transaksi. Kalau gagal di tengah, keduanya batal (rollback). |
| "Bisakah mahasiswa membuat akun panitia?" | Tidak. Registrasi selalu membuat role mahasiswa, field `role` di request diabaikan, dan ada tesnya. |
| "Bagaimana password disimpan?" | Hash bcrypt. API tidak pernah mengirim `password_hash`, dan ini juga dicek di tes. |
| "Kalau panitia menurunkan kuota di bawah tiket terklaim?" | Ditolak 409. Edit kuota satu UPDATE bersyarat: kuota baru ≥ tiket terklaim. |
| "Kalau tiket dibatalkan dua kali bersamaan?" | Hanya satu yang berhasil, dan kuota hanya +1 (tes `batal dua kali paralel`). |
| "Bisa hapus event yang sudah ada tiketnya?" | Tidak, 409. Ada foreign key tanpa CASCADE sebagai pengaman terakhir. |
| "SQL injection?" | Semua query parameterized (`?`), tidak ada SQL yang disusun dari input. |

## Setelah demo

Jalankan lagi `schema.sql` (langkah Persiapan 1) bila ingin mengembalikan data ke kondisi awal.
