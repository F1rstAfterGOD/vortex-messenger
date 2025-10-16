const API_URL = 'http://localhost:3000/api';
const token = localStorage.getItem('token');
const user = JSON.parse(localStorage.getItem('user') || '{}');

// Tab switching
document.querySelectorAll('.profile-nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        const tab = btn.dataset.tab;
        if (!tab) return;

        document.querySelectorAll('.profile-nav-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.profile-tab').forEach(t => t.classList.remove('active'));
        
        btn.classList.add('active');
        document.getElementById(tab + 'Tab').classList.add('active');
    });
});

// Load user data
function loadUserData() {
    document.getElementById('usernameField').value = user.username || '';
    document.getElementById('emailField').value = user.email || '';
    document.getElementById('uniqueIdField').value = user.uniqueId || '';
    document.getElementById('statusField').value = user.status || '';
    
    if (user.avatar) {
        document.getElementById('avatarImg').src = user.avatar;
    } else {
        const letter = (user.username || 'U').charAt(0).toUpperCase();
        document.getElementById('avatarImg').src = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ccircle cx='50' cy='50' r='50' fill='%235865F2'/%3E%3Ctext x='50' y='60' text-anchor='middle' fill='white' font-size='40' font-family='Arial'%3E${letter}%3C/text%3E%3C/svg%3E`;
    }
}

// Avatar change
document.getElementById('changeAvatarBtn').addEventListener('click', () => {
    document.getElementById('avatarInput').click();
});

document.getElementById('avatarInput').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
        const avatar = event.target.result;
        document.getElementById('avatarImg').src = avatar;
        
        try {
            const response = await fetch(`${API_URL}/profile/avatar`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ avatar })
            });
            
            if (response.ok) {
                user.avatar = avatar;
                localStorage.setItem('user', JSON.stringify(user));
                showNotification('✅ Аватар обновлен!', 'success');
            }
        } catch (err) {
            showNotification('❌ Ошибка обновления аватара', 'error');
        }
    };
    reader.readAsDataURL(file);
});

// Edit username
document.getElementById('editUsernameBtn').addEventListener('click', async () => {
    const input = document.getElementById('usernameField');
    if (input.disabled) {
        input.disabled = false;
        input.focus();
        document.getElementById('editUsernameBtn').textContent = 'Сохранить';
    } else {
        const newUsername = input.value.trim();
        if (!newUsername) return;
        
        try {
            const response = await fetch(`${API_URL}/profile/username`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ username: newUsername })
            });
            
            if (response.ok) {
                user.username = newUsername;
                localStorage.setItem('user', JSON.stringify(user));
                input.disabled = true;
                document.getElementById('editUsernameBtn').textContent = 'Изменить';
                showNotification('✅ Имя обновлено!', 'success');
            }
        } catch (err) {
            showNotification('❌ Ошибка обновления имени', 'error');
        }
    }
});

// Copy ID
document.getElementById('copyIdBtn').addEventListener('click', () => {
    const id = document.getElementById('uniqueIdField').value;
    navigator.clipboard.writeText(id);
    showNotification('✅ ID скопирован!', 'success');
});

// Save status
document.getElementById('saveStatusBtn').addEventListener('click', async () => {
    const status = document.getElementById('statusField').value.trim();
    
    try {
        const response = await fetch(`${API_URL}/profile/status`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ status })
        });
        
        if (response.ok) {
            user.status = status;
            localStorage.setItem('user', JSON.stringify(user));
            showNotification('✅ Статус обновлен!', 'success');
        }
    } catch (err) {
        showNotification('❌ Ошибка обновления статуса', 'error');
    }
});

// Logout
document.getElementById('logoutBtn').addEventListener('click', () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = 'login.html';
});

// Save settings
document.getElementById('saveSettingsBtn').addEventListener('click', () => {
    const settings = {
        notificationsEnabled: document.getElementById('notificationsEnabled').checked,
        soundEnabled: document.getElementById('soundEnabled').checked,
        showOnlineStatus: document.getElementById('showOnlineStatus').checked,
        readReceipts: document.getElementById('readReceipts').checked,
        autoAnswerCalls: document.getElementById('autoAnswerCalls').checked,
        videoCallsEnabled: document.getElementById('videoCallsEnabled').checked,
        theme: document.getElementById('themeSelect').value
    };
    
    localStorage.setItem('settings', JSON.stringify(settings));
    showNotification('✅ Настройки сохранены!', 'success');
});

// Load settings
function loadSettings() {
    const settings = JSON.parse(localStorage.getItem('settings') || '{}');
    
    if (settings.notificationsEnabled !== undefined) {
        document.getElementById('notificationsEnabled').checked = settings.notificationsEnabled;
    }
    if (settings.soundEnabled !== undefined) {
        document.getElementById('soundEnabled').checked = settings.soundEnabled;
    }
    if (settings.showOnlineStatus !== undefined) {
        document.getElementById('showOnlineStatus').checked = settings.showOnlineStatus;
    }
    if (settings.readReceipts !== undefined) {
        document.getElementById('readReceipts').checked = settings.readReceipts;
    }
    if (settings.autoAnswerCalls !== undefined) {
        document.getElementById('autoAnswerCalls').checked = settings.autoAnswerCalls;
    }
    if (settings.videoCallsEnabled !== undefined) {
        document.getElementById('videoCallsEnabled').checked = settings.videoCallsEnabled;
    }
    if (settings.theme) {
        document.getElementById('themeSelect').value = settings.theme;
    }
}

// Notification system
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

// Initialize
loadUserData();
loadSettings();
