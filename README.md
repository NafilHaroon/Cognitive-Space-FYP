<div align="center">

# 🧠 Cognitive Space

### AI-Powered Mental Health Platform

[![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-18+-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Python](https://img.shields.io/badge/Python-3.9+-3776AB?style=flat-square&logo=python&logoColor=white)](https://python.org/)
[![Firebase](https://img.shields.io/badge/Firebase-Firestore-FFCA28?style=flat-square&logo=firebase&logoColor=black)](https://firebase.google.com/)
[![Stripe](https://img.shields.io/badge/Stripe-Payments-008CDD?style=flat-square&logo=stripe&logoColor=white)](https://stripe.com/)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-22c55e?style=flat-square)](LICENSE)

*A full-stack mental health platform connecting students with verified professionals — featuring appointment booking, video courses, AI chatbot assistance, and a custom NLP-powered Semantic QA engine.*

[Features](#-features) · [Tech Stack](#-tech-stack) · [Architecture](#-architecture) · [Installation](#-installation) · [API Docs](#-api-documentation) · [Contributing](#-contributing)

</div>

---

## 🌐 Overview

**Cognitive Space** is a Final Year Project (FYP) that builds a bridge between people seeking mental health support and verified professionals who can provide it. The platform operates across three roles and three independent servers:

| Role | What they can do |
|------|-----------------|
| **Student** | Browse professionals, book appointments, purchase & watch courses, chat with AI |
| **Mental Health Professional** | Manage profile & availability, accept bookings, upload courses, track earnings |
| **Admin** | Verify professional credentials, manage users, view revenue analytics |

---

## ✨ Features

### 🔐 Authentication & Authorization
- Multi-role system: Student, Professional, Admin
- JWT-based authentication + Firebase Auth
- Professional credential verification workflow (admin-approved)
- Email notifications for bookings, payments, and verifications

### 💼 Professional Services
- Profile creation with credentials and certifications
- Availability calendar management
- Appointment booking & management system
- Google Meet integration for online consultations
- Earnings dashboard with commission tracking (85% professional / 15% platform)

### 📚 Course Management
- Professionals publish video courses with PDF materials
- Cloudinary CDN for video/image storage and streaming
- Course purchase via Stripe
- Students track purchased courses from their dashboard

### 🤖 AI Chatbot
- Floating chatbot available across the platform
- Powered by Google Gemini AI
- Connected to the Semantic QA system for domain-specific psychology questions
- Real-time WebSocket communication with conversation history

### 🧠 Semantic QA System (Python NLP)
A separate Python/Flask microservice providing grounded, citation-backed answers from psychology literature:

| Component | Technology |
|-----------|-----------|
| Dense retrieval | FAISS (Facebook AI Similarity Search) |
| Sparse retrieval | BM25 (Okapi) |
| Answer generation | Fine-tuned Flan-T5 |
| Reranking | Cross-encoder (ms-marco-MiniLM-L-6-v2) |
| Embeddings | Sentence Transformers (all-MiniLM-L6-v2) |
| Knowledge base | 6 curated psychology / psychiatry PDFs |

**Domains covered:** Abnormal Psychology, Behavioral Psychology, Cognitive Neuroscience, Forensic Psychiatry, Neuropsychiatry, Psychotherapy Theories

### 💰 Payment System
- Stripe API with webhook verification
- 85% / 15% revenue split (professional / platform)
- Wallet management for professionals
- Full transaction history and analytics

### 📊 Admin Dashboard
- User management and verification
- Platform-wide revenue and sales analytics
- Professional credential review and approval

---

## 🛠️ Tech Stack

### Frontend
| Technology | Purpose |
|-----------|---------|
| React 18 + Vite | SPA framework and build tool |
| Redux Toolkit | Global state management |
| React Router v6 | Client-side routing |
| Tailwind CSS | Utility-first styling |
| Axios | HTTP client |
| Stripe.js | Client-side payment UI |

### Backend
| Technology | Purpose |
|-----------|---------|
| Node.js + Express | REST API server |
| Firebase Admin SDK | Auth verification + Firestore access |
| JSON Web Tokens (JWT) | Stateless authentication |
| Helmet + Rate Limiting | Security headers and abuse prevention |
| Stripe API | Payment processing + webhooks |
| Cloudinary SDK | Media upload and delivery |
| NodeMailer | Transactional email via Gmail SMTP |
| ws (WebSocket) | Real-time chatbot communication |
| Google Gemini API | AI chatbot responses |

### Semantic QA (Python)
| Technology | Purpose |
|-----------|---------|
| Flask | REST API microservice |
| FAISS | Vector similarity search |
| BM25 (rank-bm25) | Sparse keyword retrieval |
| Sentence Transformers | Text embeddings |
| Flan-T5 | Answer generation model |
| Cross-encoder | Result reranking |
| PyPDF2 / pdfplumber | PDF ingestion and chunking |
| SQLite | Document metadata storage |

---

## 🏗️ Architecture

The project runs as **three separate servers**:

```
┌──────────────────────────────────────────────────────┐
│          Users (Student / Professional / Admin)       │
└──────────────────────┬───────────────────────────────┘
                       │  HTTP / WebSocket
┌──────────────────────┼───────────────────────────────┐
│   Frontend — React 18 + Vite + Redux  (port 5173)     │
│   Auth · Dashboard · Courses · Booking · Chatbot      │
└──────────────────────┬───────────────────────────────┘
                       │  REST API + WebSocket
┌──────────────────────┼───────────────────────────────┐
│   Backend — Node.js + Express         (port 5000)     │
│   /auth · /courses · /bookings · /payments · /admin   │
└──┬──────┬──────┬──────┬────────────────┬──────────────┘
   │      │      │      │                │
Firebase Stripe Cloudinary Gemini AI    HTTP
Auth+DB                               (port 5001)
                                         │
                              ┌──────────┴──────────┐
                              │ Semantic QA — Python │
                              │ FAISS · BM25 · T5    │
                              └──────────────────────┘
```

### Data Flow Examples

**Student books an appointment:**
1. Student selects professional → views availability (React)
2. Frontend calls `POST /api/bookings/create` (Node.js)
3. Backend verifies JWT, writes booking to Firestore
4. Email notification sent to both student and professional (NodeMailer)
5. Professional joins via Google Meet link at scheduled time

**AI chatbot answers a psychology question:**
1. User types question in chatbot UI
2. Frontend sends message via WebSocket
3. Backend routes to `/api/chatbot` → calls Gemini AI
4. If domain-specific, backend also calls Semantic QA server (`POST /ask`)
5. FAISS + BM25 retrieval → reranking → Flan-T5 generation
6. Citation-backed answer returned to user in real time

---

## 📁 Project Structure

```
Cognitive-Space-FYP/
├── BackEnd/                      # Node.js + Express API
│   ├── config/                   # Firebase, Cloudinary, Stripe, Gemini config
│   ├── controllers/              # Business logic
│   │   ├── authController.js     # Registration, login, JWT
│   │   ├── bookingController.js  # Appointment scheduling
│   │   ├── courseController.js   # Course CRUD + purchase
│   │   ├── paymentController.js  # Stripe + revenue split
│   │   ├── chatbotController.js  # Gemini + Semantic QA routing
│   │   └── adminController.js    # Verification + analytics
│   ├── middleware/               # auth.js, security.js, upload.js, validation.js
│   ├── routes/                   # API route definitions
│   ├── services/                 # Email scheduler, AI service, cron jobs
│   ├── utils/                    # Email templates, Cloudinary helpers
│   └── app.js                    # Express entry point
│
├── FrontEnd/                     # React 18 SPA
│   └── src/
│       ├── components/
│       │   ├── Auth/             # ProtectedRoute, RoleBasedRoute, VerificationCheck
│       │   ├── Chatbot/          # FloatingChatbotButton, EnhancedCourseChatbot
│       │   ├── Course/           # VideoPlayer, PDFPreview, CourseViewer
│       │   ├── Student/          # EnhancedBookingInterface
│       │   └── Professional/     # AvailabilityManager
│       ├── pages/
│       │   ├── Admin/            # Dashboard, Analytics, Revenue, Verification
│       │   ├── Professional/     # Dashboard, Courses, Bookings, Earnings, Profile
│       │   └── Student/          # Dashboard, Bookings, Courses, Profile
│       ├── store/slices/         # authSlice, bookingSlice, courseSlice, paymentSlice
│       └── services/             # Axios service layer (api.js, authService.js, ...)
│
└── semantic-qa-fyp/              # Python NLP microservice
    ├── src/
    │   ├── server.py             # Flask REST API (port 5001)
    │   ├── faiss_store.py        # FAISS index management
    │   └── parser.py             # PDF chunking
    ├── models/
    │   ├── flan_t5_answer.py     # Flan-T5 answer generation
    │   └── cag_answer.py         # Context-Augmented Generation
    ├── faiss_indexes/            # Pre-built FAISS indexes (6 domains)
    └── semantic-qa-fyp/pdfs/     # Source PDFs
```

---

## 📦 Prerequisites

| Tool | Version | Link |
|------|---------|------|
| Node.js | v18+ | [nodejs.org](https://nodejs.org/) |
| Python | v3.9+ | [python.org](https://python.org/) |
| Git | latest | [git-scm.com](https://git-scm.com/) |

**External accounts needed:**

| Service | Purpose | Sign up |
|---------|---------|---------|
| Firebase | Auth + Database | [console.firebase.google.com](https://console.firebase.google.com/) |
| Stripe | Payments | [dashboard.stripe.com](https://dashboard.stripe.com/) |
| Cloudinary | Media storage | [cloudinary.com](https://cloudinary.com/) |
| Google Cloud | Gemini AI + Gmail | [console.cloud.google.com](https://console.cloud.google.com/) |

---

## 🚀 Installation

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/cognitive-space.git
cd cognitive-space
```

### 2. Backend setup

```bash
cd BackEnd
npm install
cp env.example .env
# Fill in .env with your credentials (see Environment Variables below)
```

### 3. Frontend setup

```bash
cd ../FrontEnd
npm install
# No extra config needed for local development
```

### 4. Semantic QA setup

```bash
cd ../semantic-qa-fyp

# Create a virtual environment
python -m venv venv

# Activate it
# Windows:
venv\Scripts\activate
# macOS / Linux:
source venv/bin/activate

# Install Python dependencies
pip install -r requirements.txt
# First run will auto-download the Sentence Transformer and Cross-Encoder models
```

---

## ▶️ Running the Application

Start all three servers in separate terminals:

```bash
# Terminal 1 — Backend API
cd BackEnd
node start-with-stripe.js
# → Running at http://localhost:5000

# Terminal 2 — Frontend
cd FrontEnd
npm run dev
# → Running at http://localhost:5173

# Terminal 3 — Semantic QA
cd semantic-qa-fyp
source venv/bin/activate   # or venv\Scripts\activate on Windows
python run_server.py
# → Running at http://localhost:5001
```

Open `http://localhost:5173` in your browser.

---

## 🔧 Environment Variables

Create `BackEnd/.env` using `env.example` as a template:

```env
# Server
PORT=5000
NODE_ENV=development

# Firebase Service Account
FIREBASE_PROJECT_ID=your_project_id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxx@your-project.iam.gserviceaccount.com

# JWT
JWT_SECRET=your_strong_secret_minimum_32_characters

# Stripe
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Cloudinary
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_key
CLOUDINARY_API_SECRET=your_secret

# Gemini AI
GEMINI_API_KEY=your_gemini_api_key

# Email (Gmail App Password)
EMAIL_USER=your_email@gmail.com
EMAIL_PASSWORD=your_app_specific_password

# URLs
FRONTEND_URL=http://localhost:5173
SEMANTIC_QA_URL=http://localhost:5001
```

> ⚠️ **Never commit `.env` files.** They are already in `.gitignore`.

---

## 📚 API Documentation

Base URL: `http://localhost:5000/api`

### Authentication

| Method | Endpoint | Auth | Description |
|--------|---------|------|-------------|
| `POST` | `/auth/register` | ❌ | Register a new student |
| `POST` | `/auth/login` | ❌ | Login, returns JWT token |
| `POST` | `/auth/professional/register` | ❌ | Professional registration |
| `GET` | `/auth/me` | JWT | Get current user info |

### Courses

| Method | Endpoint | Auth | Description |
|--------|---------|------|-------------|
| `GET` | `/courses` | ❌ | List all published courses |
| `POST` | `/courses` | Professional | Create a new course |
| `GET` | `/courses/:id` | ❌ | Get course details |
| `POST` | `/courses/:id/purchase` | Student | Purchase a course via Stripe |

### Bookings

| Method | Endpoint | Auth | Description |
|--------|---------|------|-------------|
| `GET` | `/availability/:proId` | JWT | Get professional's available slots |
| `POST` | `/bookings/create` | Student | Book an appointment |
| `GET` | `/bookings/my-bookings` | JWT | Get user's booking history |
| `PUT` | `/bookings/:id/status` | Professional | Confirm or cancel booking |

### Payments

| Method | Endpoint | Auth | Description |
|--------|---------|------|-------------|
| `POST` | `/payments/create-intent` | JWT | Create Stripe payment intent |
| `POST` | `/payments/webhook` | Stripe | Handle Stripe webhook events |
| `GET` | `/payments/history` | JWT | Get payment history |

### Admin

| Method | Endpoint | Auth | Description |
|--------|---------|------|-------------|
| `GET` | `/admin/dashboard` | Admin | Platform-wide stats |
| `GET` | `/admin/users` | Admin | List all users |
| `GET` | `/admin/verification` | Admin | Pending professional verifications |
| `POST` | `/admin/verify/:proId` | Admin | Approve a professional |

### Semantic QA (port 5001)

| Method | Endpoint | Description |
|--------|---------|-------------|
| `POST` | `/ask` | Ask a psychology/psychiatry question |
| `POST` | `/upload` | Upload a new PDF document |
| `GET` | `/documents` | List indexed documents |

**Example request:**
```json
POST http://localhost:5001/ask
{
  "question": "What is Cognitive Behavioral Therapy?",
  "top_k": 5
}
```

**Example response:**
```json
{
  "answer": "CBT is a structured psychotherapy that combines cognitive restructuring and behavioral techniques...",
  "citations": ["COGNITIVE_PSYCHOLOGY_1", "PSYCHOTHERAPY_TECHNIQUES_3"],
  "confidence": 0.94,
  "latency_ms": 125
}
```

---

## 🔒 Security

- All private routes protected by JWT middleware
- Rate limiting on `/api/auth` and all `/api/` routes (Helmet.js)
- Stripe webhook signature verification
- File upload type and size validation (Multer)
- Input sanitization via custom validation middleware
- Firebase security rules for Firestore access control

> See `BackEnd/firestore-rules.txt` for the complete Firestore security rule set.

---

## 🧪 Testing

```bash
# Backend — run the comprehensive testing guide
cd BackEnd
node scripts/fyp-testing-guide.js

# Test specific integrations
node test-chatbot-integration.js
node test-payment-system.js
node test-email-system.js

# Semantic QA
cd semantic-qa-fyp
python test_integration.py
python test_fresh_system.py
```

---

## 🚢 Deployment

| Service | Recommended Platform | Notes |
|---------|---------------------|-------|
| Frontend | [Vercel](https://vercel.com/) / [Netlify](https://netlify.com/) | Set `VITE_API_URL` env var |
| Backend | [Railway](https://railway.app/) / [Heroku](https://heroku.com/) | Set all `.env` variables |
| Semantic QA | AWS EC2 / Google Cloud VM | GPU recommended for faster inference |

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature-name`
3. Commit your changes: `git commit -m 'feat: describe your change'`
4. Push to your branch: `git push origin feature/your-feature-name`
5. Open a Pull Request

Please follow [Conventional Commits](https://www.conventionalcommits.org/) for commit messages.

---

## 🗺️ Roadmap

- [ ] Mobile app (React Native)
- [ ] Real-time video consultations (WebRTC, no Google Meet dependency)
- [ ] Multi-language support (Urdu / Arabic)
- [ ] AI-powered mental health self-assessment tools
- [ ] Integration with wearable devices
- [ ] Advanced analytics and reporting dashboard

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

---

## 👨‍💻 Author

**Haseeb Malik** — Final Year Project (FYP)

📧 haseeb4444059@gmail.com

---

<div align="center">

Built with ❤️ for mental health awareness and accessibility

*Cognitive Space — Connecting minds, one session at a time.*

</div>
