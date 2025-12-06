# Trainer Visibility & Subscription System

## Overview
Complete implementation of a tiered access system for viewing trainer profiles based on user type and subscription status.

## User Types & Access Levels

### 1. Guest (Not Logged In)
**Access:**
- Can see first **5 trainers** clearly on listing page
- All remaining trainers are **blurred** with lock overlay
- Cannot access individual trainer profile pages (redirected to login)

**UI Behavior:**
- Blurred cards show lock icon with message: "Créez un compte pour débloquer ce profil"
- CTA buttons: "S'inscrire" and "Connexion"
- Info banner: "Accès Invité : 5 formateurs visibles"

### 2. Company with Pack Gratuit (Free Pack)
**Access:**
- Automatically assigned upon registration
- Can view **10 total trainers** (5 guest + 5 free pack)
- Uses a **consumption-based system**: each unique trainer profile viewed counts as 1 consultation
- Once 10 consultations used, all remaining trainers are locked

**UI Behavior:**
- First 5 trainers always visible (guest level)
- Trainers 6-10+ show as blurred with "Débloquer" button if views remaining
- Clicking "Débloquer" consumes 1 free view and unlocks that specific trainer permanently
- Counter shows: "X consultations restantes"
- After 10 views exhausted: "Vous avez utilisé vos 10 consultations gratuites"
- CTA: "Souscrire un Pack"

**Tracking:**
- `companies.free_profile_views_used` - Counter of views used (0-10)
- `company_trainer_views` table - Records which specific trainers were unlocked

### 3. Company with Paid Subscription
**Packs that grant full access:**
- Pack Standard Annuel
- Pack Premium
- Pack Enterprise

**Access:**
- **Unlimited** access to all trainers
- No blur on any trainer cards
- No consumption tracking
- Full contact information visible (email, phone)
- Can download trainer documents

**UI Behavior:**
- All trainers displayed clearly
- No lock overlays
- No info banner shown
- "Voir le profil" and "Demande de Collaboration" buttons always enabled

### 4. Admin
**Access:**
- Full unlimited access to all trainers
- No restrictions

## Database Schema

### New Tables

#### `company_trainer_views`
Tracks which trainers a company has unlocked with free views:
```sql
CREATE TABLE company_trainer_views (
  id SERIAL PRIMARY KEY,
  company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  trainer_id INTEGER NOT NULL REFERENCES trainers(id) ON DELETE CASCADE,
  viewed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(company_id, trainer_id)
);
```

### Modified Tables

#### `companies`
Added column:
```sql
ALTER TABLE companies
ADD COLUMN free_profile_views_used INTEGER DEFAULT 0;
```

## Backend Logic

### Trainers Listing Endpoint (`GET /api/trainers`)

**Response includes:**
```javascript
{
  trainers: [
    {
      id, name, rating, ...
      isBlurred: boolean,      // Should this trainer be blurred?
      canUnlock: boolean       // Can user unlock with free view?
    }
  ],
  isGuest: boolean,
  hasActivePaidSubscription: boolean,
  freeViewsUsed: number,
  freeViewsRemaining: number,
  clearVisibleCount: number,
  pagination: {...}
}
```

**Blur Logic:**
1. If user has paid subscription → `isBlurred = false` for all
2. If guest → first 5 clear, rest blurred
3. If company with free pack:
   - Check if trainer already unlocked → not blurred
   - Check if within first 5 → not blurred
   - Check if free views remaining → blurred but `canUnlock = true`
   - No free views remaining → blurred, `canUnlock = false`

### Individual Trainer Profile (`GET /api/trainers/:id`)

**Access Control:**
1. Guest → 403 error with `requiresAuth: true`
2. Company with paid subscription → full access
3. Company with free pack:
   - Check if trainer already unlocked → allow access
   - Check if free views remaining → unlock trainer, increment counter, allow access
   - No free views remaining → 403 error with `requiresSubscription: true`

**Response includes:**
```javascript
{
  trainer: {...},
  reviews: [...],
  accessInfo: {
    hasActivePaidSubscription: boolean,
    unlockedWithFreeView: boolean,
    freeViewsRemaining: number
  }
}
```

## Frontend Implementation

### TrainersList Component

**State Management:**
```javascript
const [companyLimits, setCompanyLimits] = useState({
  hasActivePaidSubscription: false,
  freeViewsRemaining: 0,
  freeViewsUsed: 0
});
```

**Blur Overlay:**
```jsx
{trainer.isBlurred && (
  <div className="absolute inset-0 backdrop-blur-md bg-white/30 z-10">
    <div className="bg-white p-6 rounded-lg shadow-xl text-center">
      <div className="text-4xl mb-3">🔒</div>
      <h4 className="font-bold text-lg mb-2">Profil Verrouillé</h4>
      {/* Different content based on user type */}
    </div>
  </div>
)}
```

