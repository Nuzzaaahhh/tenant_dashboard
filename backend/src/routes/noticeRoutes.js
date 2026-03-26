const express = require('express');
const router  = express.Router();
const auth    = require('../middleware/auth');
const { getNotices } = require('../controllers/noticeController');

router.use(auth);
router.get('/', getNotices);

module.exports = router;