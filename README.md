# 🧠 Cognitive Space

**AI-Powered Mental Health Platform with Semantic QA System**

A comprehensive mental health platform integrating professional consultation booking, video course management, intelligent chatbot assistance, and advanced semantic question-answering capabilities for psychiatry domain.

---

## 📋 Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Installation & Setup](#installation--setup)
- [Running the Application](#running-the-application)
- [Environment Configuration](#environment-configuration)
- [API Documentation](#api-documentation)
- [Deployment](#deployment)
- [Contributing](#contributing)
- [License](#license)

---

## 🎯 Overview

Cognitive Space is a full-stack mental health platform designed to provide:

1. **Professional Services**: Verified mental health professionals offering consultations
2. **Educational Content**: Video courses on psychology and psychiatry
3. **AI Chatbot**: Intelligent chatbot for instant mental health guidance
4. **Semantic QA System**: Advanced NLP-based question answering for psychiatry domain knowledge

---

## ✨ Key Features

### 🔐 Authentication & Authorization
- Multi-role system (Admin, Professional, Student)
- JWT-based authentication
- Firebase integration for secure user management
- Professional verification workflow

### 💼 Professional Services
- Professional registration with credential verification
- Appointment booking and scheduling
- Video consultation integration
- Revenue management and commission tracking

### 📚 Course Management
- Video course creation and publishing
- Course purchase system with Stripe integration
- Progress tracking and completion certificates
- Cloudinary integration for video storage

### 🤖 AI-Powered Chatbot
- Real-time chat interface
- Context-aware responses
- Integration with Semantic QA system for domain-specific queries
- Conversation history tracking

### 🧠 Semantic QA System (NLP Module)
- **Hybrid Retrieval**: BM25 (sparse) + Dense embeddings (FAISS)
- **Vector Search**: Fast similarity search using FAISS indexes
- **Reranking**: Cross-encoder for precision ranking
- **Answer Generation**: Grounded, citation-backed responses
- **Domain**: Specialized in psychiatry and mental health topics

### 💰 Payment Processing
- Stripe integration for secure payments
- Commission-based revenue sharing (85% professional, 15% platform)
- Wallet management for professionals
- Transaction history and analytics

---

## 🛠️ Tech Stack

### **Backend**
- **Runtime**: Node.js + Express.js
- **Database**: Firebase Firestore
- **Authentication**: Firebase Auth + JWT
- **Payment**: Stripe API
- **File Storage**: Cloudinary
- **Email**: NodeMailer with Gmail SMTP

### **Frontend**
- **Framework**: React 18 + Vite
- **State Management**: Redux Toolkit
- **Routing**: React Router v6
- **Styling**: Tailwind CSS
- **UI Components**: Headless UI, Heroicons
- **HTTP Client**: Axios

### **Semantic QA (Python NLP Module)**
- **Framework**: Flask (REST API server)
- **NLP Models**: 
  - Sentence Transformers (all-MiniLM-L6-v2)
  - Fine-tuned Flan-T5 for answer generation
  - Cross-encoder for reranking
- **Vector Search**: FAISS (Facebook AI Similarity Search)
- **Sparse Retrieval**: BM25 (Okapi)
- **Database**: SQLite for metadata
- **PDF Processing**: PyPDF2, pdfplumber

---

## 📁 Project Structure

```
Cognitive Space/
├── BackEnd/                    # Node.js backend server
│   ├── config/                 # Configuration files
│   ├── controllers/            # Route controllers
│   ├── middleware/             # Auth & validation middleware
│   ├── routes/                 # API routes
│   ├── services/               # Business logic services
│   ├── utils/                  # Utility functions
│   ├── app.js                  # Main application file
│   ├── start-with-stripe.js    # Server entry point with Stripe
│   ├── package.json
│   └── env.example             # Environment variables template
│
├── FrontEnd/                   # React frontend application
│   ├── public/                 # Static assets
│   ├── src/
│   │   ├── components/         # Reusable UI components
│   │   ├── pages/              # Page components
│   │   ├── services/           # API service layer
│   │   ├── store/              # Redux store & slices
│   │   ├── utils/              # Helper functions
│   │   ├── App.jsx             # Root component
│   │   └── main.jsx            # Entry point
│   ├── package.json
│   └── vite.config.js
│
├── semantic-qa-fyp/            # Python NLP semantic QA system
│   ├── src/                    # Source code
│   │   ├── document_processor/ # PDF ingestion & chunking
│   │   ├── embeddings/         # Vector embedding generation
│   │   ├── retrieval/          # Hybrid retrieval (BM25 + Dense)
│   │   ├── generation/         # Answer generation
│   │   └── utils/              # Utilities
│   ├── models/                 # Fine-tuned models
│   ├── faiss_indexes/          # FAISS vector indexes
│   ├── chunks/                 # Processed document chunks
│   ├── run_server.py           # Flask API server
│   ├── requirements.txt        # Python dependencies
│   └── SETUP_GUIDE.md
│
├── Commands.txt                # Quick start commands
├── README.md                   # This file
└── .gitignore
```

---

## 📦 Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v18 or higher) - [Download](https://nodejs.org/)
- **Python** (v3.9 or higher) - [Download](https://www.python.org/)
- **Git** - [Download](https://git-scm.com/)
- **npm** or **yarn** package manager
- **Firebase Account** - [Sign up](https://firebase.google.com/)
- **Stripe Account** - [Sign up](https://stripe.com/)
- **Cloudinary Account** - [Sign up](https://cloudinary.com/)

---

## 🚀 Installation & Setup

### **1. Clone the Repository**

```bash
git clone https://github.com/YOUR_USERNAME/cognitive-space.git
cd cognitive-space
```

### **2. Backend Setup**

```bash
cd BackEnd

# Install dependencies
npm install

# Create environment file
cp env.example .env

# Edit .env file with your credentials (see Environment Configuration section)
# You'll need: Firebase, Stripe, Cloudinary, Gmail SMTP credentials
```

### **3. Frontend Setup**

```bash
cd ../FrontEnd

# Install dependencies
npm install

# Create environment file (if needed)
# Update API base URL in src/config.js if necessary
```

### **4. Semantic QA System Setup (Python)**

```bash
cd ../semantic-qa-fyp

# Create virtual environment
python -m venv venv

# Activate virtual environment
# On Windows:
.\venv\Scripts\Activate.ps1
# On macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Download required models (first run will auto-download)
# Models: all-MiniLM-L6-v2, cross-encoder/ms-marco-MiniLM-L-6-v2
```

---

## ▶️ Running the Application

Use the provided commands from `Commands.txt`:

### **Terminal 1: Backend Server**
```bash
cd BackEnd
node start-with-stripe.js
```
Server runs on: `http://localhost:5000`

### **Terminal 2: Frontend Server**
```bash
cd FrontEnd
npm run dev
```
Frontend runs on: `http://localhost:5173`

### **Terminal 3: Semantic QA Server**
```bash
cd semantic-qa-fyp
.\venv\Scripts\Activate.ps1    # Windows
# source venv/bin/activate     # macOS/Linux
python run_server.py
```
QA Server runs on: `http://localhost:5001`

---

## 🔧 Environment Configuration

### **Backend (.env)**

Create `BackEnd/.env` file with the following variables:

```env
# Server Configuration
PORT=5000
NODE_ENV=development

# Firebase Configuration
FIREBASE_PROJECT_ID=your_project_id
FIREBASE_PRIVATE_KEY_ID=your_private_key_id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL=your_client_email
FIREBASE_CLIENT_ID=your_client_id
FIREBASE_AUTH_URI=https://accounts.google.com/o/oauth2/auth
FIREBASE_TOKEN_URI=https://oauth2.googleapis.com/token
FIREBASE_AUTH_PROVIDER_X509_CERT_URL=https://www.googleapis.com/oauth2/v1/certs
FIREBASE_CLIENT_X509_CERT_URL=your_cert_url

# JWT Secret
JWT_SECRET=your_strong_jwt_secret_key_here

# Stripe Configuration
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key
STRIPE_PUBLISHABLE_KEY=pk_test_your_stripe_publishable_key
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret

# Cloudinary Configuration
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Google OAuth (for Gmail SMTP)
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret

# Email Configuration
EMAIL_USER=your_email@gmail.com
EMAIL_PASSWORD=your_app_specific_password
EMAIL_FROM=noreply@cognitivespace.com

# Frontend URL (for CORS)
FRONTEND_URL=http://localhost:5173

# Semantic QA Server URL
SEMANTIC_QA_URL=http://localhost:5001
```

### **Firebase Setup**

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a new project
3. Enable **Authentication** (Email/Password)
4. Enable **Firestore Database**
5. Create a **Service Account**:
   - Go to Project Settings > Service Accounts
   - Click "Generate New Private Key"
   - Extract credentials to `.env` file

### **Stripe Setup**

1. Sign up at [Stripe](https://stripe.com/)
2. Get your API keys from Dashboard > Developers > API keys
3. Set up webhooks:
   - URL: `http://localhost:5000/api/stripe/webhook`
   - Events: `payment_intent.succeeded`, `payment_intent.payment_failed`

### **Cloudinary Setup**

1. Sign up at [Cloudinary](https://cloudinary.com/)
2. Get credentials from Dashboard
3. Create upload presets for videos and images

### **Gmail SMTP Setup**

1. Enable 2-Factor Authentication on your Google account
2. Generate an App Password:
   - Google Account > Security > 2-Step Verification > App passwords
3. Use this password in `EMAIL_PASSWORD`

---

## 📖 API Documentation

### **Backend REST API**

Base URL: `http://localhost:5000/api`

#### Authentication Endpoints
- `POST /auth/register` - User registration
- `POST /auth/login` - User login
- `POST /auth/professional/register` - Professional registration
- `GET /auth/me` - Get current user

#### Admin Endpoints
- `GET /admin/dashboard` - Admin statistics
- `GET /admin/users` - List all users
- `GET /admin/verification` - Pending verifications
- `POST /admin/verify/:professionalId` - Verify professional

#### Course Endpoints
- `GET /courses` - List all courses
- `POST /courses` - Create course (Professional only)
- `GET /courses/:id` - Get course details
- `POST /courses/:id/purchase` - Purchase course

#### Booking Endpoints
- `GET /booking/availability/:professionalId` - Get availability
- `POST /booking/create` - Create booking
- `GET /booking/my-bookings` - User's bookings

### **Semantic QA API**

Base URL: `http://localhost:5001`

#### Endpoints
- `POST /upload` - Upload PDF document
- `POST /ask` - Ask question (returns answer with citations)
- `GET /documents` - List uploaded documents
- `DELETE /document/:doc_id` - Delete document

**Example Request:**
```json
POST /ask
{
  "question": "What is Cognitive Behavioral Therapy?",
  "top_k": 5
}
```

**Example Response:**
```json
{
  "answer": "CBT is a structured psychotherapy combining cognitive restructuring and behavioral techniques...",
  "citations": ["DOC_001_1", "DOC_002_3"],
  "confidence": 0.94,
  "latency_ms": 125
}
```

---

## 🔒 Security Notes

- **Never commit** `.env` files or credential JSON files to version control
- **Use environment variables** for all sensitive data
- **Rotate secrets** regularly (JWT secret, API keys)
- **Validate all inputs** on both client and server
- **Use HTTPS** in production
- **Implement rate limiting** for public APIs

---

## 🚢 Deployment

### **Backend (Node.js)**
Recommended platforms:
- **Heroku** - [Guide](https://devcenter.heroku.com/articles/deploying-nodejs)
- **Railway** - [Guide](https://docs.railway.app/deploy/deployments)
- **AWS EC2** - [Guide](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/EC2_GetStarted.html)

### **Frontend (React)**
Recommended platforms:
- **Vercel** - [Guide](https://vercel.com/docs)
- **Netlify** - [Guide](https://docs.netlify.com/)
- **AWS S3 + CloudFront** - [Guide](https://docs.aws.amazon.com/AmazonS3/latest/userguide/WebsiteHosting.html)

### **Semantic QA Server (Python)**
Recommended platforms:
- **AWS EC2** with GPU (for faster inference)
- **Google Cloud Compute Engine**
- **Azure VM**

---

## 🧪 Testing

### Backend Tests
```bash
cd BackEnd
npm test
```

### Frontend Tests
```bash
cd FrontEnd
npm test
```

### Semantic QA Tests
```bash
cd semantic-qa-fyp
python test_integration.py
```

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 👥 Authors

**Haseeb Malik** - Platform Administrator & Developer

---

## 🙏 Acknowledgments

- Firebase for authentication and database
- Stripe for payment processing
- Cloudinary for media storage
- HuggingFace for pre-trained NLP models
- FAISS for efficient vector search
- All open-source libraries and contributors

---

## 📞 Support

For issues or questions:
- Create an issue in the GitHub repository
- Contact: your-email@example.com

---

## 🗺️ Roadmap

- [ ] Mobile app (React Native)
- [ ] Real-time video consultations (WebRTC)
- [ ] Multi-language support
- [ ] Advanced analytics dashboard
- [ ] AI-powered mental health assessments
- [ ] Integration with wearable devices

---

**Built with ❤️ for mental health awareness and accessibility**
