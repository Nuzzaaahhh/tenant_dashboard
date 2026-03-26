const db = require('../config/db');

// ─────────────────────────────────────────────────────────
// GET /api/maintenance
// Get all complaints for this tenant
// Split into open/in_progress and resolved
// ─────────────────────────────────────────────────────────
const getComplaints = async (req, res) => {
  try {
    const tenantId = req.tenant.id;

    const [rows] = await db.query(
      `SELECT * FROM complaints 
       WHERE tenant_id = ? 
       ORDER BY created_at DESC`,
      [tenantId]
    );

    const active   = rows.filter(r => r.status !== 'resolved');
    const resolved = rows.filter(r => r.status === 'resolved');

    return res.status(200).json({
      success: true,
      data: {
        summary: {
          total: rows.length,
          active: active.length,
          resolved: resolved.length,
        },
        active,
        resolved,
      },
    });
  } catch (err) {
    console.error('getComplaints error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// ─────────────────────────────────────────────────────────
// POST /api/maintenance
// Tenant raises a new complaint
// Body: { title, description, category, priority, image_url }
// ─────────────────────────────────────────────────────────
const createComplaint = async (req, res) => {
  try {
    const tenantId = req.tenant.id;
    const { title, description, category, priority, image_url } = req.body;

    if (!title || !description) {
      return res.status(400).json({
        success: false,
        message: 'title and description are required.',
      });
    }

    const [result] = await db.query(
      `INSERT INTO complaints 
       (tenant_id, title, description, category, priority, image_url, status)
       VALUES (?, ?, ?, ?, ?, ?, 'open')`,
      [
        tenantId,
        title,
        description,
        category || 'General',
        priority || 'low',
        image_url || null,
      ]
    );

    return res.status(201).json({
      success: true,
      message: 'Complaint raised successfully!',
      data: { complaint_id: result.insertId },
    });
  } catch (err) {
    console.error('createComplaint error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// ─────────────────────────────────────────────────────────
// GET /api/maintenance/:id
// Get single complaint details
// ─────────────────────────────────────────────────────────
const getComplaintById = async (req, res) => {
  try {
    const tenantId = req.tenant.id;
    const { id } = req.params;

    const [rows] = await db.query(
      'SELECT * FROM complaints WHERE id = ? AND tenant_id = ?',
      [id, tenantId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    return res.status(200).json({ success: true, data: rows[0] });
  } catch (err) {
    console.error('getComplaintById error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// ─────────────────────────────────────────────────────────
// PUT /api/maintenance/:id
// Tenant can edit complaint only if still 'open'
// Body: { title, description, category, priority }
// ─────────────────────────────────────────────────────────
const updateComplaint = async (req, res) => {
  try {
    const tenantId = req.tenant.id;
    const { id } = req.params;
    const { title, description, category, priority } = req.body;

    const [rows] = await db.query(
      'SELECT * FROM complaints WHERE id = ? AND tenant_id = ?',
      [id, tenantId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    if (rows[0].status !== 'open') {
      return res.status(400).json({
        success: false,
        message: 'Cannot edit — complaint is already being processed.',
      });
    }

    await db.query(
      `UPDATE complaints 
       SET title = ?, description = ?, category = ?, priority = ?
       WHERE id = ? AND tenant_id = ?`,
      [
        title || rows[0].title,
        description || rows[0].description,
        category || rows[0].category,
        priority || rows[0].priority,
        id,
        tenantId,
      ]
    );

    return res.status(200).json({ success: true, message: 'Complaint updated.' });
  } catch (err) {
    console.error('updateComplaint error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// ─────────────────────────────────────────────────────────
// DELETE /api/maintenance/:id
// Tenant can delete only if status is 'open'
// ─────────────────────────────────────────────────────────
const deleteComplaint = async (req, res) => {
  try {
    const tenantId = req.tenant.id;
    const { id } = req.params;

    const [rows] = await db.query(
      'SELECT * FROM complaints WHERE id = ? AND tenant_id = ?',
      [id, tenantId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    if (rows[0].status !== 'open') {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete — complaint is already being processed.',
      });
    }

    await db.query('DELETE FROM complaints WHERE id = ?', [id]);

    return res.status(200).json({ success: true, message: 'Complaint deleted.' });
  } catch (err) {
    console.error('deleteComplaint error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

module.exports = {
  getComplaints,
  createComplaint,
  getComplaintById,
  updateComplaint,
  deleteComplaint,
};