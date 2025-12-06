# Real-Time Notifications System Implementation

## Overview
Complete real-time notification system for collaboration requests between trainers and companies with sound alerts and instant notifications.

## Features Implemented

### Backend

#### 1. Database Schema
**notifications table:**
```sql
CREATE TABLE notifications (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(100) NOT NULL,
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  data JSONB DEFAULT '{}',
  read BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Indexes:**
- `idx_notifications_user` - Fast user lookups
- `idx_notifications_read` - Filter by read status
- `idx_notifications_created` - Sort by date

#### 2. API Endpoints

**GET /api/notifications**
- Returns all notifications for current user (last 50)
- Ordered by created_at DESC

**GET /api/notifications/unread-count**
- Returns count of unread notifications
- Used for badge display

**PATCH /api/notifications/:id/read**
- Marks specific notification as read

**PATCH /api/notifications/mark-all-read**
- Marks all user's notifications as read

**DELETE /api/notifications/:id**
- Deletes specific notification

#### 3. Notification Types

**collaboration_request**
- Sent to trainer when company sends collaboration request
- Title: "Nouvelle Demande de Collaboration"
- Message: "{CompanyName} vous a envoyé une demande de collaboration pour: {Title}"
- Data: { requestId, companyId, companyName, title }

**collaboration_accepted**
- Sent to company when trainer accepts request
- Title: "✅ Demande Acceptée!"
- Message: "{TrainerName} a accepté votre demande de collaboration pour: {Title}"
- Data: { requestId, trainerId, trainerName, title, visibility }

**collaboration_rejected**
- Sent to company when trainer rejects request
- Title: "❌ Demande Refusée"
- Message: "{TrainerName} a refusé votre demande de collaboration pour: {Title}"
- Data: { requestId, trainerId, trainerName, title }

### Frontend Components

#### NotificationBell Component
Location: `idhafa/client/src/components/NotificationBell.jsx`

**Features:**
- Bell icon with unread count badge
- Dropdown panel showing recent notifications
- Auto-refresh every 10 seconds
- Sound alert on new notifications
- Click to navigate to relevant page
- Mark as read on click
- Mark all as read button

**Usage:**
```jsx
import NotificationBell from './components/NotificationBell';

// In your navigation/header component
<NotificationBell />
```

**Props:** None (uses authentication context)

**State Management:**
- `notifications` - Array of notification objects
- `unreadCount` - Number of unread notifications
- `isOpen` - Dropdown open/closed state

**Auto-refresh:**
- Polls `/api/notifications/unread-count` every 10 seconds
- Fetches full notifications when dropdown opens
- Plays sound when new notification detected

#### Sound System

**Notification Sound:**
- File: `/public/notification.mp3`
- Plays automatically when new notification arrives
- Uses HTML5 Audio API
- Graceful fallback if audio fails

**Implementation:**
```javascript
const audioRef = useRef(null);

const playSound = () => {
  if (audioRef.current) {
    audioRef.current.play().catch(e => console.log(e));
  }
};

// In JSX
<audio ref={audioRef} src="/notification.mp3" preload="auto" />
```

### Integration Points

#### 1. Collaboration Request Creation
File: `idhafa/server/src/routes/collaboration.js`

When company sends collaboration request:
```javascript
// After creating request
await createNotification(
  trainerUserId,
  'collaboration_request',
  'Nouvelle Demande de Collaboration',
  `${companyName} vous a envoyé une demande...`,
  { requestId, companyId, companyName, title }
);
```

#### 2. Request Status Update
File: `idhafa/server/src/routes/collaboration.js`

When trainer accepts/rejects:
```javascript
// After updating status
await createNotification(
  companyUserId,
  `collaboration_${status}`,
  status === 'accepted' ? '✅ Demande Acceptée!' : '❌ Demande Refusée',
  `${trainerName} a ${status === 'accepted' ? 'accepté' : 'refusé'} votre demande...`,
  { requestId, trainerId, trainerName, title, visibility }
);
```

#### 3. Navigation Integration
File: `idhafa/client/src/components/GlobalTopNav.jsx` (or similar)

Add NotificationBell to header:
```jsx
import NotificationBell from './NotificationBell';

<header>
  {/* Other header content */}
  <NotificationBell />
  {/* User menu, etc. */}
