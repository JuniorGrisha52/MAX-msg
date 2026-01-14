// ==================== LOCAL STORAGE MANAGER ====================
const StorageManager = {
    // Инициализация базы данных
    init() {
        if (!localStorage.getItem('users')) {
            localStorage.setItem('users', JSON.stringify({}));
        }
        if (!localStorage.getItem('chats')) {
            localStorage.setItem('chats', JSON.stringify({}));
        }
        if (!localStorage.getItem('messages')) {
            localStorage.setItem('messages', JSON.stringify({}));
        }
    },

    // Пользователи
    getUser(uid) {
        const users = JSON.parse(localStorage.getItem('users') || '{}');
        return users[uid];
    },

    getUserByEmail(email) {
        const users = JSON.parse(localStorage.getItem('users') || '{}');
        return Object.values(users).find(u => u.email === email);
    },

    getAllUsers() {
        return Object.values(JSON.parse(localStorage.getItem('users') || '{}'));
    },

    saveUser(uid, userData) {
        const users = JSON.parse(localStorage.getItem('users') || '{}');
        users[uid] = userData;
        localStorage.setItem('users', JSON.stringify(users));
    },

    userExists(email) {
        return this.getUserByEmail(email) !== undefined;
    },

    // Чаты
    getChat(chatId) {
        const chats = JSON.parse(localStorage.getItem('chats') || '{}');
        return chats[chatId];
    },

    getAllChats() {
        return JSON.parse(localStorage.getItem('chats') || '{}');
    },

    saveChat(chatId, chatData) {
        const chats = JSON.parse(localStorage.getItem('chats') || '{}');
        chats[chatId] = chatData;
        localStorage.setItem('chats', JSON.stringify(chats));
    },

    deleteChat(chatId) {
        const chats = JSON.parse(localStorage.getItem('chats') || '{}');
        delete chats[chatId];
        localStorage.setItem('chats', JSON.stringify(chats));
    },

    // Сообщения
    getMessages(chatId) {
        const messages = JSON.parse(localStorage.getItem('messages') || '{}');
        return messages[chatId] || {};
    },

    saveMessage(chatId, msgId, messageData) {
        const messages = JSON.parse(localStorage.getItem('messages') || '{}');
        if (!messages[chatId]) {
            messages[chatId] = {};
        }
        messages[chatId][msgId] = messageData;
        localStorage.setItem('messages', JSON.stringify(messages));
    },

    deleteMessage(chatId, msgId) {
        const messages = JSON.parse(localStorage.getItem('messages') || '{}');
        if (messages[chatId]) {
            delete messages[chatId][msgId];
            localStorage.setItem('messages', JSON.stringify(messages));
        }
    }
};

// ==================== INITIALIZATION ====================
let currentUser = null;
let currentChatId = null;
let currentChatData = null;

document.addEventListener('DOMContentLoaded', initialize);

function initialize() {
    StorageManager.init();
    loadTheme();
    checkAuthState();
    initializeEmojiPicker();
}

// ==================== AUTHENTICATION ====================
function checkAuthState() {
    const currentUserId = localStorage.getItem('currentUserId');
    if (currentUserId) {
        currentUser = StorageManager.getUser(currentUserId);
        if (currentUser) {
            handleAuthStateChange(currentUser);
            return;
        }
    }
    showAuthScreen();
}

function showAuthScreen() {
    document.getElementById('authContainer').classList.remove('hidden');
    document.getElementById('messengerContainer').classList.add('hidden');
    document.getElementById('loginScreen').classList.add('active');
    document.getElementById('signupScreen').classList.remove('active');
}

function showMessengerScreen() {
    document.getElementById('authContainer').classList.add('hidden');
    document.getElementById('messengerContainer').classList.remove('hidden');
}

// Login
document.getElementById('loginForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;

    if (!email || !password) {
        showAuthError('Заполните все поля', 'login');
        return;
    }

    const user = StorageManager.getUserByEmail(email);
    if (!user || user.password !== password) {
        showAuthError('Неверный email или пароль', 'login');
        return;
    }

    // Вход успешный
    localStorage.setItem('currentUserId', user.uid);
    currentUser = user;
    handleAuthStateChange(user);
    document.getElementById('loginForm').reset();
});

