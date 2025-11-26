# 📅 Disponibilités Feature - Architecture & Design

## System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                     TRAINER PROFILE PAGE                         │
│  ┌──────────────────────┐        ┌─────────────────────────────┐│
│  │    SIDEBAR TABS      │        │   CONTENT AREA              ││
│  │ ┌────────────────┐   │        │ ┌───────────────────────┐   ││
│  │ │ 👤 Information │   │        │ │SelectedTab Component  │   ││
│  │ ├────────────────┤   │        │ └───────────────────────┘   ││
│  │ │ ✉️  Invitations│   │        │                             ││
│  │ ├────────────────┤   │        │ Content varies by active    ││
│  │ │ ⭐ Reviews     │   │        │ tab:                        ││
│  │ ├────────────────┤   │        │ - TrainerProfileInfo        ││
│  │ │ 🎯 Portfolio   │   │        │ - ReviewsCard               ││
│  │ ├────────────────┤   │        │ - Portfolio                 ││
│  │ │ 📅 Disponiblités◀──┼────────┤ - AvailabilityManager ✨    ││
│  │ ├────────────────┤   │        │ - etc...                    ││
│  │ │ 📄 Documents   │   │        │                             ││
│  │ ├────────────────┤   │        │                             ││
│  │ │ 🏆 MALEK       │   │        │                             ││
│  │ └────────────────┘   │        │                             ││
│  └──────────────────────┘        └─────────────────────────────┘│
└─────────────────────────────────────────────────────────────────┘
```

## AvailabilityManager Component Architecture

```
┌──────────────────────────────────────────────────────────┐
│           AvailabilityManager.jsx                         │
│                                                           │
│  STATE:                                                  │
│  ├── currentDate: Date (2025-01-15)                      │
│  ├── availabilities: {                                   │
│  │   "2025-01-15": true,                                 │
│  │   "2025-01-16": false,                                │
│  │   "2025-01-17": undefined, ...                        │
│  │ }                                                      │
│  ├── loading: false                                      │
│  └── saving: false                                       │
│                                                           │
│  METHODS:                                                │
│  ├── loadAvailabilities() ────→ GET /api/availabilities  │
│  ├── saveAvailabilities() ────→ POST /api/availabilities │
│  ├── toggleAvailability(date)                            │
│  ├── handlePrevMonth()                                   │
│  └── handleNextMonth()                                   │
│                                                           │
│  RENDERS:                                                │
│  ├── Header (H2 "📅 Mes Disponibilités")                │
│  ├── Navigation Buttons                                  │
│  │   ├── ← Mois précédent                                │
│  │   ├── [Janvier 2025]                                  │
│  │   └── Mois suivant →                                  │
│  ├── <MonthlyCalendar />                                 │
│  │   ├── Legend (Colors)                                 │
│  │   └── Grid (7x6)                                      │
│  ├── Info Box (Blue banner)                              │
│  └── Action Buttons                                      │
│      ├── 💾 Enregistrer (POST)                           │
│      └── 🔄 Recharger (GET)                              │
└──────────────────────────────────────────────────────────┘
```

## MonthlyCalendar Component Architecture

```
┌─────────────────────────────────────────────────────────┐
│        MonthlyCalendar.jsx (Props)                       │
│                                                          │
│  currentDate: Date(2025, 0, 15)                          │
│     ↓                                                    │
│  year = 2025                                             │
│  month = 0 (January)                                     │
│                                                          │
│  availabilities: {                                       │
│    "2025-01-15": true,                                   │
│    "2025-01-16": false,                                  │
│    ...                                                   │
│  }                                                       │
│                                                          │
│  onDateClick: (date) => toggleAvailability(date)        │
│                                                          │
│  RENDERS:                                               │
│  ┌──────────────────────────────────┐                    │
│  │       Janvier 2025               │                    │
│  ├──────────────────────────────────┤                    │
│  │ Dim│Lun│Mar│Mer│Jeu│Ven│Sam │   │                    │
│  ├──────────────────────────────────┤                    │
│  │ [ ]│[ ]│[ ]│ 1 │ 2 │ 3 │ 4 │    │                    │
│  │ ┌─────────────────────────────┐  │                    │
│  │ │ 5 │ 6 │ 7 │ 8 │ 9 │10 │11 │  │                    │
│  │ ├─────────────────────────────┤  │                    │
│  │ │12 │13 │14 │15🟢│16🔴│17 │18 │  │                    │
│  │ │   Click toggles→ true ↔ false  │                    │
│  │ ├─────────────────────────────┤  │                    │
│  │ │19 │20 │21 │22 │23 │24 │25 │  │                    │
│  │ ├─────────────────────────────┤  │                    │
│  │ │26 │27 │28 │29 │30 │31 │[ ]│  │                    │
│  │ └─────────────────────────────┘  │                    │
│  ├──────────────────────────────────┤                    │
│  │ Legend:                          │                    │
│  │ 🟢 Disponible    🔴 Indisponible   │                    │
│  │ ⚪ Non défini                      │                    │
│  └──────────────────────────────────┘                    │
└─────────────────────────────────────────────────────────┘
```

## API Communication Sequence

```
SEQUENCE 1: Load Availabilities
═════════════════════════════════════════════════════════

