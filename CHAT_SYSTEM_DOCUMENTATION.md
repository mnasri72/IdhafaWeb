# Chat System Implementation

## Overview

A complete chat system has been implemented between Enterprises (Companies) and Trainers (Formateurs).

## Features Implemented

### 1. Database Schema

- **conversations** table: Stores chat conversations between companies and trainers

  - `id`: Primary key
  - `company_id`: Reference to companies table
  - `trainer_id`: Reference to trainers table
  - `created_at`, `updated_at`: Timestamps
  - Unique constraint on (company_id, trainer_id) to prevent duplicates

- **messages** table: Stores individual messages
  - `id`: Primary key
  - `conversation_id`: Reference to conversations table
  - `sender_id`: Reference to users table
  - `content`: Message text
  - `created_at`: Timestamp
  - Indexed on (conversation_id, created_at) for fast queries

### 2. Backend API Routes (src/routes/chat.js)

All routes are protected with authentication middleware.

- **GET /api/chat/conversations**

  - Returns all conversations for the authenticated user
  - Includes last message and participant info
  - Works for both companies and trainers

- **GET /api/chat/conversations/:id/messages**

  - Returns all messages for a specific conversation
  - Verifies user has access to the conversation
  - Returns messages in chronological order

- **POST /api/chat/conversations/:id/messages**

  - Sends a new message in a conversation
  - Validates content and access permissions
  - Updates conversation timestamp

- **POST /api/chat/conversations**
  - Creates a new conversation between company and trainer
  - Returns existing conversation if already exists
  - Used internally when invitations are accepted

### 3. Auto-Conversation Creation

Modified `PUT /api/trainers/invitations/:id/respond` to automatically create a conversation when a trainer accepts an invitation from a company.

### 4. Frontend Chat Component (components/Chat.jsx)

Features:

- **Split view**: Conversations list on the left, active chat on the right
- **Real-time updates**: Auto-refreshes messages every 5 seconds
- **Auto-scroll**: Automatically scrolls to newest messages
- **User-friendly UI**:
  - Visual distinction between sent and received messages
  - Profile pictures/avatars for participants
  - Timestamps on messages
  - Loading and empty states

### 5. Navigation Integration

Added "Messages" link in the main navigation bar for:

- Companies (role: 'company')
- Trainers (role: 'trainer')

Link is only visible to authenticated users with these roles.

### 6. Routing

Added protected route at `/chat` that:

- Requires authentication
- Only accessible to companies and trainers
- Renders the Chat component

## Usage Instructions

### For Companies:

1. Navigate to Messages from the top navigation
2. See list of trainers they've had interactions with
3. Click on a trainer to view conversation
4. Send messages using the text input at the bottom

### For Trainers:

1. Navigate to Messages from the top navigation
2. See list of companies that invited them
3. Click on a company to view conversation
4. Send messages using the text input at the bottom

### Automatic Conversation Creation:

1. Company invites a trainer
2. Trainer goes to "Invitations & Interactions"
3. Trainer accepts the invitation
4. A conversation is automatically created
5. Both parties can now chat by going to Messages

## Technical Details

- Messages are stored permanently in the database
- Auto-refresh every 5 seconds keeps conversations up-to-date
- Responsive design works on all screen sizes
- Proper error handling for failed message sends
- Access control ensures users can only see their own conversations

## Files Modified/Created

### Backend:

- `/server/src/routes/chat.js` (NEW)
- `/server/src/routes/trainers.js` (MODIFIED - invitation response)
- `/server/src/server.js` (MODIFIED - added chat routes)

### Frontend:

- `/client/src/components/Chat.jsx` (NEW)
- `/client/src/components/Layout.jsx` (MODIFIED - added Messages link)
- `/client/src/App.jsx` (MODIFIED - added chat route)

### Database:

- `conversations` table (NEW)
- `messages` table (NEW)
- Index on messages for performance (NEW)

## Future Enhancements

Potential improvements for the future:

- WebSocket integration for real-time messaging (no need to refresh)
- Read/unread message indicators
- Typing indicators
- File/image attachments
- Message search functionality
- Notification badges for unread messages
- Message deletion/editing
- Emoji support
