const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

describe('Check-in: POST /api/checkin', () => {
  let server, baseUrl, panitia, mhs, eventId, otherEventId;

  const checkIn = (body, user = panitia) =>
    h.request(baseUrl, 'POST', '/checkin', user.token, body);

  // Klaim tiket baru untuk mahasiswa uji di event tertentu, mengembalikan ticket_code.
  async function claimCode(evId, user = mhs) {
    const claim = await h.request(baseUrl, 'POST', `/events/${evId}/claim`, user.token);
    assert.equal(claim.status, 201);
    return claim.body.ticket_code;
  }

  async function ticketRow(code) {
    const [rows] = await h.pool.execute(
      'SELECT status, checked_in_at, checked_in_by FROM tickets WHERE ticket_code = ?',
      [code]
    );
    return rows[0];
  }

  before(async () => {
    ({ server, baseUrl } = await h.startServer());
    panitia = await h.createUser('panitia', 'checkin-panitia');
    mhs = await h.createUser('mahasiswa', 'checkin-mhs');
    eventId = await h.createEvent(panitia.id, 5, 'Event Scan');
    otherEventId = await h.createEvent(panitia.id, 5, 'Event Lain');
  });

  after(async () => {
    await h.cleanup();
    server.close();
    await h.pool.end();
  });

  test('sukses: 200, CHECKED_IN, data pemilik benar, tanpa password_hash', async () => {
    const code = await claimCode(eventId);

    const res = await checkIn({ ticket_code: code, event_id: eventId });

    assert.equal(res.status, 200);
    assert.equal(res.body.ticket_code, code);
    assert.equal(res.body.status, 'CHECKED_IN');
    assert.ok(res.body.checked_in_at);
    assert.equal(res.body.checked_in_by, panitia.id);
    assert.equal(res.body.student_name, 'Test checkin-mhs 1');
    assert.equal(res.body.student_email, `${h.emailPrefix}checkin-mhs-1@test.local`);
    assert.equal(res.body.event_title, 'Event Scan');
    assert.equal(res.body.checked_in_by_name, 'Test checkin-panitia 1');
    assert.ok(!JSON.stringify(res.body).includes('password_hash'));
    assert.ok(!JSON.stringify(res.body).includes('$2b$'));

    const row = await ticketRow(code);
    assert.equal(row.status, 'CHECKED_IN');
    assert.equal(row.checked_in_by, panitia.id);
  });

  test('kode sudah dipakai: 409 memuat nama, waktu check-in pertama, dan panitia pertama', async () => {
    const code = await claimCode(otherEventId);
    const first = await checkIn({ ticket_code: code, event_id: otherEventId });
    assert.equal(first.status, 200);

    // Panitia lain mencoba lagi: yang dilaporkan tetap check-in pertama.
    const panitia2 = await h.createUser('panitia', 'checkin-panitia-dua');
    const res = await checkIn({ ticket_code: code, event_id: otherEventId }, panitia2);

    assert.equal(res.status, 409);
    assert.equal(res.body.error, 'Tiket sudah dipakai untuk check-in');
    assert.deepEqual(res.body.ticket, {
      student_name: 'Test checkin-mhs 1',
      student_email: `${h.emailPrefix}checkin-mhs-1@test.local`,
      ticket_code: code,
      event_title: 'Event Lain',
      checked_in_at: first.body.checked_in_at,
      checked_in_by_name: 'Test checkin-panitia 1',
    });
    assert.ok(!JSON.stringify(res.body).includes('password_hash'));
  });

  test('scan dengan event_id yang cocok: 200, checked_in_by tercatat', async () => {
    const mhs2 = await h.createUser('mahasiswa', 'checkin-scan');
    const code = await claimCode(eventId, mhs2);

    const res = await checkIn({ ticket_code: code, event_id: eventId });

    assert.equal(res.status, 200);
    assert.equal(res.body.checked_in_by, panitia.id);
    assert.equal(res.body.student_name, 'Test checkin-scan 1');
    assert.equal((await ticketRow(code)).checked_in_by, panitia.id);
  });

  test('tiket milik event lain: 409, tiket tetap ACTIVE', async () => {
    const mhsLain = await h.createUser('mahasiswa', 'checkin-lain');
    const code = await claimCode(otherEventId, mhsLain);

    const res = await checkIn({ ticket_code: code, event_id: eventId });

    assert.equal(res.status, 409);
    assert.deepEqual(res.body, {
      error: 'Tiket ini untuk event lain',
      ticket: { student_name: 'Test checkin-lain 1', event_title: 'Event Lain' },
    });
    const row = await ticketRow(code);
    assert.equal(row.status, 'ACTIVE');
    assert.equal(row.checked_in_at, null);
    assert.equal(row.checked_in_by, null);
  });

  test('dua check-in paralel untuk kode yang sama: tepat satu 200 dan satu 409', async () => {
    const mhs3 = await h.createUser('mahasiswa', 'checkin-paralel');
    const code = await claimCode(eventId, mhs3);

    const results = await Promise.all([
      checkIn({ ticket_code: code, event_id: eventId }),
      checkIn({ ticket_code: code, event_id: eventId }),
    ]);

    const statuses = results.map((r) => r.status).sort();
    assert.deepEqual(statuses, [200, 409]);
    assert.equal((await ticketRow(code)).status, 'CHECKED_IN');
  });

  test('kode tidak ada: 404', async () => {
    const res = await checkIn({
      ticket_code: '00000000-0000-0000-0000-000000000000',
      event_id: eventId,
    });

    assert.equal(res.status, 404);
    assert.deepEqual(res.body, { error: 'Tiket tidak ditemukan' });
  });

  test('tanpa event_id: 400, tiket tetap ACTIVE', async () => {
    const mhsTanpa = await h.createUser('mahasiswa', 'checkin-tanpa-event');
    const code = await claimCode(eventId, mhsTanpa);

    const res = await checkIn({ ticket_code: code });

    assert.equal(res.status, 400);
    assert.deepEqual(res.body, { error: 'event_id wajib diisi' });
    assert.equal((await ticketRow(code)).status, 'ACTIVE');
  });

  test('event_id tidak valid: 400', async () => {
    const res = await checkIn({ ticket_code: 'apa-saja', event_id: 'abc' });

    assert.equal(res.status, 400);
    assert.deepEqual(res.body, { error: 'event_id tidak valid' });
  });

  test('mahasiswa mencoba check-in: 403, tiket tetap ACTIVE', async () => {
    const mhs4 = await h.createUser('mahasiswa', 'checkin-403');
    const code = await claimCode(eventId, mhs4);

    const res = await checkIn({ ticket_code: code, event_id: eventId }, mhs4);

    assert.equal(res.status, 403);
    assert.equal((await ticketRow(code)).status, 'ACTIVE');
  });
});
