const db = require('../config/db');

// GET /api/expenses/roommates
const getRoommates = async (req, res) => {
  try {
    const tenantId = req.tenant.id;
    const roomId = req.tenant.room_id;

    if (!roomId) {
      return res.status(400).json({ success: false, message: 'You are not assigned to a room yet.' });
    }

    const [roommates] = await db.query(
      `SELECT id, name, email FROM tenants WHERE room_id = ? AND id != ?`,
      [roomId, tenantId]
    );

    const [roomInfo] = await db.query(
      `SELECT r.room_no, p.pg_name FROM rooms r JOIN pgs p ON p.id = r.pg_id WHERE r.id = ?`,
      [roomId]
    );

    return res.status(200).json({
      success: true,
      data: { room: roomInfo[0] || {}, roommates, total_in_room: roommates.length + 1 },
    });
  } catch (err) {
    console.error('getRoommates error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// POST /api/expenses
// selected_ids = array of tenant IDs to split with (optional, defaults to everyone)
const createExpense = async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const tenantId = req.tenant.id;
    const roomId = req.tenant.room_id;
    const { title, total_amount, expense_date, selected_ids } = req.body;

    if (!title || !total_amount || !expense_date) {
      return res.status(400).json({ success: false, message: 'title, total_amount, and expense_date are required.' });
    }

    if (!roomId) {
      return res.status(400).json({ success: false, message: 'You are not assigned to a room yet.' });
    }

    // Decide who to split with
    let splitIds = [];
    if (selected_ids && selected_ids.length > 0) {
      // Always include yourself + selected roommates
      splitIds = [...new Set([tenantId, ...selected_ids.map(Number)])];
    } else {
      // Default: everyone in room
      const [everyone] = await conn.query('SELECT id FROM tenants WHERE room_id = ?', [roomId]);
      splitIds = everyone.map(r => r.id);
    }

    if (splitIds.length === 0) {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'No people selected.' });
    }

    const perPerson = (parseFloat(total_amount) / splitIds.length).toFixed(2);

    // Get names for response
    const placeholders = splitIds.map(() => '?').join(',');
    const [people] = await conn.query(
      `SELECT id, name FROM tenants WHERE id IN (${placeholders})`, splitIds
    );

    // Create expense
    const [expResult] = await conn.query(
      `INSERT INTO expenses (title, total_amount, created_by, room_id, expense_date, status) VALUES (?, ?, ?, ?, ?, 'pending')`,
      [title, total_amount, tenantId, roomId, expense_date]
    );
    const expenseId = expResult.insertId;

    // Create split only for selected people
    const splitValues = splitIds.map(id => [expenseId, id, perPerson, 'pending']);
    await conn.query('INSERT INTO expense_splits (expense_id, tenant_id, amount, status) VALUES ?', [splitValues]);

    await conn.commit();

    return res.status(201).json({
      success: true,
      message: `Split Rs.${perPerson} each among ${splitIds.length} people.`,
      data: {
        expense_id: expenseId,
        title,
        total_amount,
        split_count: splitIds.length,
        per_person: perPerson,
        people: people.map(r => r.name),
      },
    });
  } catch (err) {
    await conn.rollback();
    console.error('createExpense error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  } finally {
    conn.release();
  }
};

// GET /api/expenses
const getExpenses = async (req, res) => {
  try {
    const tenantId = req.tenant.id;
    const roomId = req.tenant.room_id;

    if (!roomId) {
      return res.status(200).json({ success: true, data: { pending: [], settled: [], summary: { my_pending: 0, my_paid: 0 } } });
    }

    const [expenses] = await db.query(
      `SELECT e.id, e.title, e.total_amount, e.expense_date, e.status AS expense_status, e.created_by, t.name AS created_by_name
       FROM expenses e JOIN tenants t ON t.id = e.created_by
       WHERE e.room_id = ? ORDER BY e.expense_date DESC`,
      [roomId]
    );

    const result = await Promise.all(expenses.map(async (exp) => {
      const [splits] = await db.query(
        `SELECT es.id, es.tenant_id, es.amount, es.status, es.paid_at, t.name AS tenant_name
         FROM expense_splits es JOIN tenants t ON t.id = es.tenant_id WHERE es.expense_id = ?`,
        [exp.id]
      );
      const mySplit = splits.find(s => s.tenant_id === tenantId);
      return { ...exp, splits, my_share: mySplit?.amount || 0, my_status: mySplit?.status || 'pending', my_split_id: mySplit?.id };
    }));

    // Only include expenses where this tenant has a split
    const myExpenses = result.filter(e => e.my_split_id);
    const pending = myExpenses.filter(e => e.my_status === 'pending');
    const settled = myExpenses.filter(e => e.my_status === 'paid');

    return res.status(200).json({
      success: true,
      data: {
        summary: {
          my_pending: pending.reduce((s, e) => s + parseFloat(e.my_share), 0).toFixed(2),
          my_paid: settled.reduce((s, e) => s + parseFloat(e.my_share), 0).toFixed(2),
        },
        pending,
        settled,
      },
    });
  } catch (err) {
    console.error('getExpenses error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// POST /api/expenses/pay/:expenseId
const payMyShare = async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const tenantId = req.tenant.id;
    const { expenseId } = req.params;

    const [rows] = await conn.query(
      `SELECT es.*, e.title FROM expense_splits es JOIN expenses e ON e.id = es.expense_id WHERE es.expense_id = ? AND es.tenant_id = ?`,
      [expenseId, tenantId]
    );

    if (rows.length === 0) { await conn.rollback(); return res.status(404).json({ success: false, message: 'Expense not found.' }); }
    if (rows[0].status === 'paid') { await conn.rollback(); return res.status(400).json({ success: false, message: 'Already paid.' }); }

    await conn.query(`UPDATE expense_splits SET status = 'paid', paid_at = NOW() WHERE expense_id = ? AND tenant_id = ?`, [expenseId, tenantId]);

    const [allSplits] = await conn.query('SELECT status FROM expense_splits WHERE expense_id = ?', [expenseId]);
    const allPaid = allSplits.every(s => s.status === 'paid');
    if (allPaid) await conn.query("UPDATE expenses SET status = 'settled' WHERE id = ?", [expenseId]);

    await conn.commit();
    return res.status(200).json({ success: true, message: `Paid Rs.${rows[0].amount} for "${rows[0].title}"!`, data: { expense_fully_settled: allPaid, amount_paid: rows[0].amount } });
  } catch (err) {
    await conn.rollback();
    return res.status(500).json({ success: false, message: 'Server error' });
  } finally {
    conn.release();
  }
};

// DELETE /api/expenses/:expenseId
const deleteExpense = async (req, res) => {
  try {
    const tenantId = req.tenant.id;
    const { expenseId } = req.params;

    const [rows] = await db.query('SELECT * FROM expenses WHERE id = ? AND created_by = ?', [expenseId, tenantId]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Not found or not your expense.' });

    const [paid] = await db.query("SELECT id FROM expense_splits WHERE expense_id = ? AND status = 'paid'", [expenseId]);
    if (paid.length > 0) return res.status(400).json({ success: false, message: 'Cannot delete — someone already paid.' });

    await db.query('DELETE FROM expenses WHERE id = ?', [expenseId]);
    return res.status(200).json({ success: true, message: 'Expense deleted.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

module.exports = { getRoommates, createExpense, getExpenses, payMyShare, deleteExpense };