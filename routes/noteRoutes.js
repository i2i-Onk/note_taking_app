const express = require('express');
const router = express.Router();
const requireLogin = require('../middleware/auth');
const noteController = require('../controllers/noteController');
const { validateNote } = require('../middleware/validators');

// Every note route requires an active session
router.use(requireLogin);

router.get('/',         noteController.index);
router.get('/new',      noteController.newForm);
router.post('/',        validateNote, noteController.create);
router.get('/:id/edit', noteController.editForm);
router.put('/:id',      validateNote, noteController.update);
router.delete('/:id',   noteController.destroy);

module.exports = router;
