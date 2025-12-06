# Collaboration Request Error Fix

## Problem
When a company tried to send a collaboration request to a trainer, they received:
```
Error: Failed to send collaboration request
Status: 500 (Internal Server Error)
```

## Root Cause
The collaboration routes were trying to query a column named `name` from the `companies` table, but the actual column name is `company_name`.

### Affected Queries:
1. **Send Request** - Getting company name for notification
2. **Update Status** - Getting company name for notification
3. **Get Received Requests** - Displaying company name to trainer

## Solution
Updated all SQL queries in `idhafa/server/src/routes/collaboration.js` to use the correct column name:

### Changes Made:

#### 1. Send Collaboration Request (Line ~85)
```javascript
// BEFORE (WRONG)
'SELECT name FROM companies WHERE id = $1'

// AFTER (CORRECT)
'SELECT company_name FROM companies WHERE id = $1'
```

#### 2. Update Request Status (Line ~248)
```javascript
// BEFORE (WRONG)
'SELECT user_id, name FROM companies WHERE id = $1'

// AFTER (CORRECT)
'SELECT user_id, company_name FROM companies WHERE id = $1'
```

#### 3. Get Received Requests (Line ~135)
```javascript
// BEFORE (WRONG)
c.name as company_name

// AFTER (CORRECT)
c.company_name
```

## Testing
After this fix:
1. ✅ Company can send collaboration request
2. ✅ Trainer receives notification
3. ✅ Company name displays correctly
4. ✅ Trainer can accept/reject request
5. ✅ Company receives response notification

## Files Modified
- `idhafa/server/src/routes/collaboration.js`

## No Database Changes Required
The database schema is correct. This was purely a code issue with incorrect column names in SQL queries.

## How to Verify Fix
1. Restart the server
2. Login as a company
3. Go to trainers list
4. Click "Demande de Collaboration" on any trainer
5. Fill out the form and click "Envoyer la Demande"
6. Should see success message: "Demande de collaboration envoyée avec succès"
7. Trainer should receive notification within 10 seconds

## Related Files
- `idhafa/server/src/routes/collaboration.js` - Fixed
- `idhafa/server/src/utils/notifications.js` - Working correctly
- `idhafa/client/src/components/SendCollaborationRequestModal.jsx` - Working correctly
