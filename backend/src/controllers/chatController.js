const db = require('../config/db');

// GET /api/chat/conversations
// Returns list of people this tenant can chat with (admin + roommates)
const getConversations = async (req, res) => {
  try {
    const tenantId = req.tenant.id;
    const roomId   = req.tenant.room_id;
    const pgId     = req.tenant.pg_id;

    // All tenants in same PG (not just same room)
    const [roommates] = await db.query(
      `SELECT id, name, 'tenant' as type FROM tenants WHERE pg_id = ? AND id != ?`,
      [pgId, tenantId]
    );

    // Admin
    const [admins] = await db.query(
      `SELECT id, name, 'admin' as type FROM admins WHERE pg_id = ?`,
      [pgId]
    );

    // Get last message + unread count for each
    const conversations = await Promise.all([...admins, ...roommates].map(async (person) => {
      const receiverType = person.type;
      const [lastMsg] = await db.query(
        `SELECT * FROM messages 
         WHERE pg_id = ? AND (
           (sender_id = ? AND sender_type = 'tenant' AND receiver_id = ? AND receiver_type = ?) OR
           (sender_id = ? AND sender_type = ? AND receiver_id = ? AND receiver_type = 'tenant')
         )
         ORDER BY created_at DESC LIMIT 1`,
        [pgId, tenantId, person.id, receiverType, person.id, receiverType, tenantId]
      );
      const [unread] = await db.query(
        `SELECT COUNT(*) as count FROM messages 
         WHERE sender_id = ? AND sender_type = ? AND receiver_id = ? AND receiver_type = 'tenant' AND is_read = FALSE`,
        [person.id, receiverType, tenantId]
      );
      return {
        ...person,
        last_message: lastMsg[0]?.message || null,
        last_time: lastMsg[0]?.created_at || null,
        unread_count: unread[0].count,
      };
    }));

    return res.status(200).json({ success: true, data: conversations });
  } catch (err) {
    console.error('getConversations error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// GET /api/chat/messages/:receiverId?type=tenant|admin
const getMessages = async (req, res) => {
  try {
    const tenantId    = req.tenant.id;
    const pgId        = req.tenant.pg_id;
    const receiverId  = parseInt(req.params.receiverId);
    const receiverType = req.query.type || 'tenant';

    const [messages] = await db.query(
      `SELECT * FROM messages 
       WHERE pg_id = ? AND (
         (sender_id = ? AND sender_type = 'tenant' AND receiver_id = ? AND receiver_type = ?) OR
         (sender_id = ? AND sender_type = ? AND receiver_id = ? AND receiver_type = 'tenant')
       )
       ORDER BY created_at ASC`,
      [pgId, tenantId, receiverId, receiverType, receiverId, receiverType, tenantId]
    );

    // Mark as read
    await db.query(
      `UPDATE messages SET is_read = TRUE 
       WHERE sender_id = ? AND sender_type = ? AND receiver_id = ? AND receiver_type = 'tenant'`,
      [receiverId, receiverType, tenantId]
    );

    return res.status(200).json({ success: true, data: messages });
  } catch (err) {
    console.error('getMessages error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// POST /api/chat/messages — save message to DB (called by socket or REST)
const sendMessage = async (req, res) => {
  try {
    const tenantId     = req.tenant.id;
    const pgId         = req.tenant.pg_id;
    const { receiver_id, receiver_type, message } = req.body;

    if (!receiver_id || !receiver_type || !message) {
      return res.status(400).json({ success: false, message: 'receiver_id, receiver_type, message required.' });
    }

    const [result] = await db.query(
      `INSERT INTO messages (sender_id, sender_type, receiver_id, receiver_type, pg_id, message)
       VALUES (?, 'tenant', ?, ?, ?, ?)`,
      [tenantId, receiver_id, receiver_type, pgId, message]
    );

    return res.status(201).json({
      success: true,
      data: { id: result.insertId, sender_id: tenantId, sender_type: 'tenant', receiver_id, receiver_type, message, created_at: new Date() }
    });
  } catch (err) {
    console.error('sendMessage error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

module.exports = { getConversations, getMessages, sendMessage };