const db = require('../config/db');

// POST /api/emergency/sos
// Tenant triggers SOS alert
const triggerSOS = async (req, res) => {
  try {
    const tenantId = req.tenant.id;
    const pgId     = req.tenant.pg_id;
    const { message } = req.body;

    // Get tenant details for alert
    const [tenantRows] = await db.query(
      `SELECT t.name, t.phone, r.room_no 
       FROM tenants t 
       LEFT JOIN rooms r ON r.id = t.room_id 
       WHERE t.id = ?`,
      [tenantId]
    );

    const tenant = tenantRows[0];

    // Save SOS to DB
    const [result] = await db.query(
      `INSERT INTO sos_alerts (tenant_id, pg_id, message, status) VALUES (?, ?, ?, 'active')`,
      [tenantId, pgId, message || 'SOS Alert triggered!']
    );

    // Emit to admin via Socket.io
    // (io is passed via req.app.get('io'))
    const io = req.app.get('io');
    if (io) {
      io.to(`pg_${pgId}`).emit('sos_alert', {
        id: result.insertId,
        tenant_name: tenant?.name || 'Unknown',
        room_no: tenant?.room_no || 'Unknown',
        phone: tenant?.phone || 'Unknown',
        message: message || 'SOS Alert triggered!',
        created_at: new Date(),
      });
    }

    return res.status(201).json({
      success: true,
      message: '🚨 SOS Alert sent to warden and security!',
      data: {
        alert_id: result.insertId,
        tenant_name: tenant?.name,
        room_no: tenant?.room_no,
      },
    });
  } catch (err) {
    console.error('triggerSOS error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// GET /api/emergency/sos
// Get all SOS alerts for this tenant
const getMyAlerts = async (req, res) => {
  try {
    const tenantId = req.tenant.id;

    const [rows] = await db.query(
      'SELECT * FROM sos_alerts WHERE tenant_id = ? ORDER BY created_at DESC',
      [tenantId]
    );

    return res.status(200).json({ success: true, data: rows });
  } catch (err) {
    console.error('getMyAlerts error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

module.exports = { triggerSOS, getMyAlerts };