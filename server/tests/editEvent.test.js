const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

function editBody(overrides = {}) {
  return {
    title: 'Event Diedit',
    description: 'Deskripsi baru',
    venue: 'Ruang Baru',
    event_date: '2027-02-01 13:30',
    total_quota: 5,
    ...overrides,
  };
}

describe('Edit event: PUT /api/events/:id', () => {
  let server, baseUrl, panitia, students;

  // Membuat event dengan kuota `quota` lalu `claims` mahasiswa mengklaim tiket.
  async function eventWithClaims(quota, claims) {
    const eventId = await h.createEvent(panitia.id, quota);
    for (const s of students.slice(0, claims)) {
      const res = await h.request(baseUrl, 'POST', `/events/${eventId}/claim`, s.token);
      assert.equal(res.status, 201);
    }
    return eventId;
  }

  const edit = (eventId, body, token = panitia.token) =>
    h.request(baseUrl, 'PUT', `/events/${eventId}`, token, body);

  before(async () => {
    ({ server, baseUrl } = await h.startServer());
    panitia = await h.createUser('panitia', 'edit-panitia');
    students = await h.createUsers('mahasiswa', 10, 'edit-mhs');
  });

  after(async () => {
    await h.cleanup();
    server.close();
    await h.pool.end();
  });

  test('sukses: 200, semua field berubah', async () => {
    const eventId = await h.createEvent(panitia.id, 5);

    const res = await edit(eventId, editBody());

    assert.equal(res.status, 200);
    assert.equal(res.body.title, 'Event Diedit');
    assert.equal(res.body.description, 'Deskripsi baru');
    assert.equal(res.body.venue, 'Ruang Baru');
    assert.equal(res.body.event_date, '2027-02-01 13:30:00');
    assert.equal(res.body.total_quota, 5);
    assert.equal(res.body.available_quota, 5);
  });

  test('kuota naik: sisa ikut naik sebesar selisihnya', async () => {
    const eventId = await eventWithClaims(5, 2); // sisa 3

    const res = await edit(eventId, editBody({ total_quota: 10 }));

    assert.equal(res.status, 200);
    assert.equal(res.body.total_quota, 10);
    assert.equal(res.body.available_quota, 8);
    assert.equal(await h.countTickets(eventId), 2);
  });

  test('kuota turun yang masih aman, termasuk tepat sama dengan tiket terklaim', async () => {
    const eventId = await eventWithClaims(10, 3); // sisa 7

    let res = await edit(eventId, editBody({ total_quota: 4 }));
    assert.equal(res.status, 200);
    assert.equal(res.body.total_quota, 4);
    assert.equal(res.body.available_quota, 1);

    res = await edit(eventId, editBody({ total_quota: 3 }));
    assert.equal(res.status, 200);
    assert.equal(res.body.total_quota, 3);
    assert.equal(res.body.available_quota, 0);
  });

  test('kuota di bawah tiket terklaim: 409, event tidak berubah', async () => {
    const eventId = await eventWithClaims(5, 3); // sisa 2

    const res = await edit(eventId, editBody({ title: 'Tidak Boleh', total_quota: 2 }));

    assert.equal(res.status, 409);
    assert.deepEqual(res.body, {
      error: 'Kuota tidak boleh lebih kecil dari tiket yang sudah terklaim (3)',
    });
    const [rows] = await h.pool.execute(
      'SELECT title, total_quota, available_quota FROM events WHERE id = ?',
      [eventId]
    );
    assert.deepEqual(rows[0], { title: 'Event Tes', total_quota: 5, available_quota: 2 });
  });

  test('mahasiswa mencoba edit: 403', async () => {
    const eventId = await h.createEvent(panitia.id, 5);

    const res = await edit(eventId, editBody(), students[0].token);

    assert.equal(res.status, 403);
  });

  test('tanpa token: 401', async () => {
    const eventId = await h.createEvent(panitia.id, 5);

    const res = await edit(eventId, editBody(), null);

    assert.equal(res.status, 401);
  });

  test('event tidak ada: 404', async () => {
    const res = await edit(999999999, editBody());

    assert.equal(res.status, 404);
    assert.deepEqual(res.body, { error: 'Event tidak ditemukan' });
  });

  test('judul kosong: 400', async () => {
    const eventId = await h.createEvent(panitia.id, 5);

    const res = await edit(eventId, editBody({ title: '   ' }));

    assert.equal(res.status, 400);
    assert.deepEqual(res.body, { error: 'Judul wajib diisi' });
  });

  test('kuota 0: 400', async () => {
    const eventId = await h.createEvent(panitia.id, 5);

    const res = await edit(eventId, editBody({ total_quota: 0 }));

    assert.equal(res.status, 400);
  });

  test('konkurensi: edit kuota sambil 10 klaim paralel, sisa = kuota - tiket, tidak negatif', async (t) => {
    const eventId = await h.createEvent(panitia.id, 10);

    const [editRes, ...claims] = await Promise.all([
      edit(eventId, editBody({ total_quota: 6 })),
      ...students.map((s) => h.request(baseUrl, 'POST', `/events/${eventId}/claim`, s.token)),
    ]);

    const [rows] = await h.pool.execute(
      'SELECT total_quota, available_quota FROM events WHERE id = ?',
      [eventId]
    );
    const { total_quota: total, available_quota: available } = rows[0];
    const tickets = await h.countTickets(eventId);
    const claimed = claims.filter((r) => r.status === 201).length;

    t.diagnostic(
      `edit -> ${editRes.status}, klaim sukses ${claimed}, ` +
        `total_quota ${total}, available_quota ${available}, tiket ${tickets}`
    );

    assert.ok([200, 409].includes(editRes.status));
    assert.ok(claims.every((r) => r.status === 201 || r.status === 409));
    assert.ok(available >= 0);
    assert.equal(available, total - tickets);
    assert.equal(claimed, tickets);
    assert.equal(total, editRes.status === 200 ? 6 : 10);
  });
});
