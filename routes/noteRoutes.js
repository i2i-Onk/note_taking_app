// Note CRUD routes. Mounted at '/notes' in app.js, so the paths below are
// relative to that (e.g. '/' here is actually GET /notes). PUT and DELETE
// are real HTTP verbs sent by HTML forms via method-override (see app.js).

const express = require('express');
const router = express.Router();
const requireLogin = require('../middleware/auth');
const noteController = require('../controllers/noteController');
const { validateNote } = require('../middleware/validators');

// Every note route requires an active session
router.use(requireLogin);

router.get('/',         noteController.index);     // GET    /notes            list
router.get('/new',      noteController.newForm);   // GET    /notes/new        new-note form
router.post('/',        validateNote, noteController.create);   // POST   /notes            create
router.get('/:id/edit', noteController.editForm);  // GET    /notes/:id/edit   edit form
router.put('/:id',      validateNote, noteController.update);   // PUT    /notes/:id        update
router.delete('/:id',   noteController.destroy);   // DELETE /notes/:id        delete

module.exports = router;
