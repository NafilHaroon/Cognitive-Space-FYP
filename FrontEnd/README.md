# 🧠 Cognitive Space - Frontend

## 🎯 Overview

This is the frontend application for Cognitive Space, an AI-powered professional learning and mental wellness platform. The frontend is built with React, Redux Toolkit, and Tailwind CSS, providing a modern, responsive user interface.

## ✨ Key Features

### 🎨 **Enhanced Desktop Experience**
- **Improved Navigation**: Enhanced Navbar with user dropdown menu and better responsive design
- **Professional Sidebar**: Role-based navigation with icons, descriptions, and quick actions
- **Better Layout**: Optimized desktop layout with proper spacing and max-width containers
- **Enhanced Homepage**: Professional landing page with improved hero section, features, and call-to-action

### 🔐 **Role-Based Access Control (RBAC)**
- **Student Portal**: Course enrollment, progress tracking, appointment booking
- **Professional Portal**: Course creation, earnings management, appointment scheduling
- **Admin Portal**: User management, verification, course moderation, analytics

### 🤖 **AI-Powered Features**
- **Course-Specific Chatbots**: AI assistants trained on specific course content
- **Global Mental Health Assistant**: General mental health support and guidance
- **Real-time Chat Interface**: Modern chat UI with message history and loading states

### 📚 **Course Management**
- **Course Viewer**: Support for PDF and video content with progress tracking
- **Course Upload**: Professional course creation with file upload capabilities
- **Course Discovery**: Browse and search through available courses

## 🛠 Technical Stack

### **Core Technologies**
- **React 19** - Modern React with hooks and functional components
- **Redux Toolkit** - State management with RTK Query for API calls
- **React Router DOM** - Client-side routing with protected routes
- **Tailwind CSS** - Utility-first CSS framework for styling

### **UI Components**
- **Headless UI** - Accessible, unstyled UI components
- **Heroicons** - Beautiful SVG icons from the makers of Tailwind CSS
- **React Hot Toast** - Toast notifications for user feedback

### **Development Tools**
- **Vite** - Fast build tool and development server
- **PostCSS** - CSS processing with Autoprefixer
- **ESLint** - Code linting and formatting

## 🏗 Architecture

### **State Management**
```
src/store/
├── index.js              # Redux store configuration
├── slices/
│   ├── authSlice.js      # Authentication state
│   ├── courseSlice.js    # Course management
│   ├── bookingSlice.js   # Appointment booking
│   ├── paymentSlice.js   # Payment processing
│   ├── chatbotSlice.js   # AI chat functionality
│   ├── adminSlice.js     # Admin operations
│   └── uiSlice.js        # UI state management
```

### **Service Layer**
```
src/services/
├── api.js                # Axios configuration with interceptors
├── authService.js        # Authentication API calls
├── courseService.js      # Course management API calls
├── bookingService.js     # Booking API calls
├── paymentService.js     # Payment API calls
├── chatbotService.js     # Chatbot API calls
└── adminService.js       # Admin API calls
```

### **Component Structure**
```
src/components/
├── Auth/                 # Authentication components
├── Chat/                 # Chat interface components
├── Course/               # Course-related components
├── Layout/               # Layout components
├── Navigation/           # Navigation components
└── ui/                   # Reusable UI components
```

## 🔧 Backend Integration

### **API Alignment**
All frontend services are aligned with the backend API endpoints:

- **Authentication**: `/api/auth/*` - Registration, login, profile management
- **Courses**: `/api/courses/*` - Course CRUD operations
- **Bookings**: `/api/bookings/*` - Appointment management
- **Payments**: `/api/payments/*` - Stripe integration
- **Chatbot**: `/api/chatbot/*` - AI chat functionality
- **Admin**: `/api/admin/*` - Administrative operations

### **No Direct Firebase**
- All Firebase operations are handled through the backend
- Frontend only communicates with the Node.js/Express API
- JWT tokens are used for authentication
- File uploads go through Cloudinary via backend

## 🚀 Getting Started

### **Prerequisites**
- Node.js 18+ 
- npm or yarn

