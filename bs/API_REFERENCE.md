# Trainer Profile API Reference

## Quick API Reference for Development

---

## Authentication

All endpoints require JWT token in Authorization header:

```
Authorization: Bearer <JWT_TOKEN>
```

---

## Privacy Settings Endpoints

### Get Privacy Settings
```
GET /api/trainers/settings/privacy
```

**Response (200 OK):**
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

**Errors:**
- `403`: Only trainers can access
- `500`: Database error

---

### Update Privacy Settings
```
PUT /api/trainers/settings/privacy
Content-Type: application/json

{
  "showPhone": boolean,
  "showEmail": boolean,
  "showPhoto": boolean,
  "showRating": boolean,
  "showAvailability": boolean,
  "showHourlyRate": boolean,
  "allowDirectMessages": boolean,
  "allowProfileViews": boolean,
  "showProfileInSearch": boolean,
  "showReviews": boolean
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "privacy": { /* updated settings */ }
}
```

**Errors:**
- `403`: Only trainers can update
- `400`: Invalid request body
- `500`: Database error

---

## Profile Information Endpoints

### Get Trainer Profile
```
GET /api/trainers/profile
```

**Response (200 OK):**
```json
{
  "trainer": {
    "id": 1,
    "user_id": 123,
    "specialties": ["React", "Python"],
    "cv_url": "https://...",
    "photo_url": "data:image/jpeg;base64,...",
    "hourly_rate": 50.00,
    "availability_status": "available",
    "years_experience": 5,
    "domain_focus": "Web Development",
    "certifications": "AWS, CKAD",
    "bio": "Expert trainer...",
    "rating": 4.8,
    "total_reviews": 25,
    "created_at": "2025-11-01T10:00:00Z",
    "updated_at": "2025-11-25T15:30:00Z"
  }
}
```

**Errors:**
- `403`: Only trainers can access
- `404`: Trainer profile not found
- `500`: Database error

---

### Update Trainer Profile (Complete)
```
PUT /api/trainers/profile
Content-Type: application/json

{
  "phone": "+216 XX XXX XXX",
  "hourlyRate": 50,
  "availability": "available",
  "specialties": ["React", "Python", "Node.js"],
  "yearsExperience": 5,
  "domainFocus": "Web Development",
  "certifications": "AWS, CKAD, PMP",
  "bio": "Expert trainer with 5+ years experience..."
}
```

**Field Constraints:**
- `phone`: Optional, string format
- `hourlyRate`: Optional, number (decimal allowed)
- `availability`: Optional, enum: `available|limited|by_appointment|unavailable`
- `specialties`: Optional, string array
- `yearsExperience`: Optional, integer 0-70
- `domainFocus`: Optional, string max 255 chars
- `certifications`: Optional, text (comma-separated)
- `bio`: Optional, text max 1000 chars

**Response (200 OK):**
```json
{
  "success": true,
  "trainer": { /* updated profile */ },
  "message": "Profile updated successfully"
}
```

**Errors:**
- `400`: Invalid field values
- `403`: Only trainers can update
- `500`: Database error

---

### Update Profile Information Only
```
PUT /api/trainers/profile/info
Content-Type: application/json

{
  "bio": "Professional biography...",
  "yearsExperience": 5,
  "domainFocus": "Web Development",
  "certifications": "AWS, CKAD"
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "trainer": { /* updated profile */ },
  "message": "Profile information updated successfully"
}
```

**Errors:**
- `404`: Trainer profile not found
- `403`: Only trainers can update
- `500`: Database error

---

### Update Profile Photo
```
PUT /api/trainers/profile/photo
Content-Type: application/json

{
  "photo": "data:image/jpeg;base64,/9j/4AAQSkZJRg..."
}
```

**Constraints:**
- Required: Must be base64 encoded
- Max Size: 5MB
- Formats: JPEG, PNG, WebP
- Location: Stored in `trainers.photo_url`

**Response (200 OK):**
```json
{
  "success": true,
  "trainer": { /* updated profile */ },
  "message": "Photo updated successfully"
}
```

**Errors:**
- `400`: Photo too large (> 5MB)
- `400`: Photo is required
- `403`: Only trainers can update
- `500`: Database error

---

## Field Reference

### Availability Status
Valid values:
- `available` - Available now
- `limited` - Limited availability
- `by_appointment` - By appointment only
- `unavailable` - Not available

### Phone Format Examples
- Tunisia: `+216 XX XXX XXX`
- International: `+1 (555) 123-4567`
- Local: `20 123 456`

### Years of Experience Range
- Min: 0
- Max: 70
- Type: Integer

### Hourly Rate
- Type: Decimal (up to 2 decimal places)
- Example: `50.00`, `75.50`, `100`

### Certifications Format
Comma-separated list:
- `AWS, CKAD, PMP`
- `AWS Certified Solutions Architect`
- Multiple entries: `AWS, CKAD, Google Cloud, Docker`

