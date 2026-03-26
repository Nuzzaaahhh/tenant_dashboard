const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const {
  getCurrentRent,
  getRentHistory,
  payRent,
  getReceipt,
  getInsights,
} = require('../controllers/rentController');

router.use(auth);

router.get('/current',          getCurrentRent);   // current month rent
router.get('/history',          getRentHistory);   // all payment history
router.post('/pay',             payRent);          // pay rent
router.get('/receipt/:paymentId', getReceipt);     // get receipt
router.get('/insights',         getInsights);      // AI insights

module.exports = router;
