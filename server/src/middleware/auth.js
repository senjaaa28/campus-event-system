const jwt = require('jsonwebtoken');

// Memastikan request membawa JWT valid: "Authorization: Bearer <token>".
// Hasilnya disimpan di req.user = { userId, role }.
function authenticate(req, res, next) {
  const header = req.get('Authorization') || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Token tidak ada' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { userId: payload.userId, role: payload.role };
    return next();
  } catch {
    return res.status(401).json({ error: 'Token tidak valid' });
  }
}

// Dipakai setelah authenticate. Contoh: requireRole('panitia').
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Akses ditolak' });
    }
    return next();
  };
}

module.exports = { authenticate, requireRole };
