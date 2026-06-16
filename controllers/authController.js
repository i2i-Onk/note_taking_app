const { validationResult } = require('express-validator');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

exports.getRegister = (req, res) => {
  res.render('register', { errors: [] });
};

exports.postRegister = async (req, res) => {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    return res.status(400).render('register', { errors: result.array() });
  }

  const { username, password } = req.body;
  try {
    const existing = await User.findOne({ username });
    if (existing) {
      return res.status(400).render('register', {
        errors: [{ msg: 'Username is already taken.' }],
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ username, passwordHash });

    req.session.userId = user._id;
    req.session.username = user.username;
    res.redirect('/notes');
  } catch (err) {
    console.error(err);
    res.status(500).render('register', {
      errors: [{ msg: 'Something went wrong. Please try again.' }],
    });
  }
};

exports.getLogin = (req, res) => {
  res.render('login', { errors: [] });
};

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
    res.redirect('/notes');
  } catch (err) {
    console.error(err);
    res.status(500).render('login', {
      errors: [{ msg: 'Something went wrong. Please try again.' }],
    });
  }
};

exports.postLogout = (req, res) => {
  req.session.destroy(() => {
    res.redirect('/login');
  });
};
