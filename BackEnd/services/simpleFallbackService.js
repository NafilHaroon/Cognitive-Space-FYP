class SimpleFallbackService {
  constructor() {
    this.isAvailable = true;
    this.responses = {
      greeting: [
        "Hello! I'm here to help with mental health support. While I'm experiencing technical difficulties, I can still provide guidance.",
        "Hi there! I understand you're looking for support. Let me help you with some resources.",
        "Hello! I'm your mental health assistant. Even though I'm having some technical issues, I'm here to help."
      ],
      anxiety: [
        "I understand you're feeling anxious. Here are some immediate strategies:\n\n• **Breathing exercises**: Try 4-7-8 breathing (inhale 4, hold 7, exhale 8)\n• **Grounding technique**: Name 5 things you can see, 4 you can touch, 3 you can hear, 2 you can smell, 1 you can taste\n• **Professional help**: Consider booking an appointment with our licensed professionals\n• **Crisis support**: Call 988 (US) or your local mental health helpline",
        "Anxiety can be overwhelming, but there are ways to manage it:\n\n• **Mindfulness**: Practice present-moment awareness\n• **Physical activity**: Even a short walk can help\n• **Limit caffeine**: Reduce stimulants that can worsen anxiety\n• **Professional support**: Our verified professionals can provide personalized strategies",
        "Feeling anxious is completely normal. Here's what can help:\n\n• **Progressive muscle relaxation**: Tense and release each muscle group\n• **Journaling**: Write down your thoughts and feelings\n• **Social support**: Reach out to trusted friends or family\n• **Professional guidance**: Book a session with one of our mental health experts"
      ],
      depression: [
        "I hear that you're struggling with depression. Remember, you're not alone:\n\n• **Professional help**: This is crucial - consider booking an appointment\n• **Crisis support**: Call 988 (US) or your local emergency number\n• **Self-care**: Maintain basic routines like eating and sleeping\n• **Social connection**: Stay connected with supportive people",
        "Depression can feel overwhelming, but help is available:\n\n• **Therapy**: Professional counseling can make a significant difference\n• **Medication**: Consult with a healthcare provider if needed\n• **Lifestyle changes**: Regular exercise, good sleep, and nutrition help\n• **Support groups**: Connect with others who understand",
        "Depression is treatable, and recovery is possible:\n\n• **Seek professional help**: Our licensed professionals are here to support you\n• **Emergency resources**: Use crisis helplines if you're in immediate danger\n• **Small steps**: Focus on small, achievable goals each day\n• **Hope**: Remember that feelings are temporary, even when they don't feel that way"
      ],
      stress: [
        "Stress management is important for your wellbeing:\n\n• **Time management**: Break tasks into smaller, manageable pieces\n• **Relaxation techniques**: Try deep breathing, meditation, or yoga\n• **Boundaries**: Learn to say no when you're overwhelmed\n• **Professional support**: Our experts can teach you effective stress management strategies",
        "Managing stress effectively can improve your quality of life:\n\n• **Physical activity**: Regular exercise helps reduce stress hormones\n• **Healthy habits**: Good sleep, nutrition, and hydration\n• **Mindfulness**: Practice being present in the moment\n• **Professional guidance**: Book a session to learn personalized stress management techniques",
        "Stress is a normal part of life, but it can be managed:\n\n• **Problem-solving**: Address stressors directly when possible\n• **Relaxation**: Find activities that help you unwind\n• **Social support**: Don't hesitate to ask for help\n• **Professional help**: Our mental health professionals can provide effective strategies"
      ],
      general: [
        "I'm here to support your mental health journey. While I'm experiencing technical difficulties, here are some resources:\n\n• **Professional help**: Book an appointment with our licensed professionals\n• **Crisis support**: Call 988 (US) or your local mental health helpline\n• **Self-care**: Practice activities that bring you joy and relaxation\n• **Community**: Connect with supportive friends and family",
        "Your mental health matters, and help is available:\n\n• **Immediate support**: Contact a mental health professional\n• **Emergency resources**: Use crisis helplines if you're in danger\n• **Self-help**: Practice mindfulness, exercise, and healthy habits\n• **Professional guidance**: Our verified experts can provide personalized support",
        "I understand you're seeking mental health support:\n\n• **Professional care**: Consider booking a session with our licensed professionals\n• **Crisis intervention**: Call emergency services if you're in immediate danger\n• **Wellness practices**: Focus on sleep, nutrition, exercise, and social connection\n• **Hope**: Remember that help is available and recovery is possible"
      ]
    };
  }

  async getResponse(userQuery) {
    try {
      console.log('🤖 Getting response from simple fallback service...');
      
      const query = userQuery.toLowerCase();
      let responseCategory = 'general';
      
      // Simple keyword matching
      if (query.includes('hello') || query.includes('hi') || query.includes('hey')) {
        responseCategory = 'greeting';
      } else if (query.includes('anxious') || query.includes('anxiety') || query.includes('worried') || query.includes('nervous')) {
        responseCategory = 'anxiety';
      } else if (query.includes('depressed') || query.includes('depression') || query.includes('sad') || query.includes('hopeless')) {
        responseCategory = 'depression';
      } else if (query.includes('stress') || query.includes('stressed') || query.includes('overwhelmed') || query.includes('pressure')) {
        responseCategory = 'stress';
      }
      
      // Get a random response from the appropriate category
      const responses = this.responses[responseCategory];
      const randomResponse = responses[Math.floor(Math.random() * responses.length)];
      
      return {
        answer: randomResponse,
        source: 'Simple Fallback Assistant',
        model: 'Rule-based'
      };
      
    } catch (error) {
      console.error('❌ Error in simple fallback service:', error);
      
      return {
        answer: "I'm experiencing technical difficulties, but your mental health is important. Please consider:\n\n1. Booking an appointment with one of our licensed professionals\n2. Contacting a mental health helpline (988 in the US)\n3. Speaking with a trusted friend or family member\n\nYour wellbeing matters, and help is available.",
        source: 'Emergency Fallback',
        error: error.message
      };
    }
  }

  async healthCheck() {
    return {
      status: 'healthy',
      message: 'Simple fallback service is working',
      serviceAvailable: this.isAvailable
    };
  }
}

// Create singleton instance
const simpleFallbackService = new SimpleFallbackService();

module.exports = simpleFallbackService;
