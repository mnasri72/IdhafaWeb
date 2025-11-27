# Missions System - Quick Start Guide

## 🚀 Get Started in 5 Minutes

### Step 1: Database is Ready ✅
The missions table has already been created. You're good to go!

### Step 2: Server is Configured ✅
The missions API routes are already integrated. Just restart your server if it's running:

```bash
cd server
npm start
```

### Step 3: Frontend is Ready ✅
The Missions page and components are ready. Start your frontend:

```bash
cd client
npm run dev
```

### Step 4: Test as Trainer

1. **Login as a trainer** (or create a trainer account)
2. **Look for "Missions" link** in the navbar (should be visible)
3. **Click "Missions"** to see the missions page
4. **You'll see**: "Aucune mission disponible" (no missions yet)

### Step 5: Add Mission Management to Company Dashboard

**Option A: Quick Tab Integration (Recommended)**

Open `client/src/pages/CompanyProfile.jsx` and add:

```jsx
// 1. Import at the top
import MissionManagement from '../components/MissionManagement';

// 2. Add tab button (find the tabs section and add):
<button
  onClick={() => setActiveTab('missions')}
  className={`px-6 py-3 rounded-lg font-semibold transition-colors ${
    activeTab === 'missions'
      ? 'bg-indigo-600 text-white'
      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
  }`}
>
  📋 Mes Missions
</button>

// 3. Add tab content (find where other tabs are rendered and add):
{activeTab === 'missions' && (
  <div className="bg-white rounded-2xl shadow-lg p-8">
    <MissionManagement />
  </div>
)}
```

That's it! 🎉

### Step 6: Test the Complete Flow

1. **As Company (Free Plan)**:
   - Login as company
   - Go to profile → Missions tab
   - Create 1 mission ✓
   - Try to create 2nd → See limit message ✓

2. **As Trainer (Free Plan)**:
   - Login as trainer
   - Click "Missions" in navbar
   - See the mission you created
   - If there are 6+ missions, missions 6+ will be blurred

3. **As Trainer (Premium Plan)**:
   - Update trainer to premium: `UPDATE users SET subscription_status = 'premium' WHERE email = 'trainer@example.com';`
   - Login as trainer
   - All missions visible, no blur

## 🎯 Quick Test Data

### Create Test Company
```sql
-- Create company user
INSERT INTO users (email, password, role, first_name, last_name, is_verified, is_approved, subscription_status)
VALUES ('testcompany@example.com', '$2a$10$JLCiWWZ8.MZJJbiFj.LpROP0JNLsM.qHiHHvFmFbN4WvN9V1Lh8zK', 'company', 'Test', 'Company', TRUE, TRUE, 'free');

-- Create company profile
INSERT INTO companies (user_id, company_name, fiscal_id)
SELECT id, 'Test Company', 'TEST123' FROM users WHERE email = 'testcompany@example.com';
```

### Create Test Trainer
```sql
-- Create trainer user
INSERT INTO users (email, password, role, first_name, last_name, is_verified, is_approved, subscription_status)
VALUES ('testtrainer@example.com', '$2a$10$JLCiWWZ8.MZJJbiFj.LpROP0JNLsM.qHiHHvFmFbN4WvN9V1Lh8zK', 'trainer', 'Test', 'Trainer', TRUE, TRUE, 'free');

-- Create trainer profile
INSERT INTO trainers (user_id)
SELECT id FROM users WHERE email = 'testtrainer@example.com';
```

**Password for both**: `trainer123`

### Create Test Mission (via SQL)
```sql
INSERT INTO missions (company_id, title, description, location, tags, requirements, compensation, is_remote, status)
SELECT 
  c.id,
  'Formateur React.js Recherché',
  'Nous recherchons un formateur expert en React.js pour une formation de 3 jours destinée à notre équipe de développeurs.',
  'Tunis, Tunisie',
  ARRAY['React', 'JavaScript', 'Formation', 'Web'],
  '5+ ans d''expérience en React.js, excellentes compétences pédagogiques',
  '150 DT/heure',
  true,
  'active'
FROM companies c
JOIN users u ON c.user_id = u.id
WHERE u.email = 'testcompany@example.com';
```

## 🔍 Verify Everything Works

### Check Database
```sql
-- Check missions table exists
\dt missions

-- Check missions
SELECT * FROM missions;

-- Check users and their plans
SELECT email, role, subscription_status FROM users;
```

### Check API (using curl or Postman)

```bash
# Login as trainer
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"testtrainer@example.com","password":"trainer123"}'

# Get missions (use token from login)
curl http://localhost:5000/api/missions \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

### Check Frontend

1. Open browser to `http://localhost:5173`
2. Login as trainer
3. Should see "Missions" in navbar
4. Click it → Should see missions page
5. Should see the test mission

## 🎨 Customization

### Change Colors
Edit the gradient colors in:
- `client/src/pages/Missions.jsx`
- `client/src/components/MissionManagement.jsx`

Look for: `from-indigo-600 to-purple-600`

### Change Limits
Edit in `server/src/routes/missions.js`:
- Free company limit: Line ~100 (currently 1)
- Free trainer visible missions: Line ~30 (currently 5)

### Change Text
All text is in French. To change:
- Search for French text in the files
- Replace with your preferred language

## 📱 Mobile Testing

The UI is fully responsive. Test on:
- Desktop (1920x1080)
- Tablet (768x1024)
- Mobile (375x667)

## ⚡ Performance Tips

### For Many Missions
- Pagination is already implemented (20 per page)
- Adjust limit in API call if needed

### For Large Descriptions
- Text is already truncated in cards
- Full text shown in modal

## 🐛 Common Issues

### "Missions" link not showing
- **Fix**: Make sure you're logged in as a trainer
- Check: `console.log(user)` in browser console

### Can't create mission
- **Fix**: Make sure you're logged in as a company
- Check: You haven't reached the free plan limit

### 404 on API calls
- **Fix**: Make sure server is running on port 5000
- Check: `http://localhost:5000/api/health`

### Missions not loading
- **Fix**: Check browser console for errors
- Check: Server logs for API errors
- Verify: Database table exists

## 📚 Documentation

- **Full System Docs**: `MISSIONS_SYSTEM.md`
- **Integration Guide**: `MISSIONS_INTEGRATION_GUIDE.md`
- **Implementation Summary**: `MISSIONS_IMPLEMENTATION_SUMMARY.md`

## ✅ Checklist

- [x] Database table created
- [x] Server routes configured
- [x] Frontend pages created
- [x] Navbar link added
- [x] Access control implemented
- [x] Plan limits enforced
- [ ] MissionManagement added to company dashboard (5 min task)
- [ ] Test with real data
- [ ] Deploy to production

## 🎉 You're Done!

The Missions system is fully functional. Just add the MissionManagement component to your company dashboard (Step 5) and you're ready to go!

**Need help?** Check the other documentation files or review the code comments.
