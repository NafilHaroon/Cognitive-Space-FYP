import api from './api';

export const paymentService = {
  // Create course checkout session (student only)
  createCourseCheckoutSession: (courseId) => {
    return api.post('/payments/course-checkout', { courseId });
  },

  // Create appointment checkout session (student only)
  createAppointmentCheckoutSession: (bookingData) => {
    return api.post('/payments/appointment-checkout', bookingData);
  },

  // Get professional wallet (professional only)
  getProfessionalWallet: (professionalId) => {
    return api.get(`/payments/professional-wallet/${professionalId}`);
  },

  // Get admin wallet (admin only)
  getAdminWallet: () => {
    return api.get('/payments/admin-wallet');
  },

  // Get student payment history (student only)
  getStudentPaymentHistory: (studentId) => {
    return api.get(`/payments/student/${studentId}`);
  },

  // Get payment details by session ID
  getPaymentDetails: (sessionId) => {
    return api.get(`/payments/session/${sessionId}`);
  },
}; 