</header>
```

## User Experience Flow

### Trainer Receives Request

1. **Company sends collaboration request**
   - Request saved to database
   - Notification created for trainer
   - Trainer's unread count increments

2. **Trainer sees notification (within 10 seconds)**
   - Bell icon shows red badge with count
   - Sound plays (if enabled)
   - Browser notification (optional, future enhancement)

3. **Trainer clicks bell**
   - Dropdown opens showing notification
   - Shows: Icon, Title, Message, Time ago
   - Unread notifications highlighted

4. **Trainer clicks notification**
   - Marked as read
   - Navigates to Trainer Dashboard
   - Can see full request details
   - Can accept/reject

### Company Receives Response

1. **Trainer accepts/rejects request**
   - Status updated in database
   - Notification created for company
   - Company's unread count increments

2. **Company sees notification**
   - Bell icon updates
   - Sound plays
   - Shows acceptance/rejection message

3. **Company clicks notification**
   - Marked as read
   - Navigates to Collaboration History
   - Can see updated status
   - If accepted with visibility: sees trainer contact info

## Styling

### Bell Icon
- Position: Top right of navigation
- Color: Gray when no notifications, Blue when unread
- Badge: Red circle with white text
- Hover: Slight scale animation

### Dropdown Panel
- Width: 380px
- Max height: 500px
- Scrollable if many notifications
- Shadow: Large drop shadow
- Border radius: 12px
- Background: White

### Notification Item
- Padding: 16px
- Border bottom: 1px solid gray-200
- Hover: Light gray background
- Unread: Blue left border, bold title
- Read: Normal styling

### Icons
- 📨 Collaboration request
- ✅ Request accepted
- ❌ Request rejected
- 🔔 Generic notification

## API Response Examples

### Get Notifications
```json
{
  "notifications": [
    {
      "id": 1,
      "user_id": 5,
      "type": "collaboration_request",
      "title": "Nouvelle Demande de Collaboration",
      "message": "TechCorp vous a envoyé une demande...",
      "data": {
        "requestId": 10,
        "companyId": 3,
        "companyName": "TechCorp",
        "title": "Formation React"
      },
      "read": false,
      "created_at": "2025-11-26T10:30:00Z"
    }
  ]
}
```

### Get Unread Count
```json
{
  "count": 3
}
```

## Performance Considerations

### Polling Strategy
- Interval: 10 seconds (configurable)
- Only fetches count, not full notifications
- Full notifications loaded on dropdown open
- Minimal server load

### Optimization Opportunities
1. **WebSocket Integration** - Real-time push instead of polling
2. **Service Workers** - Background notifications
3. **Caching** - Store notifications in localStorage
4. **Pagination** - Load more on scroll
5. **Filtering** - Filter by type, read/unread

## Security

### Authorization
- All endpoints require authentication
- Users can only see their own notifications
- Cannot mark others' notifications as read
- Cannot delete others' notifications

### Data Validation
- Notification type validated
- User ID verified from JWT token
- SQL injection prevented via parameterized queries

## Testing Checklist

- [ ] Trainer receives notification when company sends request
- [ ] Sound plays on new notification
- [ ] Badge shows correct unread count
- [ ] Clicking notification marks as read
- [ ] Clicking notification navigates correctly
- [ ] Mark all as read works
- [ ] Notifications persist across page refreshes
- [ ] Polling works correctly (10 second interval)
- [ ] Dropdown closes when clicking outside
- [ ] Time ago formatting works correctly
- [ ] Icons display correctly for each type
- [ ] Company receives notification on accept/reject
- [ ] Notifications ordered by date (newest first)
- [ ] Delete notification works
- [ ] No notifications shown for other users

## Future Enhancements

1. **Browser Push Notifications**
   - Request permission
   - Show OS-level notifications
   - Work even when tab not active

2. **Email Notifications**
   - Send email for important notifications
   - Configurable preferences
   - Digest mode (daily summary)

3. **WebSocket Real-Time**
   - Replace polling with WebSocket
   - Instant delivery
   - Lower server load

4. **Notification Preferences**
   - Enable/disable sound
   - Choose notification types
   - Quiet hours

5. **Rich Notifications**
   - Action buttons (Accept/Reject directly)
   - Images/avatars
   - Progress indicators

6. **Notification History**
   - Dedicated page for all notifications
   - Advanced filtering
   - Search functionality

7. **Read Receipts**
   - Track when notification was seen
   - Show to sender

8. **Notification Groups**
   - Group similar notifications
   - "3 new collaboration requests"
   - Expandable groups

## Troubleshooting

### Notifications not appearing
- Check user is authenticated
- Verify notification was created in database
- Check polling interval is running
- Verify API endpoint returns data

### Sound not playing
- Check browser autoplay policy
- User must interact with page first
- Check audio file exists
- Check audio file format supported

### Badge count wrong
- Check unread count query
- Verify mark as read is working
- Check for duplicate notifications

### Performance issues
- Reduce polling interval
- Implement pagination
- Add caching layer
- Consider WebSocket upgrade

## Database Queries

### Create Notification
```sql
INSERT INTO notifications (user_id, type, title, message, data)
VALUES ($1, $2, $3, $4, $5)
RETURNING *;
```

### Get User Notifications
```sql
SELECT * FROM notifications 
WHERE user_id = $1 
ORDER BY created_at DESC 
LIMIT 50;
```

### Get Unread Count
```sql
SELECT COUNT(*) as count 
FROM notifications 
WHERE user_id = $1 AND read = false;
```

### Mark As Read
```sql
UPDATE notifications 
SET read = true 
WHERE id = $1 AND user_id = $2 
RETURNING *;
```

### Mark All As Read
```sql
UPDATE notifications 
SET read = true 
WHERE user_id = $1 AND read = false;
```

## Configuration

### Environment Variables
```env
# Notification settings
NOTIFICATION_POLL_INTERVAL=10000  # milliseconds
NOTIFICATION_SOUND_ENABLED=true
NOTIFICATION_MAX_DISPLAY=50
```

### Client Configuration
```javascript
// In NotificationBell component
const POLL_INTERVAL = 10000; // 10 seconds
const MAX_NOTIFICATIONS = 50;
const SOUND_ENABLED = true;
```

## Dependencies

### Backend
- express
- pg (PostgreSQL)
- JWT authentication middleware

### Frontend
- react
- react-router-dom
- axios
- HTML5 Audio API

## File Structure

```
idhafa/
├── server/
│   ├── src/
│   │   ├── config/
│   │   │   └── notifications-migrations.js
│   │   └── routes/
│   │       ├── notifications.js
│   │       └── collaboration.js (updated)
│   └── ...
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   └── NotificationBell.jsx
│   │   └── services/
│   │       └── api.js (updated)
│   └── public/
│       └── notification.mp3
└── NOTIFICATIONS_SYSTEM.md
```

## Support

For issues or questions:
1. Check this documentation
2. Review console logs
3. Check database for notification records
4. Verify API endpoints are accessible
5. Test with different user roles
