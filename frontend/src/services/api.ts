import axios from 'axios';
import { getToken } from './storage';
import { API_URL } from '../constants/config';

const api = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
api.interceptors.request.use(
  async (config) => {
    const token = await getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Handle response errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      // Server responded with error status
      console.error('API Error:', error.response.data);
    } else if (error.request) {
      // Request made but no response
      console.error('Network Error:', error.request);
    } else {
      // Something else happened
      console.error('Error:', error.message);
    }
    return Promise.reject(error);
  }
);

// Auth APIs
export const register = async (email: string, password: string, name?: string) => {
  const response = await api.post('/auth/register', { email, password, name });
  return response.data;
};

export const login = async (email: string, password: string) => {
  const response = await api.post('/auth/login', { email, password });
  return response.data;
};

export const getCurrentUser = async () => {
  const response = await api.get('/auth/me');
  return response.data;
};

// Google OAuth APIs
export const googleAuthWithIdToken = async (idToken: string) => {
  const response = await api.post('/auth/google/verify', { idToken });
  return response.data;
};

export const googleAuthWithCode = async (code: string) => {
  const response = await api.post('/auth/google/code', { code });
  return response.data;
};

// Parameter APIs
export const saveParameters = async (parameters: Record<string, string>) => {
  const response = await api.post('/parameters', { parameters });
  return response.data;
};

export const getParameters = async () => {
  const response = await api.get('/parameters');
  return response.data;
};

// Chat APIs
export const sendMessage = async (
  content: string, 
  conversationId?: number,
  initialParameters?: {
    game_type: string;
    game_format: string;
    stakes: string;
    play_mode: string;
    position: string;
    stack_size: string;
    hole_cards: string;
    decision_point: string;
  }
) => {
  const response = await api.post('/chat/message', { 
    content, 
    conversationId,
    initialParameters 
  });
  return response.data;
};

export const getChatHistory = async (conversationId: number) => {
  const response = await api.get(`/chat/history/${conversationId}`);
  return response.data;
};

export const getConversations = async () => {
  const response = await api.get('/chat/conversations');
  return response.data;
};

export const deleteConversation = async (conversationId: number) => {
  const response = await api.delete(`/chat/conversation/${conversationId}`);
  return response.data;
};

export default api;

