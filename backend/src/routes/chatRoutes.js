const express = require('express');
const router  = express.Router();
const auth    = require('../middleware/auth');
const { getConversations, getMessages, sendMessage } = require('../controllers/chatController');

router.use(auth);
router.get('/conversations',        getConversations);
router.get('/messages/:receiverId', getMessages);
router.post('/messages',            sendMessage);

module.exports = router;