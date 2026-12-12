import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { MarketplaceProvider } from './context/MarketplaceContext';
import { Navbar } from './components/common/Navbar';
import { Footer } from './components/common/Footer';
import { ProtectedRoute } from './components/common/ProtectedRoute';
import { HomePage } from './pages/HomePage';
import { AuthPage } from './pages/AuthPage';
import { MarketplacePage } from './pages/MarketplacePage';
import { UploadDoubtPage } from './pages/UploadDoubtPage';
import { LearnerDashboardPage } from './pages/LearnerDashboardPage';
import { ExplainerDashboardPage } from './pages/ExplainerDashboardPage';
import { QuestionDetailPage } from './pages/QuestionDetailPage';
import { ProfilePage } from './pages/ProfilePage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

export function AppRoutes() {
  return (
    <div className="flex min-h-screen flex-col bg-[#000000] text-white">
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/marketplace" element={<MarketplacePage />} />
          <Route path="/questions/:id" element={<QuestionDetailPage />} />

          <Route
            path="/learner"
            element={
              <ProtectedRoute allowedRoles={['learner', 'both']}>
                <LearnerDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/upload-doubt"
            element={
              <ProtectedRoute allowedRoles={['learner', 'both']}>
                <UploadDoubtPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/explainer"
            element={
              <ProtectedRoute allowedRoles={['explainer', 'both']}>
                <ExplainerDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute requireAdmin>
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <MarketplaceProvider>
          <AppRoutes />
        </MarketplaceProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
