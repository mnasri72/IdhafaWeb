# Auth Debugging Guide

## 1. Authentication Middleware Verification

The backend uses **JWT (JSON Web Token)** based authentication.

- **File**: `server/src/middleware/auth.js`
- **Mechanism**: It extracts the token from the `Authorization` header.
- **Format**: Expects `Bearer <token>`.
- **Validation**: Verifies signature using `process.env.JWT_SECRET` and checks if the user exists in the database.

## 2. Frontend Request Verification

Your frontend is correctly configured to send the header.

- **File**: `client/src/services/api.js`
- **Code**:
  ```javascript
  api.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`; // Correct format
    }
    return config;
  });
  ```

## 3. Why 401 Unauthorized?

A 401 error means the server rejected the token. This happens if:

1.  **Token Expired**: The token's interaction time limit has passed.
2.  **Server Restart/Secret Mismatch**: If the server was restarted or running on a different port (e.g., switched from 5000 to 6002) with a different environment context, the `JWT_SECRET` might differ, creating a signature mismatch.
3.  **Invalid Token**: The token string in `localStorage` is malformed or empty.

## 4. Helper: Manual Axios Request Example

You can verify the connection manually using this pattern:

```javascript
/* Test Script (Run in browser console) */
const token = localStorage.getItem("token");
const PORT = 6002; // Ensure this matches your running server

fetch(`http://localhost:${PORT}/api/chat/conversations`, {
  method: "GET",
  headers: {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  },
})
  .then((res) => {
    console.log("Status:", res.status);
    return res.json();
  })
  .then((data) => console.log("Data:", data))
  .catch((err) => console.error("Error:", err));
```

## 5. Solution

Since I have added an **Auto-Redirect** interceptor in `api.js`:
**Please Refresh the Page.**
The application will detect the invalid token, clear it, and redirect you to Login.
**Log In again** to generate a fresh, synchronized token.
