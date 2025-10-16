const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, 'vortex.db'));

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    avatar TEXT DEFAULT '',
    status TEXT DEFAULT 'offline',
    lastSeen INTEGER DEFAULT 0,
    createdAt INTEGER DEFAULT 0,
    uniqueId TEXT UNIQUE NOT NULL
  );

  CREATE TABLE IF NOT EXISTS chats (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT DEFAULT 'private',
    name TEXT,
    lastMessage TEXT,
    lastMessageTime INTEGER DEFAULT 0,
    createdAt INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS chat_participants (
    chatId INTEGER,
    userId INTEGER,
    FOREIGN KEY(chatId) REFERENCES chats(id),
    FOREIGN KEY(userId) REFERENCES users(id),
    PRIMARY KEY(chatId, userId)
  );

  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    chatId INTEGER NOT NULL,
    senderId INTEGER NOT NULL,
    content TEXT NOT NULL,
    encrypted INTEGER DEFAULT 1,
    type TEXT DEFAULT 'text',
    read INTEGER DEFAULT 0,
    edited INTEGER DEFAULT 0,
    deleted INTEGER DEFAULT 0,
    timestamp INTEGER DEFAULT 0,
    FOREIGN KEY(chatId) REFERENCES chats(id),
    FOREIGN KEY(senderId) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS friend_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    senderId INTEGER NOT NULL,
    receiverId INTEGER NOT NULL,
    status TEXT DEFAULT 'pending',
    createdAt INTEGER DEFAULT 0,
    FOREIGN KEY(senderId) REFERENCES users(id),
    FOREIGN KEY(receiverId) REFERENCES users(id),
    UNIQUE(senderId, receiverId)
  );

  CREATE TABLE IF NOT EXISTS friends (
    userId INTEGER NOT NULL,
    friendId INTEGER NOT NULL,
    createdAt INTEGER DEFAULT 0,
    FOREIGN KEY(userId) REFERENCES users(id),
    FOREIGN KEY(friendId) REFERENCES users(id),
    PRIMARY KEY(userId, friendId)
  );

  CREATE INDEX IF NOT EXISTS idx_messages_chatId ON messages(chatId);
  CREATE INDEX IF NOT EXISTS idx_chat_participants_userId ON chat_participants(userId);
  CREATE INDEX IF NOT EXISTS idx_users_uniqueId ON users(uniqueId);
  CREATE INDEX IF NOT EXISTS idx_friend_requests_receiver ON friend_requests(receiverId);
  CREATE INDEX IF NOT EXISTS idx_friends_userId ON friends(userId);
`);

function generateUniqueId() {
  return 'VX' + Math.random().toString(36).substr(2, 8).toUpperCase();
}

db.generateUniqueId = generateUniqueId;
module.exports = db;
