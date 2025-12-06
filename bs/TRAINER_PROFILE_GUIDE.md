# Trainer Profile Information - Implementation Guide

## Overview

This document provides a comprehensive implementation of the Trainer Profile Information section with privacy toggles, form fields, API integration, and database support.

---

## Components Created

### 1. **TrainerProfileInfo.jsx** (Client)
**Location:** `client/src/components/TrainerProfileInfo.jsx`

Modular component for displaying and editing trainer profile information with built-in privacy settings.

**Features:**
- Professional personal information form
- Privacy settings toggle modal
- Public/private field indicators
- Bio text area with character count (max 1000)
- Years of experience input
- Domain specialization field
- Certifications management (comma-separated)
- Hourly rate input
- Availability status selector
- Loading states and error handling

**Props:**
```javascript
{
  user: {              // Current user object from AuthContext
    phone: string,
    email: string,
    hourlyRate: number,
    availability: string
  },
  editMode: boolean,   // Controls edit/view mode
  onSave: function,    // Callback to save changes
  loading: boolean     // Loading state from parent
}
```

**State Management:**
```javascript
const [formData] = useState({
  phone: '',
  hourlyRate: '',
  availability: 'available',
  bio: '',
  yearsExperience: '',
  domainFocus: '',
  certifications: ''
});

const [privacySettings] = useState({
  showPhone: true,
  showEmail: true,
  showPhoto: true,
  showRating: true,
  showAvailability: true
});
```

---

### 2. **ProfilePrivacySettings.jsx** (Client)
**Location:** `client/src/components/ProfilePrivacySettings.jsx`

Modal component for managing comprehensive privacy settings.

**Features:**
- 4 privacy setting groups:
  - Contact Information (phone, email)
  - Public Profile (photo, search visibility, profile views)
  - Professional Info (availability, rate, rating)
  - Communication & Feedback (messages, reviews)
- Visual toggle switches with status indicators
- Persistent modal with header and footer
- Smooth animations and transitions
- Localized French labels
- Loading states during save

**Props:**
```javascript
{
  isOpen: boolean,     // Modal visibility
  onClose: function    // Callback to close modal
}
```

---

## Backend Routes

### Privacy Settings Endpoints

#### **GET** `/api/trainers/settings/privacy`
Fetch trainer's privacy settings.

**Response:**
```json
{
  "privacy": {
    "showPhone": true,
    "showEmail": true,
    "showPhoto": true,
    "showRating": true,
    "showAvailability": true,
    "showHourlyRate": true,
    "allowDirectMessages": true,
    "allowProfileViews": true,
    "showProfileInSearch": true,
    "showReviews": true
  }
}
```

#### **PUT** `/api/trainers/settings/privacy`
Update trainer's privacy settings.

**Request Body:**
```json
{
  "showPhone": true,
  "showEmail": true,
  "showPhoto": true,
  "showRating": true,
  "showAvailability": true,
  "showHourlyRate": true,
  "allowDirectMessages": true,
  "allowProfileViews": true,
  "showProfileInSearch": true,
  "showReviews": true
}
```

**Response:**
```json
{
  "success": true,
  "privacy": { /* updated settings */ }
}
```

---

### Profile Information Endpoints

#### **PUT** `/api/trainers/profile`
Update trainer profile (hourly rate, availability, specialties, extended info).

**Request Body:**
```json
{
  "phone": "+216 XX XXX XXX",
  "hourlyRate": 50.00,
  "availability": "available",
  "specialties": ["React", "Python", "Node.js"],
  "yearsExperience": 5,
  "domainFocus": "Web Development",
  "certifications": "AWS, CKAD, PMP",
  "bio": "Expert trainer with 5+ years of experience..."
}
```

**Response:**
```json
{
  "success": true,
  "trainer": {
    "id": 1,
    "user_id": 123,
    "hourly_rate": 50.00,
    "availability_status": "available",
    "specialties": ["React", "Python"],
    "years_experience": 5,
    "domain_focus": "Web Development",
    "certifications": "AWS, CKAD, PMP",
    "bio": "Expert trainer...",
    "created_at": "2025-11-01T10:00:00Z",
    "updated_at": "2025-11-25T15:30:00Z"
  },
  "message": "Profile updated successfully"
}
```

#### **PUT** `/api/trainers/profile/info`
Update extended profile information only.

**Request Body:**
```json
{
  "bio": "Professional biography...",
  "yearsExperience": 5,
  "domainFocus": "Web Development",
  "certifications": "AWS, CKAD"
}
```

#### **PUT** `/api/trainers/profile/photo`
Update trainer's profile photo.

