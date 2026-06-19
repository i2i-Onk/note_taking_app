'use strict';

// Must be set before any test file requires app.js so the MongoStore branch is skipped
process.env.NODE_ENV = 'test';

const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');

// Root-level hooks (no enclosing describe) apply to every test file in the run.
// package.json's test script lists this file first ("mocha test/setup.js
// test/*.test.js"), so Mocha loads it before any *.test.js file and these
// hooks register before the suites that depend on them run. (Note: this must
// be a plain file argument, not --require — that loads via Node's require()
// before Mocha's before/after globals exist, which throws ReferenceError.)

let mongod;

before(async function () {
  // First run downloads the MongoDB binary (~70 MB) — allow extra time
  this.timeout(60000);
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});

afterEach(async function () {
  // Wipe every collection so each test starts from a clean slate
  for (const col of Object.values(mongoose.connection.collections)) {
    await col.deleteMany({});
  }
});

after(async function () {
  await mongoose.disconnect();
  await mongod.stop();
});
