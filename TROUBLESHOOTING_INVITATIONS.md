# 🔧 FIXING: Trainer Not Receiving Invitations

## Problem Statement

When a company sends an invitation to a trainer, the trainer doesn't see it in their "Invitations & Interactions" section.

---

## ✅ Solution Steps

### Step 1: Run Diagnostic

```bash
cd server
node debug_invitation_flow.js
```

This will show you:

- How many invitations exist
- Whether they're going to the right trainers
- Any user_id mismatches

---

### Step 2: Test the Flow Manually

**As a Company:**

1. Log in to your company account
2. Go to `http://localhost:5173/formateurs`
3. Click on any trainer profile
4. Click "Envoyer une invitation"
5. Write a message (e.g., "Test invitation - please check if you receive this")
6. Click "Envoyer"

**Check Server Logs:**
You should see in your server terminal:

```
═══════════════════════════════════════════════════════
[Invite] 📨 NEW INVITATION REQUEST
═══════════════════════════════════════════════════════
[Invite] Trainer ID from URL: 123
[Invite] Sender User ID: 456
[Invite] Sender Role: company
...
[Invite] ✅ SUCCESS! Invitation created with ID: 789
```

**If you don't see these logs**, the invitation isn't being sent from the frontend.

---

### Step 3: Verify Invitation in Database

Run this SQL query:

```sql
SELECT
  i.id,
  i.created_at,
  sender.email as from_company,
  receiver.email as to_trainer,
  c.company_name,
  i.message,
  i.status
FROM invitations i
JOIN users sender ON i.sender_id = sender.id
JOIN users receiver ON i.receiver_id = receiver.id
LEFT JOIN companies c ON c.user_id = sender.id
ORDER BY i.created_at DESC
LIMIT 5;
```

This shows the most recent invitations.

---

### Step 4: Check as Trainer

**As the Trainer:**

1. Log in to the trainer account that should have received the invitation
2. Go to `http://localhost:5173/profile/trainer`
3. Click "Invitations & Interactions" tab
4. Look for the invitation

**Check Browser Console:**
Open Developer Tools (F12) and look for:

```
[Interactions] 📨 Fetching invitations...
[Interactions] ✅ Raw API Response
[Interactions] 📊 Received invitations count: X
```

**Check Server Logs:**
You should see:

```
█  FORCE DEBUG: FETCHING INVITATIONS
█  Logged-in User ID: 123
█  User Role: "trainer"
...
📊 QUERY RESULT: X row(s) returned from database
```

---

## 🔍 Common Issues & Fixes

### Issue 1: Invitation Goes to Wrong User ID

**Symptom:** Invitation created but trainer doesn't see it  
**Cause:** The `receiver_id` in the invitation doesn't match the trainer's `user_id`

**Fix:** The backend already handles this correctly:

```javascript
// Line 342 in trainers.js
const trainerResult = await pool.query(
  "SELECT user_id FROM trainers WHERE id = $1",
  [id]
);
const receiver_id = trainerResult.rows[0].user_id;
```

This converts `trainer.id` (from trainers table) to `user_id` (from users table).

---

### Issue 2: Duplicate User Accounts

**Symptom:** Trainer logs in but sees different data each time  
**Cause:** Same email has multiple user IDs

**Check:** Run the diagnostic script - it will detect duplicates

**Fix:** Merge or delete duplicate accounts in database

---

### Issue 3: Role Mismatch

**Symptom:** User is logged in but role doesn't match  
**Cause:** User's role in database doesn't match expected role

**Check:**

```sql
SELECT id, email, role FROM users WHERE email = 'trainer@example.com';
```

**Fix:** Update the role if needed:

```sql
UPDATE users SET role = 'trainer' WHERE email = 'trainer@example.com';
```

---

## 🧪 Create Test Invitation (Force Method)

If you want to manually create a test invitation:

```bash
cd server
node create_test_interactions_data.js
```

This will:

1. Find a company and a trainer
2. Create an invitation from company to trainer
3. Tell you which trainer account to log in with to see it

---

## ✅ Verification Checklist

- [ ] Company can send invitation (see success toast)
- [ ] Server logs show: `[Invite] ✅ SUCCESS! Invitation created`
- [ ] Invitation appears in database (run SQL query)
- [ ] Trainer can fetch invitations (server logs show query result)
- [ ] Trainer sees invitation in UI

---

## 🚀 Quick Test Command

```bash
# In server directory
node debug_invitation_flow.js && node create_test_interactions_data.js
```

---

## 📞 If Still Not Working

1. **Check server terminal** - Look for error messages
2. **Check browser console** - Look for API errors (404, 500, etc.)
3. **Check network tab** - See if API calls are being made
4. **Run diagnostic** - `node debug_invitation_flow.js`
5. **Check database** - Verify invitation was created

---

## 💡 Expected Behavior

1. Company sends invitation → Creates record in `invitations` table
2. `invitations.receiver_id` = trainer's `user_id` (NOT trainer table ID)
3. Trainer fetches invitations → Query by `receiver_id = req.user.id`
4. Trainer sees invitation with company name

**The flow is CORRECT in the code!** If it's not working, it's likely a data issue, not a code issue.