**Request Body:**
```json
{
  "photo": "data:image/jpeg;base64,/9j/4AAQSkZJRg..."
}
```

**Constraints:**
- Maximum 5MB base64 encoded
- Supported formats: JPEG, PNG, WebP

#### **GET** `/api/trainers/profile`
Fetch complete trainer profile.

**Response:**
```json
{
  "trainer": {
    "id": 1,
    "user_id": 123,
    "photo_url": "...",
    "hourly_rate": 50.00,
    "availability_status": "available",
    "specialties": ["React", "Python"],
    "years_experience": 5,
    "domain_focus": "Web Development",
    "certifications": "AWS, CKAD",
    "bio": "Professional biography...",
    "rating": 4.8,
    "total_reviews": 25,
    "created_at": "2025-11-01T10:00:00Z",
    "updated_at": "2025-11-25T15:30:00Z"
  }
}
```

---

## Database Schema

### `trainer_privacy_settings` Table

```sql
CREATE TABLE trainer_privacy_settings (
  id SERIAL PRIMARY KEY,
  trainer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  
  -- Contact Information
  show_phone BOOLEAN DEFAULT TRUE,
  show_email BOOLEAN DEFAULT TRUE,
  
  -- Profile Visibility
  show_photo BOOLEAN DEFAULT TRUE,
  show_profile_in_search BOOLEAN DEFAULT TRUE,
  allow_profile_views BOOLEAN DEFAULT TRUE,
  
  -- Professional Information
  show_availability BOOLEAN DEFAULT TRUE,
  show_hourly_rate BOOLEAN DEFAULT TRUE,
  show_rating BOOLEAN DEFAULT TRUE,
  
  -- Communication
  allow_direct_messages BOOLEAN DEFAULT TRUE,
  show_reviews BOOLEAN DEFAULT TRUE,
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(trainer_id)
);
```

### `trainers` Table Additions

New fields added to existing `trainers` table:

```sql
ALTER TABLE trainers ADD COLUMN (
  years_experience INTEGER DEFAULT NULL,
  domain_focus VARCHAR(255) DEFAULT NULL,
  certifications TEXT DEFAULT NULL,
  bio TEXT DEFAULT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Field Descriptions:**
| Field | Type | Description | Max Length |
|-------|------|-------------|-----------|
| `years_experience` | INTEGER | Years of professional experience | N/A |
| `domain_focus` | VARCHAR(255) | Primary specialization area | 255 chars |
| `certifications` | TEXT | Comma-separated certifications | No limit |
| `bio` | TEXT | Professional biography | No limit |
| `updated_at` | TIMESTAMP | Last update timestamp | N/A |

---

## Service Layer (Frontend)

### Updated `trainerService.js`

```javascript
// Privacy Settings
export const getPrivacySettings = () => 
  api.get('/trainers/settings/privacy').then(r => r.data);

export const updatePrivacySettings = (payload) => 
  api.put('/trainers/settings/privacy', payload).then(r => r.data);

// Profile Information
export const getTrainerProfile = () => 
  api.get('/trainers/profile').then(r => r.data);

export const updateTrainerProfile = (payload) => 
  api.put('/trainers/profile', payload).then(r => r.data);

export const updateProfileInfo = (payload) => 
  api.put('/trainers/profile/info', payload).then(r => r.data);

// Profile Photo
export const updateTrainerPhoto = (photo) => 
  api.put('/trainers/profile/photo', { photo }).then(r => r.data);
```

---

## Integration with TrainerProfile Page

### Updated `TrainerProfile.jsx`

Replace the personal info tab with the new component:

```jsx
import TrainerProfileInfo from '../components/TrainerProfileInfo';
import ProfilePrivacySettings from '../components/ProfilePrivacySettings';

