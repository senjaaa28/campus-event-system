const pool = require('../db');

const TICKET_COLUMNS =
  'id, event_id, user_id, ticket_code, status, created_at, checked_in_at, checked_in_by';

// Dipakai di dalam transaksi klaim, jadi menerima koneksi (conn) dari service.
async function create(conn, { eventId, userId, ticketCode }) {
  const [result] = await conn.execute(
    'INSERT INTO tickets (event_id, user_id, ticket_code) VALUES (?, ?, ?)',
    [eventId, userId, ticketCode]
  );
  return result.insertId;
}

async function findById(conn, id) {
  const [rows] = await conn.execute(`SELECT ${TICKET_COLUMNS} FROM tickets WHERE id = ?`, [id]);
  return rows[0] || null;
}

async function findByCode(ticketCode) {
  const [rows] = await pool.execute(
    `SELECT ${TICKET_COLUMNS} FROM tickets WHERE ticket_code = ?`,
    [ticketCode]
  );
  return rows[0] || null;
}

async function findByUser(userId) {
  const [rows] = await pool.execute(
    `SELECT t.id, t.event_id, t.ticket_code, t.status, t.created_at, t.checked_in_at,
            e.title AS event_title, e.venue AS event_venue, e.event_date
     FROM tickets t
     JOIN events e ON e.id = t.event_id
     WHERE t.user_id = ?
     ORDER BY e.event_date ASC, t.id ASC`,
    [userId]
  );
  return rows;
}

// UPDATE bersyarat: hanya tiket ACTIVE milik event yang dipilih yang bisa di-check-in,
// sehingga tiket tidak bisa check-in dua kali atau di event lain. Mengembalikan true jika berhasil.
async function markCheckedIn(ticketCode, checkedInBy, eventId) {
  const [result] = await pool.execute(
    `UPDATE tickets SET status = 'CHECKED_IN', checked_in_at = NOW(), checked_in_by = ?
     WHERE ticket_code = ? AND status = 'ACTIVE' AND event_id = ?`,
    [checkedInBy, ticketCode, eventId]
  );
  return result.affectedRows === 1;
}

// Data tiket + pemilik + event + panitia yang memindai, agar panitia bisa memverifikasi
// orangnya. Kolom users dipilih satu per satu sehingga password_hash tidak pernah ikut.
async function findCheckInDetails(ticketCode) {
  const [rows] = await pool.execute(
    `SELECT t.id, t.event_id, t.user_id, t.ticket_code, t.status, t.created_at,
            t.checked_in_at, t.checked_in_by,
            u.name AS student_name, u.email AS student_email,
            e.title AS event_title, p.name AS checked_in_by_name
     FROM tickets t
     JOIN users u ON u.id = t.user_id
     JOIN events e ON e.id = t.event_id
     LEFT JOIN users p ON p.id = t.checked_in_by
     WHERE t.ticket_code = ?`,
    [ticketCode]
  );
  return rows[0] || null;
}

// Dua fungsi riwayat check-in di bawah dibaca dalam satu snapshot (conn) agar
// jumlah dan daftarnya konsisten.

// Ringkasan event: judul, jumlah tiket terklaim, jumlah sudah check-in. null jika event tidak ada.
async function findCheckinSummary(conn, eventId) {
  const [rows] = await conn.execute(
    `SELECT e.id AS event_id, e.title AS event_title,
            COUNT(t.id) AS claimed_count,
            COUNT(CASE WHEN t.status = 'CHECKED_IN' THEN 1 END) AS checked_in_count
     FROM events e
     LEFT JOIN tickets t ON t.event_id = e.id
     WHERE e.id = ?
     GROUP BY e.id, e.title`,
    [eventId]
  );
  return rows[0] || null;
}

// Tiket CHECKED_IN untuk satu event, terbaru di atas.
async function findCheckinsByEvent(conn, eventId) {
  const [rows] = await conn.execute(
    `SELECT t.id AS ticket_id, t.ticket_code, t.checked_in_at,
            u.name AS student_name, u.email AS student_email,
            p.name AS checked_in_by_name
     FROM tickets t
     JOIN users u ON u.id = t.user_id
     LEFT JOIN users p ON p.id = t.checked_in_by
     WHERE t.event_id = ? AND t.status = 'CHECKED_IN'
     ORDER BY t.checked_in_at DESC, t.id DESC`,
    [eventId]
  );
  return rows;
}

// Dua fungsi di bawah dipakai di dalam transaksi batal tiket, jadi menerima koneksi (conn).

// Tiket milik user tertentu (event_id + status), atau null jika tidak ada/milik orang lain.
// lock: true memakai locking read (FOR SHARE) agar membaca data terkini, bukan snapshot transaksi.
async function findOwned(conn, id, userId, { lock = false } = {}) {
  const sql = 'SELECT id, event_id, status FROM tickets WHERE id = ? AND user_id = ?';
  const [rows] = await conn.execute(lock ? `${sql} FOR SHARE` : sql, [id, userId]);
  return rows[0] || null;
}

// DELETE bersyarat: hanya tiket ACTIVE milik user ini. Mengembalikan true jika terhapus.
async function deleteActiveOwned(conn, id, userId) {
  const [result] = await conn.execute(
    `DELETE FROM tickets WHERE id = ? AND user_id = ? AND status = 'ACTIVE'`,
    [id, userId]
  );
  return result.affectedRows === 1;
}

module.exports = {
  create,
  findById,
  findByCode,
  findByUser,
  markCheckedIn,
  findCheckInDetails,
  findCheckinSummary,
  findCheckinsByEvent,
  findOwned,
  deleteActiveOwned,
};
