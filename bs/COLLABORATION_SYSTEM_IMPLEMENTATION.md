# Trainer-Company Collaboration System Implementation

## Overview
Complete implementation of a collaboration request system between trainers and companies on the AL-IDHAFA platform.

## Features Implemented

### 1. Database Schema

#### Tables Created:
- **collaboration_requests**: Stores collaboration requests from companies to trainers
  - Fields: id, trainer_id, company_id, title, message, status, visibility, created_at, updated_at
  - Status: pending, accepted, rejected
  - Visibility: Controls whether company can see trainer contact info

- **trainer_documents**: Stores trainer uploaded documents (CV, certifications, etc.)
  - Fields: id, trainer_id, file_name, file_path, document_type, file_size, created_at
  - Accessible by companies only if request is accepted with visibility

- **trainer_availability**: Stores trainer availability slots
  - Fields: id, trainer_id, start_date, end_date, notes, created_at
  - Public for companies to view

### 2. Backend API Routes

#### Collaboration Requests (`/api/collaboration/requests`)
- `POST /requests` - Company sends collaboration request to trainer
- `GET /requests/received` - Trainer gets all received requests
- `GET /requests/sent` - Company gets all sent requests
- `PATCH /requests/:id/status` - Trainer updates request status (accept/reject) and visibility

#### Trainer Documents (`/api/collaboration/documents`)
- `POST /documents` - Trainer uploads document (multipart/form-data)
- `GET /documents` - Trainer gets own documents
- `GET /documents/trainer/:trainerId` - Company gets trainer documents (requires accepted request with visibility)
- `DELETE /documents/:id` - Trainer deletes document

#### Trainer Availability (`/api/collaboration/availability`)
- `POST /availability` - Trainer adds availability slot
- `GET /availability` - Trainer gets own availability
- `GET /availability/trainer/:trainerId` - Public endpoint for companies to view trainer availability
- `DELETE /availability/:id` - Trainer deletes availability slot

### 3. Frontend Components

#### Pages Created:

1. **TrainerDashboard** (`/trainer-dashboard`)
   - Three main tabs:
     - **Collaboration Requests**: View and manage received requests
       - Accept with/without visibility
       - Reject requests
       - View company profile
     - **Documents**: Upload and manage documents
       - Support for PDF, DOC, DOCX, JPG, JPEG, PNG
       - Document type categorization (CV, Diplôme, Certification, Autre)
     - **Availability**: Manage availability slots
       - Add date ranges
       - Optional notes
       - Delete slots

2. **CompanyCollaborationHistory** (`/company/collaboration-history`)
   - View all sent collaboration requests
   - Filter by status (all, pending, accepted, rejected)
   - View trainer profiles
   - Access trainer documents (if accepted with visibility)
   - See trainer contact info (if visibility enabled)

#### Components Created:

1. **SendCollaborationRequestModal**
   - Modal for companies to send collaboration requests
   - Fields: mission title, message/description
   - Integrated into TrainersList page

#### Updated Components:

1. **TrainersList**
   - Added "Demande de Collaboration" button for companies
   - Opens SendCollaborationRequestModal
   - Only visible for logged-in companies

### 4. API Service Integration

Added `collaborationAPI` to `/services/api.js`:
```javascript
collaborationAPI.sendRequest(data)
collaborationAPI.getReceivedRequests()
collaborationAPI.getSentRequests()
collaborationAPI.updateRequestStatus(id, status, visibility)
collaborationAPI.uploadDocument(formData)
collaborationAPI.getOwnDocuments()
collaborationAPI.getTrainerDocuments(trainerId)
collaborationAPI.deleteDocument(id)
collaborationAPI.addAvailability(data)
collaborationAPI.getOwnAvailability()
collaborationAPI.getTrainerAvailability(trainerId)
collaborationAPI.deleteAvailability(id)
```

## User Flows

### Company Flow:
1. Browse trainers on TrainersList page
2. Click "Demande de Collaboration" button on trainer card
3. Fill out collaboration request form (title + message)
4. Submit request
5. View request history at `/company/collaboration-history`
6. If accepted with visibility:
   - See trainer contact info (email, phone)
   - Download trainer documents
7. View trainer availability on profile

### Trainer Flow:
1. Access TrainerDashboard at `/trainer-dashboard`
2. View received collaboration requests
3. For each request:
   - View company profile
   - Accept with visibility (company can see contact info + documents)
   - Accept without visibility (contact info hidden)
   - Reject request
4. Upload documents (CV, certifications, etc.)
5. Manage availability slots

## Security Features

- Authentication required for all endpoints
- Role-based access control:
  - Only companies can send requests
  - Only trainers can receive/manage requests
  - Only trainers can upload documents
  - Companies can only access documents if request is accepted with visibility
- File upload validation (type, size)
- SQL injection protection via parameterized queries
- Authorization checks on all operations

## File Upload Configuration

- Upload directory: `uploads/trainer-documents/`
- Max file size: 10MB
- Allowed types: PDF, DOC, DOCX, JPG, JPEG, PNG
- Files stored with unique names: `doc-{timestamp}-{random}.{ext}`

## Database Migrations

Migrations run automatically on server startup via:
- `src/config/collaboration-migrations.js`
- Integrated into main migration runner

## Status Badges

Visual indicators for request status:
- **Pending**: Yellow badge
- **Accepted**: Green badge
- **Rejected**: Red badge

## Next Steps / Enhancements

1. Add email notifications when:
   - Company sends request to trainer
   - Trainer accepts/rejects request

2. Add document preview functionality

3. Add calendar view for trainer availability

4. Add request expiration (auto-reject after X days)

5. Add request messaging/chat system

6. Add analytics dashboard for trainers (request stats)

7. Add company rating system for trainers

8. Export collaboration history to PDF/CSV

## Testing Checklist

- [ ] Company can send collaboration request
- [ ] Trainer receives request notification
- [ ] Trainer can accept with visibility
- [ ] Trainer can accept without visibility
- [ ] Trainer can reject request
- [ ] Company sees correct contact info based on visibility
- [ ] Trainer can upload documents
- [ ] Company can download documents (only if accepted with visibility)
- [ ] Trainer can manage availability
- [ ] Company can view trainer availability
- [ ] All API endpoints return proper error messages
- [ ] File upload validation works
- [ ] Role-based access control enforced

## API Endpoints Summary

```
POST   /api/collaboration/requests
GET    /api/collaboration/requests/received
GET    /api/collaboration/requests/sent
PATCH  /api/collaboration/requests/:id/status

POST   /api/collaboration/documents
GET    /api/collaboration/documents
GET    /api/collaboration/documents/trainer/:trainerId
DELETE /api/collaboration/documents/:id

POST   /api/collaboration/availability
GET    /api/collaboration/availability
GET    /api/collaboration/availability/trainer/:trainerId
DELETE /api/collaboration/availability/:id
```

## Dependencies Added

- `multer` - File upload handling (already in project)
- No new frontend dependencies required

## Configuration Required

1. Ensure `uploads/trainer-documents/` directory exists and is writable
2. Update `.env` if needed for file upload limits
3. Add routes to main navigation menu
4. Update user role permissions if needed

## Deployment Notes

1. Run database migrations (automatic on server start)
2. Ensure upload directory permissions are correct
3. Configure file size limits in nginx/apache if needed
4. Set up backup strategy for uploaded documents
5. Configure CORS for file downloads if frontend is on different domain
