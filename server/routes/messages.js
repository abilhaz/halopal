const router = require('express').Router();
const { getMessages, sendMessage, markRead, getConversations } = require('../controllers/messageController');
const { protect } = require('../middleware/authMiddleware');
router.get('/conversations', protect, getConversations);
router.get('/:partnerId', protect, getMessages);
router.post('/', protect, sendMessage);
router.patch('/:id/read', protect, markRead);
module.exports = router;
