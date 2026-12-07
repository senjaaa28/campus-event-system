const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

describe('Riwayat check-in: GET /api/events/:id/checkins', () => {
  let server, baseUrl, panitia, eventId, students, codes;

  const history = (evId, user = panitia) =>
    h.request(baseUrl, 'GET', `/events/${evId}/checkins`, user.token);

  before(async () => {
    ({ server, baseUrl } = await h.startServer());
    panitia = await h.createUser('panitia', 'history-panitia');
    students = await h.createUsers('mahasiswa', 4, 'history-mhs');
    eventId = await h.createEvent(panitia.id, 10, 'Event Riwayat');

    // 4 tiket terklaim, 3 di antaranya check-in.
    codes = [];
    for (const mhs of students) {
      const claim = await h.request(baseUrl, 'POST', `/events/${eventId}/claim`, mhs.token);
      assert.equal(claim.status, 201);
      codes.push(claim.body.ticket_code);
    }
    for (const code of codes.slice(0, 3)) {
      const res = await h.request(baseUrl, 'POST', '/checkin', panitia.token, {
        ticket_code: code,
        event_id: eventId,
      });
      assert.equal(res.status, 200);
    }
    // Waktu check-in dibuat berbeda (urutan sengaja tidak sama dengan urutan id) agar
    // pengurutan "terbaru di atas" benar-benar teruji, bukan kebetulan urutan insert.
    const times = ['2026-12-20 09:05:00', '2026-12-20 09:20:00', '2026-12-20 09:10:00'];
    for (let i = 0; i < 3; i++) {
      await h.pool.execute('UPDATE tickets SET checked_in_at = ? WHERE ticket_code = ?', [
        times[i],
        codes[i],
      ]);
    }
  });

  after(async () => {
    await h.cleanup();
    server.close();
    await h.pool.end();
  });

  test('panitia: 200, jumlah hadir vs terklaim, data benar, terbaru di atas', async () => {
    const res = await history(eventId);

    assert.equal(res.status, 200);
    assert.equal(res.body.event_id, eventId);
    assert.equal(res.body.event_title, 'Event Riwayat');
    assert.equal(res.body.claimed_count, 4);
    assert.equal(res.body.checked_in_count, 3);
    assert.equal(res.body.checkins.length, 3);

    // Urutan waktu: mhs-2 (09:20), mhs-3 (09:10), mhs-1 (09:05). mhs-4 belum check-in.
    assert.deepEqual(
      res.body.checkins.map((c) => [c.student_name, c.checked_in_at]),
      [
        ['Test history-mhs 2', '2026-12-20 09:20:00'],
        ['Test history-mhs 3', '2026-12-20 09:10:00'],
        ['Test history-mhs 1', '2026-12-20 09:05:00'],
      ]
    );
    const first = res.body.checkins[0];
    assert.equal(first.student_email, `${h.emailPrefix}history-mhs-2@test.local`);
    assert.equal(first.ticket_code, codes[1]);
    assert.equal(first.checked_in_by_name, 'Test history-panitia 1');
    assert.ok(!JSON.stringify(res.body).includes('password_hash'));
  });

  test('event tanpa check-in: 200, daftar kosong, jumlah 0', async () => {
    const emptyEventId = await h.createEvent(panitia.id, 3, 'Event Kosong');

    const res = await history(emptyEventId);

    assert.equal(res.status, 200);
    assert.equal(res.body.claimed_count, 0);
    assert.equal(res.body.checked_in_count, 0);
    assert.deepEqual(res.body.checkins, []);
  });

  test('mahasiswa mengakses riwayat: 403', async () => {
    const res = await history(eventId, students[0]);

    assert.equal(res.status, 403);
  });

  test('event tidak ada: 404', async () => {
    const res = await history(999999999);

    assert.equal(res.status, 404);
    assert.deepEqual(res.body, { error: 'Event tidak ditemukan' });
  });
});
