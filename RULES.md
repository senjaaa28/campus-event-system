# Rules - Campus Event System

- Ikuti REQUIREMENTS.md dan ARCHITECTURE.md. Jangan tambah fitur di luar daftar.
- Route tidak berisi logika bisnis. Aturan bisnis hanya di services. SQL hanya di repositories.
- Semua query SQL parameterized (`?`). Dilarang menyusun SQL dengan string dari input.
- Operasi yang mengubah lebih dari satu tabel wajib dalam satu transaksi dengan rollback.
- Pengurangan kuota wajib pakai UPDATE bersyarat, bukan SELECT lalu UPDATE.
- Naming: camelCase untuk JS, snake_case untuk kolom DB.
- Validasi input di backend. Error pakai format `{ "error": "..." }` dan status code sesuai tabel acceptance.
- Jangan kirim pesan error SQL atau stack trace ke client.
- Secret (JWT secret, password DB) di `.env`, jangan di-commit. Sediakan `.env.example`.
- Satu task per prompt. Setelah selesai: jalankan, uji, centang di TASKS.md, commit.
- Tidak ada kode mati, console.log debug, atau TODO tanpa penjelasan.