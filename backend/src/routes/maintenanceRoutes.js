const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const {
  getComplaints,
  createComplaint,
  getComplaintById,
  updateComplaint,
  deleteComplaint,
} = require('../controllers/maintenanceController');

router.use(auth);

router.get('/',       getComplaints);        // all complaints split active/resolved
router.post('/',      createComplaint);      // raise new complaint
router.get('/:id',    getComplaintById);     // single complaint details
router.put('/:id',    updateComplaint);      // edit (only if open)
router.delete('/:id', deleteComplaint);      // delete (only if open)

module.exports = router;