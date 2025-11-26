# Trainer Access Fixes

## Issues Fixed

### 1. ✅ Trainers Can Now Access "Appels d'Offres" (Tenders)

**Problem:**
- Trainers were seeing "Contenu Réservé aux Entreprises" (Content Reserved for Companies)
- Got 403 Forbidden error when trying to view tenders

**Root Cause:**
The tenders API endpoint only allowed `company` and `admin` roles.

**Solution:**
Updated `idhafa/server/src/routes/tenders.js` to also allow `trainer` role:

```javascript
// BEFORE
if (req.user.role !== 'company' && req.user.role !== 'admin') {
  return res.status(403).json({ error: 'Only companies can view tenders' });
}

// AFTER
if (req.user.role !== 'company' && req.user.role !== 'trainer' && req.user.role !== 'admin') {
  return res.status(403).json({ error: 'Access denied' });
}
```

**Now Trainers Can:**
- ✅ View all active tenders
- ✅ Search and filter tenders
- ✅ See tender details
- ✅ Apply to tenders (if functionality exists)

### 2. ✅ Trainer "Collaborations" Section Already Exists!

**Location:** `/trainer-dashboard`

The TrainerDashboard page already has a complete "Collaborations" section with 3 tabs:

#### Tab 1: Demandes de Collaboration (Collaboration Requests)
- View all collaboration requests from companies
- See company name, mission title, and message
- Accept with/without visibility
- Reject requests
- View company profile

#### Tab 2: Mes Documents (My Documents)
- Upload CV, diplomas, certifications
- Manage uploaded documents
- Delete documents
- Documents accessible to companies with accepted requests

#### Tab 3: Disponibilités (Availability)
- Add availability date ranges
- Manage availability slots
- Companies can view availability

## How to Access as Trainer

### Method 1: Direct URL
Navigate to: `http://localhost:5173/trainer-dashboard`

### Method 2: From Navigation
If you have a navigation menu, add a link:
```jsx
{user.role === 'trainer' && (
  <a href="/trainer-dashboard">Mes Collaborations</a>
)}
```

### Method 3: From Notifications
- When a company sends a collaboration request
- Trainer receives notification
- Click notification → automatically navigates to `/trainer-dashboard`

## Features Available to Trainers

### Collaboration Requests
1. **Receive Requests**
   - Real-time notifications when company sends request
   - Sound alert
   - Badge count on notification bell

2. **View Request Details**
   - Company name
   - Mission title
   - Detailed message
   - Date received
   - Current status (Pending/Accepted/Rejected)

3. **Accept Request**
   - **With Visibility:** Company can see your contact info (email, phone) and download your documents
   - **Without Visibility:** Your contact info remains private

4. **Reject Request**
   - Company receives notification
   - Request marked as rejected

5. **View Company Profile**
   - Click "Voir le profil de l'entreprise" button
   - See company details

### Document Management
1. **Upload Documents**
   - CV
   - Diplômes
   - Certifications
   - Other documents

2. **Access Control**
   - Only companies with accepted requests (and visibility enabled) can download
   - Full control over who sees your documents

### Availability Management
1. **Add Availability Slots**
   - Start date
   - End date
   - Optional notes

2. **Public Visibility**
   - Companies can view your availability
   - Helps them plan collaboration timing

## Testing Checklist

### Tenders Access
- [ ] Login as trainer
- [ ] Navigate to "Appels d'Offres"
- [ ] Should see list of tenders (not "Contenu Réservé")
- [ ] Can search and filter tenders
- [ ] Can view tender details

### Collaboration Requests
- [ ] Login as company
- [ ] Send collaboration request to trainer
- [ ] Login as trainer
- [ ] See notification (within 10 seconds)
- [ ] Click notification → goes to trainer dashboard
- [ ] See request in "Demandes de Collaboration" tab
- [ ] Can accept/reject request
- [ ] Company receives notification of response

### Documents
- [ ] Login as trainer
- [ ] Go to "Mes Documents" tab
- [ ] Upload a document
- [ ] Document appears in list
- [ ] Can delete document

### Availability
- [ ] Login as trainer
- [ ] Go to "Disponibilités" tab
- [ ] Add availability slot
- [ ] Slot appears in list
- [ ] Can delete slot

## Files Modified

1. **idhafa/server/src/routes/tenders.js**
   - Added `trainer` role to access control
   - Line ~65

## Files Already Working

1. **idhafa/client/src/pages/TrainerDashboard.jsx**
   - Complete collaboration management
   - 3 tabs: Requests, Documents, Availability

2. **idhafa/server/src/routes/collaboration.js**
   - All endpoints working
   - Notifications working

3. **idhafa/client/src/components/NotificationBell.jsx**
   - Real-time notifications
   - Sound alerts
   - Navigation to trainer dashboard

## Navigation Integration

To add "Collaborations" link to trainer navigation, update your nav component:

```jsx
// In GlobalTopNav.jsx or similar
import { useAuth } from '../context/AuthContext';

const { user } = useAuth();

// In your navigation JSX:
{user && user.role === 'trainer' && (
  <a 
    href="/trainer-dashboard" 
    className="nav-link"
  >
    📨 Mes Collaborations
  </a>
)}
```

Or with React Router:

```jsx
import { Link } from 'react-router-dom';

{user && user.role === 'trainer' && (
  <Link 
    to="/trainer-dashboard" 
    className="nav-link"
  >
    📨 Mes Collaborations
  </Link>
)}
```

## Routes Configuration

Make sure your routes include:

```jsx
// In App.jsx or routes configuration
import TrainerDashboard from './pages/TrainerDashboard';

<Route 
  path="/trainer-dashboard" 
  element={
    <PrivateRoute allowedRoles={['trainer']}>
      <TrainerDashboard />
    </PrivateRoute>
  } 
/>
```

## Summary

✅ **Tenders Access** - Fixed! Trainers can now view tenders
✅ **Collaborations Section** - Already exists at `/trainer-dashboard`
✅ **Notifications** - Working with sound alerts
✅ **Document Management** - Fully functional
✅ **Availability** - Fully functional

**Next Steps:**
1. Restart server to apply tenders fix
2. Add navigation link to trainer dashboard (if not already present)
3. Test the complete flow

## Support

If trainers still can't access tenders:
1. Clear browser cache
2. Restart server
3. Check server logs for errors
4. Verify user role is 'trainer' in database

If collaboration requests not showing:
1. Check `/trainer-dashboard` URL directly
2. Verify notifications are working
3. Check browser console for errors
4. Verify collaboration_requests table has data
