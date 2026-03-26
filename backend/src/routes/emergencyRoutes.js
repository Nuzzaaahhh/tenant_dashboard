const express = require('express');
const router  = express.Router();
const auth    = require('../middleware/auth');
const { triggerSOS, getMyAlerts } = require('../controllers/emergencyController');

router.use(auth);

router.post('/sos', triggerSOS);   // POST trigger SOS
router.get('/sos',  getMyAlerts);  // GET my alerts

module.exports = router;