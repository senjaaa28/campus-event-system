const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const userRepository = require('../repositories/userRepository');
const HttpError = require('../utils/httpError');

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim() !== '';
}

async function login(email, password) {
  if (!isNonEmptyString(email) || !isNonEmptyString(password)) {
    throw new HttpError(400, 'Email dan password wajib diisi');
  }

  const user = await userRepository.findByEmail(email.trim());
  const passwordMatches = user && (await bcrypt.compare(password, user.password_hash));
  if (!passwordMatches) {
    throw new HttpError(401, 'Email atau password salah');
  }

  const token = jwt.sign(
    { userId: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
  );

  return {
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  };
}

module.exports = { login };
