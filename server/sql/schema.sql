-- Campus Event System: skema + seed.
-- Menjalankan ulang file ini akan menghapus dan membuat ulang semua tabel.
-- Password semua akun seed: password123 (bcrypt, cost 10).

CREATE DATABASE IF NOT EXISTS campus_event
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE campus_event;

DROP TABLE IF EXISTS tickets;
DROP TABLE IF EXISTS events;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(150) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role          ENUM('mahasiswa', 'panitia') NOT NULL,
  CONSTRAINT uq_users_email UNIQUE (email)
) ENGINE = InnoDB;

CREATE TABLE events (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title           VARCHAR(200) NOT NULL,
  description     TEXT,
  venue           VARCHAR(200) NOT NULL,
  event_date      DATETIME NOT NULL,
  total_quota     INT UNSIGNED NOT NULL,
  available_quota INT UNSIGNED NOT NULL,
  created_by      INT UNSIGNED NOT NULL,
  CONSTRAINT fk_events_created_by FOREIGN KEY (created_by) REFERENCES users (id),
  CONSTRAINT chk_events_total_quota CHECK (total_quota >= 1),
  CONSTRAINT chk_events_available_quota
    CHECK (available_quota >= 0 AND available_quota <= total_quota)
) ENGINE = InnoDB;

CREATE TABLE tickets (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  event_id      INT UNSIGNED NOT NULL,
  user_id       INT UNSIGNED NOT NULL,
  ticket_code   CHAR(36) NOT NULL,
  status        ENUM('ACTIVE', 'CHECKED_IN') NOT NULL DEFAULT 'ACTIVE',
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  checked_in_at DATETIME NULL DEFAULT NULL,
  checked_in_by INT UNSIGNED NULL DEFAULT NULL,
  CONSTRAINT fk_tickets_event FOREIGN KEY (event_id) REFERENCES events (id),
  CONSTRAINT fk_tickets_user FOREIGN KEY (user_id) REFERENCES users (id),
  CONSTRAINT fk_tickets_checked_in_by FOREIGN KEY (checked_in_by) REFERENCES users (id),
  CONSTRAINT uq_tickets_code UNIQUE (ticket_code),
  CONSTRAINT uq_tickets_event_user UNIQUE (event_id, user_id)
) ENGINE = InnoDB;

-- Seed: 1 panitia, 3 mahasiswa, 1 event kuota 5 (id 1), ditambah 6 event contoh.
INSERT INTO users (name, email, password_hash, role) VALUES
  ('Panitia Kampus', 'panitia@kampus.ac.id',
   '$2b$10$iFkXau6Ht0Za7ulcvRGu2OUboGJ9eclCYAbm0ZgpzMJeLPjQreO2C', 'panitia'),
  ('Mahasiswa Satu', 'mhs1@kampus.ac.id',
   '$2b$10$iFkXau6Ht0Za7ulcvRGu2OUboGJ9eclCYAbm0ZgpzMJeLPjQreO2C', 'mahasiswa'),
  ('Mahasiswa Dua', 'mhs2@kampus.ac.id',
   '$2b$10$iFkXau6Ht0Za7ulcvRGu2OUboGJ9eclCYAbm0ZgpzMJeLPjQreO2C', 'mahasiswa'),
  ('Mahasiswa Tiga', 'mhs3@kampus.ac.id',
   '$2b$10$iFkXau6Ht0Za7ulcvRGu2OUboGJ9eclCYAbm0ZgpzMJeLPjQreO2C', 'mahasiswa');

INSERT INTO events (title, description, venue, event_date, total_quota, available_quota, created_by)
VALUES ('Seminar Teknologi 2026', 'Seminar tentang tren teknologi terbaru.',
        'Aula Utama', '2026-12-20 09:00:00', 5, 5, 1);

-- Event contoh untuk tampilan. "Lomba Coding" sengaja berkuota 2 (hampir habis).
INSERT INTO events (title, description, venue, event_date, total_quota, available_quota, created_by)
VALUES
  ('Konser Kampus: Harmoni Malam',
   'Malam musik bersama band-band mahasiswa dan bintang tamu spesial.',
   'Lapangan Utama', '2026-12-19 19:00:00', 150, 150, 1),
  ('Workshop UI/UX untuk Pemula',
   'Belajar riset pengguna, wireframe, dan prototipe langsung praktik.',
   'Lab Komputer 3', '2026-12-22 13:00:00', 30, 30, 1),
  ('Lomba Coding Antar Prodi',
   'Adu cepat memecahkan soal algoritma. Hadiah total jutaan rupiah.',
   'Gedung Informatika Lt. 2', '2027-01-09 08:00:00', 2, 2, 1),
  ('Bazar Kuliner & UMKM Mahasiswa',
   'Puluhan stan makanan, minuman, dan produk kreatif buatan mahasiswa.',
   'Plaza Kampus', '2027-01-16 10:00:00', 80, 80, 1),
  ('Talkshow Karier: Dari Kampus ke Startup',
   'Cerita alumni yang membangun dan bekerja di startup teknologi.',
   'Auditorium', '2027-01-23 14:00:00', 60, 60, 1),
  ('Seminar Nasional AI & Masa Depan Kerja',
   'Pakar industri dan akademisi membahas dampak AI pada dunia kerja.',
   'Aula Utama', '2027-01-30 09:00:00', 100, 100, 1);
