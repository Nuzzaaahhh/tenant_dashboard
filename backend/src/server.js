const express    = require('express');
const cors       = require('cors');
const http       = require('http');
const { Server } = require('socket.io');
require('dotenv').config();

const app    = express();
const server = http.createServer(app);
const io     = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/auth',        require('./routes/authRoutes'));
app.use('/api/rent',        require('./routes/rentRoutes'));
app.use('/api/expenses',    require('./routes/expenseRoutes'));
app.use('/api/maintenance', require('./routes/maintenanceRoutes'));
app.use('/api/notices',     require('./routes/noticeRoutes'));
app.use('/api/chat',        require('./routes/chatRoutes'));
app.use('/api/visitors',    require('./routes/visitorRoutes'));

// Health check
app.get('/', (req, res) => {
  res.json({ message: '🏠 Tenant Dashboard API running!' });
});

// 404
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.url} not found` });
});

// ─────────────────────────────────────────────
// SOCKET.IO — Real-time chat
// ─────────────────────────────────────────────
const db = require('./config/db');
const jwt = require('jsonwebtoken');

// Map to track connected users: tenantId → socketId
const onlineUsers = new Map();

io.use((socket, next) => {
  // Authenticate socket connection using JWT
  const token = socket.handshake.auth.token;
  if (!token) return next(new Error('No token'));
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    socket.tenantId = decoded.id;
    socket.pgId     = decoded.pg_id;
    next();
  } catch {
    next(new Error('Invalid token'));
  }
});

io.on('connection', (socket) => {
  const tenantId = socket.tenantId;
  onlineUsers.set(tenantId, socket.id);
  console.log(`✅ Tenant ${tenantId} connected`);

  // Join their PG room for broadcasts
  socket.join(`pg_${socket.pgId}`);

  // Send message
  socket.on('send_message', async (data) => {
    const { receiver_id, receiver_type, message } = data;
    try {
      // Save to DB
      const [result] = await db.query(
        `INSERT INTO messages (sender_id, sender_type, receiver_id, receiver_type, pg_id, message)
         VALUES (?, 'tenant', ?, ?, ?, ?)`,
        [tenantId, receiver_id, receiver_type, socket.pgId, message]
      );

      const msgObj = {
        id: result.insertId,
        sender_id: tenantId,
        sender_type: 'tenant',
        receiver_id,
        receiver_type,
        message,
        created_at: new Date(),
      };

      // Send to receiver if online
      if (receiver_type === 'tenant') {
        const receiverSocket = onlineUsers.get(receiver_id);
        if (receiverSocket) {
          io.to(receiverSocket).emit('receive_message', msgObj);
        }
      }

      // Confirm to sender
      socket.emit('message_sent', msgObj);
    } catch (err) {
      console.error('Socket send_message error:', err);
      socket.emit('message_error', { error: 'Failed to send message' });
    }
  });

  socket.on('disconnect', () => {
    onlineUsers.delete(tenantId);
    console.log(`❌ Tenant ${tenantId} disconnected`);
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`\n🚀 Server running  → http://localhost:${PORT}`);
  console.log(`🔌 Socket.io ready → ws://localhost:${PORT}`);
  console.log(`🗄️  Database       → pg_management\n`);
}
);
