require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('./database');

async function seedUsers() {
  try {
    db.prepare('DELETE FROM users').run();
    
    const hashedPassword = await bcrypt.hash('test123', 10);
    const { generateUniqueId } = require('./database');
    
    db.prepare('INSERT INTO users (username, email, password, uniqueId, status, createdAt) VALUES (?, ?, ?, ?, ?, ?)').run('test', 'test@vortex.com', hashedPassword, generateUniqueId(), 'online', Date.now());
    db.prepare('INSERT INTO users (username, email, password, uniqueId, status, createdAt) VALUES (?, ?, ?, ?, ?, ?)').run('demo', 'demo@vortex.com', hashedPassword, generateUniqueId(), 'online', Date.now());
    
    const users = db.prepare('SELECT username, email, uniqueId FROM users').all();
    
    console.log('✅ Test users created:');
    users.forEach(user => {
      console.log(`   Email: ${user.email} | Password: test123 | ID: ${user.uniqueId}`);
    });
    
    process.exit(0);
  } catch (err) {
    console.error('Error:', err);
    process.exit(1);
  }
}

seedUsers();