**Unlock Flow:**
1. User clicks "Débloquer" button on blurred trainer
2. `openTrainerProfile(trainerId)` called
3. Backend checks access and unlocks if possible
4. Frontend shows success toast: "Profil débloqué! X consultations restantes"
5. Trainers list refreshed to update blur status

## Business Rules

### Pack Gratuit Assignment
- Automatically assigned to new company registrations
- Provides 10 free trainer profile views
- Views are consumed individually (not all-or-nothing)
- Once a trainer is unlocked, it stays unlocked for that company

### Paid Subscription Benefits
- Unlimited trainer profile views
- Full contact information access
- Document download access
- No consumption tracking
- Overrides free pack limitations

### Subscription Expiration
- When paid subscription expires, company falls back to free pack
- If they already used their 10 free views, remaining trainers stay locked
- Must purchase new subscription for continued access

## UI/UX Features

### Visual Indicators

**Lock Overlay:**
- Backdrop blur effect (`backdrop-blur-md`)
- White semi-transparent overlay
- Lock icon (🔒)
- Clear messaging based on user state
- Action buttons (Register, Login, Unlock, Subscribe)

**Info Banner:**
- Blue background (`bg-blue-50`)
- Shows current access level
- Displays remaining free views for free pack users
- CTA buttons to upgrade or register

**Status Badges:**
- Contact info shows "Abonnement requis" when masked
- Clear visual distinction between accessible and locked trainers

### User Feedback

**Toast Notifications:**
- "Profil débloqué! X consultations restantes" - on successful unlock
- "Veuillez vous connecter pour voir ce profil" - guest access denied
- "Vous avez utilisé vos 10 consultations gratuites" - free views exhausted

**Error Messages:**
- 403 errors provide clear reasons for access denial
- Specific messages for different scenarios (auth required, subscription required)

## Testing Scenarios

### Guest User
- [ ] Can see first 5 trainers clearly
- [ ] Trainers 6+ are blurred
- [ ] Clicking blurred trainer shows register/login prompt
- [ ] Cannot access trainer profile URLs directly

### New Company (Free Pack)
- [ ] Can see first 5 trainers clearly
- [ ] Can unlock trainers 6-10 one by one
- [ ] Counter decrements with each unlock
- [ ] Unlocked trainers stay unlocked
- [ ] After 10 views, remaining trainers locked
- [ ] Shows upgrade prompt when views exhausted

### Company with Paid Subscription
- [ ] All trainers visible without blur
- [ ] No consumption tracking
- [ ] Full contact info visible
- [ ] Can access all trainer profiles
- [ ] No view limits

### Subscription Expiration
- [ ] Falls back to free pack rules
- [ ] Previously unlocked trainers remain accessible
- [ ] New trainers require subscription

## API Endpoints Summary

```
GET  /api/trainers
     - Returns trainers with blur indicators
     - Includes subscription status and free views info

GET  /api/trainers/:id
     - Enforces access control
     - Unlocks trainer if free views available
     - Returns access info in response
```

## Configuration

### Pack Names (Paid Subscriptions)
```javascript
const paidPacks = [
  'Pack Standard Annuel',
  'Pack Premium', 
  'Pack Enterprise'
];
```

### Free View Limits
- Guest: 5 trainers
- Free Pack: 10 trainers total (5 guest + 5 free pack)
- Paid: Unlimited

## Migration Notes

1. Run migrations to add `free_profile_views_used` column
2. Run migrations to create `company_trainer_views` table
3. Existing companies default to 0 free views used
4. No data migration needed for existing users

## Future Enhancements

1. **Analytics Dashboard**
   - Track which trainers are most viewed
   - Show companies their view history
   - Display unlock patterns

2. **Flexible View Packages**
   - Allow purchase of additional view packs (e.g., +10 views for X DT)
   - Time-limited view passes

3. **Preview Mode**
   - Show partial trainer info on blurred cards
   - Teaser content to encourage unlocking

4. **Smart Recommendations**
   - Suggest which trainers to unlock based on company needs
   - Prioritize high-rated or relevant trainers

5. **View Expiration**
   - Optional: unlocked trainers expire after X days
   - Encourages subscription upgrades

## Support & Troubleshooting

### Common Issues

**Issue:** Company with paid subscription still sees blurred trainers
- Check `statut_abonnement` field in companies table
- Verify `awaiting_activation` is `false`
- Ensure pack name matches paid pack list

**Issue:** Free views not decrementing
- Check `company_trainer_views` table for duplicate entries
- Verify `free_profile_views_used` is incrementing
- Check for database transaction errors

**Issue:** Unlocked trainers becoming locked again
- Verify `company_trainer_views` records persist
- Check for accidental data deletion
- Ensure UNIQUE constraint on (company_id, trainer_id)

## Performance Considerations

- Indexes added on `company_trainer_views` for fast lookups
- Blur status calculated on backend to reduce frontend logic
- Caching opportunities for trainer lists
- Pagination to limit data transfer
