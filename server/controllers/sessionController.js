const Session = require('../models/Session');
const User = require('../models/User');
const { v4: uuidv4 } = require('uuid');

exports.getSessions = async (req, res) => {
  try {
    const sessions = await Session.find({ participants: req.user._id })
      .populate('participants', '-password')
      .sort('-scheduledAt');
    res.json({ sessions });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createSession = async (req, res) => {
  try {
    const { partnerId, scheduledAt, duration, languages } = req.body;
    const roomId = uuidv4();
    const session = await Session.create({
      participants: [req.user._id, partnerId],
      scheduledAt: new Date(scheduledAt),
      duration: duration || 30,
      languages: languages || [],
      roomId,
    });
    await session.populate('participants', '-password');
    res.status(201).json({ session });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateSession = async (req, res) => {
  try {
    const { status, actualDuration } = req.body;
    const session = await Session.findByIdAndUpdate(
      req.params.id,
      { status, actualDuration },
      { new: true }
    ).populate('participants', '-password');

    if (status === 'completed') {
      await User.updateMany(
        { _id: { $in: session.participants.map(p => p._id) } },
        { $inc: { totalSessions: 1, xp: 50 } }
      );
    }
    res.json({ session });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.rateSession = async (req, res) => {
  try {
    const { score, comment } = req.body;
    const session = await Session.findById(req.params.id);
    if (!session) return res.status(404).json({ message: 'Sesi tidak ditemukan' });

    const alreadyRated = session.ratings.find(r => r.userId.equals(req.user._id));
    if (alreadyRated) return res.status(400).json({ message: 'Sudah memberi rating' });

    session.ratings.push({ userId: req.user._id, score, comment });
    await session.save();

    const partner = session.participants.find(p => !p.equals(req.user._id));
    const partnerUser = await User.findById(partner);
    const newTotal = partnerUser.totalRatings + 1;
    const newRating = ((partnerUser.rating * partnerUser.totalRatings) + score) / newTotal;
    await User.findByIdAndUpdate(partner, { rating: newRating.toFixed(1), totalRatings: newTotal });

    res.json({ session, message: 'Rating berhasil diberikan' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
