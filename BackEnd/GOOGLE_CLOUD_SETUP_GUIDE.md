# 🔑 Google Cloud Console Setup Guide for Cognitive Space

This guide will walk you through setting up Google Cloud Console to enable Google Meet integration for your booking system.

## 🎯 **What This Enables**

- ✅ **Automatic Google Meet Creation** - Meeting links generated when bookings are confirmed
- ✅ **Calendar Integration** - Professional and student calendars synced
- ✅ **Meeting Reminders** - Automated emails with meet links sent before sessions
- ✅ **Professional Availability Management** - Set working hours and rates

## 🚀 **Step-by-Step Setup**

### **Step 1: Access Google Cloud Console**

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Sign in with your Google account (the same one you use for Gmail)
3. Create a new project or select existing project "cognitivespace000"

### **Step 2: Enable Required APIs**

1. In the left sidebar, click **"APIs & Services"** → **"Library"**
2. Search for and enable these APIs one by one:

   **🔑 Google Calendar API**
   - Search: "Google Calendar API"
   - Click on it and press **"Enable"**
   
   **🔑 Google Meet API** (if available)
   - Search: "Google Meet API"
   - Click on it and press **"Enable"**
   
   **🔑 Google+ API** (for user info)
   - Search: "Google+ API"
   - Click on it and press **"Enable"**

### **Step 3: Create OAuth 2.0 Credentials**

1. Go to **"APIs & Services"** → **"Credentials"**
2. Click **"+ CREATE CREDENTIALS"** → **"OAuth 2.0 Client IDs"**
3. Choose **"Web application"**
4. Fill in the details:

   **Name:** `Cognitive Space Backend`
   
   **Authorized JavaScript origins:**
   - `http://localhost:5173` (for development)
   - `https://yourdomain.com` (for production)
   
   **Authorized redirect URIs:**
   - `http://localhost:5000/api/auth/google/callback` (for development)
   - `https://yourdomain.com/api/auth/google/callback` (for production)

5. Click **"Create"**
6. **IMPORTANT:** Copy the `Client ID` and `Client Secret` - you'll need these!

### **Step 4: Create Service Account (Recommended)**

1. Go to **"APIs & Services"** → **"Credentials"**
2. Click **"+ CREATE CREDENTIALS"** → **"Service Account"**
3. Fill in:
   - **Service account name:** `cognitive-space-backend`
   - **Service account ID:** `cognitive-space-backend@cognitivespace000.iam.gserviceaccount.com`
   - **Description:** `Backend service account for Google APIs`
4. Click **"Create and Continue"**
5. Skip role assignment (click **"Continue"**)
6. Click **"Done"**

### **Step 5: Generate Service Account Key**

1. Click on the service account you just created
2. Go to **"Keys"** tab
3. Click **"Add Key"** → **"Create new key"**
4. Choose **"JSON"** format
5. Click **"Create"**
6. **IMPORTANT:** The JSON file will download automatically - keep it secure!

### **Step 6: Update Your Environment Variables**

Add these to your `BackEnd/.env` file:

```bash
# Google APIs Configuration
GOOGLE_CLIENT_ID=your_actual_client_id_here
GOOGLE_CLIENT_SECRET=your_actual_client_secret_here
GOOGLE_REDIRECT_URI=http://localhost:5000/api/auth/google/callback

# Service Account (if using)
GOOGLE_SERVICE_ACCOUNT_EMAIL=cognitive-space-backend@cognitivespace000.iam.gserviceaccount.com
GOOGLE_SERVICE_ACCOUNT_KEY_PATH=./cognitivespace000-firebase-adminsdk-fbsvc-a839a3001a.json
```

### **Step 7: Grant Calendar Permissions**

1. Go to [Google Calendar](https://calendar.google.com/)
2. In the left sidebar, find your calendar
3. Click the three dots next to it → **"Settings and sharing"**
4. Scroll down to **"Share with specific people"**
5. Click **"+ Add people"**
6. Add your service account email: `cognitive-space-backend@cognitivespace000.iam.gserviceaccount.com`
7. Set permission to **"Make changes to events"**
8. Click **"Send"**

## 🔧 **Testing Your Setup**

### **Test 1: Check API Access**
```bash
# In your backend directory
curl -H "Authorization: Bearer YOUR_TOKEN" \
  "https://www.googleapis.com/calendar/v3/users/me/calendarList"
```

### **Test 2: Create Test Meeting**
```bash
# Test the createGoogleMeet function
curl -X POST http://localhost:5000/api/bookings/test-meet \
  -H "Content-Type: application/json" \
  -d '{"summary":"Test Meeting","startTime":"2024-01-01T10:00:00Z","endTime":"2024-01-01T11:00:00Z"}'
```

## 🚨 **Common Issues & Solutions**

### **Issue 1: "API not enabled"**
- **Solution:** Go back to Step 2 and ensure all APIs are enabled
- **Check:** Go to "APIs & Services" → "Enabled APIs & services"

### **Issue 2: "Invalid credentials"**
- **Solution:** Verify your Client ID and Secret are correct
- **Check:** Ensure no extra spaces in your .env file

### **Issue 3: "Calendar access denied"**
- **Solution:** Complete Step 7 to grant calendar permissions
- **Check:** Verify service account email is added to calendar

### **Issue 4: "Quota exceeded"**
- **Solution:** Check your Google Cloud quotas
- **Check:** Go to "IAM & Admin" → "Quotas"

## 📊 **What Happens After Setup**

### **For Professionals:**
1. Set availability (days, times, hourly rate)
2. Students can see available slots and prices
3. When booking is confirmed, Google Meet is automatically created
4. Meeting link sent via email to both parties

### **For Students:**
1. Browse professional availability
2. Select date and time slot
3. Complete payment to confirm booking
4. Receive email with meeting details and Google Meet link

### **Automated Features:**
1. **Meeting Creation:** Google Meet links generated automatically
2. **Email Notifications:** Confirmations sent to both parties
3. **Meeting Reminders:** Automated emails 1 hour before session
4. **Calendar Sync:** Events appear in both calendars

## 🔒 **Security Best Practices**

1. **Never commit credentials to Git**
2. **Use environment variables**
3. **Restrict API access to necessary scopes**
4. **Regularly rotate service account keys**
5. **Monitor API usage and quotas**

## 📞 **Need Help?**

If you encounter issues:

1. **Check Google Cloud Console logs**
2. **Verify API quotas and billing**
3. **Ensure all APIs are enabled**
4. **Check calendar sharing permissions**
5. **Verify environment variables are correct**

## ✅ **Completion Checklist**

- [ ] Google Cloud project created
- [ ] Calendar API enabled
- [ ] Meet API enabled (if available)
- [ ] OAuth 2.0 credentials created
- [ ] Service account created
- [ ] Service account key downloaded
- [ ] Environment variables updated
- [ ] Calendar permissions granted
- [ ] Test meeting created successfully

---

**🎉 Congratulations!** Once you complete these steps, your booking system will have full Google Meet integration with automated meeting creation and calendar management.
