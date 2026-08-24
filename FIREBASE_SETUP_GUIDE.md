# Firebase Setup Guide

## Issues Identified

Based on the console errors, there are several Firebase configuration issues that need to be addressed:

### 1. Authentication Errors (400 Status)
The errors `accounts:lookup` and `accounts:signUp` returning 400 status indicate Firebase Auth configuration issues.

### 2. Firestore Permission Denied
Fixed in `firestore.rules` - now allows authenticated users to create audit logs.

### 3. Missing Firestore Index
Added composite index for `audit_logs` collection in `firestore.indexes.json`.

## Required Firebase Console Actions

### Step 1: Verify Firebase Authentication Settings
1. Go to Firebase Console → Authentication → Sign-in method
2. Ensure "Email/Password" is **enabled**
3. Check that the API key in your `.env` file matches the Firebase project

### Step 2: Deploy Firestore Rules and Indexes
Since Firebase CLI is not installed, you have two options:

**Option A: Manual Deployment via Firebase Console**
1. Go to Firebase Console → Firestore Database → Rules
2. Replace the rules with the content from `firestore.rules`
3. Go to Firebase Console → Firestore Database → Indexes
4. Click "Add Index" and add:
   - Collection: `audit_logs`
   - Fields: `department` (ASCENDING), `timestamp` (DESCENDING)

**Option B: Install Firebase CLI and Deploy**
```bash
npm install -g firebase-tools
firebase login
firebase deploy --only firestore
```

### Step 3: Verify Environment Variables
Check your `.env` file contains valid Firebase configuration:
```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

## Testing the Fix

After completing the above steps:

1. Restart your development server: `npm run dev`
2. Try logging in with a valid account
3. Navigate to the staff upload page to verify the context issue is resolved

## Additional Notes

- The AuditLogProvider has been fixed to handle missing auth context gracefully
- All staff routes now properly wrap components with AuditLogProvider
- Firestore rules now allow staff users to create audit logs
- The required Firestore index for audit_logs has been defined

If authentication errors persist, check the Firebase Console → Authentication → Users to ensure users exist and their accounts are active.
