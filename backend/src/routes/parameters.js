const express = require('express');
const router = express.Router();
const parameterController = require('../controllers/parameterController');
const { authenticateToken } = require('../middleware/auth');

router.post('/', authenticateToken, parameterController.saveParameters);
router.get('/', authenticateToken, parameterController.getParameters);

module.exports = router;

