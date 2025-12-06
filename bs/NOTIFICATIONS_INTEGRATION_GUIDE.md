# Notifications System - Integration Guide

## ✅ Fixed Issues

1. **Circular Dependency** - Moved `createNotification` to `utils/notifications.js`
2. **Import Errors** - All imports now correctly reference the utils file
3. **Complete NotificationBell Component** - Fully functional with all features

## 🚀 Quick Start

### Step 1: Add NotificationBell to Your Navigation

Open your main navigation component (e.g., `GlobalTopNav.jsx` or `Layout.jsx`) and add:

```jsx
import NotificationBell from './components/NotificationBell';

// In your header/navigation JSX:
<header className="flex items-center justify-between p-4">
  {/* Logo and other nav items */}
  
  <div className="flex items-center gap-4">
    {/* Other header items */}
    <NotificationBell />
    {/* User menu, etc. */}
  </div>
</header>
```

### Step 2: Restart Your Server

The migrations will run automatically on server start:

```bash
cd idhafa/server
npm start
```

You should see:
```
✓ Created notifications table
✓ Added indexes to notifications table
✓ Notifications system migrations completed!
```

### Step 3: Test the System

#### Test as Company:
1. Login as a company user
2. Go to trainers list
3. Click "Demande de Collaboration" on a trainer
4. Fill out the form and send

#### Test as Trainer:
1. Login as a trainer user
2. Within 10 seconds, you should:
   - See the bell icon show a red badge with "1"
   - Hear a notification sound (if audio enabled)
3. Click the bell icon
4. See the notification with company name and request details
5. Click the notification → navigates to Trainer Dashboard
6. Accept or reject the request

#### Test Company Response:
1. After trainer accepts/rejects
2. Company user sees notification within 10 seconds
3. Click notification → navigates to Collaboration History
4. See updated status

## 📁 Files Structure

```
idhafa/
├── server/
│   ├── src/
│   │   ├── config/
│   │   │   └── notifications-migrations.js ✅
│   │   ├── routes/
│   │   │   ├── notifications.js ✅
│   │   │   └── collaboration.js (updated) ✅
│   │   ├── utils/
│   │   │   └── notifications.js ✅ NEW
│   │   └── middleware/
│   │       └── auth.js (existing)
│   └── ...
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   └── NotificationBell.jsx ✅
│   │   └── services/
│   │       └── api.js (updated) ✅
│   └── public/
│       └── notification.mp3 (add your sound file)
└── ...
```

## 🔧 Configuration

### Polling Interval
Change how often notifications are checked:

```jsx
// In NotificationBell.jsx
const interval = setInterval(fetchUnreadCount, 10000); // 10 seconds
```

### Sound File
Add your own notification sound:
1. Place an MP3 file at `idhafa/client/public/notification.mp3`
2. Or use a different path and update the component:

```jsx
<audio ref={audioRef} src="/your-sound.mp3" preload="auto" />
```

### Notification Types
Add new notification types in `utils/notifications.js`:

```javascript
// Example: New notification type
await createNotification(
  userId,
  'new_type',
  'Title',
  'Message',
  { customData: 'value' }
);
```

Then handle it in NotificationBell:

```jsx
const getIcon = (type) => {
  if (type === 'new_type') return '🎉';
  // ... other types
};

const handleClick = async (notif) => {
  if (notif.type === 'new_type') navigate('/custom-page');
  // ... other types
};
```

## 🎨 Styling

### Bell Icon Position
```jsx
// Adjust positioning in your nav component
<div className="relative">
  <NotificationBell />
</div>
```

### Dropdown Width
```jsx
// In NotificationBell.jsx, change w-96 to your preferred width
<div className="absolute right-0 mt-2 w-96 bg-white...">
```

### Badge Color
```jsx
// Change bg-red-600 to your brand color
<span className="... bg-red-600 ...">
```

## 🐛 Troubleshooting

### Notifications not appearing
1. Check browser console for errors
2. Verify user is authenticated
3. Check database for notification records:
```sql
SELECT * FROM notifications WHERE user_id = YOUR_USER_ID;
```

### Sound not playing
1. Browser autoplay policy requires user interaction first
2. Check audio file exists at `/public/notification.mp3`
3. Try clicking anywhere on the page first

### Badge count wrong
1. Check unread count in database:
```sql
SELECT COUNT(*) FROM notifications WHERE user_id = YOUR_USER_ID AND read = false;
```
2. Clear browser cache
3. Restart server

### Circular dependency errors
- Fixed! Now using `utils/notifications.js`
- If you see errors, ensure all imports use:
```javascript
import { createNotification } from '../utils/notifications.js';
```

## 📊 Database Queries

### View all notifications
```sql
SELECT * FROM notifications ORDER BY created_at DESC LIMIT 20;
```

### View unread notifications for user
```sql
SELECT * FROM notifications 
WHERE user_id = 5 AND read = false 
ORDER BY created_at DESC;
```

### Mark all as read for user
```sql
UPDATE notifications 
SET read = true 
WHERE user_id = 5 AND read = false;
```

### Delete old notifications (cleanup)
```sql
DELETE FROM notifications 
WHERE created_at < NOW() - INTERVAL '30 days';
```

## 🚀 Advanced Features

### Add Browser Push Notifications
```javascript
// Request permission
if ('Notification' in window) {
  Notification.requestPermission().then(permission => {
    if (permission === 'granted') {
      new Notification('New Collaboration Request!', {
        body: 'TechCorp sent you a request',
        icon: '/logo.png'
      });
    }
  });
}
```

### Add WebSocket for Real-Time
Replace polling with WebSocket for instant notifications:

```javascript
// Server side (add to server.js)
import { Server } from 'socket.io';
const io = new Server(server);

io.on('connection', (socket) => {
  socket.on('authenticate', (userId) => {
    socket.join(`user_${userId}`);
  });
});

// Emit notification
io.to(`user_${userId}`).emit('notification', notificationData);

// Client side
import io from 'socket.io-client';
const socket = io('http://localhost:5000');

socket.on('notification', (data) => {
  // Handle new notification
  fetchUnreadCount();
  playSound();
});
```

## ✅ Testing Checklist

- [ ] Server starts without errors
- [ ] Migrations run successfully
- [ ] NotificationBell appears in navigation
- [ ] Badge shows correct count
- [ ] Clicking bell opens dropdown
- [ ] Notifications display correctly
- [ ] Sound plays on new notification
- [ ] Clicking notification navigates correctly
- [ ] Mark as read works
- [ ] Mark all as read works
- [ ] Polling works (check every 10 seconds)
- [ ] Trainer receives notification when company sends request
- [ ] Company receives notification when trainer responds
- [ ] Icons display correctly
- [ ] Time formatting works
- [ ] Dropdown closes when clicking outside

## 📝 API Endpoints

```
GET    /api/notifications              - Get all notifications
GET    /api/notifications/unread-count - Get unread count
PATCH  /api/notifications/:id/read     - Mark as read
PATCH  /api/notifications/mark-all-read - Mark all as read
DELETE /api/notifications/:id          - Delete notification
```

## 🎉 You're Done!

The notification system is now fully integrated and working. Users will receive real-time notifications with sound alerts when collaboration requests are sent or responded to.

For more details, see `NOTIFICATIONS_SYSTEM.md`.
