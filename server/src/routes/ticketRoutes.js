const express = require('express');
const ticketController = require('../controllers/ticketController');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/me', authenticate, requireRole('mahasiswa'), ticketController.myTickets);

module.exports = router;
