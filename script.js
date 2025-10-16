const { ipcRenderer } = require('electron');

// Particles Background
const canvas = document.getElementById('particles');
const ctx = canvas.getContext('2d');
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

const particles = [];
const particleCount = 0;

class Particle {
    constructor() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.size = Math.random() * 1.5 + 0.5;
        this.speedX = (Math.random() - 0.5) * 0.3;
        this.speedY = (Math.random() - 0.5) * 0.3;
        this.opacity = Math.random() * 0.3 + 0.1;
    }

    update() {
        this.x += this.speedX;
        this.y += this.speedY;

        if (this.x > canvas.width) this.x = 0;
        else if (this.x < 0) this.x = canvas.width;
        if (this.y > canvas.height) this.y = 0;
        else if (this.y < 0) this.y = canvas.height;
    }

    draw() {
        ctx.fillStyle = `rgba(88, 101, 242, ${this.opacity})`;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
    }
}

// Particles disabled for performance

window.addEventListener('resize', () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
});

// Window controls
document.getElementById('minimize').addEventListener('click', () => {
    ipcRenderer.send('minimize-window');
});

document.getElementById('maximize').addEventListener('click', () => {
    ipcRenderer.send('maximize-window');
});

document.getElementById('close').addEventListener('click', () => {
    ipcRenderer.send('close-window');
});

// Message functionality
const messageInput = document.getElementById('messageInput');
const sendBtn = document.getElementById('sendBtn');
const messagesContainer = document.getElementById('messages');

function sendMessage() {
    const text = messageInput.value.trim();
    if (!text) return;

    const messageElement = document.createElement('div');
    messageElement.className = 'message sent';
    messageElement.innerHTML = `
        <div class="message-content">
            <div class="message-text">${text}</div>
            <div class="message-time">${new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}</div>
        </div>
    `;

    messagesContainer.appendChild(messageElement);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
    messageInput.value = '';

    // Simulate response
    setTimeout(() => {
        const responseElement = document.createElement('div');
        responseElement.className = 'message received';
        responseElement.innerHTML = `
            <div class="message-avatar">
                <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ccircle cx='50' cy='50' r='50' fill='%2300D4AA'/%3E%3Ctext x='50' y='60' text-anchor='middle' fill='white' font-size='40' font-family='Arial'%3EA%3C/text%3E%3C/svg%3E" alt="Anna">
            </div>
            <div class="message-content">
                <div class="message-text">Получил твое сообщение!</div>
                <div class="message-time">${new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}</div>
            </div>
        `;
        messagesContainer.appendChild(responseElement);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }, 1000);
}

sendBtn.addEventListener('click', () => {
    sendBtn.classList.add('wave');
    setTimeout(() => sendBtn.classList.remove('wave'), 600);
    sendMessage();
});

messageInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        sendMessage();
    }
});

// Chat switching
document.querySelectorAll('.chat-item').forEach(item => {
    item.addEventListener('click', () => {
        document.querySelectorAll('.chat-item').forEach(i => i.classList.remove('active'));
        item.classList.add('active');
        
        const chatName = item.querySelector('.chat-name').textContent;
        const chatAvatar = item.querySelector('.chat-avatar img').src;
        
        document.querySelector('.chat-title').textContent = chatName;
        document.querySelector('.chat-header .chat-avatar img').src = chatAvatar;
        
        // Clear messages and add sample
        messagesContainer.innerHTML = `
            <div class="message received">
                <div class="message-avatar">
                    <img src="${chatAvatar}" alt="${chatName}">
                </div>
                <div class="message-content">
                    <div class="message-text">Привет! Как дела?</div>
                    <div class="message-time">14:30</div>
                </div>
            </div>
        `;
    });
});

// Smooth scrolling for messages
messagesContainer.scrollTop = messagesContainer.scrollHeight;

// Friend System
const addFriendBtn = document.getElementById('addFriendBtn');
const friendRequests = document.getElementById('friendRequests');
const closeRequests = document.getElementById('closeRequests');
const requestsList = document.getElementById('requestsList');
const addFriendModal = document.getElementById('addFriendModal');
const addFriendInput = document.getElementById('addFriendInput');
const confirmAddFriend = document.getElementById('confirmAddFriend');
const cancelAddFriend = document.getElementById('cancelAddFriend');

