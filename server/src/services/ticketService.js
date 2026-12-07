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

// Check-in (lihat "Alur check-in" di ARCHITECTURE.md).
async function checkIn(ticketCode) {
  if (typeof ticketCode !== 'string' || ticketCode.trim() === '') {
    throw new HttpError(400, 'ticket_code wajib diisi');
  }
  const code = ticketCode.trim();

  const checkedIn = await ticketRepository.markCheckedIn(code);
  if (!checkedIn) {
    const ticket = await ticketRepository.findByCode(code);
    throw ticket
      ? new HttpError(409, 'Tiket sudah dipakai untuk check-in')
      : new HttpError(404, 'Tiket tidak ditemukan');
  }
  return ticketRepository.findByCode(code);
}

module.exports = { claimTicket, getMyTickets, checkIn };
