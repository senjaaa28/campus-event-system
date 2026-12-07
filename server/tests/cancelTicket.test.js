const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

describe('Batal tiket: DELETE /api/tickets/:id', () => {
  let server, baseUrl, panitia, mhsA, mhsB;

  const claim = (eventId, user) =>
    h.request(baseUrl, 'POST', `/events/${eventId}/claim`, user.token);
  const cancel = (ticketId, user) =>
    h.request(baseUrl, 'DELETE', `/tickets/${ticketId}`, user.token);

  async function ticketExists(ticketId) {
    const [rows] = await h.pool.execute('SELECT 1 FROM tickets WHERE id = ?', [ticketId]);
    return rows.length === 1;
  }

  before(async () => {
    ({ server, baseUrl } = await h.startServer());
    panitia = await h.createUser('panitia', 'cancel-panitia');
    [mhsA, mhsB] = await h.createUsers('mahasiswa', 2, 'cancel-mhs');
  });

  after(async () => {
    await h.cleanup();
    server.close();
    await h.pool.end();
  });

  test('sukses: 200, tiket terhapus, kuota +1', async () => {
    const eventId = await h.createEvent(panitia.id, 5);
    const ticket = (await claim(eventId, mhsA)).body;
    assert.equal(await h.getAvailableQuota(eventId), 4);

    const res = await cancel(ticket.id, mhsA);

    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { id: ticket.id, event_id: eventId });
    assert.equal(await ticketExists(ticket.id), false);
    assert.equal(await h.getAvailableQuota(eventId), 5);
  });

  test('regresi: batal memakai id dari GET /tickets/me', async () => {
    const eventId = await h.createEvent(panitia.id, 3);
    assert.equal((await claim(eventId, mhsB)).status, 201);

    const me = await h.request(baseUrl, 'GET', '/tickets/me', mhsB.token);
    assert.equal(me.status, 200);
    const mine = me.body.find((t) => t.event_id === eventId);
    assert.ok(mine, 'tiket hasil klaim muncul di /tickets/me');

    const res = await cancel(mine.id, mhsB);

    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { id: mine.id, event_id: eventId });
    assert.equal(await ticketExists(mine.id), false);
    assert.equal(await h.getAvailableQuota(eventId), 3);
  });

  test('tiket milik orang lain: 404, tiket dan kuota tidak berubah', async () => {
    const eventId = await h.createEvent(panitia.id, 5);
    const ticket = (await claim(eventId, mhsA)).body;

    const res = await cancel(ticket.id, mhsB);

    assert.equal(res.status, 404);
    assert.deepEqual(res.body, { error: 'Tiket tidak ditemukan' });
    assert.equal(await ticketExists(ticket.id), true);
    assert.equal(await h.getAvailableQuota(eventId), 4);
  });

  test('tiket tidak ada: 404', async () => {
    const res = await cancel(999999999, mhsA);

    assert.equal(res.status, 404);
  });

  test('tiket sudah check-in: 409, tiket dan kuota tidak berubah', async () => {
    const eventId = await h.createEvent(panitia.id, 5);
    const ticket = (await claim(eventId, mhsA)).body;
    const checkin = await h.request(baseUrl, 'POST', '/checkin', panitia.token, {
      ticket_code: ticket.ticket_code,
      event_id: eventId,
    });
    assert.equal(checkin.status, 200);

    const res = await cancel(ticket.id, mhsA);

    assert.equal(res.status, 409);
    assert.deepEqual(res.body, {
      error: 'Tiket sudah dipakai untuk check-in dan tidak bisa dibatalkan',
    });
    assert.equal(await ticketExists(ticket.id), true);
    assert.equal(await h.getAvailableQuota(eventId), 4);
  });

  test('panitia mencoba membatalkan: 403', async () => {
    const eventId = await h.createEvent(panitia.id, 5);
    const ticket = (await claim(eventId, mhsA)).body;

    const res = await cancel(ticket.id, panitia);

    assert.equal(res.status, 403);
    assert.equal(await ticketExists(ticket.id), true);
  });

  test('batal dua kali paralel: satu 200, kuota hanya +1', async (t) => {
    const eventId = await h.createEvent(panitia.id, 5);
    const ticket = (await claim(eventId, mhsA)).body;

    const results = await Promise.all([cancel(ticket.id, mhsA), cancel(ticket.id, mhsA)]);
    const statuses = results.map((r) => r.status).sort();
    t.diagnostic(`status: ${statuses.join(', ')}, kuota akhir ${await h.getAvailableQuota(eventId)}`);

    assert.deepEqual(statuses, [200, 404]);
    assert.equal(await h.getAvailableQuota(eventId), 5);
    assert.equal(await h.countTickets(eventId), 0);
  });

  test('setelah batal bisa klaim lagi', async () => {
    const eventId = await h.createEvent(panitia.id, 1);
    const first = await claim(eventId, mhsA);
    assert.equal(first.status, 201);
    assert.equal((await cancel(first.body.id, mhsA)).status, 200);

    const again = await claim(eventId, mhsA);

    assert.equal(again.status, 201);
    assert.notEqual(again.body.ticket_code, first.body.ticket_code);
    assert.equal(await h.getAvailableQuota(eventId), 0);
  });
});
