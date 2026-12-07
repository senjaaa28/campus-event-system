const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

describe('Klaim tiket: POST /api/events/:id/claim', () => {
  let server, baseUrl, panitia, mhsA, mhsB;

  before(async () => {
    ({ server, baseUrl } = await h.startServer());
    panitia = await h.createUser('panitia', 'claim-panitia');
    [mhsA, mhsB] = await h.createUsers('mahasiswa', 2, 'claim-mhs');
  });

  after(async () => {
    await h.cleanup();
    server.close();
    await h.pool.end();
  });

  test('sukses: 201, tiket ACTIVE, kuota berkurang 1', async () => {
    const eventId = await h.createEvent(panitia.id, 3);

    const res = await h.request(baseUrl, 'POST', `/events/${eventId}/claim`, mhsA.token);

    assert.equal(res.status, 201);
    assert.equal(res.body.event_id, eventId);
    assert.equal(res.body.user_id, mhsA.id);
    assert.equal(res.body.status, 'ACTIVE');
    assert.match(res.body.ticket_code, /^[0-9a-f-]{36}$/);
    assert.equal(await h.getAvailableQuota(eventId), 2);
    assert.equal(await h.countTickets(eventId), 1);
  });

  test('kuota habis: 409, kuota tetap 0, tidak ada tiket baru', async () => {
    const eventId = await h.createEvent(panitia.id, 1);
    const first = await h.request(baseUrl, 'POST', `/events/${eventId}/claim`, mhsA.token);
    assert.equal(first.status, 201);

    const res = await h.request(baseUrl, 'POST', `/events/${eventId}/claim`, mhsB.token);

    assert.equal(res.status, 409);
    assert.deepEqual(res.body, { error: 'Kuota habis' });
    assert.equal(await h.getAvailableQuota(eventId), 0);
    assert.equal(await h.countTickets(eventId), 1);
  });

  test('duplikat: 409, kuota dikembalikan (rollback)', async () => {
    const eventId = await h.createEvent(panitia.id, 5);
    const first = await h.request(baseUrl, 'POST', `/events/${eventId}/claim`, mhsA.token);
    assert.equal(first.status, 201);

    const res = await h.request(baseUrl, 'POST', `/events/${eventId}/claim`, mhsA.token);

    assert.equal(res.status, 409);
    assert.deepEqual(res.body, { error: 'Anda sudah punya tiket untuk event ini' });
    assert.equal(await h.getAvailableQuota(eventId), 4);
    assert.equal(await h.countTickets(eventId), 1);
  });

  test('event tidak ada: 404', async () => {
    const res = await h.request(baseUrl, 'POST', '/events/999999999/claim', mhsA.token);

    assert.equal(res.status, 404);
    assert.deepEqual(res.body, { error: 'Event tidak ditemukan' });
  });
});
