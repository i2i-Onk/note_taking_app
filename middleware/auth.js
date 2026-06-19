// Route guard applied to every /notes route (see routes/noteRoutes.js).
// Bounce unauthenticated requests to /login before they reach any route handler
const requireLogin = (req, res, next) => {
  if (!req.session.userId) {
    return res.redirect('/login');
  }
  next();
};

module.exports = requireLogin;
