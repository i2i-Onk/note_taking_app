// Express application factory: view engine, middleware, sessions, routes,
// and error handling. Exports the configured app WITHOUT connecting to
// MongoDB or starting a server — index.js does that. test/*.test.js import
// this file directly so tests run against an in-memory database instead.

const express = require('express');
const path = require('path');
const session = require('express-session');
const { MongoStore } = require('connect-mongo');
const methodOverride = require('method-override');

const app = express();

// View engine: server-rendered EJS templates live in views/
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Body parsing for HTML form submissions (application/x-www-form-urlencoded)
app.use(express.urlencoded({ extended: true }));
// Lets HTML forms send PUT/DELETE via a hidden _method field or ?_method= query param
app.use(methodOverride('_method'));
// Serves public/css/style.css and any other static assets
app.use(express.static(path.join(__dirname, 'public')));

// Session config. In test mode the default in-memory session store is used
// (see test/setup.js) so tests don't need an Atlas connection just to
// maintain a cookie between requests; in dev/production sessions persist in
// MongoDB via connect-mongo so logins survive server restarts.
const sessionOptions = {
  secret: process.env.SESSION_SECRET || 'test-only-secret',
  resave: false,
  saveUninitialized: false,
};
if (process.env.NODE_ENV !== 'test') {
  sessionOptions.store = MongoStore.create({ mongoUrl: process.env.MONGODB_URI });
}
app.use(session(sessionOptions));

// Route mounting: /register, /login, /logout live at the root;
// all note CRUD lives under /notes (see routes/noteRoutes.js for the
// requireLogin guard applied to the whole router)
const authRoutes = require('./routes/authRoutes');
const noteRoutes = require('./routes/noteRoutes');
app.use('/', authRoutes);
app.use('/notes', noteRoutes);

// Landing page: bounce straight to whichever page makes sense for this visitor
app.get('/', (req, res) => {
  res.redirect(req.session.userId ? '/notes' : '/login');
});

// Catch-all 404 — runs only if no route above matched
app.use((req, res) => {
  res.status(404).render('error', { message: 'Page not found.' });
});

// Safety net for anything that escapes a controller's own try/catch
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).render('error', { message: 'Something went wrong.' });
});

module.exports = app;
