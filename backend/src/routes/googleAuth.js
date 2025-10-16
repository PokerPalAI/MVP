const express = require('express');
const router = express.Router();
const googleAuthController = require('../controllers/googleAuthController');

// Google OAuth - verify ID token
router.post('/verify', googleAuthController.verifyGoogleToken);

module.exports = router;

