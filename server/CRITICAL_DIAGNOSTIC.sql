-- =====================================================
-- CRITICAL DIAGNOSTIC: Find Root Cause of Missing Invitations
-- =====================================================

-- STEP 1: Check the trainer's user record and role
SELECT 
  u.id AS user_id,
  u.email,
  u.role,  -- THIS IS CRITICAL - might be wrong!
  u.first_name,
  u.last_name,
  t.id AS trainer_id
FROM users u
LEFT JOIN trainers t ON t.user_id = u.id
WHERE u.email = 'nourelhouda.abdellaoui2023@gmail.com';

-- Expected: role should be 'trainer' (lowercase)
-- If it's 'Trainer', 'TRAINER', 'formateur', or anything else, THAT'S THE BUG!

-- =====================================================

-- STEP 2: Check the company's user record
SELECT 
  u.id AS user_id,
  u.email,
  u.role,
  u.first_name,
  u.last_name,
  c.company_name
FROM users u
LEFT JOIN companies c ON c.user_id = u.id
WHERE u.email = 'nourabdellaoui2018@gmail.com';

-- Expected: role should be 'company' (lowercase)

-- =====================================================

-- STEP 3: Find ALL invitations in the system
SELECT 
  i.id,
  i.sender_id,
  i.receiver_id,
  i.status,
  i.message,
  i.created_at,
  sender.email AS sender_email,
  sender.role AS sender_role,
  receiver.email AS receiver_email,
  receiver.role AS receiver_role,
  c.company_name
FROM invitations i
JOIN users sender ON i.sender_id = sender.id
JOIN users receiver ON i.receiver_id = receiver.id
LEFT JOIN companies c ON c.user_id = sender.id
ORDER BY i.created_at DESC
LIMIT 20;

-- Check if ANY invitations exist at all

-- =====================================================

-- STEP 4: Find invitations SPECIFICALLY for our trainer
SELECT 
  i.id,
  i.sender_id,
  i.receiver_id,
  i.status,
  i.message,
  i.created_at,
  sender.email AS sender_email,
  receiver.email AS receiver_email,
  receiver.id AS receiver_user_id,
  receiver.role AS receiver_role,  -- THIS IS THE KEY!
  c.company_name
FROM invitations i
JOIN users sender ON i.sender_id = sender.id
JOIN users receiver ON i.receiver_id = receiver.id
LEFT JOIN companies c ON c.user_id = sender.id
WHERE receiver.email = 'nourelhouda.abdellaoui2023@gmail.com';

-- If this returns rows BUT frontend shows 0, then the role check is blocking it!

-- =====================================================

-- STEP 5: Check if receiver_id matches user_id correctly
SELECT 
  'Trainer User ID' AS info,
  u.id,
  u.role
FROM users u
WHERE u.email = 'nourelhouda.abdellaoui2023@gmail.com'

UNION ALL

SELECT 
  'Invitation Receiver ID' AS info,
  i.receiver_id AS id,
  receiver.role
FROM invitations i
JOIN users receiver ON i.receiver_id = receiver.id
JOIN users sender ON i.sender_id = sender.id
WHERE sender.email = 'nourabdellaoui2018@gmail.com'
  AND receiver.email = 'nourelhouda.abdellaoui2023@gmail.com';

-- These IDs should MATCH!

-- =====================================================
-- DIAGNOSIS GUIDE
-- =====================================================

/*
SCENARIO A: Step 1 shows role != 'trainer'
→ BUG: The role is wrong in the database!
→ FIX: UPDATE users SET role = 'trainer' WHERE email = 'nourelhouda.abdellaoui2023@gmail.com';

SCENARIO B: Step 4 returns 0 rows
→ BUG: Invitation was never created!
→ FIX: Check server logs when company sent invitation
→ Look for [Invite] ✅ SUCCESS! message

SCENARIO C: Step 4 returns rows but receiver_role != 'trainer'
→ BUG: Same as SCENARIO A - wrong role
→ FIX: Update the role field

SCENARIO D: Step 4 returns rows with correct role
→ BUG: Frontend/API issue (not database)
→ FIX: Check authentication, API path, frontend code

SCENARIO E: Step 5 shows different IDs
→ BUG: Invitation created with wrong receiver_id
→ FIX: Check trainers table mapping
*/

-- =====================================================
-- QUICK FIXES
-- =====================================================

-- Fix 1: Ensure role is correct (lowercase 'trainer')
-- UNCOMMENT TO RUN:
-- UPDATE users 
-- SET role = 'trainer' 
-- WHERE email = 'nourelhouda.abdellaoui2023@gmail.com' 
--   AND role != 'trainer';

-- Fix 2: Create a test invitation manually
-- UNCOMMENT TO RUN:
-- INSERT INTO invitations (sender_id, receiver_id, message, status, created_at)
-- VALUES (
--   (SELECT id FROM users WHERE email = 'nourabdellaoui2018@gmail.com'),
--   (SELECT id FROM users WHERE email = 'nourelhouda.abdellaoui2023@gmail.com'),
--   'Test invitation - manually created via SQL',
--   'pending',
--   NOW()
-- );

-- =====================================================
-- VERIFICATION QUERY
-- =====================================================

-- After fixes, run this to verify:
SELECT 
  'User Role Check' AS test,
  u.email,
  u.role,
  CASE 
    WHEN LOWER(u.role) = 'trainer' THEN '✅ PASS'
    ELSE '❌ FAIL - Role should be "trainer"'
  END AS result
FROM users u
WHERE u.email = 'nourelhouda.abdellaoui2023@gmail.com'

UNION ALL

SELECT 
  'Invitation Exists' AS test,
  sender.email || ' → ' || receiver.email AS email,
  i.status AS role,
  CASE 
    WHEN COUNT(*) > 0 THEN '✅ PASS'
    ELSE '❌ FAIL - No invitations found'
  END AS result
FROM invitations i
JOIN users sender ON i.sender_id = sender.id
JOIN users receiver ON i.receiver_id = receiver.id
WHERE sender.email = 'nourabdellaoui2018@gmail.com'
  AND receiver.email = 'nourelhouda.abdellaoui2023@gmail.com'
GROUP BY sender.email, receiver.email, i.status;
