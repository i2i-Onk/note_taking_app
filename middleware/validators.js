// express-validator chains for every form in the app. Each array is mounted
// as route middleware (see routes/authRoutes.js and routes/noteRoutes.js);
// the matching controller reads validationResult(req) to decide whether to
// proceed or re-render the form with the messages defined here.

const { body } = require('express-validator');

// POST /register — username + password + confirmPassword
exports.validateRegister = [
  body('username')
    .trim()
    .notEmpty().withMessage('Username is required.')
    .isLength({ min: 3, max: 20 }).withMessage('Username must be 3–20 characters.')
    .matches(/^[a-zA-Z0-9_]+$/).withMessage('Username may only contain letters, numbers, and underscores.'),
  body('password')
    .notEmpty().withMessage('Password is required.')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters.'),
  body('confirmPassword')
    .custom((value, { req }) => value === req.body.password)
    .withMessage('Passwords do not match.'),
];

// POST /login — just check both fields are present; the controller decides
// whether the credentials are actually correct
exports.validateLogin = [
  body('username').trim().notEmpty().withMessage('Username is required.'),
  body('password').notEmpty().withMessage('Password is required.'),
];

// POST /notes and PUT /notes/:id — create and update share the same rules
exports.validateNote = [
  body('title')
    .trim()
    .notEmpty().withMessage('Title is required.')
    .isLength({ max: 100 }).withMessage('Title must be 100 characters or fewer.'),
  body('body')
    .isLength({ max: 5000 }).withMessage('Body must be 5000 characters or fewer.'),
];
