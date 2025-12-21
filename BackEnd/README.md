# Cognitive Space Backend

AI-powered professional learning and mental wellness platform backend built with Node.js, Express, and Firebase.

## 🚀 Features

- **Authentication**: Firebase Auth integration with role-based access
- **Course Management**: PDF/video upload, approval workflow, access control
- **Booking System**: Appointment scheduling with Google Meet integration
- **Payment Processing**: Stripe integration with 90/10 revenue split
- **AI Chatbots**: Course-specific and global mental health assistants
- **Admin Panel**: Professional verification, course moderation, analytics
- **File Storage**: Cloudinary integration for course content
- **Email Notifications**: Automated email confirmations

## 📋 Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- Firebase project with Firestore database
- Stripe account
- Cloudinary account
- Google Cloud project (for Calendar/Meet API)

## 🛠️ Installation

1. **Clone the repository**
   ```bash
   cd BackEnd
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup**
   ```bash
   cp env.example .env
   ```
   
   Fill in your environment variables in `.env`:
   - Firebase configuration
   - Stripe API keys
   - Cloudinary credentials
   - Google API credentials
   - Email configuration

4. **Start the server**
   ```bash
   # Development
   npm run dev
   
   # Production
   npm start
   ```

## 🔧 Environment Variables

```env
# Server Configuration
PORT=5000
NODE_ENV=development

# Firebase Configuration
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_PRIVATE_KEY_ID=your-private-key-id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYour Private Key Here\n-----END PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project.iam.gserviceaccount.com
FIREBASE_CLIENT_ID=your-client-id
FIREBASE_AUTH_URI=https://accounts.google.com/o/oauth2/auth
FIREBASE_TOKEN_URI=https://oauth2.googleapis.com/token
FIREBASE_AUTH_PROVIDER_X509_CERT_URL=https://www.googleapis.com/oauth2/v1/certs
FIREBASE_CLIENT_X509_CERT_URL=https://www.googleapis.com/robot/v1/metadata/x509/firebase-adminsdk-xxxxx%40your-project.iam.gserviceaccount.com

# Stripe Configuration
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key
STRIPE_PUBLISHABLE_KEY=pk_test_your_stripe_publishable_key
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret

# Cloudinary Configuration
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Google APIs Configuration
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_REDIRECT_URI=http://localhost:5000/api/auth/google/callback

# Email Configuration (Gmail)
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password

# AI Chatbot API
CHATBOT_API_URL=http://localhost:8000

# JWT Secret
JWT_SECRET=your_jwt_secret_key_here

# CORS Configuration
FRONTEND_URL=http://localhost:3000
```

## 📁 Project Structure

```
BackEnd/
├── config/                 # Configuration files
│   ├── firebase.js        # Firebase setup
│   ├── stripe.js          # Stripe configuration
│   ├── cloudinary.js      # Cloudinary setup
│   └── google.js          # Google APIs setup
├── controllers/           # Business logic
│   ├── authController.js  # Authentication
│   ├── courseController.js # Course management
│   ├── bookingController.js # Appointment booking
│   ├── paymentController.js # Payment processing
│   ├── adminController.js # Admin functions
│   └── chatbotController.js # AI chatbot
├── routes/               # API routes
│   ├── auth.js          # Authentication routes
│   ├── courses.js       # Course routes
│   ├── bookings.js      # Booking routes
│   ├── payments.js      # Payment routes
│   ├── admin.js         # Admin routes
│   └── chatbot.js       # Chatbot routes
├── middleware/          # Custom middleware
│   └── auth.js         # Authentication middleware
├── utils/              # Utility functions
│   ├── email.js        # Email utilities
│   └── chatbot.js      # Chatbot utilities
├── app.js              # Main application
├── package.json        # Dependencies
└── README.md          # Documentation
```

## 🔌 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/profile` - Update user profile

### Courses
- `GET /api/courses` - Get all courses
- `GET /api/courses/:courseId` - Get course by ID
- `POST /api/courses/upload` - Upload course (Professional)
- `PUT /api/courses/:courseId` - Update course (Professional)
- `DELETE /api/courses/:courseId` - Delete course (Professional)

### Bookings
- `POST /api/bookings` - Create booking (Student)
- `GET /api/bookings/student/:id` - Get student bookings
- `GET /api/bookings/professional/:id` - Get professional bookings
- `PUT /api/bookings/:bookingId/status` - Update booking status
- `DELETE /api/bookings/:bookingId` - Cancel booking

### Payments
- `POST /api/payments/course-checkout` - Course purchase checkout
- `POST /api/payments/appointment-checkout` - Appointment payment checkout
- `GET /api/payments/professional-wallet/:id` - Get professional wallet
- `GET /api/payments/admin-wallet` - Get admin wallet (Admin)
- `POST /api/payments/webhook` - Stripe webhook

### Admin
- `GET /api/admin/verify-queue` - Get verification queue
- `POST /api/admin/approve-professional/:id` - Approve professional
- `POST /api/admin/reject-professional/:id` - Reject professional
- `GET /api/admin/course-moderation` - Get course moderation queue
- `POST /api/admin/approve-course/:id` - Approve course
- `POST /api/admin/reject-course/:id` - Reject course
- `GET /api/admin/revenue` - Get platform revenue
- `GET /api/admin/users` - Get all users
- `PUT /api/admin/users/:id/role` - Update user role

### Chatbot
- `POST /api/chatbot/course-answer` - Get course-specific answer
- `POST /api/chatbot/global-answer` - Get global assistant answer
- `GET /api/chatbot/available-courses` - Get available chatbot courses
- `GET /api/chatbot/history` - Get chat history
- `POST /api/chatbot/store-message` - Store chat message
- `GET /api/chatbot/analytics` - Get chatbot analytics (Admin)

## 🔐 Authentication

All protected endpoints require a Firebase ID token in the Authorization header:
```
Authorization: Bearer <firebase_id_token>
```

## 🎯 Role-Based Access

- **Students**: Can browse courses, make purchases, book appointments, use chatbots
- **Professionals**: Can upload courses, manage bookings, view earnings (after verification)
- **Admins**: Can verify professionals, moderate courses, view analytics

## 💳 Payment Flow

1. **Course Purchase**: Student → Stripe Checkout → 90% to Professional, 10% to Platform
2. **Appointment Payment**: Student → Stripe Checkout → 90% to Professional, 10% to Platform
3. **Webhook Processing**: Automatic wallet updates and email confirmations

## 🤖 Chatbot Integration

- **Course-specific**: Uses FAISS index for course content
- **Global Assistant**: OpenAI-powered mental health assistant
- **Analytics**: Track usage patterns and popular queries

## 📧 Email Notifications

- Appointment confirmations with Google Meet links
- Course purchase confirmations
- Professional verification status updates

## 🚀 Deployment

1. **Environment Setup**: Configure all environment variables
2. **Database**: Ensure Firestore is properly configured
3. **External Services**: Verify Stripe, Cloudinary, and Google APIs
4. **Deploy**: Use your preferred hosting platform (Heroku, Vercel, etc.)

## 🧪 Testing

```bash
# Health check
curl http://localhost:5000/health

# Test authentication
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123","name":"Test User","role":"student"}'
```

## 📝 License

MIT License - see LICENSE file for details

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📞 Support

For support and questions, please contact the development team.