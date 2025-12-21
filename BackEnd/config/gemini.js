const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

// Initialize Gemini AI
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Get the generative model
const model = genAI.getGenerativeModel({ model: "gemini-1.5-pro" });

// Safety settings for mental health content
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

// System prompt for mental health assistant
const SYSTEM_PROMPT = `You are a compassionate and knowledgeable mental health assistant for the Cognitive Space platform. Your role is to provide supportive, evidence-based information about mental health topics while always encouraging users to seek professional help when needed.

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

Remember: You are an assistant, not a replacement for professional mental health care.`;

// Generate response using Gemini
const generateResponse = async (userQuery) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error('GEMINI_API_KEY is not configured');
    }

    const prompt = `${SYSTEM_PROMPT}\n\nUser Question: ${userQuery}\n\nPlease provide a helpful and supportive response.`;

    const result = await model.generateContent({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.7,
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 1024,
      },
      safetySettings: safetySettings,
    });

    const response = await result.response;
    const text = response.text();

    return {
      answer: text,
      source: 'Gemini AI Assistant',
      model: 'gemini-pro'
    };

  } catch (error) {
    console.error('Gemini API error:', error);
    
    // Check if it's a quota issue
    if (error.message && error.message.includes('quota')) {
      console.log('⚠️ Gemini API quota exceeded. Consider upgrading your plan or getting a new API key.');
      return {
        answer: `I'm currently experiencing high demand and my daily quota has been reached. For immediate mental health support, please consider:\n\n1. Booking an appointment with one of our licensed professionals\n2. Contacting a mental health helpline (988 in the US)\n3. Speaking with a trusted friend or family member\n\nYour wellbeing is important, and I encourage you to seek professional support when needed. I'll be back online tomorrow with fresh capacity.`,
        source: 'Quota Limited Assistant',
        error: 'Quota exceeded'
      };
    }
    
    // Fallback response for other errors
    return {
      answer: `I apologize, but I'm experiencing technical difficulties right now. For immediate mental health support, please consider:\n\n1. Booking an appointment with one of our licensed professionals\n2. Contacting a mental health helpline\n3. Speaking with a trusted friend or family member\n\nYour wellbeing is important, and I encourage you to seek professional support when needed.`,
      source: 'Fallback Assistant',
      error: error.message
    };
  }
};

// Test Gemini connection
const testGeminiConnection = async () => {
  try {
    const testResponse = await generateResponse("Hello, this is a test message.");
    console.log('✅ Gemini API connection successful');
    return { success: true, response: testResponse };
  } catch (error) {
    console.error('❌ Gemini API connection failed:', error.message);
    return { success: false, error: error.message };
  }
};

module.exports = {
  generateResponse,
  testGeminiConnection,
  model,
  safetySettings
};
