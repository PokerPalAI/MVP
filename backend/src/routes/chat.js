const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chatController');
const { authenticateToken } = require('../middleware/auth');

router.post('/message', authenticateToken, chatController.sendMessage);
router.get('/history/:conversationId', authenticateToken, chatController.getChatHistory);
router.get('/conversations', authenticateToken, chatController.getConversations);
router.delete('/conversation/:conversationId', authenticateToken, chatController.deleteConversation);

module.exports = router;

