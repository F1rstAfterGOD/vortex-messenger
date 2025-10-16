const io = require('socket.io-client');
const API_URL = 'http://localhost:3000';

class VortexClient {
    constructor() {
        this.socket = null;
        this.token = localStorage.getItem('token');
        this.user = JSON.parse(localStorage.getItem('user') || '{}');
        this.currentChatId = null;
        this.typingTimeout = null;
    }

    async init() {
        if (!this.token) {
            window.location.href = 'login.html';
            return;
        }

        this.connectSocket();
        await this.loadChats();
        this.setupEventListeners();
    }

    connectSocket() {
        this.socket = io(API_URL, {
            auth: { token: this.token },
            transports: ['websocket'],
            upgrade: false
        });
        
        window.socket = this.socket;

        this.socket.on('connect', () => {
            console.log('✅ Connected to server');
        });

        this.socket.on('new_message', (message) => {
            this.handleNewMessage(message);
        });

        this.socket.on('user_typing', ({ username }) => {
            this.showTypingIndicator(username);
        });

        this.socket.on('user_stop_typing', () => {
            this.hideTypingIndicator();
        });

        this.socket.on('user_status', ({ userId, status }) => {
            this.updateUserStatus(userId, status);
        });

        this.socket.on('message_read_confirm', ({ messageId }) => {
            this.markMessageAsRead(messageId);
        });

        this.socket.on('new_friend_request', () => {
            if (window.loadFriendRequests) {
                window.loadFriendRequests();
            }
        });

        this.socket.on('friend_request_accepted', () => {
            console.log('✅ Friend request accepted');
            this.loadChats();
        });

        this.socket.on('error', (error) => {
            console.error('Socket error:', error);
        });

        this.socket.on('call:offer', (data) => {
            console.log('Incoming call offer');
        });

        this.socket.on('call:answer', (data) => {
            console.log('Call answered');
        });

        this.socket.on('call:ice-candidate', (data) => {
            console.log('ICE candidate received');
        });

        this.socket.on('call:end', () => {
            console.log('Call ended');
        });
    }

    async loadChats() {
        try {
            const response = await fetch(`${API_URL}/api/chats`, {
                headers: { 'Authorization': `Bearer ${this.token}` }
            });
            const chats = await response.json();
            this.renderChats(chats);
        } catch (err) {
            console.error('Failed to load chats:', err);
        }
    }

    async loadMessages(chatId) {
        try {
            const response = await fetch(`${API_URL}/api/messages/${chatId}`, {
                headers: { 'Authorization': `Bearer ${this.token}` }
            });
            const messages = await response.json();
            this.renderMessages(messages);
            this.socket.emit('join_chat', chatId);
        } catch (err) {
            console.error('Failed to load messages:', err);
        }
    }

    sendMessage(content) {
        if (!content.trim() || !this.currentChatId) return;

        this.socket.emit('send_message', {
            chatId: this.currentChatId,
            content: content.trim(),
            type: 'text'
        });
    }

    startTyping() {
        if (!this.currentChatId) return;
        
        this.socket.emit('typing', {
            chatId: this.currentChatId,
            username: this.user.username
        });

        clearTimeout(this.typingTimeout);
        this.typingTimeout = setTimeout(() => {
            this.stopTyping();
        }, 3000);
    }

    stopTyping() {
        if (!this.currentChatId) return;
        this.socket.emit('stop_typing', { chatId: this.currentChatId });
    }

