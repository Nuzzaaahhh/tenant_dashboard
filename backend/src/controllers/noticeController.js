const db = require('../config/db');

// GET /api/notices
// Returns notices + auto-generated rent/maintenance alerts
const getNotices = async (req, res) => {
  try {
    const tenantId = req.tenant.id;
    const pgId     = req.tenant.pg_id;

    // 1. Admin posted notices
    const [notices] = await db.query(
      `SELECT * FROM notices WHERE pg_id = ? AND is_active = TRUE ORDER BY created_at DESC`,
      [pgId]
    );

    // 2. Auto rent alert — check if tenant has pending payment this month
    const [rentRows] = await db.query(
      `SELECT * FROM payments WHERE tenant_id = ? AND status IN ('pending','overdue') ORDER BY due_date ASC LIMIT 1`,
      [tenantId]
    );

    // 3. Auto maintenance alert — check open complaints
    const [complaintRows] = await db.query(
      `SELECT * FROM complaints WHERE tenant_id = ? AND status != 'resolved' ORDER BY created_at DESC LIMIT 1`,
      [tenantId]
    );

    // Build auto alerts
    const autoAlerts = [];

    if (rentRows.length > 0) {
      const r = rentRows[0];
      const due = new Date(r.due_date);
      const today = new Date();
      const daysLeft = Math.ceil((due - today) / (1000 * 60 * 60 * 24));
      autoAlerts.push({
        id: 'rent_alert',
        title: daysLeft <= 0 ? 'Rent Overdue!' : `Rent Due in ${daysLeft} day${daysLeft === 1 ? '' : 's'}`,
        message: `Your rent of Rs.${r.amount} is ${daysLeft <= 0 ? 'overdue' : `due on ${due.toDateString()}`}. Please pay soon!`,
        type: daysLeft <= 0 ? 'urgent' : 'rent',
        auto: true,
        created_at: new Date(),
      });
    }

    if (complaintRows.length > 0) {
      const c = complaintRows[0];
      autoAlerts.push({
        id: 'complaint_alert',
        title: `Maintenance: ${c.title}`,
        message: `Your request is currently "${c.status.replace('_', ' ')}". We will update you soon.`,
        type: 'maintenance',
        auto: true,
        created_at: c.created_at,
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        auto_alerts: autoAlerts,
        notices,
      },
    });
  } catch (err) {
    console.error('getNotices error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

module.exports = { getNotices };