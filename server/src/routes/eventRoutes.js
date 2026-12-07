const express = require('express');
const eventController = require('../controllers/eventController');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

router.get('/', eventController.list);
router.get('/:id', eventController.detail);
router.post('/', requireRole('panitia'), eventController.create);

module.exports = router;