### Bio
- Type: Text (long)
- Max Length: 1000 characters
- Supports newlines and formatting

---

## Response Status Codes

| Status | Meaning | Action |
|--------|---------|--------|
| 200 | Success | Use the response data |
| 400 | Bad Request | Check request format/values |
| 403 | Forbidden | Verify authentication & role |
| 404 | Not Found | Resource doesn't exist |
| 500 | Server Error | Check server logs |

---

## Example Requests (cURL)

### Get Privacy Settings
```bash
curl -H "Authorization: Bearer YOUR_TOKEN" \
  http://localhost:5000/api/trainers/settings/privacy
```

### Update Privacy Settings
```bash
curl -X PUT \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"showPhone": false, "showEmail": false}' \
  http://localhost:5000/api/trainers/settings/privacy
```

### Update Profile
```bash
curl -X PUT \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "hourlyRate": 50,
    "availability": "available",
    "bio": "Expert trainer with 5+ years of experience",
    "yearsExperience": 5,
    "domainFocus": "Web Development"
  }' \
  http://localhost:5000/api/trainers/profile
```

### Upload Photo
```bash
curl -X PUT \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"photo\": \"data:image/jpeg;base64,...\"}" \
  http://localhost:5000/api/trainers/profile/photo
```

---

## Example Requests (JavaScript/Fetch)

### Get Privacy Settings
```javascript
const response = await fetch('/api/trainers/settings/privacy', {
  method: 'GET',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  }
});
const data = await response.json();
```

### Update Privacy Settings
```javascript
const response = await fetch('/api/trainers/settings/privacy', {
  method: 'PUT',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    showPhone: false,
    showEmail: false
  })
});
const data = await response.json();
```

### Update Profile
```javascript
const response = await fetch('/api/trainers/profile', {
  method: 'PUT',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    hourlyRate: 50,
    availability: 'available',
    bio: 'Expert trainer...',
    yearsExperience: 5
  })
});
const data = await response.json();
```

---

## Example Requests (Axios)

### Setup
```javascript
import api from '../services/api';

const updatePrivacy = async (settings) => {
  const { data } = await api.put('/trainers/settings/privacy', settings);
  return data;
};

const updateProfile = async (profileData) => {
  const { data } = await api.put('/trainers/profile', profileData);
  return data;
};
```

### Usage
```javascript
// Update privacy
const result = await updatePrivacy({
  showPhone: false,
  showEmail: false
});

// Update profile
const result = await updateProfile({
  hourlyRate: 50,
  availability: 'available',
  bio: 'Expert trainer...'
});
```

---

## Common Integration Patterns

### Load and Display Profile
```javascript
const loadProfile = async () => {
  try {
    const response = await api.get('/trainers/profile');
    setProfile(response.data.trainer);
  } catch (error) {
    console.error('Failed to load profile:', error);
  }
};
```

### Save Profile Changes
```javascript
const saveChanges = async (formData) => {
  try {
    const response = await api.put('/trainers/profile', formData);
    setProfile(response.data.trainer);
    showToast('Profile updated successfully', 'success');
  } catch (error) {
    showToast('Failed to update profile', 'error');
  }
};
```

### Toggle Privacy Setting
```javascript
const togglePrivacy = async (setting) => {
  const current = await api.get('/trainers/settings/privacy');
  const updated = {
    ...current.data.privacy,
    [setting]: !current.data.privacy[setting]
  };
  await api.put('/trainers/settings/privacy', updated);
};
```

---

## Migration Guide for Existing Data

### Populate Default Privacy Settings
```sql
INSERT INTO trainer_privacy_settings (trainer_id, created_at, updated_at)
SELECT DISTINCT user_id, NOW(), NOW()
FROM trainers
WHERE user_id NOT IN (SELECT trainer_id FROM trainer_privacy_settings)
ON CONFLICT DO NOTHING;
```

### Add Sample Data to Existing Profiles
```sql
UPDATE trainers
SET 
  years_experience = COALESCE(years_experience, 5),
  domain_focus = COALESCE(domain_focus, 'General Training'),
  bio = COALESCE(bio, 'Professional Trainer'),
  updated_at = NOW()
WHERE updated_at IS NULL;
```

---

## Rate Limiting

Currently: No rate limiting implemented

Consider implementing for production:
- Max 10 requests per minute per trainer
- Max 5 profile updates per hour
- Max 50 privacy setting changes per day

---

## Versioning

**Current API Version:** 1.0  
**Last Updated:** November 25, 2025  

Future versions may introduce:
- Bulk privacy updates
- Profile history/versioning
- Activity logging
- Advanced privacy controls

---

## Support

For issues or questions:
1. Check this reference first
2. See `TRAINER_PROFILE_GUIDE.md` for detailed documentation
3. Check server logs for errors
4. Review browser DevTools Network tab

**Contact:** Development Team  
**Documentation:** `TRAINER_PROFILE_GUIDE.md`  
**Checklist:** `TRAINER_PROFILE_CHECKLIST.md`
