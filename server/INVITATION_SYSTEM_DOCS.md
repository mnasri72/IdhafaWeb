/\*\*

- API Documentation for Invitation System
-
- This document outlines the complete invitation system for the trainer profile
  \*/

# Invitation System - Backend Implementation

## Overview

The invitation system allows enterprises (companies) to send invitations to trainers, and trainers can view and respond to these invitations from their profile.

## Database Schema

### Invitations Table

```sql
CREATE TABLE IF NOT EXISTS invitations (
    id SERIAL PRIMARY KEY,
    sender_id INTEGER REFERENCES users(id),          -- The user sending the invitation (usually a company)
    receiver_id INTEGER REFERENCES users(id),        -- The trainer receiving the invitation
    status VARCHAR(50) DEFAULT 'pending',            -- Status: pending, accepted, rejected
    message TEXT,                                    -- Optional message from sender
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,  -- When invitation was sent
    responded_at TIMESTAMP                           -- When trainer responded
);
```

## API Endpoints

### 1. Company Sends Invitation to Trainer

**Endpoint:** `POST /api/trainers/:id/invite`
**Authentication:** Required (Company role)
**Parameters:**

- `:id` - Trainer ID (from trainers table)

**Request Body:**

```json
{
  "message": "We would like to collaborate with you on our training project."
}
```

**Response Success (201):**

```json
{
  "invitation": {
    "id": 1,
    "sender_id": 10,
    "receiver_id": 5,
    "message": "We would like to collaborate with you on our training project.",
    "status": "pending",
    "created_at": "2025-12-09T12:00:00.000Z"
  }
}
```

**Business Logic:**

- Checks if trainer exists
- Prevents duplicate invitations (same sender + receiver + status=pending)
- For companies: Checks and decrements `communications_restantes_formateur counter
- Unlimited for "Pack Standard Annuel" subscriptions

---

### 2. Trainer Views Received Invitations

**Endpoint:** `GET /api/trainers/invitations/received`
**Authentication:** Required (Trainer role)
**Query Parameters:**

- `status` (optional): Filter by status (pending, accepted, rejected)
- `limit` (optional, default: 50): Number of results
- `offset` (optional, default: 0): Pagination offset

**Response Success (200):**

```json
{
  "invitations": [
    {
      "id": 1,
      "sender_id": 10,
      "receiver_id": 5,
      "status": "pending",
      "message": "We would like to collaborate with you.",
      "created_at": "2025-12-09T12:00:00.000Z",
      "responded_at": null,
      "first_name": "Ahmed",
      "last_name": "Bouali",
      "email": "ahmed@techsolutions.tn",
      "company_name": "Tech Solutions Tunisie"
    }
  ]
}
```

**Note:** Returns mock data if no real invitations exist (for demo purposes)

---

### 3. Trainer Views Sent Invitations

**Endpoint:** `GET /api/trainers/invitations/sent`
**Authentication:** Required (Trainer role)
**Query Parameters:** Same as received

**Response:** Same structure as received invitations

---

### 4. Trainer Responds to Invitation

**Endpoint:** `PUT /api/trainers/invitations/:id/respond`
**Authentication:** Required (Trainer role)
**Parameters:**

- `:id` - Invitation ID

**Request Body:**

```json
{
  "status": "accepted" // or "rejected"
}
```

**Response Success (200):**

```json
{
  "invitation": {
    "id": 1,
    "sender_id": 10,
    "receiver_id": 5,
    "status": "accepted",
    "message": "We would like to collaborate with you.",
    "created_at": "2025-12-09T12:00:00.000Z",
    "responded_at": "2025-12-09T14:30:00.000Z"
  }
}
```

**Response Error (404):**

```json
{
  "error": "Invitation not found"
}
```

**Business Logic:**

- Updates invitation status
- Sets `responded_at` timestamp
- Only allows trainer to respond to their own invitations

---

### 5. Get Invitations Summary

**Endpoint:** `GET /api/trainers/invitations/summary`
**Authentication:** Required (Trainer role)

**Response Success (200):**

```json
{
  "received": {
    "total": "10",
    "pending": "3",
    "accepted": "5",
    "rejected": "2"
  },
  "sent": {
    "total": "5",
    "pending": "2",
    "accepted": "2",
    "rejected": "1"
  }
}
```

---

### 6. Get Profile Views

**Endpoint:** `GET /api/trainers-profile/profile/views`
**Authentication:** Required (Trainer role)

**Response Success (200):**

```json
{
  "totalViews": 45,
  "monthlyViews": 12,
  "views": [
    {
      "id": 1,
      "viewerName": "Tech Solutions Tunisie",
      "viewerType": "company",
      "date": "2025-12-09T10:15:00.000Z"
    }
  ]
}
```

---

## Frontend Integration

### Service Layer (`trainerService.js`)

```javascript
// Get received invitations
export const getInvitationsReceived = () =>
  api.get("/trainers/invitations/received").then((r) => r.data);

// Respond to invitation
export const respondInvitation = (id, status) =>
  api
    .put(`/trainers/invitations/${id}/respond`, { status })
    .then((r) => r.data);

// Get sent invitations
export const getInvitationsSent = () =>
  api.get("/trainers/invitations/sent").then((r) => r.data);

// Get profile views
export const getProfileViews = () =>
  api.get("/trainers-profile/profile/views").then((r) => r.data);
```

### Component (`Interactions.jsx`)

The component displays three tabs:

1. **Invitations reçues** - Shows invitations received by the trainer with Accept/Reject buttons
2. **Invitations envoyées** - Shows invitations sent by the trainer
3. **Entreprises qui ont consulté mon profil** - Shows companies that viewed the profile

---

## Current Status: ✅ FULLY IMPLEMENTED

All backend endpoints are implemented and ready to use. The frontend component is integrated in the trainer profile at `/profile/trainer` under the "Invitations & Interactions" tab.

## Testing

To test the system:

1. **As a Company:**

   - Navigate to a trainer's public profile
   - Click "Send Invitation" button
   - Provide a message
   - Submit

2. **As a Trainer:**
   - Go to `/profile/trainer`
   - Click on "Invitations & Interactions" tab
   - View received invitations
   - Accept or Reject invitations

## Mock Data

When no real invitations exist, the system returns mock data for demonstration purposes. This can be removed in production by modifying the routes in `server/src/routes/trainers.js` (lines 407-446 and 477-517).
