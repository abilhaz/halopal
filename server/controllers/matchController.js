const Match = require('../models/Match');
const User = require('../models/User');

exports.getRecommendations = async (req, res) => {
  try {
    const me = await User.findById(req.user._id);
    const existingMatches = await Match.find({
      $or: [{ requester: me._id }, { receiver: me._id }]
    });
    const matchedIds = existingMatches.map(m =>
      m.requester.equals(me._id) ? m.receiver : m.requester
    );
    matchedIds.push(me._id);

    const candidates = await User.find({
      _id: { $nin: matchedIds },
      $or: [
        { learningLanguages: { $in: [me.nativeLanguage] } },
        { nativeLanguage: { $in: me.learningLanguages } },
      ]
    }).select('-password').limit(20);

    res.json({ users: candidates });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getMyMatches = async (req, res) => {
  try {
    const matches = await Match.find({
      $or: [{ requester: req.user._id }, { receiver: req.user._id }],
    })
      .populate('requester', '-password')
      .populate('receiver', '-password')
      .sort('-createdAt');
    res.json({ matches });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.sendRequest = async (req, res) => {
  try {
    const { receiverId, message } = req.body;
    const existing = await Match.findOne({
      $or: [
        { requester: req.user._id, receiver: receiverId },
        { requester: receiverId, receiver: req.user._id },
      ]
    });
    if (existing) return res.status(400).json({ message: 'Permintaan sudah ada' });

    const match = await Match.create({ requester: req.user._id, receiver: receiverId, message });
    await match.populate('requester receiver', '-password');
    res.status(201).json({ match });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.acceptRequest = async (req, res) => {
  try {
    const match = await Match.findById(req.params.id);
    if (!match) return res.status(404).json({ message: 'Permintaan tidak ditemukan' });
    if (!match.receiver.equals(req.user._id)) return res.status(403).json({ message: 'Tidak diizinkan' });
    match.status = 'accepted';
    await match.save();
    await match.populate('requester receiver', '-password');
    res.json({ match });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.rejectRequest = async (req, res) => {
  try {
    const match = await Match.findById(req.params.id);
    if (!match) return res.status(404).json({ message: 'Permintaan tidak ditemukan' });
    match.status = 'rejected';
    await match.save();
    res.json({ match });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
