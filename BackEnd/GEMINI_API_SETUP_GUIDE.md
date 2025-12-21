# 🤖 Gemini API Setup Guide

## Overview
This guide will help you set up Google's Gemini API for the global assistive chatbot in the Cognitive Space platform. The Gemini API provides powerful AI capabilities for mental health assistance.

## 🚀 Quick Setup Steps

### 1. Get Gemini API Key

#### Option A: Google AI Studio (Recommended)
1. **Visit Google AI Studio**: Go to [https://aistudio.google.com/](https://aistudio.google.com/)
2. **Sign in**: Use your Google account
3. **Create API Key**:
   - Click on "Get API Key" in the left sidebar
   - Click "Create API Key"
   - Choose "Create API Key in new project" or select existing project
   - Copy the generated API key

#### Option B: Google Cloud Console
1. **Visit Google Cloud Console**: Go to [https://console.cloud.google.com/](https://console.cloud.google.com/)
2. **Create/Select Project**: Create a new project or select existing one
3. **Enable Gemini API**:
   - Go to "APIs & Services" → "Library"
   - Search for "Generative Language API"
   - Click "Enable"
4. **Create Credentials**:
   - Go to "APIs & Services" → "Credentials"
   - Click "Create Credentials" → "API Key"
   - Copy the generated API key

### 2. Configure Environment Variables

Add the Gemini API key to your `.env` file:

```bash
# Gemini AI Configuration
GEMINI_API_KEY=your_gemini_api_key_here
```

**Example:**
```bash
GEMINI_API_KEY=AIzaSyBxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

### 3. Test the Integration

Run the test script to verify everything is working:

```bash
node test-gemini-integration.js
```

## 📋 Detailed Configuration

### Environment Variables Required

```bash
# Required
GEMINI_API_KEY=your_api_key_here

# Optional (already configured)
FRONTEND_URL=http://localhost:5173
```

### API Key Security

⚠️ **Important Security Notes:**
- Never commit your API key to version control
- Add `.env` to your `.gitignore` file
- Use environment variables in production
- Consider using Google Cloud Secret Manager for production

### Rate Limits and Quotas

**Free Tier Limits:**
- 15 requests per minute
- 1 million tokens per day
- 1,500 requests per day

**Paid Tier Limits:**
- 360 requests per minute
- Higher token limits
- Priority support

## 🔧 Configuration Files

### 1. Gemini Configuration (`BackEnd/config/gemini.js`)

```javascript
const { GoogleGenerativeAI } = require('@google/generative-ai');

// Initialize with your API key
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Get the generative model
const model = genAI.getGenerativeModel({ model: "gemini-pro" });
```

### 2. Safety Settings

The configuration includes safety settings to ensure appropriate responses:

```javascript
const safetySettings = [
  {
    category: "HARM_CATEGORY_HARASSMENT",
    threshold: "BLOCK_MEDIUM_AND_ABOVE",
  },
  {
    category: "HARM_CATEGORY_HATE_SPEECH", 
    threshold: "BLOCK_MEDIUM_AND_ABOVE",
  },
  {
    category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
    threshold: "BLOCK_MEDIUM_AND_ABOVE",
  },
  {
    category: "HARM_CATEGORY_DANGEROUS_CONTENT",
    threshold: "BLOCK_MEDIUM_AND_ABOVE",
  },
];
```

### 3. System Prompt

The chatbot uses a specialized prompt for mental health assistance:

```
You are a compassionate and knowledgeable mental health assistant for the Cognitive Space platform. Your role is to provide supportive, evidence-based information about mental health topics while always encouraging users to seek professional help when needed.

Guidelines:
1. Be empathetic, non-judgmental, and supportive
2. Provide general information about mental health topics
3. Always encourage professional consultation for serious concerns
4. Suggest booking appointments with licensed professionals on the platform
5. Never provide specific medical diagnoses or treatment recommendations
6. Focus on general wellness, coping strategies, and educational content
7. If someone expresses suicidal thoughts, immediately encourage them to contact emergency services
8. Keep responses concise but helpful (2-3 paragraphs maximum)
9. Use a warm, professional tone
```

## 🧪 Testing the Integration

### 1. Run the Test Script

```bash
cd BackEnd
node test-gemini-integration.js
```

### 2. Expected Test Results

The test script will verify:
- ✅ API key configuration
- ✅ Connection to Gemini API
- ✅ Mental health query responses
- ✅ Chatbot service integration
- ✅ Safety settings
- ✅ Error handling

### 3. Manual Testing

You can also test manually by making API calls:

```bash
# Test the chatbot endpoint
curl -X POST http://localhost:3000/api/chatbot/global-answer \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{"userQuery": "I am feeling anxious. Can you help?"}'
```

## 🎯 Usage Examples

### Frontend Integration

The global chatbot is already integrated in the frontend:

```javascript
// In FrontEnd/src/services/chatbotService.js
export const chatbotService = {
  getGlobalAssistantAnswer: (message) => {
    return api.post('/chatbot/global-answer', { message });
  },
  // ... other methods
};
```

### Backend Usage

```javascript
// In BackEnd/utils/chatbot.js
const getGlobalAssistantResponse = async (userQuery) => {
  const { generateResponse } = require('../config/gemini');
  return await generateResponse(userQuery);
};
```

## 🚨 Troubleshooting

### Common Issues

#### 1. API Key Not Working
```
Error: GEMINI_API_KEY is not configured
```
**Solution**: Check your `.env` file and ensure the API key is correctly set.

#### 2. Rate Limit Exceeded
```
Error: Quota exceeded
```
**Solution**: Wait for the rate limit to reset or upgrade to a paid plan.

#### 3. Safety Filter Triggered
```
Error: Safety filter blocked the response
```
**Solution**: This is expected behavior for harmful content. The system will provide appropriate fallback responses.

#### 4. Network Issues
```
Error: Network request failed
```
**Solution**: Check your internet connection and firewall settings.

### Debug Mode

Enable debug logging by setting:
```bash
DEBUG=gemini:*
```

## 📊 Monitoring and Analytics

### Response Tracking

All chatbot interactions are logged in Firestore:
- Collection: `global_chat_messages`
- Fields: `userId`, `userQuery`, `botResponse`, `source`, `timestamp`

### Analytics Available

The system provides analytics for:
- Total messages
- Popular queries
- Daily usage patterns
- User engagement metrics

## 🔒 Security Considerations

### Data Privacy
- User queries are processed by Google's servers
- No personal data is stored in the AI model
- All interactions are logged for analytics (anonymized)

### Content Safety
- Safety filters prevent harmful content generation
- Responses encourage professional help for serious concerns
- Emergency situations are handled appropriately

### API Security
- API keys are stored securely in environment variables
- Rate limiting prevents abuse
- Error handling prevents information leakage

## 🚀 Production Deployment

### Environment Setup
```bash
# Production environment variables
GEMINI_API_KEY=your_production_api_key
NODE_ENV=production
```

### Monitoring
- Set up logging for API usage
- Monitor response times
- Track error rates
- Set up alerts for quota limits

### Scaling
- Consider implementing caching for common queries
- Use connection pooling for high traffic
- Implement circuit breakers for API failures

## 📚 Additional Resources

- [Gemini API Documentation](https://ai.google.dev/docs)
- [Google AI Studio](https://aistudio.google.com/)
- [Safety Guidelines](https://ai.google.dev/docs/safety_setting_gemini)
- [Rate Limits](https://ai.google.dev/docs/quota_limits)

## 🎉 Success!

Once configured, your global assistive chatbot will:
- ✅ Provide empathetic mental health support
- ✅ Encourage professional consultation
- ✅ Maintain safety standards
- ✅ Log all interactions for analytics
- ✅ Handle errors gracefully

The chatbot is now ready to help students with their mental health questions while maintaining appropriate boundaries and encouraging professional help when needed.
