'use strict';

// Covers the error-handling paths added to app.js and noteController.js:
// the catch-all 404 for unknown routes, and the malformed/nonexistent
// ObjectId guards on the note edit/update/delete routes.

const request = require('supertest');
const { expect } = require('chai');

const app = require('../app');
const { makeAgent } = require('./helpers');

describe('Error handling', function () {

  it('returns a styled 404 for an unknown route', async function () {
    const res = await request(app).get('/this-route-does-not-exist');
    expect(res.status).to.equal(404);
    expect(res.text).to.include('Page not found');
  });

  describe('malformed or nonexistent note ids', function () {
    // Valid ObjectId shape, but guaranteed not to exist in a freshly wiped DB
    const fakeId = '64a1f0c2e1b1c2d3e4f5a6b7';

    it('GET /notes/:id/edit returns 404 for a well-formed but nonexistent id', async function () {
      const agent = await makeAgent();
      const res = await agent.get(`/notes/${fakeId}/edit`);
      expect(res.status).to.equal(404);
      expect(res.text).to.include('Note not found');
    });

    it('GET /notes/:id/edit returns 404 for a malformed id', async function () {
      const agent = await makeAgent();
      const res = await agent.get('/notes/not-a-valid-id/edit');
      expect(res.status).to.equal(404);
      expect(res.text).to.include('Note not found');
    });

    it('PUT /notes/:id returns 404 for a malformed id', async function () {
      const agent = await makeAgent();
      const res = await agent.put('/notes/not-a-valid-id').type('form').send({ title: 'New title' });
      expect(res.status).to.equal(404);
      expect(res.text).to.include('Note not found');
    });

    it('DELETE /notes/:id redirects without error for a malformed id', async function () {
      const agent = await makeAgent();
      const res = await agent.delete('/notes/not-a-valid-id');
      expect(res.status).to.equal(302);
      expect(res.headers.location).to.equal('/notes');
    });

    it('DELETE /notes/:id redirects without error for a well-formed but nonexistent id', async function () {
      const agent = await makeAgent();
      const res = await agent.delete(`/notes/${fakeId}`);
      expect(res.status).to.equal(302);
      expect(res.headers.location).to.equal('/notes');
    });
  });
});
