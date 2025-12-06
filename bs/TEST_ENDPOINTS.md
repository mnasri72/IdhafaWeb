# Backend API Testing Guide

## Endpoints Added/Updated

All these endpoints now return **mock data** when the database is empty, so the UI will never show blank sections.

### 1. Get Received Invitations
**Endpoint:** `GET /api/trainers/invitations/received`
**Auth:** Required (JWT token)
**Query Params:** 
- `status` - filter by 'pending', 'accepted', 'rejected' (optional)
- `limit` - results per page (default: 50)
- `offset` - pagination offset (default: 0)

**Response:**
```json
{
  "invitations": [
    {
      "id": 1,
      "sender_id": 999,
      "receiver_id": user_id,
      "status": "pending",
      "message": "Nous aimerions collaborer avec vous...",
      "first_name": "Ahmed",
      "last_name": "Bouali",
      "email": "ahmed@techsolutions.tn",
      "company_name": "Tech Solutions Tunisie",
      "created_at": "2025-11-24T..."
    }
    // ... more invitations
  ]
}
```

**Mock data:** 3 sample invitations (2 pending, 1 accepted) with realistic Tunisian company names

---

### 2. Get Sent Invitations
**Endpoint:** `GET /api/trainers/invitations/sent`
**Auth:** Required (JWT token)
**Query Params:**
- `status` - filter by 'pending', 'accepted', 'rejected' (optional)
- `limit` - results per page (default: 50)
- `offset` - pagination offset (default: 0)

**Response:**
```json
{
  "invitations": [
    {
      "id": 101,
      "sender_id": user_id,
      "receiver_id": 888,
      "status": "pending",
      "message": "Souhaitez-vous collaborer sur une formation...",
      "first_name": "Karim",
      "last_name": "Bennani",
      "email": "karim@dataexperts.tn",
      "company_name": "Data Experts Consulting",
      "created_at": "2025-11-23T..."
    }
    // ... more invitations
  ]
}
```

**Mock data:** 3 sample invitations (1 pending, 1 accepted, 1 rejected)

---

### 3. Get Profile Views
**Endpoint:** `GET /api/trainers/profile/views`
**Auth:** Required (JWT token)

**Response:**
```json
{
  "totalViews": 12,
  "monthlyViews": 12,
  "views": [
    {
      "id": 201,
      "viewerType": "company",
      "viewerName": "Tech Solutions Tunisie",
      "date": "2025-11-25T..."
    },
    {
      "id": 202,
      "viewerType": "company",
      "viewerName": "InnovTech",
      "date": "2025-11-24T..."
    }
    // ... more views
  ]
}
```

**Mock data:** 5 company views + guest user views, with total count of 12 views this month

---

### 4. Get Companies That Viewed Profile
**Endpoint:** `GET /api/trainers/profile/views/companies`
**Auth:** Required (JWT token)

**Response:**
```json
{
  "companies": [
    {
      "company_id": 999,
      "company_name": "Tech Solutions Tunisie",
      "user_id": 999,
      "view_count": 5,
      "last_viewed": "2025-11-25T..."
    },
    {
      "company_id": 998,
      "company_name": "InnovTech",
      "user_id": 998,
      "view_count": 3,
      "last_viewed": "2025-11-24T..."
    }
    // ... more companies
  ]
}
```

**Mock data:** 3 companies with realistic view counts

---

### 5. Respond to Invitation
**Endpoint:** `PUT /api/trainers/invitations/:id/respond`
**Auth:** Required (JWT token)
**Body:**
```json
{
  "status": "accepted"
}
```

**Response:**
```json
{
  "invitation": {
    "id": 1,
    "sender_id": 999,
    "receiver_id": user_id,
    "status": "accepted",
    "message": "...",
    "responded_at": "2025-11-26T..."
  }
}
```

---

## Summary

✅ **Invitations Tables** - Already created in database migrations
✅ **Profile Views Table** - Already created in database migrations  
✅ **Received Invitations Endpoint** - Returns real data or mock data
✅ **Sent Invitations Endpoint** - Returns real data or mock data
✅ **Profile Views Endpoint** - Returns real data or mock data
✅ **Profile Views Companies Endpoint** - Returns real data or mock data
✅ **Respond to Invitation Endpoint** - Already working

## Testing

### With cURL:
```bash
# Get received invitations (replace TOKEN with actual JWT)
curl -H "Authorization: Bearer TOKEN" http://localhost:5000/api/trainers/invitations/received

# Get sent invitations
curl -H "Authorization: Bearer TOKEN" http://localhost:5000/api/trainers/invitations/sent

# Get profile views
curl -H "Authorization: Bearer TOKEN" http://localhost:5000/api/trainers/profile/views

# Get companies that viewed profile
curl -H "Authorization: Bearer TOKEN" http://localhost:5000/api/trainers/profile/views/companies

# Respond to invitation
curl -X PUT -H "Authorization: Bearer TOKEN" -H "Content-Type: application/json" \
  -d '{"status":"accepted"}' \
  http://localhost:5000/api/trainers/invitations/1/respond
```

### Frontend Integration:
The frontend `client/src/pages/Interactions.jsx` already calls these endpoints via `client/src/services/trainerService.js`.

All services are wired up and ready to go!
