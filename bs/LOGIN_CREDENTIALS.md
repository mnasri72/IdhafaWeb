# IDHAFA Platform - Default Login Credentials

## Problem Fixed ✅
The login error "Échec de connexion" (Connection failed) for admin, trainer, and company accounts has been resolved.

### Root Cause
- When registering as a trainer or company, accounts were created with `is_approved = FALSE` by default
- The login endpoint required `is_approved = TRUE` for non-student roles
- There was no automatic approval mechanism after email verification
- Result: Users couldn't log in even with correct credentials

### Solution Applied
1. **Auto-Approval**: Trainers and companies are now automatically approved upon registration (since email is verified)
2. **Better Error Messages**: Clearer error messages to help users understand approval status
3. **Default Admin Account**: Created during database initialization

---

## Default Accounts for Testing

### Admin Account
- **Email**: `admin@idhafa.com`
- **Password**: `admin123`
- **Role**: Admin
- **Status**: Pre-approved (automatically created with full access)

### Sample Trainer Account
- **Email**: `samir.khalil@example.com`
- **Password**: `trainer123`
- **Role**: Trainer
- **Status**: Pre-approved (created via seed data)

### Sample Company Account
- **Email**: `techcorp@example.com`
- **Password**: `company123`
- **Role**: Company/Enterprise
- **Status**: Pre-approved (created via seed data)

---

## Registration Flow

When new users register through the application:

### For Students
- Email verification required
- Automatic approval: ✓ YES
- Can login immediately after registration

### For Trainers
- Email verification required
- Automatic approval: ✓ YES (new feature)
- Can login immediately after registration

### For Companies/Enterprises
- Email verification required
- Automatic approval: ✓ YES (new feature)
- Can login immediately after registration

### For Admins
- Must be created via direct database insert or admin panel
- Requires explicit `is_approved = TRUE`

---

## How to Log In

1. Go to the Login page
2. Enter email and password
3. Click "Se connecter" (Sign in)
4. You should now have access to your dashboard:
   - **Admin** → AdminDashboard with user/trainer/company management
   - **Trainer** → TrainerProfile with profile management
   - **Company** → CompanyProfile with profile management
   - **Student** → StudentProfile with training and tender browsing

---

## If You Still Get "Échec de la connexion"

### Check These Things:

1. **Email Verification**
   - For new registrations, make sure email verification was completed
   - Check the verification code sent to your email

2. **Account Approval Status** (if manually creating accounts)
   - In the admin panel, check if the account shows as "Approved"
   - Use Admin Dashboard → Users → Approve to activate an account

3. **Server Status**
   - Ensure backend server is running: `npm run dev` in `/server`
   - Ensure frontend can reach backend at `http://localhost:5000`

4. **Database Connection**
   - Check that PostgreSQL is running
   - Check server logs for database connection errors

5. **Credentials**
   - Double-check email and password (case-sensitive)
   - Look for typos in email address

---

## Troubleshooting

### Error: "Account pending approval"
- **Cause**: User account exists but is not approved
- **Solution**: Admin should approve the account in the admin dashboard

### Error: "Invalid credentials"
- **Cause**: Email doesn't exist or password is wrong
- **Solution**: Verify you're using correct email and password

### Can't complete email verification
- **Cause**: Email configuration not working
- **Solution**: Check EMAIL_USER, EMAIL_PASSWORD in `.env` file

---

## For Development & Testing

To reset all accounts and start fresh:

```bash
# In server directory
npm run db:reset

# This will:
# 1. Drop all tables
# 2. Recreate schema with all tables
# 3. Create default admin account
# 4. Seed sample data (trainers, companies, trainings, tenders)
```

---

## Important Notes

- ⚠️ **Default passwords above are for development only**
- 🔐 **Change admin password in production**: `password_change` endpoint
- 📧 **Email verification**: Uses configured SMTP settings from `.env`
- 🔑 **JWT Token**: Valid for duration specified in `JWT_EXPIRE` env variable

---

## Server Configuration

**Backend API Base URL**: `http://localhost:5000`

Make sure these are running:
- PostgreSQL database (default: `localhost:5432`)
- Node.js server (default: `localhost:5000`)
- React frontend (default: `localhost:5174`)

---

Last Updated: November 25, 2025
Issue: Fixed auto-approval for trainers and companies on registration
