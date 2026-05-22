const mongoose = require('mongoose');

const ratingSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  score: { type: Number, min: 1, max: 5 },
  comment: { type: String, default: '' },
}, { _id: false });

const sessionSchema = new mongoose.Schema({
  participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  scheduledAt: { type: Date, required: true },
  duration: { type: Number, default: 30 }, // minutes
  actualDuration: { type: Number, default: 0 },
  status: { type: String, enum: ['pending','active','completed','cancelled'], default: 'pending' },
  languages: [{ type: String }],
  ratings: [ratingSchema],
  roomId: { type: String, default: '' },
}, { timestamps: true });

module.exports = mongoose.model('Session', sessionSchema);
