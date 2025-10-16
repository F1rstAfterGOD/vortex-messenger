require('dotenv').config();
const express = require('express');
const http = require('http');
const socketIO = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const CryptoJS = require('crypto-js');
const db = require('./database');
const { generateUniqueId } = require('./database');

const app = express();
const server = http.createServer(app);
const io = socketIO(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

app.use(helmet());
app.use(cors());
app.use(express.json());

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100
});
app.use('/api/', limiter);

const encryptMessage = (text) => {
  return CryptoJS.AES.encrypt(text, process.env.ENCRYPTION_KEY || 'default_key').toString();
};

const decryptMessage = (ciphertext) => {
  const bytes = CryptoJS.AES.decrypt(ciphertext, process.env.ENCRYPTION_KEY || 'default_key');
  return bytes.toString(CryptoJS.enc.Utf8);
};

const authMiddleware = (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'Access denied' });

  try {
    const verified = jwt.verify(token, process.env.JWT_SECRET || 'secret');
    req.user = verified;
    next();
  } catch (err) {
    res.status(400).json({ error: 'Invalid token' });
  }
};

app.post('/api/register', [
  body('username').trim().isLength({ min: 3 }).escape(),
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 })
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const { username, email, password } = req.body;
    
    const existing = db.prepare('SELECT id FROM users WHERE email = ? OR username = ?').get(email, username);
    if (existing) return res.status(400).json({ error: 'User already exists' });

    const hashedPassword = await bcrypt.hash(password, 10);
    let uniqueId;
    do {
      uniqueId = generateUniqueId();
    } while (db.prepare('SELECT id FROM users WHERE uniqueId = ?').get(uniqueId));
    
    const result = db.prepare('INSERT INTO users (username, email, password, uniqueId, createdAt) VALUES (?, ?, ?, ?, ?)').run(username, email, hashedPassword, uniqueId, Date.now());

    const token = jwt.sign({ id: result.lastInsertRowid }, process.env.JWT_SECRET || 'secret', { expiresIn: process.env.JWT_EXPIRE || '7d' });
    res.status(201).json({ token, user: { id: result.lastInsertRowid, username, email } });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/login', [
  body('email').isEmail().normalizeEmail(),
  body('password').exists()
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const { email, password } = req.body;
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!user) return res.status(400).json({ error: 'Invalid credentials' });

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) return res.status(400).json({ error: 'Invalid credentials' });

    db.prepare('UPDATE users SET status = ? WHERE id = ?').run('online', user.id);

    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET || 'secret', { expiresIn: process.env.JWT_EXPIRE || '7d' });
    res.json({ token, user: { id: user.id, username: user.username, email: user.email, avatar: user.avatar, uniqueId: user.uniqueId } });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/users', authMiddleware, (req, res) => {
  try {
    const users = db.prepare('SELECT id, username, email, avatar, status, lastSeen, uniqueId FROM users WHERE id != ?').all(req.user.id);
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/friends/request', authMiddleware, (req, res) => {
  try {
    const { uniqueId } = req.body;
    const receiver = db.prepare('SELECT id FROM users WHERE uniqueId = ?').get(uniqueId);
    
    if (!receiver) return res.status(404).json({ error: 'User not found' });
    if (receiver.id === req.user.id) return res.status(400).json({ error: 'Cannot add yourself' });

    const existing = db.prepare('SELECT * FROM friend_requests WHERE (senderId = ? AND receiverId = ?) OR (senderId = ? AND receiverId = ?)').get(req.user.id, receiver.id, receiver.id, req.user.id);
    if (existing) return res.status(400).json({ error: 'Request already exists' });

    const areFriends = db.prepare('SELECT * FROM friends WHERE (userId = ? AND friendId = ?) OR (userId = ? AND friendId = ?)').get(req.user.id, receiver.id, receiver.id, req.user.id);
    if (areFriends) return res.status(400).json({ error: 'Already friends' });

    db.prepare('INSERT INTO friend_requests (senderId, receiverId, createdAt) VALUES (?, ?, ?)').run(req.user.id, receiver.id, Date.now());
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/friends/requests', authMiddleware, (req, res) => {
  try {
    const requests = db.prepare(`
      SELECT fr.*, u.username, u.avatar, u.uniqueId
      FROM friend_requests fr
      JOIN users u ON fr.senderId = u.id
      WHERE fr.receiverId = ? AND fr.status = 'pending'
      ORDER BY fr.createdAt DESC
    `).all(req.user.id);
    res.json(requests);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/friends/accept/:requestId', authMiddleware, (req, res) => {
  try {
    const request = db.prepare('SELECT * FROM friend_requests WHERE id = ? AND receiverId = ?').get(req.params.requestId, req.user.id);
    if (!request) return res.status(404).json({ error: 'Request not found' });

    db.prepare('UPDATE friend_requests SET status = ? WHERE id = ?').run('accepted', req.params.requestId);
    db.prepare('INSERT INTO friends (userId, friendId, createdAt) VALUES (?, ?, ?)').run(req.user.id, request.senderId, Date.now());
    db.prepare('INSERT INTO friends (userId, friendId, createdAt) VALUES (?, ?, ?)').run(request.senderId, req.user.id, Date.now());
    
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/friends/reject/:requestId', authMiddleware, (req, res) => {
  try {
    const request = db.prepare('SELECT * FROM friend_requests WHERE id = ? AND receiverId = ?').get(req.params.requestId, req.user.id);
    if (!request) return res.status(404).json({ error: 'Request not found' });

    db.prepare('UPDATE friend_requests SET status = ? WHERE id = ?').run('rejected', req.params.requestId);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/friends', authMiddleware, (req, res) => {
  try {
    const friends = db.prepare(`
      SELECT u.id, u.username, u.email, u.avatar, u.status, u.lastSeen, u.uniqueId
      FROM friends f
      JOIN users u ON f.friendId = u.id
      WHERE f.userId = ?
      ORDER BY u.status DESC, u.username ASC
    `).all(req.user.id);
    res.json(friends);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.delete('/api/friends/:friendId', authMiddleware, (req, res) => {
  try {
    db.prepare('DELETE FROM friends WHERE (userId = ? AND friendId = ?) OR (userId = ? AND friendId = ?)').run(req.user.id, req.params.friendId, req.params.friendId, req.user.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/chats', authMiddleware, (req, res) => {
  try {
    const chats = db.prepare(`
      SELECT c.*, GROUP_CONCAT(u.id) as participantIds, GROUP_CONCAT(u.username) as participantNames
      FROM chats c
      JOIN chat_participants cp ON c.id = cp.chatId
      JOIN users u ON cp.userId = u.id
      WHERE c.id IN (SELECT chatId FROM chat_participants WHERE userId = ?)
      GROUP BY c.id
      ORDER BY c.lastMessageTime DESC
    `).all(req.user.id);

    const result = chats.map(chat => ({
      ...chat,
      participants: chat.participantIds.split(',').map((id, i) => ({
        id: parseInt(id),
        username: chat.participantNames.split(',')[i]
      }))
    }));

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/chats', authMiddleware, (req, res) => {
  try {
    const { participantId } = req.body;
    
    const existing = db.prepare(`
      SELECT c.id FROM chats c
      JOIN chat_participants cp1 ON c.id = cp1.chatId
      JOIN chat_participants cp2 ON c.id = cp2.chatId
      WHERE c.type = 'private' AND cp1.userId = ? AND cp2.userId = ?
    `).get(req.user.id, participantId);

    if (existing) {
      const chat = db.prepare('SELECT * FROM chats WHERE id = ?').get(existing.id);
      return res.json(chat);
    }

    const result = db.prepare('INSERT INTO chats (type, createdAt) VALUES (?, ?)').run('private', Date.now());
    db.prepare('INSERT INTO chat_participants (chatId, userId) VALUES (?, ?)').run(result.lastInsertRowid, req.user.id);
    db.prepare('INSERT INTO chat_participants (chatId, userId) VALUES (?, ?)').run(result.lastInsertRowid, participantId);

    const chat = db.prepare('SELECT * FROM chats WHERE id = ?').get(result.lastInsertRowid);
    res.json(chat);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/messages/:chatId', authMiddleware, (req, res) => {
  try {
    const messages = db.prepare(`
      SELECT m.*, u.username, u.avatar
      FROM messages m
      JOIN users u ON m.senderId = u.id
      WHERE m.chatId = ? AND m.deleted = 0
      ORDER BY m.timestamp ASC
    `).all(req.params.chatId);

    const decrypted = messages.map(msg => ({
      ...msg,
      content: msg.encrypted ? decryptMessage(msg.content) : msg.content,
      senderId: { id: msg.senderId, username: msg.username, avatar: msg.avatar }
    }));

    res.json(decrypted);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.put('/api/messages/:messageId', authMiddleware, (req, res) => {
  try {
    const { content } = req.body;
    const message = db.prepare('SELECT * FROM messages WHERE id = ? AND senderId = ?').get(req.params.messageId, req.user.id);
    
    if (!message) return res.status(404).json({ error: 'Message not found' });

    db.prepare('UPDATE messages SET content = ?, edited = 1 WHERE id = ?').run(encryptMessage(content), req.params.messageId);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.delete('/api/messages/:messageId', authMiddleware, (req, res) => {
  try {
    const message = db.prepare('SELECT * FROM messages WHERE id = ? AND senderId = ?').get(req.params.messageId, req.user.id);
    if (!message) return res.status(404).json({ error: 'Message not found' });

    db.prepare('UPDATE messages SET deleted = 1 WHERE id = ?').run(req.params.messageId);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.put('/api/profile/avatar', authMiddleware, (req, res) => {
  try {
    const { avatar } = req.body;
    db.prepare('UPDATE users SET avatar = ? WHERE id = ?').run(avatar, req.user.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.put('/api/profile/username', authMiddleware, (req, res) => {
  try {
    const { username } = req.body;
    const existing = db.prepare('SELECT id FROM users WHERE username = ? AND id != ?').get(username, req.user.id);
    if (existing) return res.status(400).json({ error: 'Username already taken' });
    
    db.prepare('UPDATE users SET username = ? WHERE id = ?').run(username, req.user.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.put('/api/profile/status', authMiddleware, (req, res) => {
  try {
    const { status } = req.body;
    db.prepare('UPDATE users SET status = ? WHERE id = ?').run(status, req.user.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

const connectedUsers = new Map();

io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (!token) return next(new Error('Authentication error'));

  try {
    const verified = jwt.verify(token, process.env.JWT_SECRET || 'secret');
    socket.userId = verified.id;
    next();
  } catch (err) {
    next(new Error('Authentication error'));
  }
});

io.on('connection', (socket) => {
  console.log('User connected:', socket.userId);
  connectedUsers.set(socket.userId, socket.id);

  db.prepare('UPDATE users SET status = ? WHERE id = ?').run('online', socket.userId);
  io.emit('user_status', { userId: socket.userId, status: 'online' });

  socket.on('friend_request', ({ uniqueId }) => {
    const receiver = db.prepare('SELECT id FROM users WHERE uniqueId = ?').get(uniqueId);
    if (receiver && connectedUsers.has(receiver.id)) {
      io.to(connectedUsers.get(receiver.id)).emit('new_friend_request');
    }
  });

  socket.on('friend_accepted', ({ friendId }) => {
    if (connectedUsers.has(friendId)) {
      io.to(connectedUsers.get(friendId)).emit('friend_request_accepted');
    }
  });

  socket.on('join_chat', (chatId) => {
    socket.join(chatId);
  });

  socket.on('typing', ({ chatId, username }) => {
    socket.to(chatId).emit('user_typing', { username });
  });

  socket.on('stop_typing', ({ chatId }) => {
    socket.to(chatId).emit('user_stop_typing');
  });

  socket.on('send_message', (data) => {
    try {
      const { chatId, content, type } = data;
      const encryptedContent = encryptMessage(content);

      const result = db.prepare('INSERT INTO messages (chatId, senderId, content, type, encrypted, timestamp) VALUES (?, ?, ?, ?, 1, ?)').run(chatId, socket.userId, encryptedContent, type || 'text', Date.now());

      db.prepare('UPDATE chats SET lastMessage = ?, lastMessageTime = ? WHERE id = ?').run(content.substring(0, 50), Date.now(), chatId);

      const message = db.prepare(`
        SELECT m.*, u.username, u.avatar
        FROM messages m
        JOIN users u ON m.senderId = u.id
        WHERE m.id = ?
      `).get(result.lastInsertRowid);

      const messageData = {
        ...message,
        content: decryptMessage(message.content),
        senderId: { _id: message.senderId, username: message.username, avatar: message.avatar }
      };

      io.to(chatId).emit('new_message', messageData);
    } catch (err) {
      socket.emit('error', { message: 'Failed to send message' });
    }
  });

  socket.on('message_read', ({ messageId }) => {
    try {
      db.prepare('UPDATE messages SET read = 1 WHERE id = ?').run(messageId);
      socket.emit('message_read_confirm', { messageId });
    } catch (err) {
      console.error('Read status error:', err);
    }
  });

  socket.on('call:offer', (data) => {
    const targetSocket = connectedUsers.get(data.to);
    if (targetSocket) {
      io.to(targetSocket).emit('call:offer', { from: socket.userId, offer: data.offer, isVideo: data.isVideo });
    }
  });

  socket.on('call:answer', (data) => {
    const targetSocket = connectedUsers.get(data.to);
    if (targetSocket) {
      io.to(targetSocket).emit('call:answer', { from: socket.userId, answer: data.answer });
    }
  });

  socket.on('call:ice-candidate', (data) => {
    const targetSocket = connectedUsers.get(data.to);
    if (targetSocket) {
      io.to(targetSocket).emit('call:ice-candidate', { from: socket.userId, candidate: data.candidate });
    }
  });

  socket.on('call:end', (data) => {
    const targetSocket = connectedUsers.get(data.to);
    if (targetSocket) {
      io.to(targetSocket).emit('call:end', { from: socket.userId });
    }
  });

  socket.on('call:reject', (data) => {
    const targetSocket = connectedUsers.get(data.to);
    if (targetSocket) {
      io.to(targetSocket).emit('call:reject', { from: socket.userId });
    }
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.userId);
    connectedUsers.delete(socket.userId);
    
    db.prepare('UPDATE users SET status = ?, lastSeen = ? WHERE id = ?').run('offline', Date.now(), socket.userId);
    io.emit('user_status', { userId: socket.userId, status: 'offline' });
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
