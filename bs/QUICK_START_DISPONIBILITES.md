# 🚀 Quick Start Guide - Disponibilités Feature

## ⚡ What's New

A complete **Disponibilités (Availability Calendar)** feature that allows trainers to:
- View a monthly calendar
- Mark dates as available or unavailable
- Save preferences to database
- View color-coded status (green/red/gray)

## 🎯 How to Use (For Users)

### As a Trainer:
1. Log in to your trainer account
2. Go to your profile (click on your avatar/name)
3. Click the **"Disponibilités"** tab (📅 icon) in the sidebar
4. See the current month's calendar
5. **Click any date** to toggle between:
   - 🟢 Available (green)
   - 🔴 Unavailable (red)
   - ⚪ Not set (gray)
6. Click **"Enregistrer les disponibilités"** to save
7. See ✅ success toast message

### Navigation:
- Click **"← Mois précédent"** for previous month
- Click **"Mois suivant →"** for next month
- Click **"🔄 Recharger"** to discard unsaved changes and reload from database

## 🔧 Technical Details (For Developers)

### Backend Setup
No setup needed! Migrations run automatically on server startup.

Database tables created:
- `trainer_availabilities` - Stores availability data
  - Fields: id, trainer_id, date, available, created_at, updated_at
  - Constraint: UNIQUE(trainer_id, date)

### API Endpoints

#### Get Availabilities
```bash
GET /api/trainers-profile/availabilities
Authorization: Bearer {token}

# Optional query params:
# ?month=0&year=2025 (0-indexed month)

# Response:
{
  "success": true,
  "availabilities": [
    { "id": 1, "date": "2025-01-15", "available": true },
    { "id": 2, "date": "2025-01-16", "available": false }
  ]
}
```

#### Save Availabilities
```bash
POST /api/trainers-profile/availabilities
Authorization: Bearer {token}
Content-Type: application/json

{
  "availabilities": [
    { "date": "2025-01-15", "available": true },
    { "date": "2025-01-16", "available": false },
    { "date": "2025-01-17", "available": true }
  ]
}

# Response:
{
  "success": true,
  "message": "3 availabilities saved successfully",
  "savedCount": 3
}
```

#### Delete Availability
```bash
DELETE /api/trainers-profile/availabilities/2025-01-15
Authorization: Bearer {token}

# Response:
{
  "success": true,
  "message": "Availability deleted successfully",
  "deleted": { "id": 1, "date": "2025-01-15", "available": true }
}
```

### Component Structure

**AvailabilityManager.jsx** (Main Component)
```
├── State:
│   ├── currentDate: Date object for displayed month
│   ├── availabilities: { "2025-01-15": true, "2025-01-16": false, ... }
│   ├── loading: Boolean (while fetching)
│   └── saving: Boolean (while saving)
├── Methods:
│   ├── loadAvailabilities() - Fetch from API
│   ├── toggleAvailability(date) - Toggle date status
│   ├── saveAvailabilities() - Post to API
│   ├── handlePrevMonth() - Previous month
│   └── handleNextMonth() - Next month
└── Renders:
    ├── Header with title
    ├── Month navigation buttons
    ├── MonthlyCalendar component
    ├── Legend (green/red/gray explanation)
    ├── Info box with instructions
    └── Save & Reload buttons
```

**MonthlyCalendar.jsx** (Display Component)
```
Props:
├── currentDate: Date (gets year & month from this)
├── availabilities: Object { "2025-01-15": true/false, ... }
└── onDateClick: Function(date) to handle clicks

Features:
├── 7-column grid (Sun-Sat)
├── Color-coded dates:
│   ├── Green: available === true
│   ├── Red: available === false
│   └── Gray: available === undefined/null
├── Disabled past dates (can't select)
├── Today highlighted with ring
└── Legends below calendar
```

## 🔍 Testing Checklist

### Frontend Testing
- [ ] Load trainer profile and see Disponibilités tab
- [ ] Tab has 📅 calendar emoji icon
- [ ] Click tab and calendar loads
- [ ] See current month name and year
- [ ] Previous/Next month buttons work
- [ ] Can click any date to toggle colors
- [ ] Unsaved changes show immediately
- [ ] Click Save button
- [ ] See ✅ success toast
- [ ] Click Reload button
- [ ] Changes persisted to database
- [ ] Navigate to different tab and back - data still there
- [ ] Logout and login - data still there

### Backend Testing
```bash
# 1. Check migrations ran
curl http://localhost:5000/api/health

# 2. Get availabilities (replace token)
curl -H "Authorization: Bearer TOKEN" \
  http://localhost:5000/api/trainers-profile/availabilities

# 3. Save availabilities
curl -X POST \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"availabilities":[{"date":"2025-01-15","available":true}]}' \
  http://localhost:5000/api/trainers-profile/availabilities

# 4. Verify in database
psql -U postgres -d yourdb -c "SELECT * FROM trainer_availabilities;"
```

