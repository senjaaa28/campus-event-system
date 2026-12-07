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

module.exports = { findAll, findById, create };
