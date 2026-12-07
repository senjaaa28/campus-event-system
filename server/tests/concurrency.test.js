const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

const STUDENTS = 100;
const QUOTA = 5;

describe('Konkurensi klaim tiket (NFR-01)', () => {
  let server, baseUrl, students, eventId;

  before(async () => {
    ({ server, baseUrl } = await h.startServer());
    const panitia = await h.createUser('panitia', 'conc-panitia');
    students = await h.createUsers('mahasiswa', STUDENTS, 'conc-mhs');
    eventId = await h.createEvent(panitia.id, QUOTA, 'Event Konkurensi');
  });

  after(async () => {
    await h.cleanup();
    server.close();
    await h.pool.end();
  });

  test(`${STUDENTS} klaim paralel, kuota ${QUOTA}: tepat ${QUOTA} sukses`, async (t) => {
    const results = await Promise.all(
      students.map((s) => h.request(baseUrl, 'POST', `/events/${eventId}/claim`, s.token))
    );

    const statuses = results.map((r) => r.status);
    const created = statuses.filter((s) => s === 201).length;
    const conflict = statuses.filter((s) => s === 409).length;
    const availableQuota = await h.getAvailableQuota(eventId);
    const tickets = await h.countTickets(eventId);

    t.diagnostic(
      `hasil: ${created}x 201, ${conflict}x 409, ` +
        `available_quota akhir ${availableQuota}, tiket di tabel ${tickets}`
    );

    assert.equal(created, QUOTA);
    assert.equal(conflict, STUDENTS - QUOTA);
    assert.equal(availableQuota, 0);
    assert.equal(tickets, QUOTA);
  });
});