### Database Verification
```sql
-- Check table exists
SELECT * FROM trainer_availabilities LIMIT 5;

-- Check indexes
SELECT * FROM pg_indexes WHERE tablename = 'trainer_availabilities';

-- Check sample data
SELECT COUNT(*) FROM trainer_availabilities;

-- Check constraints
SELECT constraint_name FROM information_schema.table_constraints 
WHERE table_name = 'trainer_availabilities';
```

## 🐛 Debugging

### Common Issues

**Calendar doesn't load**
```javascript
// Check browser console (F12 > Console)
// Look for error messages
// Check Network tab to see API call
// Verify Status 200 and response data
```

**Save doesn't work**
```javascript
// Check Console for JavaScript errors
// Verify API endpoint in Network tab
// Look for 403 error (check authentication)
// Look for 500 error (check server logs)
```

**Data doesn't persist**
```javascript
// Check server logs:
// - Migration ran successfully?
// - Table created?
// - Data inserted?

// Check database:
// SELECT * FROM trainer_availabilities WHERE trainer_id = YOUR_ID;
```

### Server Logs to Watch For
```
✓ Created trainer_availabilities table
✓ Created trainer_availabilities indexes
✓ Created trainer_availabilities timestamp function
✓ Created trainer_availabilities timestamp trigger
```

## 📊 Database Details

### Table: trainer_availabilities
```sql
CREATE TABLE trainer_availabilities (
  id SERIAL PRIMARY KEY,
  trainer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  available BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(trainer_id, date)
);

-- Indexes
CREATE INDEX idx_trainer_availabilities_trainer_id ON trainer_availabilities(trainer_id);
CREATE INDEX idx_trainer_availabilities_date ON trainer_availabilities(date);
CREATE INDEX idx_trainer_availabilities_trainer_date ON trainer_availabilities(trainer_id, date);

-- Auto-update timestamp trigger
CREATE TRIGGER trigger_trainer_availabilities_updated_at
BEFORE UPDATE ON trainer_availabilities
FOR EACH ROW
EXECUTE FUNCTION update_trainer_availabilities_timestamp();
```

## 🎨 UI/UX Details

### Color Scheme
- **Available**: #10b981 (Green-500)
- **Unavailable**: #ef4444 (Red-500)
- **Undefined**: #f3f4f6 (Gray-100 with border)
- **Hover**: Darker shade + shadow

### Typography
- Title: 2xl bold (32px, bold)
- Month/Year: xl bold (20px)
- Navigation: md regular
- Legend: sm regular

### Spacing
- Main container: 24px padding
- Calendar: 6px gap between cells
- Legend: 8px items gap
- Buttons: 12px gap

## 🔄 Data Flow Diagram

```
User Opens Profile
        ↓
Clicks Disponibilités Tab
        ↓
AvailabilityManager Component Mounts
        ↓
useEffect triggers loadAvailabilities()
        ↓
API GET /trainers-profile/availabilities
        ↓
Backend queries DB: SELECT * FROM trainer_availabilities WHERE trainer_id = ?
        ↓
Response: Array of {id, date, available}
        ↓
Convert to Object: { "2025-01-15": true, "2025-01-16": false, ... }
        ↓
MonthlyCalendar Renders with Color Coding
        ↓
User Clicks Dates to Toggle
        ↓
toggleAvailability() updates React state
        ↓
Component Re-renders with New Colors
        ↓
User Clicks Save Button
        ↓
Convert Object back to Array: [{date, available}, ...]
        ↓
API POST /trainers-profile/availabilities
        ↓
Backend uses UPSERT: INSERT ... ON CONFLICT ... DO UPDATE
        ↓
Database Updated
        ↓
Success Toast Notification
        ↓
Data Persists Across Sessions
```

## 📦 Files Changed

### Created:
- `client/src/components/AvailabilityManager.jsx` - Main availability component

### Modified:
- `server/src/config/migrate.js` - Added Migration 9 (trainer_availabilities)
- `server/src/routes/trainers_profile.js` - Added 3 availability endpoints
- `client/src/components/MonthlyCalendar.jsx` - Updated for object data format
- `client/src/pages/TrainerProfile.jsx` - Added Disponibilités tab

### No Changes Needed:
- Server was already running
- Routes were already mounted
- API service already configured

## ✅ Verification Steps

After deployment:
1. ✓ Server starts without errors
2. ✓ Migrations run automatically (check logs)
3. ✓ Database tables exist (query DB)
4. ✓ API endpoints respond (test with curl)
5. ✓ Components load (check browser)
6. ✓ Data saves to database (verify in DB)
7. ✓ Data loads after refresh (test persistence)
8. ✓ All tabs work in profile (test navigation)

## 🚀 Deployment

No special deployment steps needed:
1. Push code to server
2. Run `npm install` (if dependencies changed)
3. Restart Node.js server
4. Migrations run automatically
5. Feature is live!

## 📞 Support

For questions or issues:
1. Check browser console (F12)
2. Check server logs
3. Check database with SQL queries
4. Review this guide
5. Review code comments in components

---

**Version**: 1.0  
**Status**: ✅ Production Ready  
**Last Updated**: Today  
**Author**: Development Team
