const express = require('express');
const ticketController = require('../controllers/ticketController');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

router.post('/', authenticate, requireRole('panitia'), ticketController.checkIn);

module.exports = router;