1. User clicks "Disponibilités" tab
           │
           ↓
2. AvailabilityManager mounts
   useEffect() → loadAvailabilities()
           │
           ↓
3. Frontend: GET /api/trainers-profile/availabilities
   Headers: {Authorization: Bearer TOKEN}
           │
           ↓
4. Server: authenticate() → check role === 'trainer'
           │
           ↓
5. Server: SELECT * FROM trainer_availabilities 
           WHERE trainer_id = req.user.id
           ORDER BY date ASC
           │
           ↓
6. Database returns:
   [{id:1, date:"2025-01-15", available:true},
    {id:2, date:"2025-01-16", available:false},
    ...]
           │
           ↓
7. Server responds: {success: true, availabilities: [...]}
           │
           ↓
8. Frontend: Convert array to object
   {
     "2025-01-15": true,
     "2025-01-16": false,
     ...
   }
           │
           ↓
9. Update React state: setAvailabilities(availMap)
           │
           ↓
10. MonthlyCalendar re-renders with colors
    🟢 Green for true, 🔴 Red for false, ⚪ Gray for null


SEQUENCE 2: Toggle Date
═════════════════════════════════════════════════════════

1. User clicks date "15"
           │
           ↓
2. onDateClick(Date(2025, 0, 15))
           │
           ↓
3. toggleAvailability(date):
   dateKey = "2025-01-15"
   currentStatus = true (green)
   newStatus = false (red)
           │
           ↓
4. setAvailabilities({
     ...prev,
     "2025-01-15": false
   })
           │
           ↓
5. React re-renders MonthlyCalendar
   Date 15 now shows 🔴 Red instead of 🟢 Green
           │
           ↓
6. State updated, unsaved (no API call yet)


SEQUENCE 3: Save Availabilities
═════════════════════════════════════════════════════════

1. User clicks "💾 Enregistrer les disponibilités"
           │
           ↓
2. saveAvailabilities() called
           │
           ↓
3. Convert object to array:
   [{date: "2025-01-15", available: false},
    {date: "2025-01-16", available: false},
    {date: "2025-01-17", available: true},
    ...]
           │
           ↓
4. POST /api/trainers-profile/availabilities
   Body: {availabilities: [...]}
           │
           ↓
5. Server: authenticate() → check role
           │
           ↓
6. Server: For each availability:
   BEGIN TRANSACTION
           │
   INSERT INTO trainer_availabilities 
   (trainer_id, date, available, created_at, updated_at)
   VALUES ($1, $2, $3, NOW(), NOW())
   ON CONFLICT (trainer_id, date)
   DO UPDATE SET available = $3, updated_at = NOW()
           │
   COMMIT TRANSACTION
           │
           ↓
7. Database: Creates or updates rows
           │
           ↓
8. Server responds: {success: true, savedCount: 17}
           │
           ↓
9. Frontend: Show toast "✅ Disponibilités sauvegardées"
           │
           ↓
10. User sees success message, data persisted!
```

## Data State Transitions

```
INITIALIZATION:
currentDate: null → new Date()
availabilities: {} → {empty}
loading: false → true → false
response: null → API data → object

TOGGLING:
availabilities: {
  "2025-01-15": undefined      ← (no entry)
           ↓
  "2025-01-15": true           ← (first click, set to true)
           ↓
  "2025-01-15": false          ← (second click, toggle to false)
           ↓
  "2025-01-15": true           ← (third click, toggle back to true)
}

SAVING:
saving: false → true
availabilities: {...} → [...array format]
API response: success
savedCount: 17
saving: false (complete)

