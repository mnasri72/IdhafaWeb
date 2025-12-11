# 🔧 FIX: Invitations & Interactions Not Showing Data

## Problem Diagnosis

Based on your screenshot showing "Aucune invitation reçue" with 0 invitations, the issue is that **there is no data in the database yet**. The code is working correctly - it's just fetching from an empty database.

---

## ✅ Solution: Two Options

### **Option 1: Create Test Data (Quick Fix)**

Run this command to create test invitations and profile views:

```bash
cd server
node diagnose_and_fix_interactions.js
```

This script will:

1. Check if you have trainers and companies in the database
2. Create test invitations from companies to trainers
3. Create test profile views
4. Tell you which trainer account to log in with

**After running:**

- Note the trainer email shown
- Log in with that email
- Go to `/profile/trainer` → "Invitations & Interactions"
- You should see test data!

---

### **Option 2: Create Real Data (Production Flow)**

#### **Step 1: Create Invitation from Company→Trainer**

1. **Log in as a company account**

   - Go to `http://localhost:5173/login`
   - Use a company email/password

2. **Find a trainer to invite**

   - Go to `http://localhost:5173/formateurs`
   - Browse the list of trainers
   - Click on a trainer card

3. **Send invitation**
   - In the trainer profile modal, click **"Envoyer une invitation"**
   - Write a message (e.g., "Nous aimerions collaborer avec vous...")
   - Click **"Envoyer"**
   - You should see: ✅ "Invitation envoyée avec succès"

#### **Step 2: View as Trainer**

1. **Log out from company account**
2. **Log in as the trainer** you invited
3. **Go to profile**
   - Navigate to `http://localhost:5173/profile/trainer`
   - Click **"Invitations & Interactions"** tab
4. **You should see:**
   - The company's invitation in "Invitations reçues"
   - Company name, message, and date
   - Accept/Reject buttons

#### **Step 3: Profile Views**

Profile views are automatically created when:

- A company opens a trainer's profile modal
- The frontend calls the view tracking endpoint

**To create profile views:**

1. Log in as different companies
2. Browse to `/formateurs`
3. Click on trainer profiles to view them
4. Each view is tracked in the database

---

## 🔍 Verify Data is Being Fetched

### **Check Server Logs:**

When the trainer opens "Invitations & Interactions", you should see in server terminal:

```
█  FORCE DEBUG: FETCHING INVITATIONS
█  Logged-in User ID: 123
█  User Role: "trainer"
...
📊 QUERY RESULT: X row(s) returned from database
```

### **Check Browser Console:**

You should see:

```
[Interactions] 📨 Fetching invitations...
[Interactions] ✅ Raw API Response - Received: {...}
[Interactions] 📊 Received invitations count: X
[Interactions] 🏢 Companies: ["Company Name 1", "Company Name 2"]
```

---

## 🐛 If Still No Data After Running Script

### **Check 1: Verify Database Connection**

Make sure PostgreSQL is running and credentials are correct:

```javascript
// In diagnose_and_fix_interactions.js
const pool = new Pool({
  user: "postgres", // ← Check this
  host: "localhost",
  database: "idhafa_db", // ← Check this
  password: "admin", // ← Check this
  port: 5432,
});
```

### **Check 2: Verify User Logged In**

- Open browser DevTools → Network tab
- Check that API calls to `/trainers/invitations/received` return 200 OK
- Check the response contains `invitations: [...]`

### **Check 3: Clear Browser Cache**

Sometimes old data is cached:

1. Press Ctrl+Shift+R (hard refresh)
2. Or clear browser cache
3. Refresh the page

---

## 📊 Expected Data Flow

```
DATABASE
└── invitations table
    ├── sender_id (company user_id)
    ├── receiver_id (trainer user_id)  ← Must match logged-in trainer!
    ├── message
    └── status (pending/accepted/rejected)
         │
         ├→ JOIN with users table → get sender's name/email
         └→ LEFT JOIN with companies → get company_name
              │
              ▼
         Backend: GET /trainers/invitations/received
              │
              ▼
         Returns: { invitations: [...] }
              │
              ▼
         Frontend: Displays invitations
```

---

## 🎯 Quick Test Commands

### **1. Check if invitations exist:**

```bash
cd server
node diagnose_and_fix_interactions.js
```

### **2. Check database directly (using psql):**

```sql
-- Connect to database
psql -U postgres -d idhafa_db

-- Check invitations
SELECT
  i.id,
  sender.email as from_email,
  receiver.email as to_email,
  c.company_name,
  i.status
FROM invitations i
JOIN users sender ON i.sender_id = sender.id
JOIN users receiver ON i.receiver_id = receiver.id
LEFT JOIN companies c ON c.user_id = sender.id;

-- Check profile views
SELECT
  pv.id,
  viewer.email as viewer,
  viewed.email as viewed_trainer,
  c.company_name,
  pv.created_at
FROM profile_views pv
LEFT JOIN users viewer ON pv.viewer_id = viewer.id
LEFT JOIN users viewed ON pv.viewed_id = viewed.id
LEFT JOIN companies c ON c.user_id = viewer.id
ORDER BY pv.created_at DESC
LIMIT 10;
```

---

## ✅ Checklist

Before the data will show, you need:

- [ ] At least 1 trainer account exists
- [ ] At least 1 company account exists
- [ ] Company has sent invitation to trainer (or test data created)
- [ ] Trainer is logged in with correct account
- [ ] API endpoint `/trainers/invitations/received` returns data
- [ ] Frontend successfully calls the API
- [ ] No JavaScript errors in browser console

---

## 🚀 Quick Start (TL;DR)

```bash
# 1. Create test data
cd server
node diagnose_and_fix_interactions.js

# 2. The script will output which trainer email to use

# 3. Log in as that trainer
# Go to http://localhost:5173/login

# 4. Navigate to profile
# Go to http://localhost:5173/profile/trainer

# 5. Click "Invitations & Interactions" tab

# 6. You should see data! ✅
```

---

## 📞 If Nothing Works

If after running the diagnostic script you still see no data:

1. **Check server terminal** - Look for errors
2. **Check browser console** - Look for API errors
3. **Check network tab** - See if API calls are 200 OK or failing
4. **Share the output** of `node diagnose_and_fix_interactions.js`

The script will tell you exactly what's in your database and what's missing!
