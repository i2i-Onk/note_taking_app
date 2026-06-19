'use strict';

const request = require('supertest');
const bcrypt = require('bcryptjs');
const app = require('../app');
const User = require('../models/User');

// Creates a user directly in the DB then logs in via POST /login so the
// returned agent holds a valid session cookie.
// Note: supertest's .send() defaults to JSON; .type('form') switches it to
// application/x-www-form-urlencoded, which is what the app's urlencoded
// middleware actually parses.
async function makeAgent(username = 'testuser', password = 'pass123') {
  const passwordHash = await bcrypt.hash(password, 1); // cost 1 keeps tests fast
  await User.create({ username, passwordHash });

  const agent = request.agent(app);
  await agent.post('/login').type('form').send({ username, password });
  return agent;
}

module.exports = { makeAgent };
