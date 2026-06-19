'use strict';

// Covers every route in routes/noteRoutes.js: listing, creating, editing,
// updating, and deleting notes, plus the owner-scoping rule that stops one
// user from ever seeing or modifying another user's notes.

const request = require('supertest');
const { expect } = require('chai');

const app  = require('../app');
const User = require('../models/User');
const Note = require('../models/Note');
const { makeAgent } = require('./helpers');

describe('Note routes', function () {

  // ── Auth guard ──────────────────────────────────────────────────────────────

  describe('unauthenticated requests', function () {
    it('GET /notes redirects to /login', async function () {
      const res = await request(app).get('/notes');
      expect(res.status).to.equal(302);
      expect(res.headers.location).to.equal('/login');
    });

    it('GET /notes/new redirects to /login', async function () {
      const res = await request(app).get('/notes/new');
      expect(res.status).to.equal(302);
      expect(res.headers.location).to.equal('/login');
    });
  });

  // ── GET /notes ───────────────────────────────────────────────────────────────

  describe('GET /notes', function () {
    it('returns 200 and renders the notes list', async function () {
      const agent = await makeAgent();
      const res = await agent.get('/notes');
      expect(res.status).to.equal(200);
      expect(res.text).to.include('My Notes');
    });

    it('shows an empty-state message when the user has no notes', async function () {
      const agent = await makeAgent();
      const res   = await agent.get('/notes');
      expect(res.status).to.equal(200);
      expect(res.text).to.include('No notes yet');
    });

    it('displays notes that belong to the logged-in user', async function () {
      const agent = await makeAgent();
      const user  = await User.findOne({ username: 'testuser' });
      await Note.create({ title: 'My private note', body: 'secret', owner: user._id });

      const res = await agent.get('/notes');
      expect(res.status).to.equal(200);
      expect(res.text).to.include('My private note');
    });

    it('does NOT show notes that belong to a different user', async function () {
      const agent = await makeAgent('alice', 'pass123');
      const bob   = await makeAgent('bob',   'pass123');

      const bobUser = await User.findOne({ username: 'bob' });
      await Note.create({ title: 'Bob secret note', body: '', owner: bobUser._id });

      const res = await agent.get('/notes');
      expect(res.text).to.not.include('Bob secret note');
    });

    it('shows all notes for the logged-in user when multiple exist', async function () {
      const agent = await makeAgent();
      const user  = await User.findOne({ username: 'testuser' });
      await Note.create([
        { title: 'First note',  body: '', owner: user._id },
        { title: 'Second note', body: '', owner: user._id },
        { title: 'Third note',  body: '', owner: user._id },
      ]);

      const res = await agent.get('/notes');
      expect(res.text).to.include('First note');
      expect(res.text).to.include('Second note');
      expect(res.text).to.include('Third note');
    });

    it('lists notes most-recently-updated first', async function () {
      const agent = await makeAgent();
      const user  = await User.findOne({ username: 'testuser' });

      // Create with a small delay so updatedAt timestamps differ
      const older = await Note.create({ title: 'Older note', body: '', owner: user._id });
      await new Promise(r => setTimeout(r, 20));
      await Note.create({ title: 'Newer note', body: '', owner: user._id });

      const res = await agent.get('/notes');
      const olderPos = res.text.indexOf('Older note');
      const newerPos = res.text.indexOf('Newer note');
      // Newer note should appear earlier in the HTML
      expect(newerPos).to.be.lessThan(olderPos);
    });

    it('shows the logged-in username on the page', async function () {
      const agent = await makeAgent('charlie', 'pass123');
      const res   = await agent.get('/notes');
      expect(res.status).to.equal(200);
      expect(res.text).to.include('charlie');
    });
  });

  // ── GET /notes/new ──────────────────────────────────────────────────────────

  describe('GET /notes/new', function () {
    it('returns 200 and renders the new-note form', async function () {
      const agent = await makeAgent();
      const res = await agent.get('/notes/new');
      expect(res.status).to.equal(200);
      expect(res.text).to.include('New Note');
    });
  });

  // ── POST /notes ─────────────────────────────────────────────────────────────

  describe('POST /notes', function () {
    it('creates a note and redirects to /notes', async function () {
      const agent = await makeAgent();
      const user  = await User.findOne({ username: 'testuser' });

      const res = await agent.post('/notes').type('form').send({ title: 'Test note', body: 'Hello' });
      expect(res.status).to.equal(302);
      expect(res.headers.location).to.equal('/notes');

      const note = await Note.findOne({ owner: user._id });
      expect(note).to.not.be.null;
      expect(note.title).to.equal('Test note');
    });

    it('returns 400 when title is empty', async function () {
      const agent = await makeAgent();
      const res = await agent.post('/notes').type('form').send({ title: '', body: 'No title' });
      expect(res.status).to.equal(400);
      expect(res.text).to.include('Title is required');
    });

    it('returns 400 when title exceeds 100 characters', async function () {
      const agent = await makeAgent();
      const res = await agent.post('/notes').type('form').send({ title: 'a'.repeat(101) });
      expect(res.status).to.equal(400);
      expect(res.text).to.include('100 characters');
    });

    it('scopes the new note to the logged-in user', async function () {
      const agent1 = await makeAgent('alice', 'pass123');
      const agent2 = await makeAgent('bob',   'pass123');

      await agent1.post('/notes').type('form').send({ title: 'Alice note', body: '' });
      await agent2.post('/notes').type('form').send({ title: 'Bob note',   body: '' });

      const alice      = await User.findOne({ username: 'alice' });
      const aliceNotes = await Note.find({ owner: alice._id });

      expect(aliceNotes).to.have.length(1);
      expect(aliceNotes[0].title).to.equal('Alice note');
    });
  });

  // ── GET /notes/:id/edit ─────────────────────────────────────────────────────

  describe('GET /notes/:id/edit', function () {
    it('returns 200 and pre-fills the form for the note owner', async function () {
      const agent = await makeAgent();
      const user  = await User.findOne({ username: 'testuser' });
      const note  = await Note.create({ title: 'My note', body: 'Body', owner: user._id });

      const res = await agent.get(`/notes/${note._id}/edit`);
      expect(res.status).to.equal(200);
      expect(res.text).to.include('My note');
    });

    it('returns 404 when a different user tries to open the edit form', async function () {
      const agent    = await makeAgent('owner',    'pass123');
      const attacker = await makeAgent('attacker', 'pass123');

      const ownerUser = await User.findOne({ username: 'owner' });
      const note      = await Note.create({ title: 'Private', body: '', owner: ownerUser._id });

      const res = await attacker.get(`/notes/${note._id}/edit`);
      expect(res.status).to.equal(404);
    });
  });

  // ── PUT /notes/:id ──────────────────────────────────────────────────────────

  describe('PUT /notes/:id', function () {
    it('updates the note and redirects to /notes', async function () {
      const agent = await makeAgent();
      const user  = await User.findOne({ username: 'testuser' });
      const note  = await Note.create({ title: 'Old title', body: '', owner: user._id });

      const res = await agent.put(`/notes/${note._id}`).type('form').send({ title: 'New title', body: 'Updated' });
      expect(res.status).to.equal(302);
      expect(res.headers.location).to.equal('/notes');

      const updated = await Note.findById(note._id);
      expect(updated.title).to.equal('New title');
    });

    it('returns 400 when the updated title is empty', async function () {
      const agent = await makeAgent();
      const user  = await User.findOne({ username: 'testuser' });
      const note  = await Note.create({ title: 'Has title', body: '', owner: user._id });

      const res = await agent.put(`/notes/${note._id}`).type('form').send({ title: '', body: '' });
      expect(res.status).to.equal(400);
      expect(res.text).to.include('Title is required');
    });

    it('does not update a note owned by a different user', async function () {
      const agent    = await makeAgent('owner2',    'pass123');
      const attacker = await makeAgent('attacker2', 'pass123');

      const ownerUser = await User.findOne({ username: 'owner2' });
      const note      = await Note.create({ title: 'Original', body: '', owner: ownerUser._id });

      await attacker.put(`/notes/${note._id}`).type('form').send({ title: 'Hijacked', body: '' });

      const unchanged = await Note.findById(note._id);
      expect(unchanged.title).to.equal('Original');
    });
  });

  // ── DELETE /notes/:id ───────────────────────────────────────────────────────

  describe('DELETE /notes/:id', function () {
    it('deletes the note and redirects to /notes', async function () {
      const agent = await makeAgent();
      const user  = await User.findOne({ username: 'testuser' });
      const note  = await Note.create({ title: 'Gone soon', body: '', owner: user._id });

      const res = await agent.delete(`/notes/${note._id}`);
      expect(res.status).to.equal(302);
      expect(res.headers.location).to.equal('/notes');

      const deleted = await Note.findById(note._id);
      expect(deleted).to.be.null;
    });

    it('does not delete a note owned by a different user', async function () {
      const agent    = await makeAgent('owner3',    'pass123');
      const attacker = await makeAgent('attacker3', 'pass123');

      const ownerUser = await User.findOne({ username: 'owner3' });
      const note      = await Note.create({ title: 'Should survive', body: '', owner: ownerUser._id });

      await attacker.delete(`/notes/${note._id}`);

      const stillThere = await Note.findById(note._id);
      expect(stillThere).to.not.be.null;
    });
  });
});
