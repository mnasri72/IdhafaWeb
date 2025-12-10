-- =====================================================
-- INVITATION DIAGNOSTIC SQL QUERIES
-- Run these in your PostgreSQL client
-- =====================================================

-- 1. Find the company user
SELECT 
  u.id AS user_id,
  u.email,
  u.role,
  c.company_name,
  c.communications_restantes_formateur
FROM users u
LEFT JOIN companies c ON c.user_id = u.id
WHERE u.email = 'nourabdellaoui2018@gmail.com';

-- Expected: Should return 1 row with role='company'
-- Note the user_id for next query

-- 2. Find the trainer user
SELECT 
  u.id AS user_id,
  u.email,
  u.role,
  u.first_name,
  u.last_name,
  t.id AS trainer_id
FROM users u
LEFT JOIN trainers t ON t.user_id = u.id
WHERE u.email = 'nourelhouda.abdellaoui2023@gmail.com';

-- Expected: Should return 1 row with role='trainer'
-- Note BOTH user_id AND trainer_id

-- 3. Check ALL invitations (to debug)
SELECT 
  i.id AS invitation_id,
  i.sender_id,
  i.receiver_id,
  i.status,
  i.message,
  i.created_at,
  sender.email AS sender_email,
  sender_company.company_name,
  receiver.email AS receiver_email,
  receiver.first_name AS receiver_first_name,
  receiver.last_name AS receiver_last_name
FROM invitations i
JOIN users sender ON i.sender_id = sender.id
JOIN users receiver ON i.receiver_id = receiver.id
LEFT JOIN companies sender_company ON sender_company.user_id = sender.id
ORDER BY i.created_at DESC
LIMIT 20;

-- Expected: Should show recent invitations with sender/receiver details

-- 4. Check SPECIFIC invitation between these two users
-- Replace XXX with actual user_id from queries 1 & 2
SELECT * FROM invitations
WHERE sender_id = (SELECT id FROM users WHERE email = 'nourabdellaoui2018@gmail.com')
  AND receiver_id = (SELECT id FROM users WHERE email = 'nourelhouda.abdellaoui2023@gmail.com');

-- Expected: Should return 1 or more rows if invitation exists

-- 5. If invitation exists but doesn't show up, check the JOIN
SELECT 
  i.*,
  u.first_name,
  u.last_name,
  u.email,
  c.company_name
FROM invitations i
JOIN users u ON i.sender_id = u.id
LEFT JOIN companies c ON c.user_id = u.id
WHERE i.receiver_id = (SELECT id FROM users WHERE email = 'nourelhouda.abdellaoui2023@gmail.com')
ORDER BY i.created_at DESC;

-- This is the EXACT query the backend uses
-- If this returns data but frontend doesn't show it, there's a frontend issue

-- =====================================================
-- DIAGNOSTIC RESULTS INTERPRETATION
-- =====================================================

-- SCENARIO 1: Query #4 returns NO rows
-- → Invitation was NEVER created in database
-- → Check server logs when company sent invitation
-- → Look for errors in invitation creation

-- SCENARIO 2: Query #4 returns rows BUT Query #5 returns NO rows
-- → Database JOIN issue (unlikely)
-- → Check if users table has the sender

-- SCENARIO 3: Query #5 returns rows
-- → Invitation EXISTS in database
-- → Problem is in frontend fetching/displaying
-- → Check server logs when trainer loads invitations page
-- → Check browser console for API response

-- SCENARIO 4: Query #2 returns DIFFERENT user_id than expected
-- → User ID mismatch
-- → Invitation might exist for different user_id
-- → Verify correct trainer account is logged in

-- =====================================================
-- QUICK FIXES
-- =====================================================

-- Fix 1: Reset communication counter (if limit reached)
UPDATE companies 
SET communications_restantes_formateur = 10
WHERE user_id = (SELECT id FROM users WHERE email = 'nourabdellaoui2018@gmail.com');

-- Fix 2: Manually create invitation (for testing)
INSERT INTO invitations (sender_id, receiver_id, message, status, created_at)
VALUES (
  (SELECT id FROM users WHERE email = 'nourabdellaoui2018@gmail.com'),
  (SELECT id FROM users WHERE email = 'nourelhouda.abdellaoui2023@gmail.com'),
  'Test invitation - created manually via SQL',
  'pending',
  NOW()
);

-- Fix 3: Check if trainer user exists
SELECT COUNT(*) FROM users WHERE email = 'nourelhouda.abdellaoui2023@gmail.com';
-- Should return 1

-- Fix 4: Check if trainer profile exists
SELECT t.* FROM trainers t
JOIN users u ON t.user_id = u.id
WHERE u.email = 'nourelhouda.abdellaoui2023@gmail.com';
-- Should return 1 row

-- =====================================================
-- VERIFICATION AFTER FIX
-- =====================================================

-- After any fixes, verify invitation is retrievable
SELECT 
  i.id,
  i.status,
  i.message,
  i.created_at,
  sender_company.company_name AS from_company,
  receiver.first_name || ' ' || receiver.last_name AS to_trainer
FROM invitations i
JOIN users sender ON i.sender_id = sender.id
JOIN users receiver ON i.receiver_id = receiver.id
LEFT JOIN companies sender_company ON sender_company.user_id = sender.id
WHERE sender.email = 'nourabdellaoui2018@gmail.com'
  AND receiver.email = 'nourelhouda.abdellaoui2023@gmail.com';

-- Expected: Should return at least 1 invitation
