# 🔑 Complete Credentials Setup Guide for Cognitive Space

## ✅ Already Configured (Steps 1 & 2 Complete)
- ✅ Firebase Admin SDK Configuration
- ✅ Stripe Payment Configuration  
- ✅ Cloudinary Image Storage Configuration
- ✅ Firebase Service Account JSON file

## 🚀 Remaining Credentials to Configure

### 3. Google OAuth for Google Meet Integration

#### Step 3A: Create Google Cloud Project OAuth Credentials
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Select your project or create a new one
3. Enable APIs:
   - Go to **APIs & Services > Library**
   - Enable **Google Calendar API**
   - Enable **Google Meet API** (if available)
4. Create OAuth 2.0 Credentials:
   - Go to **APIs & Services > Credentials**
   - Click **+ CREATE CREDENTIALS > OAuth 2.0 Client IDs**
   - Choose **Web application**
   - Set **Authorized redirect URIs**: `http://localhost:5000/api/auth/google/callback`
   - For production, add: `https://yourdomain.com/api/auth/google/callback`

#### Step 3B: Update .env file
```bash
GOOGLE_CLIENT_ID=your_actual_client_id_here
GOOGLE_CLIENT_SECRET=your_actual_client_secret_here
```

### 4. Gmail App Password for Email Notifications

