const crypto = require('crypto');
const pool = require('../db');
const eventRepository = require('../repositories/eventRepository');
const ticketRepository = require('../repositories/ticketRepository');
const { parseEventId } = require('./eventService');
const HttpError = require('../utils/httpError');

// Klaim tiket (lihat "Alur klaim tiket" di ARCHITECTURE.md).
// Pengurangan kuota dan pembuatan tiket ada dalam satu transaksi: keduanya
// berhasil, atau keduanya dibatalkan (ROLLBACK).
async function claimTicket(rawEventId, userId) {
  const eventId = parseEventId(rawEventId);
  if (!eventId) {
    throw new HttpError(404, 'Event tidak ditemukan');
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // 1. Kurangi kuota dengan UPDATE bersyarat (bukan SELECT lalu UPDATE).
    const decremented = await eventRepository.decrementAvailableQuota(conn, eventId);

    // 2. Tidak ada baris yang berubah: event tidak ada (404) atau kuota habis (409).
    if (!decremented) {
      const exists = await eventRepository.existsById(conn, eventId);
      throw exists
        ? new HttpError(409, 'Kuota habis')
        : new HttpError(404, 'Event tidak ditemukan');
    }

    // 3. Buat tiket. UNIQUE (event_id, user_id) menolak tiket kedua di event yang sama.
    let ticketId;
    try {
      ticketId = await ticketRepository.create(conn, {
        eventId,
        userId,
        ticketCode: crypto.randomUUID(),
      });
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        throw new HttpError(409, 'Anda sudah punya tiket untuk event ini');
      }
      throw err;
    }

    // 4. COMMIT.
    const ticket = await ticketRepository.findById(conn, ticketId);
    await conn.commit();
    return ticket;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

async function getMyTickets(userId) {
  return ticketRepository.findByUser(userId);
}

// Check-in (lihat "Alur check-in" di ARCHITECTURE.md, BR-11 dan BR-12).
// event_id wajib, baik dari scan QR maupun input manual.
async function checkIn(ticketCode, rawEventId, panitiaId) {
  if (typeof ticketCode !== 'string' || ticketCode.trim() === '') {
    throw new HttpError(400, 'ticket_code wajib diisi');
  }
  const code = ticketCode.trim();

  if (rawEventId === undefined || rawEventId === null || rawEventId === '') {
    throw new HttpError(400, 'event_id wajib diisi');
  }
  const eventId = parseEventId(rawEventId);
  if (!eventId) {
    throw new HttpError(400, 'event_id tidak valid');
  }

  const checkedIn = await ticketRepository.markCheckedIn(code, panitiaId, eventId);
  if (!checkedIn) {
    // Penolakan tetap menyertakan data pemilik (FR-12) agar panitia tahu siapa dan kapan.
    const ticket = await ticketRepository.findCheckInDetails(code);
    if (!ticket) {
      throw new HttpError(404, 'Tiket tidak ditemukan');
    }
    if (ticket.event_id !== eventId) {
      throw new HttpError(409, 'Tiket ini untuk event lain', {
        ticket: { student_name: ticket.student_name, event_title: ticket.event_title },
      });
    }
    throw new HttpError(409, 'Tiket sudah dipakai untuk check-in', {
      ticket: {
        student_name: ticket.student_name,
        student_email: ticket.student_email,
        ticket_code: ticket.ticket_code,
        event_title: ticket.event_title,
        checked_in_at: ticket.checked_in_at,
        checked_in_by_name: ticket.checked_in_by_name,
      },
    });
  }
  return ticketRepository.findCheckInDetails(code);
}

// Riwayat check-in satu event (FR-13). Ringkasan dan daftar dibaca dalam satu snapshot
// transaksi baca-saja, sehingga jumlah hadir selalu sama dengan panjang daftar.
async function getCheckinHistory(rawEventId) {
  const eventId = parseEventId(rawEventId);
  if (!eventId) {
    throw new HttpError(404, 'Event tidak ditemukan');
  }

  const conn = await pool.getConnection();
  try {
    await conn.query('START TRANSACTION WITH CONSISTENT SNAPSHOT, READ ONLY');
    const summary = await ticketRepository.findCheckinSummary(conn, eventId);
    if (!summary) {
      throw new HttpError(404, 'Event tidak ditemukan');
    }
    const checkins = await ticketRepository.findCheckinsByEvent(conn, eventId);
    await conn.commit();
    return { ...summary, checkins };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

// Id tiket dari URL; selain bilangan bulat positif dianggap tidak ada.
function parseTicketId(rawId) {
  return /^[1-9]\d{0,9}$/.test(rawId) ? Number(rawId) : null;
}

// Batal tiket (lihat "Alur batal tiket" di ARCHITECTURE.md dan BR-09).
// Penghapusan tiket dan pengembalian kuota ada dalam satu transaksi.
async function cancelTicket(rawTicketId, userId) {
  const ticketId = parseTicketId(rawTicketId);
  if (!ticketId) {
    throw new HttpError(404, 'Tiket tidak ditemukan');
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // event_id hanya dibaca untuk tahu kuota event mana yang dikembalikan (nilainya tetap).
    const owned = await ticketRepository.findOwned(conn, ticketId, userId);
    if (!owned) {
      throw new HttpError(404, 'Tiket tidak ditemukan');
    }

    // 1. DELETE bersyarat: yang menentukan boleh batal adalah baris ini, bukan SELECT di atas.
    const deleted = await ticketRepository.deleteActiveOwned(conn, ticketId, userId);

    // 2. Tidak ada yang terhapus: cek keadaan terkini dengan locking read (bukan snapshot),
    //    karena pembatalan lain bisa saja baru selesai.
    if (!deleted) {
      const current = await ticketRepository.findOwned(conn, ticketId, userId, { lock: true });
      throw current
        ? new HttpError(409, 'Tiket sudah dipakai untuk check-in dan tidak bisa dibatalkan')
        : new HttpError(404, 'Tiket tidak ditemukan');
    }

    // 3. Kembalikan 1 kuota, lalu 4. COMMIT.
    await eventRepository.incrementAvailableQuota(conn, owned.event_id);
    await conn.commit();
    return { id: ticketId, event_id: owned.event_id };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

module.exports = { claimTicket, getMyTickets, checkIn, getCheckinHistory, cancelTicket };
