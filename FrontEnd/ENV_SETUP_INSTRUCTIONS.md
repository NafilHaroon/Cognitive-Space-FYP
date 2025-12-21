# Frontend Environment Setup Instructions

## Create .env.local file

Create a file named `.env.local` in the `FrontEnd` directory with the following content:

```env
# Cloudinary Configuration (from your backend env.md)
VITE_CLOUDINARY_CLOUD_NAME=dh33g6wl0
VITE_CLOUDINARY_API_KEY=334387595961533
VITE_CLOUDINARY_UPLOAD_PRESET=pdf_upload_preset

# Firebase Configuration (from your backend env.md)
VITE_FIREBASE_API_KEY=AIzaSyD3XepS-ZGcMDCExkmqmKTg_DlYFl7Ph8Y
VITE_FIREBASE_AUTH_DOMAIN=cognitivespace000.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=cognitivespace000
VITE_FIREBASE_STORAGE_BUCKET=cognitivespace000.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=113570056134159430770
VITE_FIREBASE_APP_ID=1:113570056134159430770:web:your_app_id

# API Configuration
VITE_API_BASE_URL=http://localhost:5000/api

# Frontend URL
VITE_FRONTEND_URL=http://localhost:5173
```

## Steps to create the file:

1. Navigate to `E:\Cognitive Space\FrontEnd\`
2. Create a new file named `.env.local`
3. Copy and paste the content above into the file
4. Save the file
5. Restart your frontend development server

## What this fixes:

- ✅ Uses your actual Cloudinary cloud name: `dh33g6wl0`
- ✅ Uses your existing PDF upload preset: `pdf_upload_preset`
- ✅ Provides proper API configuration
- ✅ Enables the certification upload functionality

## After creating the file:

1. Stop your frontend server (Ctrl+C)
2. Run `npm run dev` again
3. Try registering as a professional with a PDF file
4. The upload should now work properly!
