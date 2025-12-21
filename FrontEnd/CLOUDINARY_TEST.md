# Cloudinary Configuration Test

## Quick Test to Verify Environment Variables

Add this temporary code to your RegisterPage.jsx to test if the environment variables are being read correctly:

```javascript
// Add this at the top of your RegisterPage component, after the imports
console.log('Environment Variables Test:');
console.log('VITE_CLOUDINARY_CLOUD_NAME:', import.meta.env.VITE_CLOUDINARY_CLOUD_NAME);
console.log('VITE_CLOUDINARY_UPLOAD_PRESET:', import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET);
console.log('All env vars:', import.meta.env);
```

## Expected Output After Creating .env.local:

```
Environment Variables Test:
VITE_CLOUDINARY_CLOUD_NAME: dh33g6wl0
VITE_CLOUDINARY_UPLOAD_PRESET: pdf_upload_preset
All env vars: {VITE_CLOUDINARY_CLOUD_NAME: "dh33g6wl0", ...}
```

## If you see undefined values:

1. Make sure `.env.local` file exists in `FrontEnd` directory
2. Make sure the file content is exactly as shown in ENV_SETUP_INSTRUCTIONS.md
3. Restart your development server completely
4. Check that the file is named `.env.local` (not `.env` or `.env.local.txt`)

## Remove this test code after verification

Once you confirm the environment variables are working, remove the console.log statements from your RegisterPage.jsx.
