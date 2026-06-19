'use strict';

// Schema-level unit tests for models/User.js and models/Note.js — required
// fields, the unique username index, defaults, and auto timestamps.
// No HTTP layer involved; these call the Mongoose models directly.

const { expect } = require('chai');
const mongoose = require('mongoose');
const User = require('../models/User');
const Note = require('../models/Note');

describe('User model', function () {
  before(async function () {
    // Ensure the unique index on username is built before we test it
    await User.init();
  });

  it('requires a username', async function () {
    const user = new User({ passwordHash: 'hash' });
    let err;
    try {
      await user.validate();
    } catch (e) {
      err = e;
    }
    expect(err).to.exist;
    expect(err.errors.username).to.exist;
  });

  it('requires a passwordHash', async function () {
    const user = new User({ username: 'someone' });
    let err;
    try {
      await user.validate();
    } catch (e) {
      err = e;
    }
    expect(err).to.exist;
    expect(err.errors.passwordHash).to.exist;
  });

  it('trims whitespace from the username', async function () {
    const user = await User.create({ username: '  spaced  ', passwordHash: 'hash' });
    expect(user.username).to.equal('spaced');
  });

  it('enforces unique usernames', async function () {
    await User.create({ username: 'dupeuser', passwordHash: 'hash1' });
    let err;
    try {
      await User.create({ username: 'dupeuser', passwordHash: 'hash2' });
    } catch (e) {
      err = e;
    }
    expect(err).to.exist;
    expect(err.code).to.equal(11000);
  });

  it('sets createdAt and updatedAt automatically', async function () {
    const user = await User.create({ username: 'timestamped', passwordHash: 'hash' });
    expect(user.createdAt).to.be.instanceOf(Date);
    expect(user.updatedAt).to.be.instanceOf(Date);
  });
});

describe('Note model', function () {
  let ownerId;

  beforeEach(function () {
    ownerId = new mongoose.Types.ObjectId();
  });

  it('requires a title', async function () {
    const note = new Note({ owner: ownerId });
    let err;
    try {
      await note.validate();
    } catch (e) {
      err = e;
    }
    expect(err).to.exist;
    expect(err.errors.title).to.exist;
  });

  it('requires an owner', async function () {
    const note = new Note({ title: 'Untitled' });
    let err;
    try {
      await note.validate();
    } catch (e) {
      err = e;
    }
    expect(err).to.exist;
    expect(err.errors.owner).to.exist;
  });

  it('defaults body to an empty string when omitted', async function () {
    const note = await Note.create({ title: 'No body', owner: ownerId });
    expect(note.body).to.equal('');
  });

  it('trims whitespace from the title', async function () {
    const note = await Note.create({ title: '  Padded title  ', body: '', owner: ownerId });
    expect(note.title).to.equal('Padded title');
  });

  it('sets createdAt and updatedAt automatically', async function () {
    const note = await Note.create({ title: 'Timestamped', body: '', owner: ownerId });
    expect(note.createdAt).to.be.instanceOf(Date);
    expect(note.updatedAt).to.be.instanceOf(Date);
  });
});
