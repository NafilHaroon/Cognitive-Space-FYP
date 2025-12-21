import React from 'react';
import { useSelector } from 'react-redux';
import { Navigate, Outlet } from 'react-router-dom';

const RoleBasedRoute = ({ allowedRoles }) => {
  const { userData } = useSelector((state) => state.auth);

  if (!userData) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(userData.role)) {
    // Redirect based on user role
    switch (userData.role) {
      case 'student':
        return <Navigate to="/student/dashboard" replace />;
      case 'professional':
        return <Navigate to="/professional/waiting" replace />;
      case 'admin':
        return <Navigate to="/admin/dashboard" replace />;
      default:
        return <Navigate to="/" replace />;
    }
  }

  return <Outlet />;
};

export default RoleBasedRoute; 