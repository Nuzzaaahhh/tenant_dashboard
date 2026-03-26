const db = require('../config/db');
const crypto = require('crypto');

// GET /api/visitors
// Get all visitors for this tenant
const getVisitors = async (req, res) => {
  try {
    const tenantId = req.tenant.id;

    const [rows] = await db.query(
      `SELECT * FROM visitors WHERE tenant_id = ? ORDER BY created_at DESC`,
      [tenantId]
    );

    return res.status(200).json({ success: true, data: rows });
  } catch (err) {
    console.error('getVisitors error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// POST /api/visitors
// Register a new visitor
const addVisitor = async (req, res) => {
  try {
    const tenantId = req.tenant.id;
    const pgId     = req.tenant.pg_id;
    const { name, phone, purpose, visit_date } = req.body;

    if (!name || !visit_date) {
      return res.status(400).json({ success: false, message: 'name and visit_date are required.' });
    }

    // Generate unique QR code string
    const qrCode = `VIS-${tenantId}-${Date.now()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

    const [result] = await db.query(
      `INSERT INTO visitors (tenant_id, pg_id, name, phone, purpose, visit_date, status, qr_code)
       VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)`,
      [tenantId, pgId, name, phone || null, purpose || null, visit_date, qrCode]
    );

    return res.status(201).json({
      success: true,
      message: 'Visitor registered! Awaiting warden approval.',
      data: {
        id: result.insertId,
        name,
        phone,
        purpose,
        visit_date,
        status: 'pending',
        qr_code: qrCode,
      },
    });
  } catch (err) {
    console.error('addVisitor error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// DELETE /api/visitors/:id
// Cancel a pending visitor
const deleteVisitor = async (req, res) => {
  try {
    const tenantId = req.tenant.id;
    const { id } = req.params;

    const [rows] = await db.query(
      'SELECT * FROM visitors WHERE id = ? AND tenant_id = ?',
      [id, tenantId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Visitor not found.' });
    }

    if (rows[0].status !== 'pending') {
      return res.status(400).json({ success: false, message: 'Cannot cancel — visitor already processed.' });
    }

    await db.query('DELETE FROM visitors WHERE id = ?', [id]);

    return res.status(200).json({ success: true, message: 'Visitor cancelled.' });
  } catch (err) {
    console.error('deleteVisitor error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

module.exports = { getVisitors, addVisitor, deleteVisitor };