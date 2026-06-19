// Auth routes: register, login, logout. Mounted at '/' in app.js, so these
// paths are reachable as-is (e.g. /register, /login). No requireLogin guard
// here — these are the routes an unauthenticated visitor needs to reach.

const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { validateRegister, validateLogin } = require('../middleware/validators');

// Registration form + submission
router.get('/register', authController.getRegister);
router.post('/register', validateRegister, authController.postRegister);

// Login form + submission
router.get('/login', authController.getLogin);
router.post('/login', validateLogin, authController.postLogin);

// Logout (no GET form needed — triggered by a button)
router.post('/logout', authController.postLogout);

module.exports = router;