RELOADING:
loading: false → true
availabilities: {...old} → {...refreshed}
loading: false (complete)
```

## Component Interaction Diagram

```
┌─────────────────────────────────────────────────────┐
│          TrainerProfile.jsx                         │
│                                                     │
│  {activeTab === 'disponibilites' && (              │
│    <AvailabilityManager />                         │
│  )}                                                │
│                                                     │
│  ↓                                                  │
│  └─→ ┌───────────────────────────────────┐        │
│      │ AvailabilityManager.jsx          │        │
│      │                                   │        │
│      │  useState(currentDate)            │        │
│      │  useState(availabilities)         │        │
│      │  useState(loading)                │        │
│      │  useState(saving)                 │        │
│      │                                   │        │
│      │  ├── loadAvailabilities()        │        │
│      │  │   └──→ api.get()              │        │
│      │  │                                │        │
│      │  ├── toggleAvailability()        │        │
│      │  │   └──→ setAvailabilities()   │        │
│      │  │                                │        │
│      │  └── saveAvailabilities()        │        │
│      │      └──→ api.post()             │        │
│      │                                   │        │
│      │  ├── useToast() for notifications│        │
│      │  └──→ toast.show()               │        │
│      │                                   │        │
│      │  └─→ ┌─────────────────────┐    │        │
│      │      │ MonthlyCalendar.jsx │    │        │
│      │      │                     │    │        │
│      │      │ Props:              │    │        │
│      │      │ - currentDate       │    │        │
│      │      │ - availabilities    │    │        │
│      │      │ - onDateClick       │    │        │
│      │      │                     │    │        │
│      │      │ Renders:            │    │        │
│      │      │ Calendar Grid       │    │        │
│      │      │ Legend              │    │        │
│      │      └─────────────────────┘    │        │
│      └───────────────────────────────────┘        │
└─────────────────────────────────────────────────────┘
```

## Database Schema Visualization

```
Table: users
┌──────────────────┐
│ id (PK)          │◄────┐
│ firstName        │     │
│ lastName         │     │
│ email            │     │
│ phone            │     │
│ role             │     │
│ created_at       │     │
│ updated_at       │     │
└──────────────────┘     │
                         │ FK
                         │
Table: trainer_availabilities
┌──────────────────────────────┐
│ id (PK)                      │
│ trainer_id (FK) ─────────────┘
│ date                         │
│ available                    │
│ created_at                   │
│ updated_at                   │
└──────────────────────────────┘

Unique Constraint: (trainer_id, date)
Indexes:
├── idx_trainer_availabilities_trainer_id
├── idx_trainer_availabilities_date
└── idx_trainer_availabilities_trainer_date

Trigger: update_trainer_availabilities_timestamp()
└── Auto-updates updated_at on row change
```

## Color Coding System

```
STATUS              COLOR       USAGE               CSS CLASS
═════════════════════════════════════════════════════════════════

Available (true)    🟢 Green    User marked as      bg-green-500
                    #10b981     available to train  text-white

Unavailable (false) 🔴 Red      User marked as      bg-red-500
                    #ef4444     unavailable         text-white

Not Set (null)      ⚪ Gray     No entry yet        bg-gray-100
                    #f3f4f6     (default state)     text-gray-700
                                                    border-gray-300

Current Day         Ring Border Shows the day      ring-2
                    Purple      trainer is viewing  ring-purple-500
                    #9333ea

Past Date           Disabled    Cannot change       cursor-not-allowed
                    Gray        past dates          opacity-50
                    #e5e7eb     (safety)            bg-gray-100

Hover State         Darker      Visual feedback     hover:bg-green-600
                    Shade       on interaction      hover:bg-red-600
                    + Shadow                        shadow-md
```

## API Response Structures

```javascript
// GET /api/trainers-profile/availabilities
{
  "success": true,
  "availabilities": [
    {
      "id": 1,
      "date": "2025-01-15",
      "available": true,
      "created_at": "2025-01-10T10:00:00Z",
      "updated_at": "2025-01-10T10:00:00Z"
    },
    {
      "id": 2,
      "date": "2025-01-16",
      "available": false,
      "created_at": "2025-01-10T10:00:00Z",
      "updated_at": "2025-01-10T10:00:00Z"
    },
    // ... more entries
  ]
}

// POST /api/trainers-profile/availabilities
{
  "success": true,
  "message": "17 availabilities saved successfully",
  "savedCount": 17
}

// Error Response
{
  "error": "Failed to save availabilities",
  "status": 500
}
```

## Frontend State Shape

```javascript
// AvailabilityManager State
{
  currentDate: Date {
    2025-01-15T00:00:00.000Z
  },
  availabilities: {
    "2025-01-15": true,      // Available (green)
    "2025-01-16": false,     // Unavailable (red)
    "2025-01-17": true,      // Available (green)
    "2025-01-18": undefined, // Not set (gray)
    // ... more dates
  },
  loading: false,            // Fetching from API
  saving: false              // Saving to API
}
```

## Error Handling Flow

```
User Action
    ↓
Try {
    ├─ API Call
    │   ├─ Success → Update state
    │   │   └─→ Toast "✅ Success"
    │   │
    │   └─ Failure → Catch error
    │       ├─ Log to console
    │       ├─ Show error toast
    │       └─ Keep previous state
    │
    └─ Validation Error
        ├─ Catch error
        ├─ Log details
        ├─ Toast "❌ Error message"
        └─ State unchanged
}
```

---

**Diagram Version**: 1.0  
**Last Updated**: Today  
**Format**: ASCII Diagrams & Descriptions
