# Missions System - Integration Guide

## Quick Start

The Missions system has been fully implemented. Here's how to integrate it into your company dashboard.

## For Company Profile Integration

### Option 1: Add as a Tab in CompanyProfile

1. Open `client/src/pages/CompanyProfile.jsx`

2. Import the MissionManagement component:
```jsx
import MissionManagement from '../components/MissionManagement';
```

3. Add a new tab button in the tabs section:
```jsx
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
```

4. Add the tab content:
```jsx
{activeTab === 'missions' && (
  <div className="bg-white rounded-2xl shadow-lg p-8">
    <MissionManagement />
  </div>
)}
```

### Option 2: Create a Separate Missions Page for Companies

1. Create `client/src/pages/CompanyMissions.jsx`:
```jsx
import MissionManagement from '../components/MissionManagement';

const CompanyMissions = () => {
  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="container mx-auto px-8 sm:px-12 lg:px-16">
        <MissionManagement />
      </div>
    </div>
  );
};

export default CompanyMissions;
```

2. Add route in `client/src/App.jsx`:
```jsx
import CompanyMissions from './pages/CompanyMissions';

// In routes array:
{
  path: 'company/missions',
  element: (
    <PrivateRoute roles={['company']}>
      <CompanyMissions />
    </PrivateRoute>
  ),
},
```

3. Add link in company navigation (Layout.jsx or CompanyProfile.jsx):
```jsx
<Link to="/company/missions" className="...">
  📋 Mes Missions
</Link>
```

## Testing the System

### 1. Start the Backend
```bash
cd server
npm start
```

### 2. Start the Frontend
```bash
cd client
npm run dev
```

### 3. Test as Company (Free Plan)

1. Login as a company with free plan
2. Navigate to missions management
3. Create 1 mission ✓
4. Try to create a 2nd mission → Should see limit message
5. Verify mission appears in the list

### 4. Test as Trainer (Free Plan)

1. Login as a trainer with free plan
2. Click "Missions" in navbar
3. Should see missions list
4. First 5 missions should be fully visible
5. Missions beyond 5 should be blurred with lock icon
6. Click a blurred mission → Should see upgrade prompt

### 5. Test as Trainer (Premium Plan)

1. Login as a trainer with premium plan
2. Click "Missions" in navbar
3. All missions should be fully visible
4. No blur effect
5. Can view all mission details

### 6. Test as Guest

1. Logout
2. Try to access `/missions` directly
3. Should be redirected to login page

## Updating User Plans for Testing

### Set User to Premium
```sql
UPDATE users SET subscription_status = 'premium' WHERE email = 'your-email@example.com';
```

### Set User to Free
```sql
UPDATE users SET subscription_status = 'free' WHERE email = 'your-email@example.com';
```

## API Testing with Postman/Thunder Client

### 1. Get Auth Token
```
POST http://localhost:5000/api/auth/login
Body: {
  "email": "company@example.com",
  "password": "password123"
}
```

### 2. Create Mission (Company)
```
POST http://localhost:5000/api/missions
Headers: Authorization: Bearer YOUR_TOKEN
Body: {
  "title": "Formateur React.js recherché",
  "description": "Nous recherchons un formateur expert en React.js...",
  "location": "Tunis, Tunisie",
  "tags": ["React", "JavaScript", "Formation"],
  "requirements": "5+ ans d'expérience en React",
  "compensation": "150 DT/heure",
  "is_remote": true
}
```

### 3. Get All Missions (Trainer)
```
GET http://localhost:5000/api/missions
Headers: Authorization: Bearer YOUR_TOKEN
```

### 4. Get Mission Details (Trainer)
```
GET http://localhost:5000/api/missions/1
Headers: Authorization: Bearer YOUR_TOKEN
```

### 5. Get Company's Missions
```
GET http://localhost:5000/api/missions/company/my-missions
Headers: Authorization: Bearer YOUR_TOKEN
```

### 6. Delete Mission (Company)
```
DELETE http://localhost:5000/api/missions/1
Headers: Authorization: Bearer YOUR_TOKEN
```

## Troubleshooting

### Issue: "Missions" link not showing in navbar
- **Solution**: Make sure you're logged in as a trainer
- Check `user.role === 'trainer'` in browser console

### Issue: Can't create missions
- **Solution**: Make sure you're logged in as a company
- Check if you've reached the free plan limit (1 mission)

### Issue: All missions are blurred for trainer
- **Solution**: Check trainer's subscription_status in database
- Should be 'premium' or 'active' for full access

### Issue: 404 on /api/missions
- **Solution**: Make sure server is running
- Check that missions route is imported in server.js
- Verify database table exists: `\dt missions` in psql

### Issue: Database table doesn't exist
- **Solution**: Run the migration:
```bash
cd server
psql -U postgres -d idhafa_nour -f migrations/create_missions_table.sql
```

## Next Steps

1. **Integrate into Company Dashboard**: Choose Option 1 or 2 above
2. **Test all scenarios**: Follow the testing guide
3. **Customize styling**: Adjust colors, spacing to match your design
4. **Add notifications**: Notify trainers when new missions are posted
5. **Implement applications**: Allow trainers to apply to missions
6. **Add messaging**: Enable communication between companies and trainers

## Support

For issues or questions:
1. Check the MISSIONS_SYSTEM.md documentation
2. Review the code comments in the components
3. Check browser console for errors
4. Check server logs for API errors
