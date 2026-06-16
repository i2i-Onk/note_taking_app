const { validationResult } = require('express-validator');
const Note = require('../models/Note');

exports.index = async (req, res) => {
  try {
    const notes = await Note.find({ owner: req.session.userId }).sort({ updatedAt: -1 });
    res.render('notes/index', { notes, username: req.session.username });
  } catch (err) {
    console.error(err);
    res.status(500).render('error', { message: 'Could not load notes.' });
  }
};

exports.newForm = (req, res) => {
  res.render('notes/new', {
    username: req.session.username,
    errors: [],
    title: '',
    body: '',
  });
};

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

exports.editForm = async (req, res) => {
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

exports.update = async (req, res) => {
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
      { new: true, runValidators: true }
    );
    if (!note) return res.status(404).render('error', { message: 'Note not found.' });
    res.redirect('/notes');
  } catch (err) {
    console.error(err);
    res.status(500).render('error', { message: 'Could not update note.' });
  }
};

exports.destroy = async (req, res) => {
  try {
    // owner filter prevents deleting another user's note
    await Note.findOneAndDelete({ _id: req.params.id, owner: req.session.userId });
    res.redirect('/notes');
  } catch (err) {
    console.error(err);
    res.status(500).render('error', { message: 'Could not delete note.' });
  }
};
