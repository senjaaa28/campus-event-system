const authService = require('../services/authService');

async function login(req, res) {
  const { email, password } = req.body || {};
  const result = await authService.login(email, password);
  res.status(200).json(result);
}

// Hanya name, email, password yang diteruskan; field lain (mis. role) diabaikan.
async function register(req, res) {
  const { name, email, password } = req.body || {};
  const user = await authService.register({ name, email, password });
  res.status(201).json(user);
}

module.exports = { login, register };
