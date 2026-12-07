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

const BCRYPT_COST = 10;
const NAME_MAX = 100;
const EMAIL_MAX = 150;
const PASSWORD_MIN = 8;
// bcrypt hanya memakai 72 byte pertama; password lebih panjang ditolak agar tidak terpotong diam-diam.
const PASSWORD_MAX_BYTES = 72;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateRegistration({ name, email, password }) {
  if (!isNonEmptyString(name)) {
    throw new HttpError(400, 'Nama wajib diisi');
  }
  if (name.trim().length > NAME_MAX) {
    throw new HttpError(400, `Nama maksimal ${NAME_MAX} karakter`);
  }
  if (typeof email !== 'string' || !EMAIL_PATTERN.test(email.trim()) ||
      email.trim().length > EMAIL_MAX) {
    throw new HttpError(400, 'Format email tidak valid');
  }
  if (typeof password !== 'string' || password.length < PASSWORD_MIN) {
    throw new HttpError(400, `Password minimal ${PASSWORD_MIN} karakter`);
  }
  if (Buffer.byteLength(password, 'utf8') > PASSWORD_MAX_BYTES) {
    throw new HttpError(400, `Password maksimal ${PASSWORD_MAX_BYTES} karakter`);
  }
  return { name: name.trim(), email: email.trim().toLowerCase(), password };
}

// Registrasi selalu membuat akun mahasiswa (BR-07); role dari input tidak dipakai.
async function register(input) {
  const { name, email, password } = validateRegistration(input || {});
  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);

  let id;
  try {
    id = await userRepository.create({ name, email, passwordHash, role: 'mahasiswa' });
  } catch (err) {
    // UNIQUE pada email yang menentukan duplikat, jadi aman meski ada pendaftaran bersamaan.
    if (err.code === 'ER_DUP_ENTRY') {
      throw new HttpError(409, 'Email sudah terdaftar');
    }
    throw err;
  }

  return { id, name, email, role: 'mahasiswa' };
}

module.exports = { login, register };
