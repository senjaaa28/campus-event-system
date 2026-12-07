const express = require('express');
const eventController = require('../controllers/eventController');
const ticketController = require('../controllers/ticketController');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

router.get('/', eventController.list);
router.get('/:id', eventController.detail);
router.post('/', requireRole('panitia'), eventController.create);
router.put('/:id', requireRole('panitia'), eventController.update);
router.delete('/:id', requireRole('panitia'), eventController.remove);
router.post('/:id/claim', requireRole('mahasiswa'), ticketController.claim);
router.get('/:id/checkins', requireRole('panitia'), ticketController.checkinHistory);

module.exports = router;
