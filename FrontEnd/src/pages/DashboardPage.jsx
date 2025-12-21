import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import StudentDashboard from './StudentDashboard'; // Assuming you have this component
import ProfessionalDashboard from './ProfessionalDashboard';
import AdminPage from './AdminPage';

const DashboardPage = () => {
  const { userData } = useAuth();

  const renderDashboard = () => {
    switch (userData?.role) {
      case 'student':
        return <StudentDashboard />;
      case 'professional':
        return <ProfessionalDashboard />;
      case 'admin':
        return <AdminPage />;
      default:
        return <div>Loading dashboard...</div>;
    }
  };

  return renderDashboard();
};

export default DashboardPage;
