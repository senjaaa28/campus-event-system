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

// UPDATE bersyarat: hanya tiket ACTIVE yang bisa di-check-in, sehingga tiket
// tidak bisa check-in dua kali. Jika eventId diberikan (scan QR), tiket juga harus
// milik event itu. Potongan SQL-nya tetap; nilainya selalu lewat parameter.
// Mengembalikan true jika berhasil.
async function markCheckedIn(ticketCode, checkedInBy, eventId = null) {
  const params = [checkedInBy, ticketCode];
  let sql = `UPDATE tickets SET status = 'CHECKED_IN', checked_in_at = NOW(), checked_in_by = ?
     WHERE ticket_code = ? AND status = 'ACTIVE'`;
  if (eventId !== null) {
    sql += ' AND event_id = ?';
    params.push(eventId);
  }
  const [result] = await pool.execute(sql, params);
  return result.affectedRows === 1;
}

// Data tiket + nama mahasiswa + judul event, agar panitia bisa memverifikasi orangnya.
async function findCheckInDetails(ticketCode) {
  const [rows] = await pool.execute(
    `SELECT t.id, t.event_id, t.user_id, t.ticket_code, t.status, t.created_at,
            t.checked_in_at, t.checked_in_by,
            u.name AS student_name, e.title AS event_title
     FROM tickets t
     JOIN users u ON u.id = t.user_id
     JOIN events e ON e.id = t.event_id
     WHERE t.ticket_code = ?`,
    [ticketCode]
  );
  return rows[0] || null;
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
  findOwned,
  deleteActiveOwned,
};
