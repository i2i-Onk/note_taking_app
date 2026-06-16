const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { validateRegister, validateLogin } = require('../middleware/validators');

router.get('/register', authController.getRegister);
router.post('/register', validateRegister, authController.postRegister);

router.get('/login', authController.getLogin);
router.post('/login', validateLogin, authController.postLogin);

router.post('/logout', authController.postLogout);

module.exports = router;
