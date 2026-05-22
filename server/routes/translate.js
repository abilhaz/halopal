const router = require('express').Router();
const { translate } = require('../controllers/translateController');
const { protect } = require('../middleware/authMiddleware');

// POST /api/translate
router.post('/', protect, translate);

module.exports = router;
