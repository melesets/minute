import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';

import MainLayout from './components/layout/MainLayout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import MeetingListPage from './pages/MeetingListPage';
import MinuteEditorPage from './pages/MinuteEditorPage';
import SearchPage from './pages/SearchPage';
import AdminPage from './pages/AdminPage';

const ProtectedRoute = ({ children, requireAdmin = false }) => {
  const { isAuthenticated, hasRole, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-hospital-green/30 border-t-hospital-green rounded-full animate-spin"></div>
          <p className="text-sm text-gray-500 font-ethiopic">እባክዎ ይጠብቁ...</p>
        </div>
      </div>
    );
  }
  
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (requireAdmin && !hasRole('admin')) return <Navigate to="/" replace />;
  return children;
};

const App = () => {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={
        <ProtectedRoute><MainLayout /></ProtectedRoute>
      }>
        <Route index element={<DashboardPage />} />
        <Route path="meetings" element={<MeetingListPage />} />
        <Route path="meetings/new" element={<MinuteEditorPage />} />
        <Route path="meetings/:id" element={<MinuteEditorPage />} />
        <Route path="search" element={<SearchPage />} />
        <Route path="admin" element={
          <ProtectedRoute requireAdmin={true}><AdminPage /></ProtectedRoute>
        } />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default App;
