const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

describe('Hapus event: DELETE /api/events/:id', () => {
  let server, baseUrl, panitia, mhs;

  const remove = (eventId, user = panitia) =>
    h.request(baseUrl, 'DELETE', `/events/${eventId}`, user.token);

  async function eventExists(eventId) {
    const [rows] = await h.pool.execute('SELECT 1 FROM events WHERE id = ?', [eventId]);
    return rows.length === 1;
  }

  before(async () => {
    ({ server, baseUrl } = await h.startServer());
    panitia = await h.createUser('panitia', 'delete-panitia');
    mhs = await h.createUser('mahasiswa', 'delete-mhs');
  });

  after(async () => {
    await h.cleanup();
    server.close();
    await h.pool.end();
  });

  test('event tanpa tiket: 200, event terhapus', async () => {
    const eventId = await h.createEvent(panitia.id, 5);

    const res = await remove(eventId);

    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { id: eventId });
    assert.equal(await eventExists(eventId), false);
  });

  test('event masih punya tiket: 409, event tetap ada', async () => {
    const eventId = await h.createEvent(panitia.id, 5);
    const claim = await h.request(baseUrl, 'POST', `/events/${eventId}/claim`, mhs.token);
    assert.equal(claim.status, 201);

    const res = await remove(eventId);

    assert.equal(res.status, 409);
    assert.deepEqual(res.body, { error: 'Event masih punya tiket, tidak bisa dihapus' });
    assert.equal(await eventExists(eventId), true);
  });

  test('setelah semua tiket dibatalkan, event bisa dihapus', async () => {
    const eventId = await h.createEvent(panitia.id, 5);
    const claim = await h.request(baseUrl, 'POST', `/events/${eventId}/claim`, mhs.token);
    const cancel = await h.request(baseUrl, 'DELETE', `/tickets/${claim.body.id}`, mhs.token);
    assert.equal(cancel.status, 200);

    const res = await remove(eventId);

    assert.equal(res.status, 200);
    assert.equal(await eventExists(eventId), false);
  });

  test('mahasiswa mencoba menghapus: 403, event tetap ada', async () => {
    const eventId = await h.createEvent(panitia.id, 5);

    const res = await remove(eventId, mhs);

    assert.equal(res.status, 403);
    assert.equal(await eventExists(eventId), true);
  });

  test('event tidak ada: 404', async () => {
    const res = await remove(999999999);

    assert.equal(res.status, 404);
    assert.deepEqual(res.body, { error: 'Event tidak ditemukan' });
  });
});
