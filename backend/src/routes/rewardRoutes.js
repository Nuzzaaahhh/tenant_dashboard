const express = require('express');
const router  = express.Router();
const auth    = require('../middleware/auth');
const { getRewards, redeemPoints } = require('../controllers/rewardController');

router.use(auth);

router.get('/',        getRewards);    // GET points + badges + history
router.post('/redeem', redeemPoints);  // POST redeem points

module.exports = router;