// Signup
document.getElementById('signupForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('signupName').value;
    const email = document.getElementById('signupEmail').value;
    const password = document.getElementById('signupPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    if (!name || !email || !password || !confirmPassword) {
        showAuthError('Заполните все поля', 'signup');
        return;
    }

    if (password.length < 6) {
        showAuthError('Пароль должен содержать минимум 6 символов', 'signup');
        return;
    }

    if (password !== confirmPassword) {
        showAuthError('Пароли не совпадают', 'signup');
        return;
    }

    if (StorageManager.userExists(email)) {
        showAuthError('Этот email уже зарегистрирован', 'signup');
        return;
    }

    // Регистрация успешна
    const uid = 'user_' + Date.now();
    const newUser = {
        uid: uid,
        username: name,
        email: email,
        password: password,
        avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=6366f1&color=fff`,
        status: '👋 Добро пожаловать в MAX',
        online: true,
        lastSeen: new Date().toISOString(),
        createdAt: new Date().toISOString()
    };

    StorageManager.saveUser(uid, newUser);
    localStorage.setItem('currentUserId', uid);
    currentUser = newUser;
    handleAuthStateChange(newUser);
    document.getElementById('signupForm').reset();
});

function showAuthError(message, type = 'login') {
    const errorElement = document.getElementById(type === 'signup' ? 'signupError' : 'loginError');
    errorElement.textContent = message;
    errorElement.style.display = 'block';
    setTimeout(() => {
        errorElement.style.display = 'none';
    }, 4000);
}

function switchToSignup() {
    document.getElementById('loginScreen').classList.remove('active');
    document.getElementById('signupScreen').classList.add('active');
}

function switchToLogin() {
    document.getElementById('signupScreen').classList.remove('active');
    document.getElementById('loginScreen').classList.add('active');
}

// ==================== MAIN APP ====================
function handleAuthStateChange(user) {
    currentUser = user;
    showMessengerScreen();
    updateProfileUI(user);
    loadChats();
}

function updateProfileUI(userData) {
    const profileBtn = document.getElementById('profileBtn');
    if (profileBtn) {
        profileBtn.innerHTML = `<img src="${userData.avatar}" alt="${userData.username}" class="avatar-small">`;
    }
    const userNameElements = document.querySelectorAll('.user-name');
    userNameElements.forEach(el => el.textContent = userData.username);
}

// ==================== CHAT FUNCTIONS ====================
async function loadChats() {
    const chatsList = document.getElementById('chatsList');
    chatsList.innerHTML = '';

    const allChats = StorageManager.getAllChats();
    const userChats = Object.entries(allChats)
        .filter(([_, chat]) => chat.participants.includes(currentUser.uid))
        .sort((a, b) => new Date(b[1].lastMessageTime) - new Date(a[1].lastMessageTime));

    if (userChats.length === 0) {
        chatsList.innerHTML = '<div style="padding: 20px; text-align: center; color: #999;">Нет чатов. Нажмите + чтобы начать.</div>';
        return;
    }

    userChats.forEach(([chatId, chatData]) => {
        addChatToList(chatId, chatData);
    });
}

function addChatToList(chatId, chatData) {
    const otherUserId = chatData.participants.find(id => id !== currentUser.uid);
    const otherUser = StorageManager.getUser(otherUserId);

    if (!otherUser) return;

    const chatsList = document.getElementById('chatsList');
    const chatEl = document.createElement('div');
    chatEl.className = 'chat-item';
    if (currentChatId === chatId) chatEl.classList.add('active');

    const lastMessage = chatData.lastMessage || 'Нет сообщений';
    const timeStr = formatTime(new Date(chatData.lastMessageTime));

    chatEl.innerHTML = `
        <img src="${otherUser.avatar}" alt="${otherUser.username}" class="chat-avatar">
        <div class="chat-preview">
            <div class="chat-name">${otherUser.username}</div>
            <div class="chat-message">${lastMessage}</div>
        </div>
        <div class="chat-time">${timeStr}</div>
    `;

    chatEl.addEventListener('click', () => selectChat(chatId, chatEl));
    chatsList.appendChild(chatEl);
}

async function selectChat(chatId, element) {
    currentChatId = chatId;
    currentChatData = StorageManager.getChat(chatId);

    document.querySelectorAll('.chat-item').forEach(el => el.classList.remove('active'));
    if (element) element.classList.add('active');

    document.getElementById('noChatSelected').classList.add('hidden');
    document.getElementById('chatContainer').classList.remove('hidden');

    updateChatHeader();
    loadMessages();
}

function updateChatHeader() {
    const otherUserId = currentChatData.participants.find(id => id !== currentUser.uid);
    const otherUser = StorageManager.getUser(otherUserId);

    document.getElementById('chatName').textContent = otherUser.username;
    document.getElementById('chatAvatar').src = otherUser.avatar;
    document.getElementById('chatStatus').textContent = otherUser.online ? '🟢 Online' : '⚫ Offline';
}

function loadMessages() {
    const messagesContainer = document.getElementById('messages');
    messagesContainer.innerHTML = '';

    const messages = StorageManager.getMessages(currentChatId);
    const sortedMessages = Object.entries(messages)
        .sort((a, b) => a[1].timestamp - b[1].timestamp);

    sortedMessages.forEach(([msgId, message]) => {
        addMessageToUI(msgId, message);
    });

    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function addMessageToUI(msgId, message) {
    const messagesContainer = document.getElementById('messages');
    const messageEl = document.createElement('div');
    const isOwn = message.senderId === currentUser.uid;
    messageEl.className = `message ${isOwn ? 'own' : 'other'}`;

    const sender = StorageManager.getUser(message.senderId);
    const time = new Date(message.timestamp).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });

    let content = escapeHtml(message.text);
    if (message.fileUrl) {
        const fileName = message.fileName || 'Файл';
        content += `<br><a href="${message.fileUrl}" target="_blank" class="file-link">📎 ${fileName}</a>`;
    }

    messageEl.innerHTML = `
        <img src="${sender.avatar}" alt="${sender.username}" class="message-avatar">
        <div class="message-content">
            <div class="message-text">${content}</div>
            <div class="message-time">${time}</div>
        </div>
    `;

    messagesContainer.appendChild(messageEl);
}

function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
}

async function sendMessage() {
    const input = document.getElementById('messageInput');
    const text = input.value.trim();

    if (!text && !document.getElementById('filePreview').innerHTML) {
        return;
    }

    const messageData = {
        msgId: 'msg_' + Date.now(),
        senderId: currentUser.uid,
        text: text,
        timestamp: new Date().getTime(),
        read: false,
        fileUrl: null,
        fileName: null
    };

    // Если есть файл
    const filePreview = document.getElementById('filePreview');
    if (filePreview.innerHTML) {
        const link = filePreview.querySelector('a');
        if (link) {
            messageData.fileUrl = link.href;
            messageData.fileName = link.textContent;
        }
    }

    StorageManager.saveMessage(currentChatId, messageData.msgId, messageData);

    // Обновить превью чата
    const chatData = StorageManager.getChat(currentChatId);
    chatData.lastMessage = text || '📎 Файл';
    chatData.lastMessageTime = new Date().toISOString();
    StorageManager.saveChat(currentChatId, chatData);

    addMessageToUI(messageData.msgId, messageData);
    input.value = '';
    clearFilePreview();
    loadChats();

    // Скролл вниз
    const messagesContainer = document.getElementById('messages');
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

// ==================== NEW CHAT ====================
document.getElementById('newChatBtn')?.addEventListener('click', () => {
    openModal('newChatModal');
    document.getElementById('searchResults').innerHTML = '';
});

document.getElementById('searchUserInput')?.addEventListener('input', (e) => {
    const query = e.target.value.toLowerCase();
    const resultsContainer = document.getElementById('searchResults');

    if (!query) {
        resultsContainer.innerHTML = '';
        return;
    }

    const allUsers = StorageManager.getAllUsers()
        .filter(u => u.uid !== currentUser.uid)
        .filter(u => u.email.toLowerCase().includes(query) || u.username.toLowerCase().includes(query));

    resultsContainer.innerHTML = '';
    allUsers.forEach(user => {
        const resultEl = document.createElement('div');
        resultEl.className = 'search-result-item';
        resultEl.innerHTML = `
            <img src="${user.avatar}" alt="${user.username}">
            <div>
                <div style="font-weight: 600;">${user.username}</div>
                <div style="font-size: 12px; color: #999;">${user.email}</div>
            </div>
        `;
        resultEl.addEventListener('click', () => startChatWithUser(user));
        resultsContainer.appendChild(resultEl);
    });
});

async function startChatWithUser(otherUser) {
    // Создать или найти существующий чат
    const allChats = StorageManager.getAllChats();
    let chatId = Object.entries(allChats).find(([_, chat]) => {
        return chat.participants.includes(currentUser.uid) && chat.participants.includes(otherUser.uid);
    })?.[0];

    if (!chatId) {
        chatId = 'chat_' + Date.now();
        const newChat = {
            id: chatId,
            participants: [currentUser.uid, otherUser.uid],
            createdAt: new Date().toISOString(),
            lastMessage: '',
            lastMessageTime: new Date().toISOString()
        };
        StorageManager.saveChat(chatId, newChat);
    }

    closeModal('newChatModal');
    loadChats();
    setTimeout(() => {
        const chatElement = Array.from(document.querySelectorAll('.chat-item')).find(el => {
            const otherUserId = currentChatData?.participants?.find(id => id !== currentUser.uid);
            return el.textContent.includes(StorageManager.getUser(otherUserId)?.username);
        });
        selectChat(chatId, chatElement);
    }, 100);
    document.getElementById('searchUserInput').value = '';
}

// ==================== PROFILE MODAL ====================
document.getElementById('viewProfileBtn')?.addEventListener('click', () => {
    document.getElementById('profileName').value = currentUser.username;
    document.getElementById('profileStatus').value = currentUser.status;
    document.getElementById('profileEmail').textContent = currentUser.email;
    document.getElementById('profileAvatar').src = currentUser.avatar;
    openModal('profileModal');
});

document.getElementById('changeAvatarBtn')?.addEventListener('click', () => {
    document.getElementById('avatarInput').click();
});

document.getElementById('avatarInput')?.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
            currentUser.avatar = event.target.result;
            document.getElementById('profileAvatar').src = currentUser.avatar;
        };
        reader.readAsDataURL(file);
    }
});

document.getElementById('saveProfileBtn')?.addEventListener('click', () => {
    const newName = document.getElementById('profileName').value;
    const newStatus = document.getElementById('profileStatus').value;

    if (newName.trim()) {
        currentUser.username = newName;
        currentUser.status = newStatus;
        StorageManager.saveUser(currentUser.uid, currentUser);
        localStorage.setItem('currentUserId', currentUser.uid);
        updateProfileUI(currentUser);
        loadChats();
        closeModal('profileModal');
        alert('Профиль обновлен!');
    }
});

// ==================== SETTINGS MODAL ====================
document.getElementById('settingsBtn')?.addEventListener('click', () => {
    openModal('settingsModal');
});

// ==================== CHAT ACTIONS ====================
document.getElementById('deleteChatBtn')?.addEventListener('click', () => {
    if (confirm('Вы уверены? Чат будет удален.')) {
        StorageManager.deleteChat(currentChatId);
        currentChatId = null;
        currentChatData = null;
        document.getElementById('noChatSelected').classList.remove('hidden');
        document.getElementById('chatContainer').classList.add('hidden');
        loadChats();
    }
});

// ==================== LOGOUT ====================
document.getElementById('logoutBtn')?.addEventListener('click', () => {
    if (confirm('Вы уверены?')) {
        localStorage.removeItem('currentUserId');
        currentUser = null;
        currentChatId = null;
        showAuthScreen();
    }
});

// ==================== THEME TOGGLE ====================
document.getElementById('themeToggle')?.addEventListener('click', () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const newTheme = isDark ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    updateThemeIcon();
});

function updateThemeIcon() {
    const icon = document.getElementById('themeToggle');
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    icon.textContent = isDark ? '☀️' : '🌙';
}

function loadTheme() {
    const theme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', theme);
    updateThemeIcon();
}

// ==================== MESSAGE INPUT ====================
document.getElementById('messageInput')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
});

document.getElementById('messageInput')?.addEventListener('input', (e) => {
    e.target.style.height = 'auto';
    e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
});

document.getElementById('sendBtn')?.addEventListener('click', sendMessage);

// ==================== FILE ATTACHMENT ====================
document.getElementById('attachFileBtn')?.addEventListener('click', () => {
    document.getElementById('fileInput').click();
});

document.getElementById('fileInput')?.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
            const preview = document.getElementById('filePreview');
            preview.innerHTML = `
                <a href="${event.target.result}" target="_blank">📎 ${file.name}</a>
                <button type="button" id="removeFileBtn" class="remove-file-btn">✕</button>
            `;
            document.getElementById('removeFileBtn')?.addEventListener('click', clearFilePreview);
        };
        reader.readAsDataURL(file);
    }
});

function clearFilePreview() {
    document.getElementById('filePreview').innerHTML = '';
    document.getElementById('fileInput').value = '';
}

// ==================== EMOJI PICKER ====================
const emojis = [
    '😀', '😃', '😄', '😁', '😆', '😅', '🤣', '😂',
    '😊', '😇', '🙂', '🙃', '😉', '😌', '😍', '🥰',
    '😘', '😗', '😚', '😙', '🥲', '😋', '😛', '😜',
    '🤪', '😝', '🤑', '🤗', '🤭', '🤫', '🤔', '🤐',
    '🤨', '😐', '😑', '😶', '😏', '😒', '🙄', '😬',
    '🤥', '😌', '😔', '😪', '🤤', '😴', '😷', '🤒',
    '🤕', '🤢', '🤮', '🤮', '🤮', '🤮', '🤮', '🤮',
    '❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍'
];

function initializeEmojiPicker() {
    const pickerContainer = document.getElementById('emojiPicker');
    if (!pickerContainer) return;

    pickerContainer.innerHTML = emojis.map(emoji => `
        <button type="button" class="emoji-btn" data-emoji="${emoji}">${emoji}</button>
    `).join('');

    document.querySelectorAll('.emoji-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            insertEmoji(btn.dataset.emoji);
        });
    });
}

document.getElementById('emojiBtn')?.addEventListener('click', () => {
    document.getElementById('emojiPicker').classList.toggle('hidden');
});

function insertEmoji(emoji) {
    const input = document.getElementById('messageInput');
    input.value += emoji;
    input.focus();
    document.getElementById('emojiPicker').classList.add('hidden');
}

// ==================== PROFILE DROPDOWN ====================
document.getElementById('profileBtn')?.addEventListener('click', () => {
    document.getElementById('profileDropdown').classList.toggle('hidden');
});

function closeProfileDropdown() {
    document.getElementById('profileDropdown').classList.add('hidden');
}

document.addEventListener('click', (e) => {
    if (!e.target.closest('.profile-menu')) {
        closeProfileDropdown();
    }
});

// ==================== MODALS ====================
function openModal(modalId) {
    document.getElementById(modalId).classList.remove('hidden');
    document.body.style.overflow = 'hidden';
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.add('hidden');
    document.body.style.overflow = 'auto';
}

window.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal') && !e.target.classList.contains('hidden')) {
        e.target.classList.add('hidden');
        document.body.style.overflow = 'auto';
    }
});

// ==================== UTILITIES ====================
function formatTime(date) {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const dateOnly = new Date(date.getFullYear(), date.getMonth(), date.getDate());

    if (dateOnly.getTime() === today.getTime()) {
        return date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    } else if (dateOnly.getTime() === yesterday.getTime()) {
        return 'Вчера';
    } else {
        return date.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' });
    }
}
