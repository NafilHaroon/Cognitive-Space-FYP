import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { chatbotService } from '../../services/chatbotService';

// Async thunks
export const sendMessage = createAsyncThunk(
  'chatbot/sendMessage',
  async ({ message, userQuery, courseId = null }, { rejectWithValue }) => {
    try {
      let response;
      const queryText = message || userQuery; // Support both parameter names
      
      if (courseId) {
        response = await chatbotService.getCourseChatbotAnswer(queryText, courseId);
      } else {
        response = await chatbotService.getGlobalAssistantAnswer(queryText);
      }
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to send message');
    }
  }
);

export const fetchChatHistory = createAsyncThunk(
  'chatbot/fetchChatHistory',
  async ({ courseId = null }, { rejectWithValue }) => {
    try {
      let response;
      if (courseId) {
        response = await chatbotService.getCourseChatHistory(courseId);
      } else {
        response = await chatbotService.getGlobalChatHistory();
      }
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch chat history');
    }
  }
);

export const getCourseAnswer = createAsyncThunk(
  'chatbot/getCourseAnswer',
  async ({ courseId, query }, { rejectWithValue }) => {
    try {
      const response = await chatbotService.getCourseChatbotAnswer(query, courseId);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to get answer');
    }
  }
);

export const getGlobalAnswer = createAsyncThunk(
  'chatbot/getGlobalAnswer',
  async (query, { rejectWithValue }) => {
    try {
      const response = await chatbotService.getGlobalAssistantAnswer(query);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to get answer');
    }
  }
);

export const fetchCourseChatHistory = createAsyncThunk(
  'chatbot/fetchCourseChatHistory',
  async (courseId, { rejectWithValue }) => {
    try {
      const response = await chatbotService.getCourseChatHistory(courseId);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch chat history');
    }
  }
);

export const fetchGlobalChatHistory = createAsyncThunk(
  'chatbot/fetchGlobalChatHistory',
  async (_, { rejectWithValue }) => {
    try {
      const response = await chatbotService.getGlobalChatHistory();
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch chat history');
    }
  }
);

export const fetchAllChatHistory = createAsyncThunk(
  'chatbot/fetchAllChatHistory',
  async (_, { rejectWithValue }) => {
    try {
      const response = await chatbotService.getAllChatHistory();
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch chat history');
    }
  }
);

const initialState = {
  courseChat: {
    messages: [],
    loading: false,
    error: null,
  },
  globalChat: {
    messages: [],
    loading: false,
    error: null,
  },
  chatHistory: [],
  availableCourses: [],
  loading: false,
  error: null,
};

const chatbotSlice = createSlice({
  name: 'chatbot',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
      state.courseChat.error = null;
      state.globalChat.error = null;
    },
    addCourseMessage: (state, action) => {
      state.courseChat.messages.push(action.payload);
    },
    addGlobalMessage: (state, action) => {
      state.globalChat.messages.push(action.payload);
    },
    clearCourseChat: (state) => {
      state.courseChat.messages = [];
    },
    clearGlobalChat: (state) => {
      state.globalChat.messages = [];
    },
    setCourseChatLoading: (state, action) => {
      state.courseChat.loading = action.payload;
    },
    setGlobalChatLoading: (state, action) => {
      state.globalChat.loading = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      // Get Course Answer
      .addCase(getCourseAnswer.pending, (state) => {
        state.courseChat.loading = true;
        state.courseChat.error = null;
      })
      .addCase(getCourseAnswer.fulfilled, (state, action) => {
        state.courseChat.loading = false;
        state.courseChat.messages.push({
          id: Date.now(),
          type: 'bot',
          content: action.payload.answer,
          timestamp: new Date().toISOString(),
          source: action.payload.source,
          courseTitle: action.payload.courseTitle,
          isTyping: true, // Mark as typing for typewriter effect
        });
      })
      .addCase(getCourseAnswer.rejected, (state, action) => {
        state.courseChat.loading = false;
        state.courseChat.error = action.payload;
      })
      // Get Global Answer
      .addCase(getGlobalAnswer.pending, (state) => {
        state.globalChat.loading = true;
        state.globalChat.error = null;
      })
      .addCase(getGlobalAnswer.fulfilled, (state, action) => {
        state.globalChat.loading = false;
        state.globalChat.messages.push({
          id: Date.now(),
          type: 'bot',
          content: action.payload.answer,
          timestamp: new Date().toISOString(),
          source: action.payload.source,
          isTyping: true, // Mark as typing for typewriter effect
        });
      })
      .addCase(getGlobalAnswer.rejected, (state, action) => {
        state.globalChat.loading = false;
        state.globalChat.error = action.payload;
      })
      // Fetch Course Chat History
      .addCase(fetchCourseChatHistory.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCourseChatHistory.fulfilled, (state, action) => {
        state.loading = false;
        state.courseChat.messages = action.payload.messages;
      })
      .addCase(fetchCourseChatHistory.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Fetch Global Chat History
      .addCase(fetchGlobalChatHistory.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchGlobalChatHistory.fulfilled, (state, action) => {
        state.loading = false;
        // Convert backend format to frontend format
        const messages = action.payload.globalChatHistory?.map(msg => ({
          id: msg.id,
          type: 'bot',
          content: msg.botResponse,
          timestamp: msg.timestamp,
          source: msg.source
        })) || [];
        state.globalChat.messages = messages;
      })
      .addCase(fetchGlobalChatHistory.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Fetch All Chat History
      .addCase(fetchAllChatHistory.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAllChatHistory.fulfilled, (state, action) => {
        state.loading = false;
        state.chatHistory = action.payload.chatHistory;
      })
      .addCase(fetchAllChatHistory.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Send Message
      .addCase(sendMessage.pending, (state, action) => {
        if (action.meta.arg.courseId) {
          state.courseChat.loading = true;
          state.courseChat.error = null;
        } else {
          state.globalChat.loading = true;
          state.globalChat.error = null;
        }
      })
      .addCase(sendMessage.fulfilled, (state, action) => {
        if (action.meta.arg.courseId) {
          state.courseChat.loading = false;
          state.courseChat.messages.push({
            id: Date.now(),
            type: 'bot',
            content: action.payload.answer,
            timestamp: new Date().toISOString(),
            source: action.payload.source,
            courseTitle: action.payload.courseTitle,
            isTyping: true,
          });
        } else {
          state.globalChat.loading = false;
          state.globalChat.messages.push({
            id: Date.now(),
            type: 'bot',
            content: action.payload.answer,
            timestamp: new Date().toISOString(),
            source: action.payload.source,
            isTyping: true,
          });
        }
      })
      .addCase(sendMessage.rejected, (state, action) => {
        if (action.meta.arg.courseId) {
          state.courseChat.loading = false;
          state.courseChat.error = action.payload;
        } else {
          state.globalChat.loading = false;
          state.globalChat.error = action.payload;
        }
      });
  },
});

export const {
  clearError,
  addCourseMessage,
  addGlobalMessage,
  clearCourseChat,
  clearGlobalChat,
  setCourseChatLoading,
  setGlobalChatLoading,
} = chatbotSlice.actions;

export default chatbotSlice.reducer; 