// Helper bersama untuk tes. Setiap file tes membuat data sendiri dengan email
// berawalan unik (test-<runId>-...) dan menghapusnya kembali di cleanup(),
// sehingga tes tidak bergantung pada seed dan tidak meninggalkan data.
require('dotenv').config({ quiet: true });
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const pool = require('../src/db');

const runId = `${Date.now()}-${process.pid}`;
const emailPrefix = `test-${runId}-`;
// Hash bcrypt tiruan: tes tidak login lewat password, token dibuat langsung.
const DUMMY_HASH = '$2b$10$abcdefghijklmnopqrstuuJ9v0aFm2mE4l5T2PZ8dX3nCwq1Y7Gy6';

function startServer() {
  return new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      resolve({ server, baseUrl: `http://127.0.0.1:${server.address().port}/api` });
    });
  });
}

function tokenFor(user) {
  return jwt.sign({ userId: user.id, role: user.role }, process.env.JWT_SECRET);
}

// Membuat `count` user dengan satu INSERT. Mengembalikan [{ id, role, token }].
async function createUsers(role, count, label = role) {
  const rows = Array.from({ length: count }, (_, i) => [
    `Test ${label} ${i + 1}`,
    `${emailPrefix}${label}-${i + 1}@test.local`,
    DUMMY_HASH,
    role,
  ]);
  const [result] = await pool.query(
    'INSERT INTO users (name, email, password_hash, role) VALUES ?',
    [rows]
  );
  return rows.map((_, i) => {
    const user = { id: result.insertId + i, role };
    return { ...user, token: tokenFor(user) };
  });
}

async function createUser(role, label) {
  const [user] = await createUsers(role, 1, label);
  return user;
}

async function createEvent(createdBy, quota, title = 'Event Tes') {
  const [result] = await pool.execute(
    `INSERT INTO events
       (title, description, venue, event_date, total_quota, available_quota, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [title, 'Dibuat oleh tes otomatis', 'Ruang Tes', '2026-12-31 10:00:00', quota, quota, createdBy]
  );
  return result.insertId;
}

async function getAvailableQuota(eventId) {
  const [rows] = await pool.execute('SELECT available_quota FROM events WHERE id = ?', [eventId]);
  return rows[0].available_quota;
}

async function countTickets(eventId) {
  const [rows] = await pool.execute(
    'SELECT COUNT(*) AS total FROM tickets WHERE event_id = ?',
    [eventId]
  );
  return rows[0].total;
}

async function request(baseUrl, method, path, token, body) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(baseUrl + path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}

// Hapus semua data milik user tes run ini: tiket -> event -> user (urutan FK).
async function cleanup() {
  const like = `${emailPrefix}%`;
  const testUsers = 'SELECT id FROM users WHERE email LIKE ?';
  await pool.execute(
    `DELETE FROM tickets
     WHERE user_id IN (SELECT id FROM (${testUsers}) u)
        OR event_id IN (SELECT id FROM (SELECT e.id FROM events e
                        WHERE e.created_by IN (${testUsers})) ev)`,
    [like, like]
  );
  await pool.execute(
    `DELETE FROM events WHERE created_by IN (SELECT id FROM (${testUsers}) u)`,
    [like]
  );
  await pool.execute('DELETE FROM users WHERE email LIKE ?', [like]);
}

module.exports = {
  pool,
  emailPrefix,
  startServer,
  createUser,
  createUsers,
  createEvent,
  getAvailableQuota,
  countTickets,
  request,
  cleanup,
};
