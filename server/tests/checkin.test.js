const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

describe('Check-in: POST /api/checkin', () => {
  let server, baseUrl, panitia, ticketCode;

  before(async () => {
    ({ server, baseUrl } = await h.startServer());
    panitia = await h.createUser('panitia', 'checkin-panitia');
    const mhs = await h.createUser('mahasiswa', 'checkin-mhs');
    const eventId = await h.createEvent(panitia.id, 5);
    const claim = await h.request(baseUrl, 'POST', `/events/${eventId}/claim`, mhs.token);
    assert.equal(claim.status, 201);
    ticketCode = claim.body.ticket_code;
  });

  after(async () => {
    await h.cleanup();
    server.close();
    await h.pool.end();
  });

  test('sukses: 200, status CHECKED_IN, checked_in_at terisi', async () => {
    const res = await h.request(baseUrl, 'POST', '/checkin', panitia.token, {
      ticket_code: ticketCode,
    });

    assert.equal(res.status, 200);
    assert.equal(res.body.ticket_code, ticketCode);
    assert.equal(res.body.status, 'CHECKED_IN');
    assert.ok(res.body.checked_in_at);
  });

  test('kode sudah dipakai: 409', async () => {
    const res = await h.request(baseUrl, 'POST', '/checkin', panitia.token, {
      ticket_code: ticketCode,
    });

    assert.equal(res.status, 409);
    assert.deepEqual(res.body, { error: 'Tiket sudah dipakai untuk check-in' });
  });

  test('kode tidak ada: 404', async () => {
    const res = await h.request(baseUrl, 'POST', '/checkin', panitia.token, {
      ticket_code: '00000000-0000-0000-0000-000000000000',
    });

    assert.equal(res.status, 404);
    assert.deepEqual(res.body, { error: 'Tiket tidak ditemukan' });
  });
});
