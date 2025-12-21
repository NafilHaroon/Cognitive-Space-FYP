import api from '../config/api';

// Get course sales for professional
export const getProfessionalCourseSales = async (timeRange = 'all') => {
  try {
    const response = await api.get(`/sales/professional?timeRange=${timeRange}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching professional course sales:', error);
    throw error;
  }
};

// Get all course sales for admin
export const getAllCourseSales = async (timeRange = 'all', professionalId = null) => {
  try {
    let url = `/sales/admin/all?timeRange=${timeRange}`;
    if (professionalId) {
      url += `&professionalId=${professionalId}`;
    }
    const response = await api.get(url);
    return response.data;
  } catch (error) {
    console.error('Error fetching all course sales:', error);
    throw error;
  }
};

// Get course sales statistics for admin
export const getCourseSalesStats = async (timeRange = 'all') => {
  try {
    const response = await api.get(`/sales/admin/stats?timeRange=${timeRange}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching course sales stats:', error);
    throw error;
  }
};
