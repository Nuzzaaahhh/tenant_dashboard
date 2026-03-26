const db = require('../config/db');

// GET /api/rewards
// Get tenant's reward points + history + badges
const getRewards = async (req, res) => {
  try {
    const tenantId = req.tenant.id;

    // Get current points
    const [tenantRows] = await db.query(
      'SELECT reward_points FROM tenants WHERE id = ?',
      [tenantId]
    );

    const totalPoints = tenantRows[0]?.reward_points || 0;

    // Get history
    const [history] = await db.query(
      `SELECT * FROM reward_history WHERE tenant_id = ? ORDER BY created_at DESC LIMIT 20`,
      [tenantId]
    );

    const earned   = history.filter(r => r.type === 'earned').reduce((s, r) => s + r.points, 0);
    const redeemed = history.filter(r => r.type === 'redeemed').reduce((s, r) => s + r.points, 0);

    // Badges — based on payment history
    const [payments] = await db.query(
      'SELECT status, payment_date, due_date FROM payments WHERE tenant_id = ? ORDER BY created_at DESC',
      [tenantId]
    );

    const totalPaid    = payments.filter(p => p.status === 'paid').length;
    const onTimePaid   = payments.filter(p => {
      if (p.status !== 'paid' || !p.payment_date || !p.due_date) return false;
      return new Date(p.payment_date) <= new Date(p.due_date);
    }).length;

    const badges = [
      {
        name: 'On-Time Payer',
        icon: '⭐',
        description: 'Paid rent on time 3 months in a row',
        earned: onTimePaid >= 3,
      },
      {
        name: 'Super Tenant',
        icon: '🏆',
        description: 'Paid rent on time 6 months in a row',
        earned: onTimePaid >= 6,
      },
      {
        name: 'Early Bird',
        icon: '🌅',
        description: 'Paid rent 5 days before due date',
        earned: totalPaid >= 1,
      },
      {
        name: 'Loyal Tenant',
        icon: '✨',
        description: 'Paid rent for 3+ months total',
        earned: totalPaid >= 3,
      },
      {
        name: 'Community Star',
        icon: '🌟',
        description: 'Registered 3 visitors',
        earned: false,
      },
    ];

    return res.status(200).json({
      success: true,
      data: {
        total_points: totalPoints,
        earned,
        redeemed,
        history,
        badges,
      },
    });
  } catch (err) {
    console.error('getRewards error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// POST /api/rewards/redeem
// Redeem points for a reward
const redeemPoints = async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const tenantId = req.tenant.id;
    const { points, reason } = req.body;

    if (!points || !reason) {
      return res.status(400).json({ success: false, message: 'points and reason are required.' });
    }

    // Check if tenant has enough points
    const [rows] = await conn.query('SELECT reward_points FROM tenants WHERE id = ?', [tenantId]);
    const currentPoints = rows[0]?.reward_points || 0;

    if (currentPoints < points) {
      await conn.rollback();
      return res.status(400).json({ success: false, message: `Not enough points. You have ${currentPoints} pts.` });
    }

    // Deduct points
    await conn.query(
      'UPDATE tenants SET reward_points = reward_points - ? WHERE id = ?',
      [points, tenantId]
    );

    // Save history
    await conn.query(
      'INSERT INTO reward_history (tenant_id, points, reason, type) VALUES (?, ?, ?, "redeemed")',
      [tenantId, points, reason]
    );

    await conn.commit();

    return res.status(200).json({
      success: true,
      message: `Redeemed ${points} points for ${reason}!`,
      data: { remaining_points: currentPoints - points },
    });
  } catch (err) {
    await conn.rollback();
    console.error('redeemPoints error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  } finally {
    conn.release();
  }
};

// Helper — add points (called internally from other controllers)
const addPoints = async (tenantId, points, reason) => {
  try {
    await db.query('UPDATE tenants SET reward_points = reward_points + ? WHERE id = ?', [points, tenantId]);
    await db.query(
      'INSERT INTO reward_history (tenant_id, points, reason, type) VALUES (?, ?, ?, "earned")',
      [tenantId, points, reason]
    );
  } catch (err) {
    console.error('addPoints error:', err);
  }
};

module.exports = { getRewards, redeemPoints, addPoints };