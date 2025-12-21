import api from './api';

export const adminService = {
  // Professional verification
  getVerificationQueue: () => {
    return api.get('/admin/verification');
  },

  approveProfessional: (professionalId, reason = '') => {
    return api.post(`/admin/verification/approve/${professionalId}`, { reason });
  },

  rejectProfessional: (professionalId, reason) => {
    return api.post(`/admin/verification/reject/${professionalId}`, { reason });
  },

  // Professional certification management
  getAllProfessionals: () => {
    return api.get('/admin/professionals');
  },

  getProfessionalDetails: (professionalId) => {
    return api.get(`/admin/professionals/${professionalId}`);
  },

  verifyProfessional: (professionalId) => {
    return api.put(`/admin/professionals/${professionalId}/verify`);
  },

  getVerificationLogs: () => {
    return api.get('/admin/verification-logs');
  },

  getCertificationStats: () => {
    return api.get('/admin/certification-stats');
  },

  // Course moderation removed - courses are auto-approved for verified professionals

  // Platform analytics and statistics
  getPlatformRevenue: () => {
    return api.get('/payments/platform-revenue');
  },

  getAdminWallet: () => {
    return api.get('/payments/admin-wallet');
  },

  getAdminStats: (timeRange = '30d') => {
    return api.get(`/admin/stats?timeRange=${timeRange}`);
  },

  getUserAnalytics: (timeRange = '30d') => {
    return api.get(`/admin/analytics/users?timeRange=${timeRange}`);
  },

  getContentAnalytics: (timeRange = '30d') => {
    return api.get(`/admin/analytics/content?timeRange=${timeRange}`);
  },

  // User management
  getAllUsers: () => {
    return api.get('/admin/users');
  },
}; 