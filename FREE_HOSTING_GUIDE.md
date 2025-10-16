# 🆓 Бесплатный хостинг для Vortex Messenger

## 🎯 Лучшие варианты для тестирования

### 1. 🟢 Render.com (Рекомендуется)
**Плюсы:**
- ✅ Бесплатный план навсегда
- ✅ Автоматический деплоймент из GitHub
- ✅ SSL сертификаты бесплатно
- ✅ WebSocket поддержка
- ✅ 750 часов в месяц

**Минусы:**
- ⚠️ Засыпает после 15 минут неактивности
- ⚠️ Медленный старт (30-60 секунд)

---

### 2. 🔵 Railway.app
**Плюсы:**
- ✅ $5 бесплатно каждый месяц
- ✅ Быстрый деплоймент
- ✅ WebSocket поддержка
- ✅ Не засыпает

**Минусы:**
- ⚠️ Требует кредитную карту
- ⚠️ Ограничение по трафику

---

### 3. 🟣 Fly.io
**Плюсы:**
- ✅ Бесплатный план
- ✅ Быстрая работа
- ✅ WebSocket поддержка
- ✅ 3 VM бесплатно

**Минусы:**
- ⚠️ Требует кредитную карту
- ⚠️ Сложнее настроить

---

## 🚀 Пошаговая инструкция: Render.com

### Шаг 1: Подготовка проекта

#### 1.1 Создайте файл `.gitignore`:
```
node_modules/
.env
vortex.db
logs/
*.log
.DS_Store
```

#### 1.2 Создайте `package.json` (если нет):
```json
{
  "name": "vortex-messenger",
  "version": "1.3.0",
  "description": "Modern messenger with WebRTC",
  "main": "server.js",
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js"
  },
  "engines": {
    "node": ">=16.0.0"
  },
  "dependencies": {
    "express": "^4.18.2",
    "socket.io": "^4.6.1",
    "bcryptjs": "^2.4.3",
    "jsonwebtoken": "^9.0.2",
    "better-sqlite3": "^9.2.2",
    "crypto-js": "^4.2.0",
    "cors": "^2.8.5",
    "helmet": "^7.1.0",
    "express-rate-limit": "^7.1.5",
    "express-validator": "^7.0.1",
    "dotenv": "^16.3.1"
  }
}
```

#### 1.3 Обновите `.env` для production:
```env
NODE_ENV=production
PORT=3000
JWT_SECRET=your_super_secure_jwt_secret_change_this_NOW
JWT_EXPIRE=7d
ENCRYPTION_KEY=your_32_character_encryption_key_change_NOW
```

---

### Шаг 2: Создание GitHub репозитория

#### 2.1 Инициализация Git:
```bash
cd C:\Users\Admin\Desktop\Vortex
git init
git add .
git commit -m "Initial commit - Vortex Messenger v1.3"
```

#### 2.2 Создайте репозиторий на GitHub:
1. Перейдите на https://github.com
2. Нажмите "New repository"
3. Название: `vortex-messenger`
4. Описание: `Modern messenger with WebRTC calls`
5. Public или Private (на ваш выбор)
6. Нажмите "Create repository"

#### 2.3 Загрузите код:
```bash
git remote add origin https://github.com/YOUR_USERNAME/vortex-messenger.git
git branch -M main
git push -u origin main
```

---

### Шаг 3: Деплоймент на Render.com

#### 3.1 Регистрация:
1. Перейдите на https://render.com
2. Нажмите "Get Started"
3. Войдите через GitHub

#### 3.2 Создание Web Service:
1. Нажмите "New +" → "Web Service"
2. Подключите GitHub репозиторий
3. Выберите `vortex-messenger`
4. Нажмите "Connect"

#### 3.3 Настройка:
```
Name: vortex-messenger
Region: Frankfurt (EU Central)
Branch: main
Runtime: Node
Build Command: npm install
Start Command: npm start
Instance Type: Free
```

#### 3.4 Environment Variables:
Нажмите "Advanced" → "Add Environment Variable":

```
NODE_ENV = production
JWT_SECRET = your_super_secure_jwt_secret_min_32_chars
JWT_EXPIRE = 7d
ENCRYPTION_KEY = your_32_character_encryption_key_here
```

⚠️ **ВАЖНО:** Используйте надежные секреты!

#### 3.5 Деплой:
1. Нажмите "Create Web Service"
2. Дождитесь завершения (5-10 минут)
3. Получите URL: `https://vortex-messenger.onrender.com`

---

### Шаг 4: Настройка клиента

#### 4.1 Обновите URL в коде:

**auth.js:**
```javascript
const API_URL = 'https://vortex-messenger.onrender.com/api';
```

**client.js:**
```javascript
const API_URL = 'https://vortex-messenger.onrender.com';
```

**profile.js:**
```javascript
const API_URL = 'https://vortex-messenger.onrender.com/api';
```

#### 4.2 Загрузите изменения:
```bash
git add .
git commit -m "Update API URL for production"
git push
```

Render автоматически задеплоит изменения!

---

## 🔧 Альтернатива: Railway.app

### Шаг 1: Регистрация
1. Перейдите на https://railway.app
2. Войдите через GitHub
3. Подтвердите email

