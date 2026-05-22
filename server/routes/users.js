const router = require('express').Router();
const { getUsers, getUserById, updateProfile, uploadAvatar, deleteAccount } = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');
const multer = require('multer');
const upload = multer({ dest: 'uploads/', limits: { fileSize: 5 * 1024 * 1024 } });

router.get('/', protect, getUsers);
router.get('/:id', protect, getUserById);
router.put('/:id', protect, updateProfile);
router.post('/:id/avatar', protect, upload.single('avatar'), uploadAvatar);
router.delete('/:id', protect, deleteAccount);
module.exports = router;
