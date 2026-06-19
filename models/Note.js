// Mongoose schema for a single note. Every note belongs to exactly one user
// via the `owner` field — every query in noteController.js filters on this
// field so a user can never see or modify another user's notes.

const mongoose = require('mongoose');

const noteSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  body:  { type: String, default: '' },
  // Every note belongs to one user; queries must always filter by this field
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true }); // adds createdAt / updatedAt automatically

module.exports = mongoose.model('Note', noteSchema);