### Шаг 2: Создание проекта
1. Нажмите "New Project"
2. Выберите "Deploy from GitHub repo"
3. Выберите `vortex-messenger`
4. Нажмите "Deploy Now"

### Шаг 3: Настройка
1. Перейдите в "Variables"
2. Добавьте переменные окружения:
```
NODE_ENV=production
JWT_SECRET=your_secret
ENCRYPTION_KEY=your_key
```

### Шаг 4: Получение URL
1. Перейдите в "Settings"
2. Нажмите "Generate Domain"
3. Получите URL: `https://vortex-messenger.up.railway.app`

---

## 🌐 Альтернатива: Fly.io

### Шаг 1: Установка CLI
```bash
# Windows (PowerShell)
iwr https://fly.io/install.ps1 -useb | iex
```

### Шаг 2: Регистрация
```bash
fly auth signup
```

### Шаг 3: Создание приложения
```bash
cd C:\Users\Admin\Desktop\Vortex
fly launch
```

Ответьте на вопросы:
```
App Name: vortex-messenger
Region: Frankfurt (fra)
Database: No
Deploy now: Yes
```

### Шаг 4: Настройка секретов
```bash
fly secrets set JWT_SECRET=your_secret
fly secrets set ENCRYPTION_KEY=your_key
```

### Шаг 5: Деплой
```bash
fly deploy
```

URL: `https://vortex-messenger.fly.dev`

---

## 📱 Тестирование Electron приложения

### Вариант 1: Локально с удаленным сервером
1. Обновите URL в клиентских файлах
2. Запустите Electron локально:
```bash
npm start
```

### Вариант 2: Собрать дистрибутив
```bash
npm install electron-builder --save-dev
npm run dist
```

Дистрибутив будет в папке `dist/`

---

## ⚠️ Важные замечания

### Для Render.com:
1. **Засыпание:** Сервис засыпает после 15 минут неактивности
2. **Пробуждение:** Первый запрос займет 30-60 секунд
3. **Решение:** Используйте UptimeRobot для пинга каждые 5 минут

### Для всех хостингов:
1. **WebSocket:** Убедитесь, что хостинг поддерживает WebSocket
2. **HTTPS:** Для WebRTC нужен HTTPS (все хостинги дают бесплатно)
3. **База данных:** SQLite работает, но лучше использовать PostgreSQL для production

---

## 🔄 Автоматический деплой

### GitHub Actions (для Render):
Создайте `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Render

on:
  push:
    branches: [ main ]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Trigger Render Deploy
        run: |
          curl -X POST ${{ secrets.RENDER_DEPLOY_HOOK }}
```

Добавьте секрет в GitHub:
1. Settings → Secrets → New repository secret
2. Name: `RENDER_DEPLOY_HOOK`
3. Value: URL из Render (Settings → Deploy Hook)

---

## 🎯 Чек-лист деплоймента

### Перед деплоем:
- [ ] Создан `.gitignore`
- [ ] Обновлен `package.json`
- [ ] Изменены секреты в `.env`
- [ ] Код загружен на GitHub
- [ ] Проверены все зависимости

### После деплоя:
- [ ] Сервер запустился без ошибок
- [ ] API отвечает на запросы
- [ ] WebSocket подключается
- [ ] Регистрация работает
- [ ] Логин работает
- [ ] Сообщения отправляются
- [ ] Звонки работают (WebRTC)

---

## 🐛 Troubleshooting

### Проблема: Сервер не запускается
**Решение:**
1. Проверьте логи в Render Dashboard
2. Убедитесь, что все зависимости установлены
3. Проверьте `package.json` → `start` script

### Проблема: WebSocket не подключается
**Решение:**
1. Убедитесь, что используете HTTPS
2. Проверьте CORS настройки в `server.js`
3. Проверьте URL в клиентских файлах

### Проблема: База данных не работает
**Решение:**
1. SQLite может не работать на некоторых хостингах
2. Используйте PostgreSQL (бесплатно на Render)
3. Или используйте MongoDB Atlas (бесплатно)

---

## 💡 Советы

### Для тестирования:
1. **Используйте Render.com** - проще всего
2. **Настройте UptimeRobot** - чтобы не засыпал
3. **Используйте ngrok** - для локального тестирования

### Для production:
1. **Railway.app** - лучшая производительность
2. **Fly.io** - если нужна скорость
3. **VPS** - для полного контроля

---

## 📞 Полезные ссылки

- **Render:** https://render.com
- **Railway:** https://railway.app
- **Fly.io:** https://fly.io
- **UptimeRobot:** https://uptimerobot.com (пинг сервера)
- **ngrok:** https://ngrok.com (локальное тестирование)

---

## 🎉 Готово!

После деплоя ваш Vortex Messenger будет доступен по URL:
- Render: `https://vortex-messenger.onrender.com`
- Railway: `https://vortex-messenger.up.railway.app`
- Fly.io: `https://vortex-messenger.fly.dev`

**Поделитесь ссылкой с друзьями для тестирования!**

---

**Версия:** 1.3.0  
**Дата:** 2024  
**Статус:** ✅ Готово к деплою

**Сделано с 💜 для плавного общения**
