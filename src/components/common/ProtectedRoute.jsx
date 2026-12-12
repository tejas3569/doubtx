import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export function ProtectedRoute({ children, allowedRoles, requireAdmin = false }) {
  const { currentUser, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-[#000000] text-zinc-400">
        <div className="flex items-center gap-3">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-[#6D001A] border-t-white" />
          <span className="text-sm">Verifying session...</span>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return <Navigate to={`/auth?mode=login&next=${encodeURIComponent(location.pathname)}`} replace />;
  }

  if (requireAdmin && !currentUser.isAdmin) {
    return (
      <div className="mx-auto my-20 max-w-lg rounded-2xl border border-[#6D001A] bg-[#121214] p-8 text-center">
        <h2 className="text-xl font-bold text-white">Administrator Access Required</h2>
        <p className="mt-2 text-sm text-zinc-400">
          Admin privileges are assigned strictly on the server and cannot be granted from public registration.
        </p>
      </div>
    );
  }

  if (allowedRoles && !allowedRoles.includes(currentUser.role) && !currentUser.isAdmin) {
    return (
      <div className="mx-auto my-20 max-w-lg rounded-2xl border border-[#6D001A] bg-[#121214] p-8 text-center">
        <h2 className="text-xl font-bold text-white">Switch Role to Access This Workspace</h2>
        <p className="mt-2 text-sm text-zinc-400">
          Your current profile role is <span className="font-semibold text-[#F2B8C6]">{currentUser.role}</span>.
          Update your role in Profile Settings to Learner, Explainer, or Both.
        </p>
      </div>
    );
  }

  return children;
}
