# 🔑 **Service Account Setup Guide for Full Automation**

This guide will walk you through setting up a Google Service Account to enable **fully automated Google Meet creation** and calendar management for your booking system.

## 🎯 **What This Enables**

- ✅ **Fully Automated Google Meet Creation** - No user authentication required
- ✅ **Automatic Calendar Events** - Events created in both professional and student calendars
- ✅ **Backend Automation** - Your server can create meetings 24/7
- ✅ **Professional Integration** - Seamless booking confirmation workflow

## 🚀 **Step-by-Step Setup**

### **Step 1: Access Google Cloud Console**

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Sign in with your Google account
3. Select your project: **`cognitivespace000`**

### **Step 2: Create Service Account**

1. In the left sidebar, click **"IAM & Admin"** → **"Service Accounts"**
2. Click **"+ CREATE SERVICE ACCOUNT"**
3. Fill in the details:

   **Service account name:** `cognitive-space-backend`
   
   **Service account ID:** `cognitive-space-backend@cognitivespace000.iam.gserviceaccount.com`
   
   **Description:** `Backend service account for automated Google Meet creation and calendar management`

4. Click **"Create and Continue"**
5. **Skip role assignment** (click **"Continue"**)
6. Click **"Done"**

### **Step 3: Generate Service Account Key**

1. Click on the service account you just created
2. Go to **"Keys"** tab
3. Click **"Add Key"** → **"Create new key"**
4. Choose **"JSON"** format
5. Click **"Create"**
6. **IMPORTANT:** The JSON file will download automatically - keep it secure!

### **Step 4: Place the Key File**

1. Move the downloaded JSON file to your `BackEnd/` directory
2. **Rename it** to something simple like `service-account-key.json`
3. **IMPORTANT:** Add this file to your `.gitignore` to keep it secure!

### **Step 5: Update Environment Variables**

Add these to your `BackEnd/.env` file:

```bash
# Service Account Configuration
GOOGLE_SERVICE_ACCOUNT_EMAIL=cognitive-space-backend@cognitivespace000.iam.gserviceaccount.com
GOOGLE_SERVICE_ACCOUNT_KEY_PATH=./service-account-key.json
```

### **Step 6: Grant Calendar Permissions**

1. Go to [Google Calendar](https://calendar.google.com/)
2. In the left sidebar, find your calendar
3. Click the three dots next to it → **"Settings and sharing"**
4. Scroll down to **"Share with specific people"**
5. Click **"+ Add people"**
6. Add your service account email: `cognitive-space-backend@cognitivespace000.iam.gserviceaccount.com`
7. Set permission to **"Make changes to events"**
8. Click **"Send"**

## 🔧 **Testing Your Service Account Setup**

### **Test 1: Run the Test Script**

```bash
cd BackEnd
node test-google-setup.js
```

**Expected Output:**
```
✅ Service Account is configured and ready for automation!
   Email: cognitive-space-backend@cognitivespace000.iam.gserviceaccount.com
   Key Path: ./service-account-key.json
```

### **Test 2: Test via Admin Endpoint**

When your backend is running, test:

```bash
GET /api/admin/test-google
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Google API access successful via service_account",
  "serviceAccount": {
    "configured": true,
    "email": "cognitive-space-backend@cognitivespace000.iam.gserviceaccount.com",
    "keyPath": "./service-account-key.json"
  },
  "apiAccess": {
    "success": true,
    "method": "service_account"
  }
}
```

### **Test 3: Test Google Meet Creation**

```bash
POST /api/admin/test-meet
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Google Meet created successfully",
  "meetResult": {
    "meetLink": "https://meet.google.com/abc-defg-hij",
    "eventId": "1234567890",
    "method": "service_account"
  }
}
```

## 🚨 **Common Issues & Solutions**

### **Issue 1: "Service account key file not found"**
- **Solution:** Check the file path in `GOOGLE_SERVICE_ACCOUNT_KEY_PATH`
- **Verify:** File exists in the specified location

### **Issue 2: "Invalid service account credentials"**
- **Solution:** Download a fresh key file from Google Cloud Console
- **Verify:** Key file is not corrupted

### **Issue 3: "Calendar access denied"**
- **Solution:** Complete Step 6 to grant calendar permissions
- **Verify:** Service account email is added to calendar with correct permissions

### **Issue 4: "API not enabled"**
- **Solution:** Ensure Google Calendar API is enabled in your project
- **Verify:** Go to "APIs & Services" → "Enabled APIs & services"

## 📊 **What Happens After Setup**

### **Before Service Account (Limited):**
- ❌ Google Meet creation requires user authentication
- ❌ Calendar events may not sync properly
- ❌ Limited automation capabilities

### **After Service Account (Full Automation):**
- ✅ Google Meet links generated automatically
- ✅ Calendar events created in both calendars
- ✅ Full backend automation
- ✅ Professional booking workflow

## 🔒 **Security Best Practices**

1. **Never commit service account keys to Git**
2. **Add key files to .gitignore**
3. **Use environment variables for configuration**
4. **Regularly rotate service account keys**
5. **Monitor API usage and quotas**

## 📝 **File Structure After Setup**

```
BackEnd/
├── .env                          # Contains service account config
├── service-account-key.json      # Service account key file
├── config/
│   └── google.js                # Updated Google configuration
├── test-google-setup.js         # Test script
└── SERVICE_ACCOUNT_SETUP_GUIDE.md
```

## ✅ **Completion Checklist**

- [ ] Service account created in Google Cloud Console
- [ ] Service account key downloaded and placed in BackEnd/
- [ ] Environment variables updated in .env file
- [ ] Calendar permissions granted to service account
- [ ] Test script runs successfully
- [ ] Admin endpoints return service_account method
- [ ] Google Meet creation works automatically

---

**🎉 Congratulations!** Once you complete these steps, your booking system will have **full Google Meet automation** with automatic calendar integration and professional workflow management.
