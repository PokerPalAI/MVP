# PokerPal 🎰

An AI-powered poker coaching assistant that helps players analyze hands and improve their game through guided conversations and intelligent analysis.

## 📋 Overview

PokerPal is a cross-platform mobile application that leverages AI to provide personalized poker coaching. The app uses a context-gathering approach to collect detailed hand information before providing strategic analysis, ensuring more accurate and actionable advice.

## 🚀 Tech Stack

### Frontend

- **[Expo](https://expo.dev/)** (v54.0.13)
  - Managed workflow for React Native development
  - Provides unified tooling for building, deploying, and testing across iOS, Android, and web
  - Simplifies native module integration and OTA updates
  
- **[React Native](https://reactnative.dev/)** (v0.81.4)
  - Cross-platform mobile development framework
  - Enables true native mobile apps from a single JavaScript codebase
  - Provides excellent performance and native look-and-feel on iOS and Android
  - **Why portability matters**: Write once, deploy to iOS, Android, and web without maintaining separate codebases

- **[React Navigation](https://reactnavigation.org/)** (v7.x)
  - Native stack and tab navigation for seamless routing
  - Handles authentication flows and nested navigation patterns

- **[Expo Auth Session](https://docs.expo.dev/versions/latest/sdk/auth-session/)**
  - Secure OAuth 2.0 authentication flow
  - Handles Google Sign-In with proper redirect handling

- **[AsyncStorage](https://react-native-async-storage.github.io/async-storage/)**
  - Persistent local storage for user preferences and session data
  - Asynchronous, unencrypted key-value storage system

### Backend

- **[Node.js](https://nodejs.org/)** with **[Express](https://expressjs.com/)** (v4.18.2)
  - Fast, minimalist web framework for building RESTful APIs
  - Handles HTTP requests, middleware, and routing

- **[Supabase](https://supabase.com/)** (@supabase/supabase-js v2.75.0)
  - Open-source Firebase alternative with PostgreSQL database
  - **Vector Database Storage**: Stores conversation embeddings for semantic search
  - **Retrieval-Augmented Generation (RAG)**: Enables context-aware responses by retrieving relevant past conversations
  - **User Memory**: Maintains long-term user context (preferences, playing style, hand history) to personalize coaching
  - **pgvector Extension**: Provides vector similarity search capabilities for finding related hands and patterns

- **[PostgreSQL](https://www.postgresql.org/)** with **[pg](https://node-postgres.com/)** (v8.16.3)
  - Relational database for storing user data, conversations, and hand review contexts
  - Supports complex queries and transactions

- **[pgvector](https://github.com/pgvector/pgvector)** (v0.2.1)
  - PostgreSQL extension for vector similarity search
  - Powers the RAG system by enabling semantic search on conversation embeddings

- **[OpenAI API](https://platform.openai.com/docs/api-reference)** (openai v4.20.0)
  - **GPT-4o-mini**: Generates intelligent, context-aware coaching responses
  - **Embeddings**: Creates vector representations of conversations for semantic search
  - **Contextual Analysis**: Provides detailed hand analysis based on game theory optimal (GTO) and exploitative strategies
  - Powers the core AI coaching functionality

- **[Google OAuth](https://developers.google.com/identity)** (google-auth-library v10.4.0)
  - Secure authentication using Google accounts
  - Simplifies user onboarding and improves security

- **[JWT](https://jwt.io/)** (jsonwebtoken v9.0.2)
  - Stateless authentication tokens
  - Secure session management

- **[bcrypt](https://www.npmjs.com/package/bcrypt)** (v5.1.1)
  - Password hashing for secure credential storage
  - Protection against rainbow table attacks

- **[Helmet](https://helmetjs.github.io/)** (v7.1.0)
  - Security middleware that sets various HTTP headers
  - Protects against common web vulnerabilities

## ✨ Key Features

### 🎯 Guided Hand Review System
- **Context Collection**: Systematically gathers 8 key parameters (game type, stakes, position, cards, etc.)
- **Smart Extraction**: Automatically extracts information from natural language input
- **Profile Defaults**: Pre-fills common settings from user profile to speed up reviews
- **Progressive Questioning**: Only asks for missing information

### 🤖 AI-Powered Analysis
- **RAG-Enhanced Responses**: Retrieves relevant past hands and patterns for contextual advice
- **Vector Similarity Search**: Finds similar situations from hand history
- **Memory Persistence**: Remembers user preferences, playing style, and learning progress
- **Personalized Coaching**: Adapts advice based on user's skill level and goals

### 🔐 Secure Authentication
- Google OAuth integration
- JWT-based session management
- Encrypted password storage

### 💬 Conversation Management
- Multiple conversation threads
- Conversation history with timestamps
- Delete and manage conversations

### ⚙️ User Profiles
- Customizable default parameters
- Playing preferences (stakes, game types, etc.)
- Personal goals and interests

## 📦 Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v18.x or higher) - [Download](https://nodejs.org/)
- **npm** (comes with Node.js) or **yarn**
- **Expo CLI** (optional, will be installed via npx)
- **iOS Simulator** (for Mac users) or **Android Studio** (for Android development)
- **Expo Go app** (for testing on physical devices) - [iOS](https://apps.apple.com/app/expo-go/id982107779) | [Android](https://play.google.com/store/apps/details?id=host.exp.exponent)

### Required Accounts & API Keys

1. **OpenAI Account** - [Sign up](https://platform.openai.com/signup)
   - Create an API key from the [API keys page](https://platform.openai.com/api-keys)
   - Ensure you have credits available

2. **Supabase Account** - [Sign up](https://supabase.com/)
   - Create a new project
   - Get your project URL and keys from Settings → API
   - Enable pgvector extension in Database → Extensions

3. **Google Cloud Console** (for OAuth) - [Console](https://console.cloud.google.com/)
   - Create a new project
   - Enable Google+ API
   - Create OAuth 2.0 credentials
   - Add authorized redirect URIs

## 🛠️ Installation

### 1. Clone the Repository

```bash
git clone <your-repo-url>
cd PokerPal
```

### 2. Install Backend Dependencies

```bash
cd backend
npm install
```

### 3. Install Frontend Dependencies

```bash
cd ../frontend
npm install
```

## ⚙️ Configuration

### Backend Environment Setup

1. **Create `.env` file in the `backend` directory**

```bash
cd backend
cp env.example .env
```

2. **Edit the `.env` file with your credentials**

```env
PORT=3000
OPENAI_API_KEY=sk-proj-xxxxxxxxxxxxxxxxxxxxx
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
NODE_ENV=development

# Google OAuth Configuration
GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-google-client-secret

# Supabase Configuration
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_KEY=your-supabase-service-role-key
SUPABASE_DB_URL=postgresql://postgres:[password]@db.[project].supabase.co:5432/postgres
```

### Frontend Configuration

The frontend uses `src/constants/config.ts` for API configuration. Update the backend URL if needed:

```typescript
// frontend/src/constants/config.ts
export const API_URL = 'http://localhost:3000';
```

For physical device testing, replace `localhost` with your computer's local IP address:

```typescript
export const API_URL = 'http://192.168.x.x:3000';
```

### Supabase Database Setup

1. **Enable pgvector extension**
   - Go to your Supabase Dashboard → Database → Extensions
   - Search for "vector" and enable the pgvector extension

2. **Run migrations** (if provided) or create tables manually
   - Tables needed: users, conversations, messages, user_parameters, hand_review_context

3. **Configure RLS (Row Level Security)** policies for data protection

## 🚀 Running the Application

### Start the Backend Server

```bash
cd backend
npm start
```

The backend will start on `http://localhost:3000`

For development with auto-reload:
```bash
npm run dev
```

### Start the Frontend App

In a **new terminal window**:

```bash
cd frontend
npm start
```

This will start the Expo development server. You'll see a QR code and options to:

- Press `i` - Open iOS Simulator (Mac only)
- Press `a` - Open Android Emulator (requires Android Studio setup)
- Press `w` - Open in web browser
- Scan QR code with Expo Go app on your physical device

### Running on Physical Devices

1. **Install Expo Go** on your device
   - iOS: [App Store](https://apps.apple.com/app/expo-go/id982107779)
   - Android: [Play Store](https://play.google.com/store/apps/details?id=host.exp.exponent)

2. **Ensure your device and computer are on the same WiFi network**

3. **Update the API_URL** in `frontend/src/constants/config.ts` with your computer's local IP

4. **Scan the QR code** displayed in the terminal with the Expo Go app

## 📁 Project Structure

```
PokerPal/
├── backend/
│   ├── server.js                 # Express server entry point
│   ├── env.example               # Environment variables template
│   ├── src/
│   │   ├── config/
│   │   │   └── database.js       # PostgreSQL connection pool
│   │   ├── controllers/          # Route handlers
│   │   │   ├── authController.js
│   │   │   ├── chatController.js
│   │   │   ├── googleAuthController.js
│   │   │   └── parameterController.js
│   │   ├── middleware/
│   │   │   └── auth.js           # JWT authentication middleware
│   │   ├── routes/               # API route definitions
│   │   │   ├── auth.js
│   │   │   ├── chat.js
│   │   │   ├── googleAuth.js
│   │   │   └── parameters.js
│   │   └── services/
│   │       ├── handReviewService.js  # Hand review context logic
│   │       └── openaiService.js      # OpenAI API integration
│   └── package.json
│
├── frontend/
│   ├── app/
│   │   ├── _layout.tsx           # Root layout
│   │   └── index.tsx             # Entry point
│   ├── src/
│   │   ├── components/           # Reusable UI components
│   │   │   ├── ChatInput.tsx
│   │   │   ├── ConversationSidebar.tsx
│   │   │   ├── GoogleSignInButton.tsx
│   │   │   ├── HandReviewModal.tsx
│   │   │   └── MessageBubble.tsx
│   │   ├── constants/
│   │   │   └── config.ts         # API configuration
│   │   ├── contexts/
│   │   │   └── AuthContext.tsx   # Authentication state management
│   │   ├── navigation/
│   │   │   └── AppNavigator.tsx  # Navigation structure
│   │   ├── screens/              # Main app screens
│   │   │   ├── ChatScreen.tsx
│   │   │   ├── LoginScreen.tsx
│   │   │   ├── OnboardingScreen.tsx
│   │   │   └── SettingsScreen.tsx
│   │   └── services/             # API and storage services
│   │       ├── api.ts
│   │       ├── googleAuth.ts
│   │       └── storage.ts
│   ├── app.json                  # Expo configuration
│   └── package.json
│
└── README.md                     # This file
```

## 🔧 Development

### Mock Mode

The backend includes a mock mode for testing without OpenAI credits. In `backend/src/services/openaiService.js`, set:

```javascript
const USE_MOCK = true; // Set to false when you have OpenAI credits
```

Mock mode provides simulated responses for testing the hand review flow.

### Available Scripts

**Backend:**
- `npm start` - Start production server
- `npm run dev` - Start development server with auto-reload

**Frontend:**
- `npm start` - Start Expo development server
- `npm run android` - Open Android emulator
- `npm run ios` - Open iOS simulator
- `npm run web` - Open in web browser
- `npm run lint` - Run ESLint

## 🐛 Troubleshooting

### Backend won't start
- Ensure PostgreSQL connection is working (check SUPABASE_DB_URL)
- Verify all environment variables are set
- Check if port 3000 is available

### Frontend can't connect to backend
- Update API_URL in `frontend/src/constants/config.ts`
- Use local IP instead of localhost for physical devices
- Ensure backend server is running

### OpenAI API errors
- Verify API key is correct
- Check if you have available credits
- Review rate limits

### Expo app not opening
- Clear Expo cache: `npx expo start --clear`
- Restart development server
- Update Expo Go app to latest version

## 📝 API Documentation

### Authentication Endpoints

- `POST /api/auth/register` - Create new account
- `POST /api/auth/login` - Login with email/password
- `POST /api/auth/google` - Authenticate with Google OAuth

### Chat Endpoints

- `GET /api/chat/conversations` - List user conversations
- `POST /api/chat/conversations` - Create new conversation
- `GET /api/chat/conversations/:id/messages` - Get conversation messages
- `POST /api/chat/conversations/:id/messages` - Send message
- `DELETE /api/chat/conversations/:id` - Delete conversation

### User Parameters

- `GET /api/parameters` - Get user parameters
- `PUT /api/parameters` - Update user parameters

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- OpenAI for GPT-4 and embeddings API
- Supabase for providing PostgreSQL with pgvector
- Expo team for the amazing development experience
- React Native community for excellent libraries and tools

## 📧 Support

For questions or issues:
- Open an issue on GitHub
- Contact: [your-email@example.com]

---

**Built with ❤️ for poker players who want to improve their game**

