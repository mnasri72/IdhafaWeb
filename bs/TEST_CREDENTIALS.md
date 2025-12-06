# 🔐 Test Credentials - AL-IDHAFA Platform

All user credentials have been fixed and are now working correctly.

## 📋 Login Credentials

### Admin Account
- **Email:** `admin@idhafa.com`
- **Password:** `password123`
- **Role:** Admin
- **Access:** Full platform administration

### Student Account
- **Email:** `student@example.com`
- **Password:** `student123`
- **Role:** Student
- **Access:** Browse trainings, view trainers, apply to tenders

### Company Account
- **Email:** `techcorp@example.com`
- **Password:** `company123`
- **Role:** Company
- **Company Name:** TechCorp Solutions
- **Access:** Post tenders, view trainers, request consultations

### Trainer Accounts

All trainers use the same password: `trainer123`

1. **Samir Khalil** - Web Development
   - Email: `samir.khalil@example.com`
   - Specialties: Angular, React, Node.js, TypeScript

2. **Fatma Ben Ali** - Data Science & AI
   - Email: `fatma.ben@example.com`
   - Specialties: Python, Data Science, Machine Learning, TensorFlow

3. **Mohamed Gharbi** - Cybersecurity
   - Email: `mohamed.gharbi@example.com`
   - Specialties: Cybersécurité, Ethical Hacking, Pentesting, OWASP

4. **Amira Sassi** - UI/UX Design
   - Email: `amira.sassi@example.com`
   - Specialties: UI/UX Design, Figma, Adobe XD, Design Thinking

5. **Karim Trabelsi** - DevOps
   - Email: `karim.trabelsi@example.com`
   - Specialties: DevOps, Docker, Kubernetes, CI/CD, AWS

6. **Leila Mezghani** - Project Management
   - Email: `leila.mezghani@example.com`
   - Specialties: Gestion de Projet, Scrum, Agile, Product Management

## 🚀 Quick Start

1. Make sure your server is running:
   ```bash
   cd server
   npm start
   ```

2. Make sure your client is running:
   ```bash
   cd client
   npm run dev
   ```

3. Navigate to `http://localhost:5173`

4. Click "Se connecter" (Login)

5. Use any of the credentials above to login

## ✅ What Was Fixed

- All user passwords were re-hashed with bcrypt
- Student account was created (didn't exist before)
- All accounts are verified and approved
- Database credentials are properly configured

## 🔧 Technical Details

- **Database:** PostgreSQL (idhafa_nour)
- **Password Hashing:** bcrypt with 10 salt rounds
- **JWT Secret:** Configured in server/.env
- **Server Port:** 5000
- **Client Port:** 5173

## 📝 Notes

- All accounts are pre-approved and verified
- Students don't require approval to login
- Companies and trainers are already approved
- You can register new accounts through the registration page
