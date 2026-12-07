const HttpError = require('../utils/httpError');

// Penangan error terakhir. Detail SQL/stack trace hanya dicatat di server,
// client cukup menerima { error: "..." } (plus details dari HttpError bila ada).
// Parameter next wajib ada (4 argumen) agar Express mengenalinya sebagai error handler.
function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message, ...err.details });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Body JSON tidak valid' });
  }

  console.error(err);
  return res.status(500).json({ error: 'Terjadi kesalahan pada server' });
}

function notFound(req, res) {
  res.status(404).json({ error: 'Endpoint tidak ditemukan' });
}

module.exports = { errorHandler, notFound };