function showAddFriendModal() {
    addFriendModal.style.display = 'flex';
    addFriendInput.value = '';
    addFriendInput.focus();
}

function hideAddFriendModal() {
    addFriendModal.style.display = 'none';
}

addFriendBtn.addEventListener('click', showAddFriendModal);

cancelAddFriend.addEventListener('click', hideAddFriendModal);

confirmAddFriend.addEventListener('click', async () => {
    const uniqueId = addFriendInput.value.trim();
    if (!uniqueId) return;

    try {
        const token = localStorage.getItem('token');
        const response = await fetch('http://localhost:3000/api/friends/request', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ uniqueId })
        });

        const data = await response.json();
        hideAddFriendModal();
        
        if (response.ok) {
            showNotification('✅ Заявка отправлена!', 'success');
            if (window.socket) {
                window.socket.emit('friend_request', { uniqueId });
            }
        } else {
            showNotification('❌ ' + (data.error || 'Ошибка'), 'error');
        }
    } catch (err) {
        console.error('Friend request error:', err);
        hideAddFriendModal();
        showNotification('❌ Ошибка подключения к серверу', 'error');
    }
});

addFriendInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        confirmAddFriend.click();
    }
});

closeRequests.addEventListener('click', () => {
    friendRequests.style.display = 'none';
});

window.loadFriendRequests = async function() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('http://localhost:3000/api/friends/requests', {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        const requests = await response.json();
        
        if (requests.length > 0) {
            addFriendBtn.style.position = 'relative';
            addFriendBtn.innerHTML = `
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M15 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm-9-2V7H4v3H1v2h3v3h2v-3h3v-2H6zm9 4c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
                </svg>
                <span style="position: absolute; top: -4px; right: -4px; background: #ff5f57; width: 18px; height: 18px; border-radius: 50%; font-size: 11px; display: flex; align-items: center; justify-content: center;">${requests.length}</span>
            `;
            
            addFriendBtn.onclick = () => {
                friendRequests.style.display = 'flex';
                renderRequests(requests);
            };
        } else {
            addFriendBtn.innerHTML = `
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M15 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm-9-2V7H4v3H1v2h3v3h2v-3h3v-2H6zm9 4c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
                </svg>
            `;
            addFriendBtn.onclick = showAddFriendModal;
        }
    } catch (err) {
        console.error('Failed to load requests:', err);
    }
}

function renderRequests(requests) {
    requestsList.innerHTML = requests.map(req => `
        <div class="request-item">
            <div class="request-avatar">
                <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ccircle cx='50' cy='50' r='50' fill='%235865F2'/%3E%3Ctext x='50' y='60' text-anchor='middle' fill='white' font-size='40' font-family='Arial'%3E${req.username.charAt(0).toUpperCase()}%3C/text%3E%3C/svg%3E" alt="${req.username}">
            </div>
            <div class="request-info">
                <div class="request-name">${req.username}</div>
                <div class="request-id">ID: ${req.uniqueId}</div>
            </div>
            <div class="request-actions">
                <button class="accept-btn" onclick="acceptRequest(${req.id})">✓</button>
                <button class="reject-btn" onclick="rejectRequest(${req.id})">✗</button>
            </div>
        </div>
    `).join('');
}

window.acceptRequest = async (requestId) => {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`http://localhost:3000/api/friends/accept/${requestId}`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (response.ok) {
            if (window.socket) {
                const request = await fetch('http://localhost:3000/api/friends/requests', {
                    headers: { 'Authorization': `Bearer ${token}` }
                }).then(r => r.json());
                const req = request.find(r => r.id === requestId);
                if (req) {
                    window.socket.emit('friend_accepted', { friendId: req.senderId });
                }
            }
            showNotification('✅ Заявка принята!', 'success');
            window.loadFriendRequests();
            friendRequests.style.display = 'none';
        }
    } catch (err) {
        console.error('Accept error:', err);
        showNotification('❌ Ошибка', 'error');
    }
};

