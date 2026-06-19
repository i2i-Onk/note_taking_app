// Mongoose schema for a registered user. A user's only credentials are a
// unique username and a bcrypt hash of their password — the plaintext
// password is never stored (see controllers/authController.js).

const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  username:     { type: String, required: true, unique: true, trim: true },
  passwordHash: { type: String, required: true },
}, { timestamps: true }); // adds createdAt / updatedAt automatically

module.exports = mongoose.model('User', userSchema);
