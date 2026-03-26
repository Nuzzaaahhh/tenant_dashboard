const express = require('express');
const router  = express.Router();
const auth    = require('../middleware/auth');
const { getVisitors, addVisitor, deleteVisitor } = require('../controllers/visitorController');

router.use(auth);

router.get('/',    getVisitors);    // GET  all visitors
router.post('/',   addVisitor);     // POST register visitor
router.delete('/:id', deleteVisitor); // DELETE cancel visitor

module.exports = router;