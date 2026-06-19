// Auth controller: register, login, logout. Each POST handler reads
// validationResult(req) first (validators live in middleware/validators.js,
// wired up in routes/authRoutes.js), then talks to the User model directly —
// there's no separate "service" layer in this app.

const { validationResult } = require('express-validator');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

// Cost 1 in test mode makes bcrypt ~100× faster so the test suite doesn't crawl
const BCRYPT_ROUNDS = process.env.NODE_ENV === 'test' ? 1 : 12;

// GET /register — just render the empty form
exports.getRegister = (req, res) => {
  res.render('register', { errors: [] });
};

// POST /register — create a new user, log them in, and send them to /notes
exports.postRegister = async (req, res) => {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    return res.status(400).render('register', { errors: result.array() });
  }

  const { username, password } = req.body;
  try {
    // Pre-check for a friendlier error message; the unique index in the
    // catch block below is the real guarantee against duplicates (see race
    // condition note there)
    const existing = await User.findOne({ username });
    if (existing) {
      return res.status(400).render('register', {
        errors: [{ msg: 'Username is already taken.' }],
      });
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const user = await User.create({ username, passwordHash });

    // Log the new user in immediately by storing their id in the session
    req.session.userId = user._id;
    req.session.username = user.username;
    // Express 5 changed how res.redirect flushes internally; express-session's
    // implicit hook on res.end doesn't fire reliably, so we save explicitly.
    req.session.save((saveErr) => {
      if (saveErr) {
        console.error(saveErr);
        return res.status(500).render('register', {
          errors: [{ msg: 'Something went wrong. Please try again.' }],
        });
      }
      res.redirect('/notes');
    });
  } catch (err) {
    // Two concurrent registrations can both pass the findOne check above and
    // then race on User.create — Mongo's unique index catches it here.
    if (err.code === 11000) {
      return res.status(400).render('register', {
        errors: [{ msg: 'Username is already taken.' }],
      });
    }
    console.error(err);
    res.status(500).render('register', {
      errors: [{ msg: 'Something went wrong. Please try again.' }],
    });
  }
};

// GET /login — just render the empty form
exports.getLogin = (req, res) => {
  res.render('login', { errors: [] });
};

// POST /login — verify credentials and start a session
exports.postLogin = async (req, res) => {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    return res.status(400).render('login', { errors: result.array() });
  }

  const { username, password } = req.body;
  try {
    const user = await User.findOne({ username });

    // Use a single generic message so attackers can't enumerate valid usernames
    if (!user) {
      return res.status(400).render('login', {
        errors: [{ msg: 'Invalid username or password.' }],
      });
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      return res.status(400).render('login', {
        errors: [{ msg: 'Invalid username or password.' }],
      });
    }

    req.session.userId = user._id;
    req.session.username = user.username;
    req.session.save((saveErr) => {
      if (saveErr) {
        console.error(saveErr);
        return res.status(500).render('login', {
          errors: [{ msg: 'Something went wrong. Please try again.' }],
        });
      }
      res.redirect('/notes');
    });
  } catch (err) {
    console.error(err);
    res.status(500).render('login', {
      errors: [{ msg: 'Something went wrong. Please try again.' }],
    });
  }
};

// POST /logout — destroy the session and return to the login page
exports.postLogout = (req, res) => {
  req.session.destroy(() => {
    res.redirect('/login');
  });
};