const TrainerProfile = () => {
  const [privacyModalOpen, setPrivacyModalOpen] = useState(false);
  
  // ... existing code ...
  
  const handleSavePersonalInfo = async (formData) => {
    setLoading(true);
    try {
      await api.put('/trainers/profile', {
        phone: formData.phone,
        hourlyRate: formData.hourlyRate,
        availability: formData.availability,
        yearsExperience: formData.yearsExperience,
        domainFocus: formData.domainFocus,
        certifications: formData.certifications,
        bio: formData.bio
      });
      toast.show('Profil mis à jour avec succès', 'success');
      setEditMode(false);
    } catch (error) {
      toast.show('Erreur lors de la mise à jour', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section>
      {activeTab === 'personal' && (
        <TrainerProfileInfo
          user={user}
          editMode={editMode}
          onSave={handleSavePersonalInfo}
          loading={loading}
        />
      )}
      
      <ProfilePrivacySettings
        isOpen={privacyModalOpen}
        onClose={() => setPrivacyModalOpen(false)}
      />
    </section>
  );
};
```

---

## Migration Steps

### 1. Database Setup

Run the migration file to add new tables and columns:

```bash
# Method 1: Using psql
psql -U postgres -d idhafa_nour -f server/migrations/2025_11_add_trainer_privacy_settings.sql

# Method 2: In Node.js
const fs = require('fs');
const migrationSQL = fs.readFileSync('server/migrations/2025_11_add_trainer_privacy_settings.sql', 'utf8');
await pool.query(migrationSQL);
```

### 2. Update Backend Routes

Replace the entire `trainers_profile.js` file with the updated version.

### 3. Update Service Layer

Update `client/src/services/trainerService.js` with new endpoints.

### 4. Create Components

Copy `TrainerProfileInfo.jsx` and `ProfilePrivacySettings.jsx` to `client/src/components/`.

### 5. Update TrainerProfile Page

Integrate the new components in the `personal` info tab.

### 6. Restart Services

```bash
# Terminal 1: Backend
cd server && npm run dev

# Terminal 2: Frontend
cd client && npm run dev
```

---

## Feature Highlights

### 1. **Privacy Controls**
- 10 individual privacy toggles
- Grouped by category for clarity
- Default: All visible
- Persistent in database

### 2. **Form Validation**
- Phone number format validation
- Hourly rate number validation
- Years of experience range (0-70)
- Bio character limit (1000 chars)
- Certification parsing (comma-separated)

### 3. **Visual Feedback**
- Public/private indicators
- Status badges (Visible/Hidden)
- Loading states during save
- Success/error toast notifications
- Responsive design (mobile + desktop)

### 4. **User Experience**
- Quick toggle between edit/view modes
- Information display in gradient cards
- Professional typography
- Emoji icons for visual appeal
- Smooth transitions and animations

---

## API Error Handling

### Common Errors

| Status | Error | Cause | Solution |
|--------|-------|-------|----------|
| 403 | "Only trainers can..." | Non-trainer attempting access | Verify user role |
| 400 | "Photo is too large" | > 5MB base64 | Compress image |
| 400 | "Invalid field value" | Wrong data type | Validate input |
| 500 | "Failed to update..." | Database error | Check logs |

---

## Testing Checklist

- [ ] Privacy settings save correctly
- [ ] Privacy settings persist after refresh
- [ ] Form validation works for all fields
- [ ] Photo upload works (< 5MB)
- [ ] Edit mode toggles properly
- [ ] Read-only fields cannot be edited
- [ ] Toast notifications appear
- [ ] Mobile responsive layout
- [ ] Empty fields display "—" in view mode
- [ ] Certifications display as badges
- [ ] Bio character counter updates

---

## Future Enhancements

1. **Profile Completeness Score**
   - Calculate based on filled fields
   - Visual progress bar

2. **Activity Timeline**
   - Show when profile was updated
   - Training activity log

3. **Availability Calendar**
   - Interactive calendar widget
   - Time slot management

4. **Verification Badges**
   - Email verified badge
   - Professional certification badges
   - Platform expertise badges

5. **Profile Analytics**
   - View count statistics
   - Engagement metrics
   - Popular specialties

---

## Support & Troubleshooting

### Issue: Privacy settings not loading

**Solution:** Check browser console for API errors. Verify:
- Authentication token is valid
- API endpoint is accessible
- Database table exists

### Issue: Photo won't upload

**Solution:** 
- Ensure image is < 5MB
- Try JPEG or PNG format
- Check browser file upload permissions

### Issue: Changes not saving

**Solution:**
- Check network tab in DevTools
- Verify API response status
- Check server logs for errors
- Ensure database migration ran

---

## File Structure

```
trainer-profile-system/
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── TrainerProfileInfo.jsx      (NEW)
│   │   │   └── ProfilePrivacySettings.jsx  (NEW)
│   │   ├── pages/
│   │   │   └── TrainerProfile.jsx          (UPDATED)
│   │   └── services/
│   │       └── trainerService.js           (UPDATED)
├── server/
│   ├── migrations/
│   │   └── 2025_11_add_trainer_privacy_settings.sql (NEW)
│   └── src/
│       └── routes/
│           └── trainers_profile.js         (UPDATED)
└── docs/
    └── TRAINER_PROFILE_GUIDE.md            (THIS FILE)
```

---

## License & Credits

Part of the IDHAFA Platform
Built with React + Express + PostgreSQL
Last Updated: November 25, 2025
