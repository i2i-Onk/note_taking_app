// Entry point. Run with `node index.js` (or `npm start`).
// Responsibilities: load environment variables, connect to MongoDB, start the
// HTTP server. The actual Express app (middleware + routes) lives in app.js —
// that split lets the test suite import the app without booting a real server
// or connecting to the production database.

require('dotenv').config();

const mongoose = require('mongoose');
const app = require('./app');

// Connect to MongoDB Atlas (or local Mongo) using the URI from .env
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('Connected to MongoDB'))
  .catch((err) => console.error('MongoDB connection error:', err));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
