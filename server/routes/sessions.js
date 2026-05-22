const router = require('express').Router();
const { getSessions, createSession, updateSession, rateSession } = require('../controllers/sessionController');
const { protect } = require('../middleware/authMiddleware');
router.get('/', protect, getSessions);
router.post('/', protect, createSession);
router.put('/:id', protect, updateSession);
router.post('/:id/rate', protect, rateSession);
module.exports = router;
