const User = require('../models/User');

exports.getUsers = async (req, res) => {
  try {
    const { language, level, country, search, page = 1, limit = 20 } = req.query;
    const filter = { _id: { $ne: req.user._id } };
    if (language) filter.learningLanguages = { $in: [language] };
    if (level) filter.level = level;
    if (country) filter.country = country;
    if (search) filter.name = { $regex: search, $options: 'i' };
    const skip = (Number(page) - 1) * Number(limit);
    const users = await User.find(filter).select('-password').skip(skip).limit(Number(limit)).sort('-isOnline -rating');
    const total = await User.countDocuments(filter);
    res.json({ users, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ user });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.updateProfile = async (req, res) => {
  try {
    const {
      name, nativeLanguage, learningLanguages, level,
      bio, country, availability,
      hobbies, favoriteMovies, favoriteBooks,
    } = req.body;

    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { name, nativeLanguage, learningLanguages, level, bio, country, availability,
        hobbies, favoriteMovies, favoriteBooks },
      { new: true, runValidators: true }
    ).select('-password');

    res.json({ user: updated });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.uploadAvatar = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
    // Convert to base64 data URL for local storage (production: use Cloudinary)
    const fs = require('fs');
    const fileBuffer = fs.readFileSync(req.file.path);
    const base64 = fileBuffer.toString('base64');
    const mimeType = req.file.mimetype;
    const avatarUrl = `data:${mimeType};base64,${base64}`;
    // Clean up temp file
    fs.unlinkSync(req.file.path);
    const updated = await User.findByIdAndUpdate(
      req.user._id, { avatar: avatarUrl }, { new: true }
    ).select('-password');
    res.json({ user: updated, avatarUrl });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.deleteAccount = async (req, res) => {
  try {
    await User.findByIdAndDelete(req.user._id);
    res.json({ message: 'Account deleted successfully' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};
