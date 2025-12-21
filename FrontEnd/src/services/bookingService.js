import api from './api';

// Create a new booking
export const createBooking = async (bookingData) => {
  const response = await api.post('/bookings', bookingData);
  return response.data;
};

// Get student bookings
export const getStudentBookings = async (studentId) => {
  const response = await api.get(`/bookings/student/${studentId}`);
  return response.data;
};

// Get active bookings for student
export const getActiveBookings = async () => {
  const response = await api.get('/bookings/active');
  return response.data;
};

// Get professional bookings
export const getProfessionalBookings = async () => {
  const response = await api.get('/bookings/professional');
  return response.data;
};

// Update booking status
export const updateBookingStatus = async (bookingId, status) => {
  const response = await api.put(`/bookings/${bookingId}/status`, { status });
  return response.data;
};

// Cancel booking
export const cancelBooking = async (bookingId) => {
  const response = await api.delete(`/bookings/${bookingId}`);
  return response.data;
};

// Get professional availability
export const getProfessionalAvailability = async (professionalId) => {
  const response = await api.get(`/bookings/availability/${professionalId}`);
  return response.data;
};

// Update professional availability
export const updateAvailability = async (availabilityData) => {
  const response = await api.put('/bookings/availability', availabilityData);
  return response.data;
};

// Get available slots for a professional
export const getAvailableSlots = async (professionalId, date) => {
  const response = await api.get(`/bookings/available-slots/${professionalId}?date=${date}`);
  return response.data;
};

// Submit a rating for a professional
export const submitRating = async (professionalId, ratingData) => {
  const response = await api.post(`/bookings/${professionalId}/rate`, ratingData);
  return response.data;
};

// Get professional ratings
export const getProfessionalRatings = async (professionalId) => {
  const response = await api.get(`/bookings/${professionalId}/ratings`);
  return response.data;
};

// Get all professionals
export const getAllProfessionals = async (filters = {}) => {
  const params = new URLSearchParams();
  if (filters.category) params.append('category', filters.category);
  if (filters.sortBy) params.append('sortBy', filters.sortBy);
  
  const response = await api.get(`/bookings/professionals?${params}`);
  return response.data;
}; 