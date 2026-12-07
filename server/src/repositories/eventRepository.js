const pool = require('../db');

const EVENT_COLUMNS =
  'id, title, description, venue, event_date, total_quota, available_quota, created_by';

async function findAll() {
  const [rows] = await pool.execute(
    `SELECT ${EVENT_COLUMNS} FROM events ORDER BY event_date ASC, id ASC`
  );
  return rows;
}

async function findById(id) {
  const [rows] = await pool.execute(`SELECT ${EVENT_COLUMNS} FROM events WHERE id = ?`, [id]);
  return rows[0] || null;
}

// Event baru selalu dimulai dengan available_quota = total_quota.
async function create({ title, description, venue, eventDate, totalQuota, createdBy }) {
  const [result] = await pool.execute(
    `INSERT INTO events
       (title, description, venue, event_date, total_quota, available_quota, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [title, description, venue, eventDate, totalQuota, totalQuota, createdBy]
  );
  return result.insertId;
}

// Fungsi di bawah dipakai di dalam transaksi, jadi menerima koneksi (conn) dari service.

// UPDATE bersyarat: kuota hanya berkurang jika masih >= 1. Tidak ada SELECT lebih dulu,
// sehingga aman dari race condition. Mengembalikan true jika kuota berhasil dikurangi.
async function decrementAvailableQuota(conn, id) {
  const [result] = await conn.execute(
    `UPDATE events SET available_quota = available_quota - 1
     WHERE id = ? AND available_quota >= 1`,
    [id]
  );
  return result.affectedRows === 1;
}

async function existsById(conn, id) {
  const [rows] = await conn.execute('SELECT 1 FROM events WHERE id = ?', [id]);
  return rows.length > 0;
}

module.exports = { findAll, findById, create, decrementAvailableQuota, existsById };
