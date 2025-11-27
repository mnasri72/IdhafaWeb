# Missions System Documentation

## Overview
The Missions system allows companies to publish mission opportunities that trainers can view and apply to. Access is controlled based on user roles and subscription plans.

## Features

### For Companies (Entreprise)
- **Free Plan**: Can publish 1 active mission
- **Premium Plan**: Can publish unlimited missions
- Mission management dashboard accessible from company profile
- Create, view, edit, and delete missions

### For Trainers (Formateur)
- **Free Plan**: Can view full details of first 5 missions, remaining missions are blurred
- **Premium Plan**: Can view all missions without restrictions
- Access missions via the "Missions" link in navbar (only visible to trainers)
- View mission details in a modal dialog
- Apply to missions (stub functionality for now)

### For Guests (Not Logged In)
- Cannot access the Missions page
- Redirected to login/signup if they try to access /missions

## Database Schema

### missions table
```sql
CREATE TABLE missions (
    id SERIAL PRIMARY KEY,
    company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    title VARCHAR(500) NOT NULL,
    description TEXT NOT NULL,
    location VARCHAR(255),
    tags TEXT[],
    requirements TEXT,
    compensation VARCHAR(255),
    is_remote BOOLEAN DEFAULT FALSE,
    status VARCHAR(50) DEFAULT 'active' CHECK (status IN ('active', 'closed', 'draft')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## API Endpoints

### GET /api/missions
- **Auth**: Required (Trainer only)
- **Description**: Get all active missions with pagination
- **Query Params**: 
  - `page` (default: 1)
  - `limit` (default: 20)
- **Response**: 
  - `missions`: Array of mission objects (blurred for free trainers beyond 5)
  - `pagination`: Pagination info
  - `userPlan`: 'free' or 'premium'

### GET /api/missions/:id
- **Auth**: Required (Trainer only)
- **Description**: Get single mission details
- **Response**: Full mission details (403 if beyond limit for free users)

### POST /api/missions
- **Auth**: Required (Company only)
- **Description**: Create a new mission
- **Body**: Mission data (title, description, location, tags, requirements, compensation, is_remote)
- **Validation**: Checks company's plan and existing mission count
- **Response**: Created mission or 403 if limit reached

### PUT /api/missions/:id
- **Auth**: Required (Company only)
- **Description**: Update a mission
- **Body**: Updated mission data
- **Response**: Updated mission

### DELETE /api/missions/:id
- **Auth**: Required (Company only)
- **Description**: Delete a mission
- **Response**: Success message

### GET /api/missions/company/my-missions
- **Auth**: Required (Company only)
- **Description**: Get all missions created by the company
- **Response**: 
  - `missions`: Array of company's missions
  - `userPlan`: 'free' or 'premium'
  - `canCreateMore`: Boolean
  - `activeMissionsCount`: Number
  - `limit`: 1 or 'unlimited'

## Frontend Components

### Pages
- **Missions.jsx** (`/missions`): Main missions listing page for trainers
  - Shows all missions in a card grid
  - Applies blur effect for free trainers beyond 5 missions
  - Opens modal for mission details
  - Shows upgrade prompts for premium features

### Components
- **MissionManagement.jsx**: Mission management component for companies
  - Can be integrated into CompanyProfile or Dashboard
  - Create, view, and delete missions
  - Shows plan limits and upgrade prompts

### Routes
- `/missions` - Trainers only, shows all available missions

## Access Control Rules

### Navbar Link Visibility
- **Guests**: No "Missions" link
- **Students**: No "Missions" link
- **Companies**: No "Missions" link (they manage missions from their dashboard)
- **Trainers**: "Missions" link visible
- **Admins**: No "Missions" link (can be added if needed)

### Page Access
- **Guests**: Redirected to login if accessing /missions
- **Trainers**: Full access with plan-based restrictions
- **Companies**: Cannot access /missions (403)
- **Students**: Cannot access /missions (403)

### Mission Creation Limits
- **Free Company**: Maximum 1 active mission
- **Premium Company**: Unlimited missions
- Server-side validation prevents bypassing limits

### Mission Viewing Limits
- **Free Trainer**: First 5 missions fully visible, rest blurred
- **Premium Trainer**: All missions fully visible
- Blur logic applied both in list view and detail modal

## Subscription Status
The system checks `users.subscription_status` field:
- `'free'` - Free plan
- `'premium'` or `'active'` - Premium plan

## Integration Points

### Company Dashboard
Add the MissionManagement component to the company profile:

```jsx
import MissionManagement from '../components/MissionManagement';

// In CompanyProfile.jsx, add a new tab:
<div className={activeTab === 'missions' ? 'block' : 'hidden'}>
  <MissionManagement />
</div>
```

### Upgrade Flow
When users hit limits, they're prompted to upgrade:
- Trainers: Directed to `/abonnement` page
- Companies: Directed to `/abonnement` page

## Testing

### Test Scenarios

1. **Company - Free Plan**
   - Create 1 mission ✓
   - Try to create 2nd mission → Should show upgrade prompt

2. **Company - Premium Plan**
   - Create multiple missions ✓
   - No limits

3. **Trainer - Free Plan**
   - View first 5 missions fully ✓
   - Missions 6+ are blurred ✓
   - Click blurred mission → Upgrade prompt

4. **Trainer - Premium Plan**
   - View all missions fully ✓
   - No blur effect

5. **Guest**
   - Try to access /missions → Redirect to login

## Future Enhancements
- Application system (trainers can apply to missions)
- Messaging between companies and trainers
- Mission status tracking (pending, in-progress, completed)
- Mission analytics for companies
- Email notifications for new missions
- Search and filter functionality
- Mission categories/tags filtering
