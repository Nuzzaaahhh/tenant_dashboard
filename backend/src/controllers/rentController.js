const db = require('../config/db');
const { addPoints } = require('./rewardController'); // ✅ ADDED

const getCurrentRent = async (req, res) => {
  try {
    const tenantId = req.tenant.id;

    const now = new Date();
    const month = now.getMonth() + 1;
    const year  = now.getFullYear();

    const [rows] = await db.query(
      `SELECT p.*, t.name, t.phone, r.room_no, pg.pg_name
       FROM payments p
       JOIN tenants t ON t.id = p.tenant_id
       LEFT JOIN rooms r ON r.id = t.room_id
       LEFT JOIN pgs pg ON pg.id = t.pg_id
       WHERE p.tenant_id = ? AND MONTH(p.month) = ? AND YEAR(p.month) = ?
       LIMIT 1`,
      [tenantId, month, year]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: `No rent record for this month. Contact your admin.`,
      });
    }

    const rent = rows[0];
    const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    rent.month_display = `${monthNames[new Date(rent.month).getMonth()]} ${new Date(rent.month).getFullYear()}`;

    return res.status(200).json({ success: true, data: rent });
  } catch (err) {
    console.error('getCurrentRent error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

const getRentHistory = async (req, res) => {
  try {
    const tenantId = req.tenant.id;

    const [rows] = await db.query(
      `SELECT p.id, p.amount, p.month, p.status,
              p.payment_date, p.payment_method,
              p.transaction_id, p.receipt_number,
              p.created_at
       FROM payments p
       WHERE p.tenant_id = ?
       ORDER BY p.created_at DESC`,
      [tenantId]
    );

    const paid    = rows.filter(r => r.status === 'paid').length;
    const pending = rows.filter(r => r.status === 'pending').length;

    return res.status(200).json({
      success: true,
      data: {
        summary: { paid, pending, total: rows.length },
        history: rows,
      },
    });
  } catch (err) {
    console.error('getRentHistory error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

const payRent = async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const tenantId = req.tenant.id;
    const { payment_id, payment_method, transaction_id } = req.body;

    if (!payment_id || !payment_method) {
      return res.status(400).json({ success: false, message: 'payment_id and payment_method are required.' });
    }

    const [rows] = await conn.query(
      'SELECT * FROM payments WHERE id = ? AND tenant_id = ?',
      [payment_id, tenantId]
    );

    if (rows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Payment record not found.' });
    }

    if (rows[0].status === 'paid') {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Already paid.' });
    }

    const receiptNumber = `RCP-${tenantId}-${Date.now()}`;
    const txnId = transaction_id || `TXN-${Date.now()}`;

    await conn.query(
      `UPDATE payments 
       SET status = 'paid',
           payment_date = CURDATE(),
           payment_method = ?,
           transaction_id = ?,
           receipt_number = ?
       WHERE id = ? AND tenant_id = ?`,
      [payment_method, txnId, receiptNumber, payment_id, tenantId]
    );

    // 🎁 REWARD POINTS ADDED HERE (only after successful payment update)
    await addPoints(tenantId, 10, 'Rent paid on time');

    await conn.commit();

    return res.status(200).json({
      success: true,
      message: '🎉 Rent paid successfully!',
      data: {
        receipt_number: receiptNumber,
        transaction_id: txnId,
        payment_method,
        paid_on: new Date().toISOString().split('T')[0],
      },
    });

  } catch (err) {
    await conn.rollback();
    console.error('payRent error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  } finally {
    conn.release();
  }
};

const getReceipt = async (req, res) => {
  try {
    const tenantId = req.tenant.id;
    const { paymentId } = req.params;

    const [rows] = await db.query(
      `SELECT p.*, t.name, t.email, r.room_no, pg.pg_name, pg.address
       FROM payments p
       JOIN tenants t ON t.id = p.tenant_id
       LEFT JOIN rooms r ON r.id = t.room_id
       LEFT JOIN pgs pg ON pg.id = t.pg_id
       WHERE p.id = ? AND p.tenant_id = ? AND p.status = 'paid'`,
      [paymentId, tenantId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Receipt not found.' });
    }

    return res.status(200).json({ success: true, data: { receipt: rows[0] } });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

const getInsights = async (req, res) => {
  try {
    const tenantId = req.tenant.id;

    const [rows] = await db.query(
      `SELECT status FROM payments WHERE tenant_id = ?`,
      [tenantId]
    );

    const total   = rows.length;
    const paid    = rows.filter(r => r.status === 'paid').length;
    const pending = rows.filter(r => r.status === 'pending').length;
    const score   = total > 0 ? Math.round((paid / total) * 100) : 0;

    const insights = [];

    if (paid === total && total > 0) {
      insights.push('🌟 Perfect record! You have always paid on time!');
    } else {
      insights.push(`✅ You have paid ${paid} out of ${total} months.`);
    }

    if (pending > 0) {
      insights.push(`⚠️ You have ${pending} pending payment(s). Pay now to avoid late fees.`);
    }

    insights.push(`📊 Payment Score: ${score}/100 — ${
      score >= 80 ? 'Excellent' : score >= 50 ? 'Good' : 'Needs Improvement'
    }`);

    return res.status(200).json({
      success: true,
      data: { score, paid, pending, total, insights },
    });

  } catch (err) {
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

module.exports = {
  getCurrentRent,
  getRentHistory,
  payRent,
  getReceipt,
  getInsights
};