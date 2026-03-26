const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const {
  getRoommates,
  createExpense,
  getExpenses,
  payMyShare,
  deleteExpense,
} = require('../controllers/expenseController');

router.use(auth);

router.get('/roommates',          getRoommates);   // get real roommates
router.post('/',                  createExpense);  // create + auto split
router.get('/',                   getExpenses);    // pending + settled sections
router.post('/pay/:expenseId',    payMyShare);     // pay my share
router.delete('/:expenseId',      deleteExpense);  // delete expense

module.exports = router;