#### Step 4A: Enable 2FA on Gmail Account
1. Go to [Google Account Settings](https://myaccount.google.com/)
2. Navigate to **Security**
3. Enable **2-Step Verification** if not already enabled

#### Step 4B: Generate App Password
1. In **Security** settings, find **App passwords**
2. Select app: **Mail**
3. Select device: **Other (custom name)** → Enter "Cognitive Space Backend"
4. Copy the generated 16-character password

#### Step 4C: Update .env file
```bash
EMAIL_USER=cognitivespace74@gmail.com  # ✅ Already updated
EMAIL_PASS=your_16_character_app_password_here
```

### 5. Stripe Webhook Secret for Payment Processing

#### Step 5A: Set up Stripe Webhook
1. Go to [Stripe Dashboard](https://dashboard.stripe.com/)
2. Navigate to **Developers > Webhooks**
3. Click **+ Add endpoint**
4. Set endpoint URL: `http://localhost:5000/api/payments/webhook`
5. For production: `https://yourdomain.com/api/payments/webhook`
6. Select events to listen for:
   - `payment_intent.succeeded`
   - `payment_intent.payment_failed`
   - `checkout.session.completed`
   - `invoice.payment_succeeded`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`

#### Step 5B: Get Webhook Secret
1. After creating the webhook, click on it
2. Copy the **Signing secret** (starts with `whsec_`)

#### Step 5C: Update .env file
```bash
STRIPE_WEBHOOK_SECRET=whsec_your_actual_webhook_secret_here
```

## 🔐 Admin Account Setup

### Create Admin User in Firebase
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project: **cognitivespace000**
3. Go to **Authentication > Users**
4. Click **Add user**
5. Set:
   - **Email**: `cognitivespace74@gmail.com`
   - **Password**: Create a strong password
   - **User UID**: Copy this for the next step

### Create Admin Record in Firestore
1. Go to **Firestore Database**
2. Create a new document in the `users` collection:
   ```json
   {
     "email": "cognitivespace74@gmail.com",
     "name": "Cognitive Space Admin",
     "role": "admin",
     "createdAt": "2025-01-30T00:00:00.000Z",
     "updatedAt": "2025-01-30T00:00:00.000Z",
     "isActive": true
   }
   ```
   - Document ID should be the **User UID** from Authentication

## 🔧 Environment Variables Summary

After completing all steps, your `.env` file should look like this:

```bash
# Server Configuration
PORT=5000
NODE_ENV=development

# Firebase Configuration
FIREBASE_PROJECT_ID="cognitivespace000"
FIREBASE_PRIVATE_KEY_ID="a839a3001a1dd54d7594984d58766577a0b0f646"
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL="firebase-adminsdk-fbsvc@cognitivespace000.iam.gserviceaccount.com"
FIREBASE_CLIENT_ID="113570056134159430770"
FIREBASE_AUTH_URI="https://accounts.google.com/o/oauth2/auth"
FIREBASE_TOKEN_URI="https://oauth2.googleapis.com/token"
FIREBASE_AUTH_PROVIDER_X509_CERT_URL="https://www.googleapis.com/oauth2/v1/certs"
FIREBASE_CLIENT_X509_CERT_URL="https://www.googleapis.com/robot/v1/metadata/x509/firebase-adminsdk-fbsvc%40cognitivespace000.iam.gserviceaccount.com"

# Stripe Configuration
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key
STRIPE_PUBLISHABLE_KEY=pk_test_51RqYhSJEkUWsUtyR6c97LcFEgL9Uw6OPkeQWfzI5i1lsnpZqfoOPjG8aTt8CernNeE4HGAMRfQJDYmEYiYif8KCH00xpmOtAkj
STRIPE_WEBHOOK_SECRET=whsec_your_actual_webhook_secret_here  # ⚠️ NEEDS UPDATE

# Cloudinary Configuration
CLOUDINARY_CLOUD_NAME=dh33g6wl0
CLOUDINARY_API_KEY=334387595961533
CLOUDINARY_API_SECRET=5JR8us996B8mE95AS25dzmH6EGs

# Google APIs Configuration
GOOGLE_CLIENT_ID=your_actual_client_id_here           # ⚠️ NEEDS UPDATE
GOOGLE_CLIENT_SECRET=your_actual_client_secret_here   # ⚠️ NEEDS UPDATE
GOOGLE_REDIRECT_URI=http://localhost:5000/api/auth/google/callback

# Email Configuration (Gmail)
EMAIL_USER=cognitivespace74@gmail.com                 # ✅ UPDATED
EMAIL_PASS=your_16_character_app_password_here        # ⚠️ NEEDS UPDATE

# AI Chatbot API
CHATBOT_API_URL=http://localhost:8000

# JWT Secret
JWT_SECRET=624d3433bd93849c505cb65ae21e1990c6456c18932a71fdcc2de5aecc8f17a17a65d5466eff5e78a8044560f7cdd568d6a8878db8575f83db4932ae0da12ae9

# CORS Configuration
FRONTEND_URL=http://localhost:5173
```

## 🚀 Firebase Security Rules Setup

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project: **cognitivespace000**
3. Go to **Firestore Database > Rules**
4. Copy the content from `BackEnd/firestore-rules.txt`
5. Paste it in the rules editor
6. Click **Publish**

## ✅ Testing the Setup

### Test Backend
```bash
cd "E:\Cognitive Space\BackEnd"
npm install
npm run dev
```

The server should start on `http://localhost:5000`

### Test Health Endpoint
Visit: `http://localhost:5000/health`

Should return:
```json
{
  "status": "OK",
  "timestamp": "2025-01-30T...",
  "environment": "development"
}
```

### Test Admin Login
1. Start your frontend application
2. Try logging in with `cognitivespace74@gmail.com`
3. You should have admin privileges

## 🔍 Troubleshooting

### Common Issues:

1. **Email not sending**: Check Gmail app password is correct
2. **Google Meet not working**: Ensure Calendar API is enabled
3. **Stripe webhooks failing**: Verify webhook URL and secret
4. **Firebase auth issues**: Check service account permissions
5. **Admin access denied**: Verify user role is set to "admin" in Firestore

### Debug Commands:
```bash
# Check environment variables
node -e "console.log(process.env.EMAIL_USER)"

# Test Firebase connection
node -e "const admin = require('./config/firebase'); console.log('Firebase initialized:', !!admin.db);"

# Test Stripe connection
node -e "const stripe = require('./config/stripe'); console.log('Stripe initialized:', !!stripe);"
```

## 📞 Support

If you encounter any issues:
1. Check the console logs for specific error messages
2. Verify all environment variables are set correctly
3. Ensure all required APIs are enabled in Google Cloud Console
4. Check Firebase project permissions

---
**Next Steps**: Once all credentials are configured, proceed with frontend configuration and testing the complete application flow.
