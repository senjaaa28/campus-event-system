const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

// Email tes memakai awalan h.emailPrefix agar ikut terhapus oleh h.cleanup().
const email = (label) => `${h.emailPrefix}${label}@test.local`;

async function findUser(address) {
  const [rows] = await h.pool.execute(
    'SELECT name, email, password_hash, role FROM users WHERE email = ?',
    [address]
  );
  return rows[0] || null;
}

describe('Registrasi: POST /api/auth/register', () => {
  let server, baseUrl;
  const register = (body) => h.request(baseUrl, 'POST', '/auth/register', null, body);

  before(async () => {
    ({ server, baseUrl } = await h.startServer());
  });

  after(async () => {
    await h.cleanup();
    server.close();
    await h.pool.end();
  });

  test('sukses: 201, role mahasiswa, tanpa password_hash, password di-hash, bisa login', async () => {
    const address = email('reg-ok');
    const res = await register({ name: 'Mahasiswa Baru', email: address, password: 'rahasia123' });

    assert.equal(res.status, 201);
    assert.equal(res.body.name, 'Mahasiswa Baru');
    assert.equal(res.body.email, address);
    assert.equal(res.body.role, 'mahasiswa');
    assert.ok(Number.isInteger(res.body.id));
    assert.equal('password_hash' in res.body, false);
    assert.equal('password' in res.body, false);

    const row = await findUser(address);
    assert.match(row.password_hash, /^\$2[aby]\$10\$/);
    assert.notEqual(row.password_hash, 'rahasia123');

    const login = await h.request(baseUrl, 'POST', '/auth/login', null, {
      email: address,
      password: 'rahasia123',
    });
    assert.equal(login.status, 200);
    assert.equal(login.body.user.role, 'mahasiswa');
  });

  test('email duplikat: 409', async () => {
    const address = email('reg-dup');
    const first = await register({ name: 'Pertama', email: address, password: 'rahasia123' });
    assert.equal(first.status, 201);

    const res = await register({ name: 'Kedua', email: address, password: 'rahasia456' });

    assert.equal(res.status, 409);
    assert.deepEqual(res.body, { error: 'Email sudah terdaftar' });
  });

  test('password terlalu pendek: 400, akun tidak dibuat', async () => {
    const address = email('reg-short');
    const res = await register({ name: 'Pendek', email: address, password: '1234567' });

    assert.equal(res.status, 400);
    assert.deepEqual(res.body, { error: 'Password minimal 8 karakter' });
    assert.equal(await findUser(address), null);
  });

  test('email tidak valid: 400', async () => {
    const res = await register({ name: 'Salah Email', email: 'bukan-email', password: 'rahasia123' });

    assert.equal(res.status, 400);
    assert.deepEqual(res.body, { error: 'Format email tidak valid' });
  });

  test('nama kosong: 400', async () => {
    const res = await register({ name: '  ', email: email('reg-noname'), password: 'rahasia123' });

    assert.equal(res.status, 400);
    assert.deepEqual(res.body, { error: 'Nama wajib diisi' });
  });

  test('mengirim role "panitia" tetap menghasilkan mahasiswa', async () => {
    const address = email('reg-role');
    const res = await register({
      name: 'Coba Panitia',
      email: address,
      password: 'rahasia123',
      role: 'panitia',
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.role, 'mahasiswa');
    assert.equal((await findUser(address)).role, 'mahasiswa');
  });
});
