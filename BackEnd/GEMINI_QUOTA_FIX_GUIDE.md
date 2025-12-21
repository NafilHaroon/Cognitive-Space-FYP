# 🤖 Gemini API Quota Fix Guide

## 🚨 Issue Identified

The global chatbot is returning generic error responses because the Gemini API quota has been exceeded. The current API key has reached its daily free tier limit.

**Error Details:**
```
Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 0
```

## ✅ Immediate Fix Applied

I've updated the error handling in `BackEnd/config/gemini.js` to provide a more user-friendly message when quota is exceeded:

```javascript
// Check if it's a quota issue
if (error.message && error.message.includes('quota')) {
  return {
    answer: `I'm currently experiencing high demand and my daily quota has been reached. For immediate mental health support, please consider:\n\n1. Booking an appointment with one of our licensed professionals\n2. Contacting a mental health helpline (988 in the US)\n3. Speaking with a trusted friend or family member\n\nYour wellbeing is important, and I encourage you to seek professional support when needed. I'll be back online tomorrow with fresh capacity.`,
    source: 'Quota Limited Assistant',
    error: 'Quota exceeded'
  };
}
```

## 🔧 Solutions to Restore Full Functionality

### Option 1: Get a New API Key (Recommended for Development)

1. **Visit Google AI Studio**: Go to [https://aistudio.google.com/](https://aistudio.google.com/)
2. **Sign in** with your Google account
3. **Create a new API key**:
   - Click "Get API Key" in the left sidebar
   - Click "Create API Key"
   - Choose "Create API Key in new project"
   - Copy the new API key

4. **Update your .env file**:
   ```bash
   # Replace the existing key
   GEMINI_API_KEY=your_new_api_key_here
   ```

5. **Restart your backend server**:
   ```bash
   cd BackEnd
   npm start
   ```

### Option 2: Upgrade to Paid Plan

1. **Visit Google Cloud Console**: Go to [https://console.cloud.google.com/](https://console.cloud.google.com/)
2. **Enable billing** for your project
3. **Upgrade to paid tier** for higher quotas

### Option 3: Wait for Quota Reset

The free tier quota resets daily. You can wait until tomorrow for the quota to reset automatically.

## 🧪 Testing the Fix

After applying any of the above solutions, test the chatbot:

```bash
cd BackEnd
node -e "require('dotenv').config(); const { generateResponse } = require('./config/gemini'); generateResponse('Hello, test message').then(response => console.log('✅ Success:', response.answer.substring(0, 100) + '...')).catch(error => console.error('❌ Error:', error.message))"
```

## 📊 Current Status

- ✅ **API Key**: Valid and properly configured
- ✅ **Model**: Updated to `gemini-1.5-pro` (supported model)
- ✅ **Error Handling**: Improved with quota-specific messages
- ❌ **Quota**: Exceeded (needs new key or upgrade)

## 🔄 Model Configuration

The model has been updated from `gemini-1.5-flash` to `gemini-1.5-pro` for better compatibility:

```javascript
// BackEnd/config/gemini.js
const model = genAI.getGenerativeModel({ model: "gemini-1.5-pro" });
```

## 🚀 Next Steps

1. **Get a new API key** using Option 1 above
2. **Update the .env file** with the new key
3. **Restart the backend server**
4. **Test the chatbot** in the frontend
5. **Monitor usage** to avoid hitting quotas again

## 📈 Quota Management Tips

- **Free Tier Limits**: 15 requests per minute, 1,500 requests per day
- **Monitor Usage**: Check your usage in Google AI Studio
- **Consider Caching**: Implement response caching for common queries
- **Rate Limiting**: Add client-side rate limiting to prevent abuse

## 🎯 Expected Behavior After Fix

Once the quota issue is resolved, the chatbot should:
- ✅ Respond with actual AI-generated content
- ✅ Provide helpful mental health guidance
- ✅ Maintain safety boundaries
- ✅ Log interactions for analytics

The chatbot will now provide more informative error messages when quota is exceeded, guiding users to alternative support options.
