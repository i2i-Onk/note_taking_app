'use strict';

// Covers register, login, logout, and the root '/' redirect — every route
// in routes/authRoutes.js plus the landing-page handler in app.js.
// DB lifecycle (in-memory MongoDB) is set up globally in test/setup.js.

const request = require('supertest');
const { expect } = require('chai');

const app  = require('../app');
const User = require('../models/User');
const { makeAgent } = require('./helpers');

describe('Auth routes', function () {

  // ── GET /register, GET /login ───────────────────────────────────────────────

  describe('GET /register', function () {
    it('returns 200 and renders the registration form', async function () {
      const res = await request(app).get('/register');
      expect(res.status).to.equal(200);
      expect(res.text).to.include('Create an account');
    });
  });

  describe('GET /login', function () {
    it('returns 200 and renders the login form', async function () {
      const res = await request(app).get('/login');
      expect(res.status).to.equal(200);
      expect(res.text).to.include('Log in');
    });
  });

  // ── POST /register ───────────────────────────────────────────────────────────

  describe('POST /register', function () {
    const valid = { username: 'newuser', password: 'pass123', confirmPassword: 'pass123' };

    it('creates a user and redirects to /notes', async function () {
      const res = await request(app).post('/register').type('form').send(valid);
      expect(res.status).to.equal(302);
      expect(res.headers.location).to.equal('/notes');

      const user = await User.findOne({ username: 'newuser' });
      expect(user).to.not.be.null;
    });

    it('establishes a session so the agent can access /notes immediately after', async function () {
      const agent = request.agent(app);
      await agent.post('/register').type('form').send(valid);

      const res = await agent.get('/notes');
      expect(res.status).to.equal(200);
    });

    it('stores a bcrypt hash, never the plaintext password', async function () {
      await request(app).post('/register').type('form').send(valid);
      const user = await User.findOne({ username: 'newuser' });
      expect(user.passwordHash).to.not.equal('pass123');
      expect(user.passwordHash).to.match(/^\$2[aby]\$/); // bcrypt hash prefix
    });

    it('returns 400 when username is empty', async function () {
      const res = await request(app).post('/register').type('form')
        .send({ ...valid, username: '' });
      expect(res.status).to.equal(400);
      expect(res.text).to.include('Username is required');
    });

    it('returns 400 when username is shorter than 3 characters', async function () {
      const res = await request(app).post('/register').type('form')
        .send({ ...valid, username: 'ab' });
      expect(res.status).to.equal(400);
      expect(res.text).to.include('3–20 characters');
    });

    it('returns 400 when username is longer than 20 characters', async function () {
      const res = await request(app).post('/register').type('form')
        .send({ ...valid, username: 'a'.repeat(21) });
      expect(res.status).to.equal(400);
      expect(res.text).to.include('3–20 characters');
    });

    it('returns 400 when username contains invalid characters', async function () {
      const res = await request(app).post('/register').type('form')
        .send({ ...valid, username: 'bad name!' });
      expect(res.status).to.equal(400);
      expect(res.text).to.include('letters, numbers, and underscores');
    });

    it('returns 400 when password is empty', async function () {
      const res = await request(app).post('/register').type('form')
        .send({ ...valid, password: '', confirmPassword: '' });
      expect(res.status).to.equal(400);
      expect(res.text).to.include('Password is required');
    });

    it('returns 400 when password is shorter than 6 characters', async function () {
      const res = await request(app).post('/register').type('form')
        .send({ ...valid, password: 'ab1', confirmPassword: 'ab1' });
      expect(res.status).to.equal(400);
      expect(res.text).to.include('at least 6 characters');
    });

    it('returns 400 when confirmPassword does not match password', async function () {
      const res = await request(app).post('/register').type('form')
        .send({ ...valid, confirmPassword: 'somethingelse' });
      expect(res.status).to.equal(400);
      expect(res.text).to.include('Passwords do not match');
    });

    it('returns 400 when the username is already taken', async function () {
      await request(app).post('/register').type('form').send(valid);
      const res = await request(app).post('/register').type('form').send(valid);
      expect(res.status).to.equal(400);
      expect(res.text).to.include('already taken');
    });

    it('handles two concurrent registrations of the same username without crashing', async function () {
      const data = { username: 'racer', password: 'pass123', confirmPassword: 'pass123' };
      const [res1, res2] = await Promise.all([
        request(app).post('/register').type('form').send(data),
        request(app).post('/register').type('form').send(data),
      ]);

      // Exactly one request should succeed; the other must fail cleanly, not 500
      const statuses = [res1.status, res2.status].sort();
      expect(statuses).to.deep.equal([302, 400]);

      const users = await User.find({ username: 'racer' });
      expect(users).to.have.length(1);
    });
  });

  // ── POST /login ───────────────────────────────────────────────────────────────

  describe('POST /login', function () {
    beforeEach(async function () {
      await request(app).post('/register').type('form')
        .send({ username: 'loginuser', password: 'pass123', confirmPassword: 'pass123' });
    });

    it('logs in with correct credentials and redirects to /notes', async function () {
      const agent = request.agent(app);
      const res = await agent.post('/login').type('form')
        .send({ username: 'loginuser', password: 'pass123' });
      expect(res.status).to.equal(302);
      expect(res.headers.location).to.equal('/notes');

      const notesRes = await agent.get('/notes');
      expect(notesRes.status).to.equal(200);
    });

    it('returns 400 for a nonexistent username with a generic message', async function () {
      const res = await request(app).post('/login').type('form')
        .send({ username: 'doesnotexist', password: 'pass123' });
      expect(res.status).to.equal(400);
      expect(res.text).to.include('Invalid username or password');
    });

    it('returns 400 for a wrong password with the same generic message', async function () {
      const res = await request(app).post('/login').type('form')
        .send({ username: 'loginuser', password: 'wrongpassword' });
      expect(res.status).to.equal(400);
      expect(res.text).to.include('Invalid username or password');
    });

    it('returns 400 when username is empty', async function () {
      const res = await request(app).post('/login').type('form')
        .send({ username: '', password: 'pass123' });
      expect(res.status).to.equal(400);
      expect(res.text).to.include('Username is required');
    });

    it('returns 400 when password is empty', async function () {
      const res = await request(app).post('/login').type('form')
        .send({ username: 'loginuser', password: '' });
      expect(res.status).to.equal(400);
      expect(res.text).to.include('Password is required');
    });
  });

  // ── POST /logout ──────────────────────────────────────────────────────────────

  describe('POST /logout', function () {
    it('destroys the session and redirects to /login', async function () {
      const agent = await makeAgent();
      const res = await agent.post('/logout');
      expect(res.status).to.equal(302);
      expect(res.headers.location).to.equal('/login');
    });

    it('revokes access to protected routes after logging out', async function () {
      const agent = await makeAgent();
      await agent.post('/logout');

      const res = await agent.get('/notes');
      expect(res.status).to.equal(302);
      expect(res.headers.location).to.equal('/login');
    });
  });

  // ── GET / ─────────────────────────────────────────────────────────────────────

  describe('GET / (root)', function () {
    it('redirects unauthenticated visitors to /login', async function () {
      const res = await request(app).get('/');
      expect(res.status).to.equal(302);
      expect(res.headers.location).to.equal('/login');
    });

    it('redirects authenticated visitors to /notes', async function () {
      const agent = await makeAgent();
      const res = await agent.get('/');
      expect(res.status).to.equal(302);
      expect(res.headers.location).to.equal('/notes');
    });
  });
});
