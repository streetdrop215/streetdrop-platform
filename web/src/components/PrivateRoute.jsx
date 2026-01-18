import React from 'react';
import { Navigate } from 'react-router-dom';
import { api } from '../lib/api';

export default function PrivateRoute({ children, requiredRole }) {
  const user = api.getUser();
  const token = api.getToken();

  if (!token || !user) {
    return <Navigate to="/creator/login" replace />;
  }

  if (requiredRole && user.role !== requiredRole) {
    return <Navigate to="/" replace />;
  }

  return children;
}
