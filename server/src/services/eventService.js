const eventRepository = require('../repositories/eventRepository');
const HttpError = require('../utils/httpError');

const MAX_TEXT_LENGTH = 200;

// Format diterima: "YYYY-MM-DD HH:MM[:SS]" atau "YYYY-MM-DDTHH:MM[:SS]" (input datetime-local).
// Dikembalikan dalam format MySQL "YYYY-MM-DD HH:MM:SS", atau null jika tidak valid.
function normalizeEventDate(value) {
  if (typeof value !== 'string') return null;
  const match = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (!match) return null;

  const [, year, month, day, hour, minute, second = '00'] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  const isRealDate =
    date.getFullYear() === Number(year) &&
    date.getMonth() === Number(month) - 1 &&
    date.getDate() === Number(day);
  if (!isRealDate || Number(hour) > 23 || Number(minute) > 59 || Number(second) > 59) {
    return null;
  }
  return `${year}-${month}-${day} ${hour}:${minute}:${second}`;
}

function requiredText(value, label) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new HttpError(400, `${label} wajib diisi`);
  }
  if (value.trim().length > MAX_TEXT_LENGTH) {
    throw new HttpError(400, `${label} maksimal ${MAX_TEXT_LENGTH} karakter`);
  }
  return value.trim();
}

function validateNewEvent(input) {
  const title = requiredText(input.title, 'Judul');
  const venue = requiredText(input.venue, 'Lokasi');

  if (input.description !== undefined && input.description !== null &&
      typeof input.description !== 'string') {
    throw new HttpError(400, 'Deskripsi harus berupa teks');
  }
  const description = (input.description || '').trim();

  const eventDate = normalizeEventDate(input.event_date);
  if (!eventDate) {
    throw new HttpError(400, 'Tanggal tidak valid (format: YYYY-MM-DD HH:MM)');
  }

  const totalQuota = input.quota;
  if (!Number.isInteger(totalQuota) || totalQuota < 1) {
    throw new HttpError(400, 'Kuota harus bilangan bulat minimal 1');
  }

  return { title, description, venue, eventDate, totalQuota };
}

// Id dari URL; selain bilangan bulat positif dianggap event tidak ada.
function parseEventId(rawId) {
  return /^[1-9]\d{0,9}$/.test(rawId) ? Number(rawId) : null;
}

async function listEvents() {
  return eventRepository.findAll();
}

async function getEvent(rawId) {
  const id = parseEventId(rawId);
  const event = id && (await eventRepository.findById(id));
  if (!event) {
    throw new HttpError(404, 'Event tidak ditemukan');
  }
  return event;
}

async function createEvent(input, createdBy) {
  const data = validateNewEvent(input || {});
  const id = await eventRepository.create({ ...data, createdBy });
  return eventRepository.findById(id);
}

module.exports = { listEvents, getEvent, createEvent, parseEventId };
