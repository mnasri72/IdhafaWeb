# Trainer Profile Integration Checklist

## Quick Start Implementation

This checklist guides you through integrating the new Trainer Profile Information system.

---

## Phase 1: Backend Setup

### Database Migration
- [ ] Run migration: `server/migrations/2025_11_add_trainer_privacy_settings.sql`
  ```bash
  psql -U postgres -d idhafa_nour -f server/migrations/2025_11_add_trainer_privacy_settings.sql
  ```
- [ ] Verify tables created:
  - [ ] `trainer_privacy_settings` table exists
  - [ ] `trainers` table has new columns: `years_experience`, `domain_focus`, `certifications`, `bio`, `updated_at`

### Backend Routes
- [ ] Replace entire `server/src/routes/trainers_profile.js` with updated version
- [ ] Verify new endpoints:
  - [ ] GET `/api/trainers/settings/privacy`
  - [ ] PUT `/api/trainers/settings/privacy`
  - [ ] PUT `/api/trainers/profile` (enhanced)
  - [ ] PUT `/api/trainers/profile/info`
  - [ ] PUT `/api/trainers/profile/photo` (updated)

### Test Backend Endpoints
```bash
# Test privacy settings GET
curl -H "Authorization: Bearer YOUR_TOKEN" \
  http://localhost:5000/api/trainers/settings/privacy

# Test privacy settings PUT
curl -X PUT -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"showPhone": false}' \
  http://localhost:5000/api/trainers/settings/privacy

# Test profile update
curl -X PUT -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"hourlyRate": 50, "bio": "Expert trainer"}' \
  http://localhost:5000/api/trainers/profile
```

---

## Phase 2: Frontend Components

### Create Components
- [ ] Create `client/src/components/TrainerProfileInfo.jsx`
- [ ] Create `client/src/components/ProfilePrivacySettings.jsx`

### Update Service Layer
- [ ] Update `client/src/services/trainerService.js` with new functions:
  - [ ] `getPrivacySettings()`
  - [ ] `updatePrivacySettings()`
  - [ ] `updateProfileInfo()`
  - [ ] `updateTrainerProfile()`

### File Verification
```bash
# Check all new files exist
ls client/src/components/TrainerProfileInfo.jsx
ls client/src/components/ProfilePrivacySettings.jsx
grep -c "updatePrivacySettings" client/src/services/trainerService.js
```

---

## Phase 3: Integration

### Update TrainerProfile Page
- [ ] Import new components:
  ```jsx
  import TrainerProfileInfo from '../components/TrainerProfileInfo';
  import ProfilePrivacySettings from '../components/ProfilePrivacySettings';
  ```

- [ ] Add state for privacy modal:
  ```jsx
  const [privacyModalOpen, setPrivacyModalOpen] = useState(false);
  ```

- [ ] Update personal info tab to use new component:
  ```jsx
  {activeTab === 'personal' && (
    <TrainerProfileInfo
      user={user}
      editMode={editMode}
      onSave={handleSavePersonalInfo}
      loading={loading}
    />
  )}
  ```

- [ ] Add privacy settings modal:
  ```jsx
  <ProfilePrivacySettings
    isOpen={privacyModalOpen}
    onClose={() => setPrivacyModalOpen(false)}
  />
  ```

### Test Integration
- [ ] Verify page loads without errors
- [ ] Check console for API errors
- [ ] Verify old personal info UI is replaced

---

## Phase 4: Feature Testing

### Privacy Settings
- [ ] Open privacy settings modal
- [ ] Toggle each privacy setting
- [ ] Save privacy settings
- [ ] Refresh page and verify settings persist
- [ ] Check privacy indicator badges

### Profile Form
- [ ] Edit mode toggles
- [ ] All form fields are editable (except firstName/lastName)
- [ ] Character counter works on bio
- [ ] Validation works:
  - [ ] Phone format validation
  - [ ] Hourly rate must be number
  - [ ] Years experience range validation
  - [ ] Bio max 1000 characters

