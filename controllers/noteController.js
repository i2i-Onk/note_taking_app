// Note CRUD controller. Every exported handler is mounted behind the
// requireLogin middleware (see routes/noteRoutes.js), so req.session.userId
// is always set here. The single most important rule in this file: every
// database query that touches a specific note filters by BOTH _id AND
// owner — that's what stops one user from reading, editing, or deleting
// another user's notes, even if they know (or guess) the note's id.

const { validationResult } = require('express-validator');
const mongoose = require('mongoose');
const Note = require('../models/Note');

// A malformed id can never match a document — treating it as "not found"
// avoids a Mongoose CastError reaching the generic 500 handler
const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// GET /notes — list the logged-in user's notes, newest edits first
exports.index = async (req, res) => {
  try {
    const notes = await Note.find({ owner: req.session.userId }).sort({ updatedAt: -1 });
    res.render('notes/index', { notes, username: req.session.username });
  } catch (err) {
    console.error(err);
    res.status(500).render('error', { message: 'Could not load notes.' });
  }
};

// GET /notes/new — render a blank note form
exports.newForm = (req, res) => {
  res.render('notes/new', {
    username: req.session.username,
    errors: [],
    title: '',
    body: '',
  });
};

// POST /notes — create a note owned by the logged-in user
exports.create = async (req, res) => {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    return res.status(400).render('notes/new', {
      username: req.session.username,
      errors: result.array(),
      // Repopulate fields so the user doesn't lose what they typed
      title: req.body.title,
      body: req.body.body,
    });
  }

  try {
    await Note.create({ title: req.body.title, body: req.body.body, owner: req.session.userId });
    res.redirect('/notes');
  } catch (err) {
    console.error(err);
    res.status(500).render('error', { message: 'Could not save note.' });
  }
};

// GET /notes/:id/edit — render the edit form pre-filled with the note's data
exports.editForm = async (req, res) => {
  if (!isValidId(req.params.id)) {
    return res.status(404).render('error', { message: 'Note not found.' });
  }
  try {
    // owner filter prevents one user from opening another user's edit form
    const note = await Note.findOne({ _id: req.params.id, owner: req.session.userId });
    if (!note) return res.status(404).render('error', { message: 'Note not found.' });
    res.render('notes/edit', { note, username: req.session.username, errors: [] });
  } catch (err) {
    console.error(err);
    res.status(500).render('error', { message: 'Could not load note.' });
  }
};

// PUT /notes/:id — update an existing note (submitted via method-override)
exports.update = async (req, res) => {
  if (!isValidId(req.params.id)) {
    return res.status(404).render('error', { message: 'Note not found.' });
  }

  const result = validationResult(req);
  if (!result.isEmpty()) {
    // Reconstruct a note-like object from submitted values so the form re-renders
    // correctly without an extra DB round-trip
    const note = { _id: req.params.id, title: req.body.title, body: req.body.body };
    return res.status(400).render('notes/edit', {
      note,
      username: req.session.username,
      errors: result.array(),
    });
  }

  try {
    // owner filter prevents updating another user's note even if the ID is known
    const note = await Note.findOneAndUpdate(
      { _id: req.params.id, owner: req.session.userId },
      { title: req.body.title, body: req.body.body },
      { returnDocument: 'after', runValidators: true }
    );
    if (!note) return res.status(404).render('error', { message: 'Note not found.' });
    res.redirect('/notes');
  } catch (err) {
    console.error(err);
    res.status(500).render('error', { message: 'Could not update note.' });
  }
};

// DELETE /notes/:id — delete a note (submitted via method-override)
exports.destroy = async (req, res) => {
  // An invalid id can't match a document anyway — skip the query and redirect,
  // consistent with how a missing/foreign note is already handled below
  if (!isValidId(req.params.id)) {
    return res.redirect('/notes');
  }

  try {
    // owner filter prevents deleting another user's note
    await Note.findOneAndDelete({ _id: req.params.id, owner: req.session.userId });
    res.redirect('/notes');
  } catch (err) {
    console.error(err);
    res.status(500).render('error', { message: 'Could not delete note.' });
  }
};
