# Critical Fix: Profile Upload Crash

**Date:** 2025-12-23
**Issue:** `POST /api/users/upload-photo` causing persistent 500/Crash with "maximum size is 8191 bytes" error.
**Status:** ✅ RESOLVED

## 🚨 Root Cause Analysis

The server was crashing when handling large base64 strings (1MB+) in the database operations.

- **Error:** "maximum size is 8191 bytes"
- **Context:** likely a Windows buffer limit when passing large strings to the PostgreSQL driver or during internal logging/buffering of the query on this specific environment.
- **Impact:** Immediate crash of the request handler, returning 500 or closing connection.

## 🛠️ Solution Implemented

**Switched to Filesystem Storage Strategy:**

1.  **Decode Base64:** The endpoint now decodes the incoming base64 image data into a binary buffer.
2.  **Save to Disk:** Saves the image to `server/uploads/profile_{userId}_{timestamp}.jpg`.
3.  **Update Database:** Stores only the **URL** (e.g., `/uploads/profile_...`) in the `users.photo_url` column, instead of the 1MB+ base64 string.
4.  **Static Serving:** The `/uploads` directory is already configured in `server.js` to serve these files publicly.

## ✅ Benefits

- **Stability:** Removes the large payload from the DB query, preventing the crash.
- **Performance:** Database is no longer bloated with large image strings.
- **Scalability:** File serving is handled efficiently by Express static middleware.

## 🧪 Verification

- **Reproduction Script:** `reproduce_crash.js` (1MB payload) now returns `Success: true`.
- **Frontend:** User should now see green success toaster and the image should load correctly.

## 📝 Files Modified

- `server/src/routes/users.js` (Complete rewrite of upload-photo endpoint)