window.rejectRequest = async (requestId) => {
    try {
        const token = localStorage.getItem('token');
        await fetch(`http://localhost:3000/api/friends/reject/${requestId}`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        showNotification('Заявка отклонена', 'info');
        window.loadFriendRequests();
    } catch (err) {
        console.error('Reject error:', err);
        showNotification('❌ Ошибка', 'error');
    }
};

setInterval(window.loadFriendRequests, 10000);
window.loadFriendRequests();

// Ripple Effect
function createRipple(e) {
    const button = e.currentTarget;
    const ripple = document.createElement('span');
    const rect = button.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const x = e.clientX - rect.left - size / 2;
    const y = e.clientY - rect.top - size / 2;

    ripple.style.width = ripple.style.height = size + 'px';
    ripple.style.left = x + 'px';
    ripple.style.top = y + 'px';
    ripple.classList.add('ripple-effect');

    button.appendChild(ripple);

    setTimeout(() => ripple.remove(), 600);
}

document.querySelectorAll('.action-btn, .attach-btn, .emoji-btn, .title-btn').forEach(btn => {
    btn.addEventListener('click', createRipple);
});

// Drag & Drop
const dropZone = document.getElementById('dropZone');
let dragCounter = 0;

messagesContainer.addEventListener('dragenter', (e) => {
    e.preventDefault();
    dragCounter++;
    dropZone.classList.add('active');
});

messagesContainer.addEventListener('dragleave', (e) => {
    e.preventDefault();
    dragCounter--;
    if (dragCounter === 0) {
        dropZone.classList.remove('active');
    }
});

messagesContainer.addEventListener('dragover', (e) => {
    e.preventDefault();
});

messagesContainer.addEventListener('drop', (e) => {
    e.preventDefault();
    dragCounter = 0;
    dropZone.classList.remove('active');
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
        const fileNames = Array.from(files).map(f => f.name).join(', ');
        const messageElement = document.createElement('div');
        messageElement.className = 'message sent';
        messageElement.innerHTML = `
            <div class="message-content">
                <div class="message-text">📎 Файлы: ${fileNames}</div>
                <div class="message-time">${new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}</div>
            </div>
        `;
        messagesContainer.appendChild(messageElement);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }
});

// Smooth scroll on new message
const observer = new MutationObserver(() => {
    messagesContainer.scrollTo({
        top: messagesContainer.scrollHeight,
        behavior: 'smooth'
    });
});

observer.observe(messagesContainer, { childList: true });

// Notification System
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    setTimeout(() => notification.classList.add('show'), 10);
    
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// WebRTC Calls
let currentCall = null;

document.getElementById('audioCallBtn')?.addEventListener('click', () => {
    if (!window.socket) {
        showNotification('❌ Нет подключения к серверу', 'error');
        return;
    }
    
    const activeChat = document.querySelector('.chat-item.active');
    if (!activeChat) {
        showNotification('❌ Выберите чат', 'error');
        return;
    }
    
    const userId = activeChat.dataset.userId;
    if (!userId) return;
    
    if (typeof WebRTCCall !== 'undefined') {
        currentCall = new WebRTCCall(window.socket, false);
        currentCall.startCall(userId, false);
    } else {
        showNotification('❌ WebRTC не поддерживается', 'error');
    }
});

document.getElementById('videoCallBtn')?.addEventListener('click', () => {
    if (!window.socket) {
        showNotification('❌ Нет подключения к серверу', 'error');
        return;
    }
    
    const activeChat = document.querySelector('.chat-item.active');
    if (!activeChat) {
        showNotification('❌ Выберите чат', 'error');
        return;
    }
    
    const userId = activeChat.dataset.userId;
    if (!userId) return;
    
    if (typeof WebRTCCall !== 'undefined') {
        currentCall = new WebRTCCall(window.socket, true);
        currentCall.startCall(userId, true);
    } else {
        showNotification('❌ WebRTC не поддерживается', 'error');
    }
});