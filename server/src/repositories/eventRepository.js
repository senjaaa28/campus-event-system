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

// Edit event dalam satu UPDATE bersyarat (BR-08), aman terhadap klaim yang berjalan bersamaan:
// - WHERE memastikan kuota baru >= tiket terklaim (total_quota - available_quota).
// - available_quota di-SET lebih dulu, saat total_quota masih bernilai lama (MySQL
//   mengevaluasi SET dari kiri ke kanan), sehingga hasilnya = kuota baru - tiket terklaim.
// - CAST ke SIGNED agar pengurangan kolom UNSIGNED tidak error saat hasil antaranya negatif.
// Mengembalikan true jika baris cocok dan diperbarui.
async function update(id, { title, description, venue, eventDate, totalQuota }) {
  const [result] = await pool.execute(
    `UPDATE events
     SET title = ?, description = ?, venue = ?, event_date = ?,
         available_quota = CAST(available_quota AS SIGNED) + ? - CAST(total_quota AS SIGNED),
         total_quota = ?
     WHERE id = ?
       AND ? >= CAST(total_quota AS SIGNED) - CAST(available_quota AS SIGNED)`,
    [title, description, venue, eventDate, totalQuota, totalQuota, id, totalQuota]
  );
  return result.affectedRows === 1;
}

// Hapus event hanya jika belum punya tiket (BR-10). Mengembalikan true jika terhapus.
// FK tickets.event_id tetap menolak penghapusan bila ada tiket yang masuk bersamaan.
async function removeIfNoTickets(id) {
  const [result] = await pool.execute(
    `DELETE FROM events
     WHERE id = ? AND NOT EXISTS (SELECT 1 FROM tickets WHERE event_id = ?)`,
    [id, id]
  );
  return result.affectedRows === 1;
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

// Mengembalikan 1 kuota (batal tiket). Syarat < total_quota menjaga kuota tidak melebihi total.
async function incrementAvailableQuota(conn, id) {
  const [result] = await conn.execute(
    `UPDATE events SET available_quota = available_quota + 1
     WHERE id = ? AND available_quota < total_quota`,
    [id]
  );
  return result.affectedRows === 1;
}

async function existsById(conn, id) {
  const [rows] = await conn.execute('SELECT 1 FROM events WHERE id = ?', [id]);
  return rows.length > 0;
}

module.exports = {
  findAll,
  findById,
  create,
  update,
  removeIfNoTickets,
  decrementAvailableQuota,
  incrementAvailableQuota,
  existsById,
};