### Photo Upload
- [ ] Upload photo works
- [ ] File size validation (< 5MB)
- [ ] Preview displays correctly
- [ ] Photo persists after save

### Save Functionality
- [ ] Save button triggers correct API call
- [ ] Success toast appears
- [ ] Form updates after save
- [ ] Edit mode exits
- [ ] Loading spinner shows during save

---

## Phase 5: Responsive Design

### Mobile Testing (< 768px)
- [ ] Form stacks vertically
- [ ] Privacy modal fits on screen
- [ ] Buttons are touch-friendly
- [ ] Text is readable

### Tablet Testing (768px - 1024px)
- [ ] Two-column layout works
- [ ] Modal displays properly
- [ ] No horizontal scroll

### Desktop Testing (> 1024px)
- [ ] Cards display in grid
- [ ] Proper spacing
- [ ] Hover effects work

---

## Phase 6: Error Handling

### Network Errors
- [ ] Disconnect API and test
- [ ] Error messages display
- [ ] User can retry
- [ ] No console errors

### Validation Errors
- [ ] Submit with invalid hourly rate
- [ ] Submit oversized photo
- [ ] Submit empty required fields
- [ ] Appropriate error messages

### Database Errors
- [ ] Simulate 500 error
- [ ] Error message displays
- [ ] No data corruption
- [ ] User can retry

---

## Phase 7: Production Checklist

### Code Quality
- [ ] No console errors
- [ ] No console warnings
- [ ] Proper error handling
- [ ] Responsive design verified
- [ ] Accessibility check (keyboard navigation)

### Performance
- [ ] API calls optimized
- [ ] No unnecessary re-renders
- [ ] Image compression works
- [ ] Load time acceptable

### Security
- [ ] Authentication required for all endpoints
- [ ] Role check (trainer only)
- [ ] File upload validation
- [ ] SQL injection prevention

### Documentation
- [ ] README updated
- [ ] API documentation complete
- [ ] Database schema documented
- [ ] Troubleshooting guide provided

---

## Rollback Plan

If issues occur during integration:

### Option 1: Revert Components
```bash
# Remove new components
rm client/src/components/TrainerProfileInfo.jsx
rm client/src/components/ProfilePrivacySettings.jsx

# Restore original trainerService.js and TrainerProfile.jsx
git checkout client/src/services/trainerService.js
git checkout client/src/pages/TrainerProfile.jsx
```

### Option 2: Revert Database
```bash
# Drop new table (WARNING: Destructive)
psql -U postgres -d idhafa_nour -c "DROP TABLE IF EXISTS trainer_privacy_settings;"

# Remove columns from trainers table
psql -U postgres -d idhafa_nour -c "
  ALTER TABLE trainers 
  DROP COLUMN IF EXISTS years_experience,
  DROP COLUMN IF EXISTS domain_focus,
  DROP COLUMN IF EXISTS certifications,
  DROP COLUMN IF EXISTS bio,
  DROP COLUMN IF EXISTS updated_at;
"
```

### Option 3: Revert Backend
```bash
# Restore original trainers_profile.js
git checkout server/src/routes/trainers_profile.js
```

---

## Support Resources

### Documentation Files
- **Full Guide:** `TRAINER_PROFILE_GUIDE.md`
- **API Documentation:** See API section in guide
- **Database Schema:** See Database Schema section

### Code References
- **Component Examples:** Check component PropTypes in source
- **API Examples:** Check service layer in `trainerService.js`
- **Error Handling:** Check try/catch blocks in components

### Troubleshooting
See "Support & Troubleshooting" section in `TRAINER_PROFILE_GUIDE.md`

---

## Sign-Off

- [ ] All checklist items completed
- [ ] Team lead approval
- [ ] QA testing passed
- [ ] Ready for production

---

## Notes

Use this space to add implementation notes:

```
________________________________________________________________________________
________________________________________________________________________________
________________________________________________________________________________
________________________________________________________________________________
```

---

**Last Updated:** November 25, 2025  
**Version:** 1.0  
**Status:** Ready for Implementation
