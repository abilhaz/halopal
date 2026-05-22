const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const availabilitySchema = new mongoose.Schema({
  day: { type: String, enum: ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'] },
  startTime: String,
  endTime: String,
}, { _id: false });

const userSchema = new mongoose.Schema({
  name:              { type: String, required: true, trim: true },
  email:             { type: String, required: true, unique: true, lowercase: true },
  password:          { type: String, required: true, minlength: 6 },
  avatar:            { type: String, default: '' },
  nativeLanguage:    { type: String, default: '' },
  learningLanguages: [{ type: String }],
  level:             { type: String, enum: ['beginner','intermediate','advanced'], default: 'beginner' },
  bio:               { type: String, default: '', maxlength: 500 },
  country:           { type: String, default: '' },
  // New interest fields
  hobbies:           [{ type: String }],
  favoriteMovies:    [{ type: String }],
  favoriteBooks:     [{ type: String }],
  availability:      [availabilitySchema],
  rating:            { type: Number, default: 0, min: 0, max: 5 },
  totalRatings:      { type: Number, default: 0 },
  totalSessions:     { type: Number, default: 0 },
  isOnline:          { type: Boolean, default: false },
  lastSeen:          { type: Date, default: Date.now },
  streak:            { type: Number, default: 0 },
  xp:               { type: Number, default: 0 },
}, { timestamps: true });

userSchema.pre('save', async function() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.toPublicJSON = function() {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
