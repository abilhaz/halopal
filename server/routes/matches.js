const router = require('express').Router();
const { getRecommendations, getMyMatches, sendRequest, acceptRequest, rejectRequest } = require('../controllers/matchController');
const { protect } = require('../middleware/authMiddleware');
router.get('/', protect, getMyMatches);
router.get('/recommendations', protect, getRecommendations);
router.post('/request', protect, sendRequest);
router.put('/:id/accept', protect, acceptRequest);
router.put('/:id/reject', protect, rejectRequest);
module.exports = router;