    async editMessage(messageId, newContent) {
        try {
            await fetch(`${API_URL}/api/messages/${messageId}`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${this.token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ content: newContent })
            });
        } catch (err) {
            console.error('Failed to edit message:', err);
        }
    }

    async deleteMessage(messageId) {
        try {
            await fetch(`${API_URL}/api/messages/${messageId}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${this.token}` }
            });
        } catch (err) {
            console.error('Failed to delete message:', err);
        }
    }

    handleNewMessage(message) {
        if (message.chatId === this.currentChatId) {
            this.appendMessage(message);
            
            if (message.senderId._id !== this.user.id) {
                this.socket.emit('message_read', { messageId: message._id });
            }
        }
        this.updateChatPreview(message);
    }

    showTypingIndicator(username) {
        const indicator = document.querySelector('.chat-status');
        if (indicator) {
            indicator.textContent = `${username} печатает...`;
        }
    }

    hideTypingIndicator() {
        const indicator = document.querySelector('.chat-status');
        if (indicator) {
            indicator.textContent = 'в сети';
        }
    }

    updateUserStatus(userId, status) {
        const statusElements = document.querySelectorAll(`[data-user-id="${userId}"] .online-status`);
        statusElements.forEach(el => {
            el.style.display = status === 'online' ? 'block' : 'none';
        });
    }

    markMessageAsRead(messageId) {
        const messageEl = document.querySelector(`[data-message-id="${messageId}"]`);
        if (messageEl) {
            messageEl.classList.add('read');
        }
    }

    renderChats(chats) {
        const chatList = document.querySelector('.chat-list');
        chatList.innerHTML = '';

        chats.forEach(chat => {
            const otherUser = chat.participants.find(p => p._id !== this.user.id);
            const chatItem = document.createElement('div');
            chatItem.className = 'chat-item';
            chatItem.dataset.chatId = chat._id;
            chatItem.dataset.userId = otherUser._id;
            
            chatItem.innerHTML = `
                <div class="chat-avatar">
                    <img src="${otherUser.avatar || this.getDefaultAvatar(otherUser.username)}" alt="${otherUser.username}">
                    <span class="online-status" style="display: ${otherUser.status === 'online' ? 'block' : 'none'}"></span>
                </div>
                <div class="chat-info">
                    <div class="chat-name">${otherUser.username}</div>
                    <div class="last-message">${chat.lastMessage || 'Нет сообщений'}</div>
                </div>
                <div class="chat-meta">
                    <div class="time">${this.formatTime(chat.lastMessageTime)}</div>
                </div>
            `;

            chatItem.addEventListener('click', () => {
                this.selectChat(chat._id, otherUser);
            });

            chatList.appendChild(chatItem);
        });
    }

    selectChat(chatId, user) {
        this.currentChatId = chatId;
        
        document.querySelectorAll('.chat-item').forEach(item => {
            item.classList.remove('active');
        });
        document.querySelector(`[data-chat-id="${chatId}"]`).classList.add('active');

        document.querySelector('.chat-title').textContent = user.username;
        document.querySelector('.chat-header .chat-avatar img').src = user.avatar || this.getDefaultAvatar(user.username);
        
        this.loadMessages(chatId);
    }

    renderMessages(messages) {
        const container = document.getElementById('messages');
        const dropZone = container.querySelector('.drop-zone');
        container.innerHTML = '';
        container.appendChild(dropZone);

        messages.forEach(msg => {
            this.appendMessage(msg);
        });
    }

    appendMessage(message) {
        const container = document.getElementById('messages');
        const isSent = message.senderId._id === this.user.id;
        
        const messageEl = document.createElement('div');
        messageEl.className = `message ${isSent ? 'sent' : 'received'}`;
        messageEl.dataset.messageId = message._id;

        messageEl.innerHTML = `
            ${!isSent ? `<div class="message-avatar">
                <img src="${message.senderId.avatar || this.getDefaultAvatar(message.senderId.username)}" alt="${message.senderId.username}">
            </div>` : ''}
            <div class="message-content">
                <div class="message-text">${this.escapeHtml(message.content)}${message.edited ? ' <span style="opacity:0.5">(изменено)</span>' : ''}</div>
                <div class="message-time">${this.formatTime(message.timestamp)}</div>
            </div>
        `;

        container.appendChild(messageEl);
        container.scrollTop = container.scrollHeight;
    }

    updateChatPreview(message) {
        const chatItem = document.querySelector(`[data-chat-id="${message.chatId}"]`);
        if (chatItem) {
            chatItem.querySelector('.last-message').textContent = message.content.substring(0, 50);
            chatItem.querySelector('.time').textContent = this.formatTime(message.timestamp);
        }
    }

    setupEventListeners() {
        const messageInput = document.getElementById('messageInput');
        const sendBtn = document.getElementById('sendBtn');

        messageInput.addEventListener('input', () => {
            this.startTyping();
        });

        messageInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.sendMessage(messageInput.value);
                messageInput.value = '';
                this.stopTyping();
            }
        });

        sendBtn.addEventListener('click', () => {
            this.sendMessage(messageInput.value);
            messageInput.value = '';
            this.stopTyping();
        });

        document.querySelector('.username').textContent = this.user.username;
    }

    getDefaultAvatar(username) {
        const letter = username.charAt(0).toUpperCase();
        const colors = ['5865F2', '00D4AA', 'FF6B6B', '4ECDC4', '7289DA'];
        const color = colors[username.length % colors.length];
        return `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ccircle cx='50' cy='50' r='50' fill='%23${color}'/%3E%3Ctext x='50' y='60' text-anchor='middle' fill='white' font-size='40' font-family='Arial'%3E${letter}%3C/text%3E%3C/svg%3E`;
    }

    formatTime(date) {
        return new Date(date).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Initialize client
const client = new VortexClient();
client.init();

module.exports = VortexClient;