### **Installation**
```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

### **Environment Variables**
Create a `.env` file in the root directory:
```env
VITE_API_URL=http://localhost:5000/api
VITE_STRIPE_PUBLIC_KEY=your_stripe_public_key
```

## 📱 Responsive Design

### **Desktop-First Approach**
- Optimized for desktop screens (1024px+)
- Enhanced navigation with sidebar for authenticated users
- Professional dashboard layouts
- Improved typography and spacing

### **Mobile Support**
- Responsive design that works on all screen sizes
- Mobile-friendly navigation
- Touch-optimized interactions

## 🎨 Design System

### **Color Palette**
- **Primary**: Blue gradient (#3B82F6 to #1D4ED8)
- **Secondary**: Gray scale for text and backgrounds
- **Success**: Green (#22C55E)
- **Warning**: Yellow (#F59E0B)
- **Error**: Red (#EF4444)

### **Typography**
- **Font Family**: Inter (Google Fonts)
- **Headings**: Bold weights with proper hierarchy
- **Body Text**: Regular weight with good readability

### **Components**
- **Buttons**: Primary, secondary, and outline variants
- **Cards**: Consistent card design with shadows
- **Forms**: Accessible form components with validation
- **Modals**: Overlay dialogs for important actions
- **Tables**: Data display with sorting and pagination

## 🔒 Security Features

### **Authentication**
- JWT token-based authentication
- Protected routes with role-based access
- Automatic token refresh
- Secure logout functionality

### **Data Protection**
- HTTPS-only API communication
- Input validation and sanitization
- XSS protection
- CSRF protection via tokens

## 📊 Performance Optimization

### **Code Splitting**
- Route-based code splitting
- Lazy loading of components
- Optimized bundle sizes

### **Caching**
- Redux state persistence
- API response caching
- Static asset optimization

## 🧪 Testing

### **Component Testing**
- Unit tests for utility functions
- Component testing with React Testing Library
- Integration tests for user flows

### **E2E Testing**
- End-to-end testing with Playwright
- User journey testing
- Cross-browser compatibility

## 📦 Build & Deployment

### **Development**
```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run preview      # Preview production build
npm run lint         # Run ESLint
```

### **Production**
- Optimized bundle with code splitting
- Minified CSS and JavaScript
- Compressed images and assets
- CDN-ready static files

## 🗂 File Structure

```
FrontEnd/
├── public/                 # Static assets
├── src/
│   ├── components/         # Reusable components
│   ├── pages/             # Page components
│   ├── services/          # API services
│   ├── store/             # Redux store
│   ├── App.jsx            # Main app component
│   ├── main.jsx           # App entry point
│   └── index.css          # Global styles
├── package.json           # Dependencies and scripts
├── tailwind.config.js     # Tailwind configuration
├── postcss.config.js      # PostCSS configuration
├── vite.config.js         # Vite configuration
└── README.md              # This file
```

## 🗑 Removed Files

The following files were removed to clean up the codebase and align with backend functionality:

### **Unnecessary Files Removed:**
- `src/contexts/AuthContext.jsx` - Replaced with Redux state management
- `src/styles/theme.js` - Replaced with Tailwind CSS configuration
- `src/config/firebase.js` - No direct Firebase usage (backend handles it)
- `src/App.css` - Replaced with Tailwind CSS
- `src/components/Navbar.jsx` - Duplicate (moved to Navigation folder)
- `src/components/Footer.jsx` - Duplicate (moved to Navigation folder)

### **Service Updates:**
- **authService.js**: Removed non-existent endpoints (logout, refresh, forgot password)
- **courseService.js**: Aligned with actual backend course routes
- **bookingService.js**: Updated to match backend booking endpoints
- **paymentService.js**: Simplified to match Stripe integration
- **adminService.js**: Aligned with admin controller endpoints
- **chatbotService.js**: Updated to match chatbot controller routes

## 🔄 Backend Alignment

### **API Endpoints Verified:**
✅ Authentication routes (`/api/auth/*`)  
✅ Course routes (`/api/courses/*`)  
✅ Booking routes (`/api/bookings/*`)  
✅ Payment routes (`/api/payments/*`)  
✅ Admin routes (`/api/admin/*`)  
✅ Chatbot routes (`/api/chatbot/*`)  

### **No Direct Firebase:**
✅ All Firebase operations go through backend  
✅ JWT tokens for frontend authentication  
✅ File uploads via Cloudinary through backend  
✅ User management handled by backend  

## 🎯 Next Steps

### **Immediate Improvements:**
1. **Error Handling**: Implement comprehensive error boundaries
2. **Loading States**: Add skeleton loaders for better UX
3. **Form Validation**: Enhance client-side validation
4. **Accessibility**: Improve ARIA labels and keyboard navigation

### **Future Enhancements:**
1. **Real-time Features**: WebSocket integration for live chat
2. **Offline Support**: Service worker for offline functionality
3. **PWA**: Progressive Web App capabilities
4. **Analytics**: User behavior tracking and analytics

## 📞 Support

For questions or issues:
1. Check the backend API documentation
2. Review the component documentation
3. Check the Redux DevTools for state debugging
4. Use browser developer tools for network debugging

---

**Built with ❤️ for Cognitive Space**
