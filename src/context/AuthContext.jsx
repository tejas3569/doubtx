import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from '../config/supabase';
import { loadDemoState, saveDemoState, mapProfileRow } from '../services/marketplaceService';

const DEMO_SESSION_KEY = 'doubtx_demo_uid_v1';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authNotice, setAuthNotice] = useState('');

  const syncDemoUser = useCallback((uid) => {
    if (!uid) {
      setCurrentUser(null);
      return null;
    }
    const state = loadDemoState();
    const found = state.users.find((u) => u.uid === uid) || null;
    setCurrentUser(found);
    return found;
  }, []);

  const loadSupabaseProfile = useCallback(async (authUser) => {
    if (!authUser || !supabase) {
      setCurrentUser(null);
      return null;
    }
    let { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('uid', authUser.id)
      .maybeSingle();

    // Auto-create safe profile row if user registered before schema trigger existed
    if (!data && !error) {
      const metaRole = authUser.user_metadata?.role;
      const safeRole = ['learner', 'explainer', 'both'].includes(metaRole) ? metaRole : 'learner';
      const fallbackInsert = {
        uid: authUser.id,
        display_name:
          authUser.user_metadata?.display_name ||
          authUser.email?.split('@')[0] ||
          'DoubtX User',
        email: (authUser.email || '').toLowerCase(),
        role: safeRole,
        bio: authUser.user_metadata?.bio || '',
        expertise: Array.isArray(authUser.user_metadata?.expertise)
          ? authUser.user_metadata.expertise
          : [],
        email_verified: Boolean(authUser.email_confirmed_at),
        is_admin: false,
      };
      const inserted = await supabase
        .from('profiles')
        .upsert(fallbackInsert, { onConflict: 'uid' })
        .select('*')
        .maybeSingle();
      if (inserted.data) data = inserted.data;
    }

    const mapped = data
      ? mapProfileRow(data)
      : {
          uid: authUser.id,
          email: authUser.email,
          displayName: authUser.user_metadata?.display_name || authUser.email?.split('@')[0],
          role: authUser.user_metadata?.role || 'learner',
          bio: '',
          expertise: [],
          isAdmin: false,
          status: 'active',
          totalEarnings: 0,
          completedCount: 0,
          ratingAvg: 0,
          reviewCount: 0,
          blockedUsers: [],
        };

    mapped.emailVerified = Boolean(authUser.email_confirmed_at);
    setCurrentUser(mapped);
    return mapped;
  }, []);

  useEffect(() => {
    if (isSupabaseConfigured && supabase) {
      let mounted = true;
      supabase.auth.getSession().then(async ({ data }) => {
        if (!mounted) return;
        await loadSupabaseProfile(data?.session?.user || null);
        setLoading(false);
      });

      const { data: listener } = supabase.auth.onAuthStateChange(async (_event, session) => {
        await loadSupabaseProfile(session?.user || null);
        setLoading(false);
      });

      return () => {
        mounted = false;
        listener?.subscription?.unsubscribe();
      };
    }

    const savedUid = localStorage.getItem(DEMO_SESSION_KEY);
    syncDemoUser(savedUid);
    setLoading(false);
  }, [loadSupabaseProfile, syncDemoUser]);

  const register = async ({ displayName, email, password, role, expertise = [], bio = '' }) => {
    setAuthNotice('');
    if (!['learner', 'explainer', 'both'].includes(role)) {
      throw new Error('Please select Learner, Explainer, or Both.');
    }

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          data: {
            display_name: displayName.trim(),
            role,
            bio: bio.trim(),
            expertise,
          },
        },
      });
      if (error) throw new Error(error.message);
      setAuthNotice('Check your email for the Supabase verification link.');
      if (data.user) {
        return {
          uid: data.user.id,
          displayName: displayName.trim(),
          email: email.trim().toLowerCase(),
          role,
          isAdmin: false,
        };
      }
      return { role, isAdmin: false };
    }

    const state = loadDemoState();
    const exists = state.users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (exists) {
      throw new Error('An account with this email already exists in the sandbox.');
    }
    const newUser = {
      uid: `demo-user-${Date.now()}`,
      displayName: displayName.trim(),
      email: email.trim().toLowerCase(),
      password,
      role,
      bio: bio.trim(),
      expertise,
      emailVerified: false,
      isAdmin: false,
      status: 'active',
      totalEarnings: 0,
      completedCount: 0,
      ratingAvg: 0,
      reviewCount: 0,
      blockedUsers: [],
      isSampleDemo: false,
      createdAt: new Date().toISOString(),
    };
    state.users.push(newUser);
    saveDemoState(state);
    localStorage.setItem(DEMO_SESSION_KEY, newUser.uid);
    setCurrentUser(newUser);
    setAuthNotice('Sandbox verification link simulated — click "Verify Email" in Profile.');
    return newUser;
  };

  const login = async (email, password) => {
    setAuthNotice('');
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (error) throw new Error(error.message);
      return loadSupabaseProfile(data.user);
    }

    const state = loadDemoState();
    const found = state.users.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase()
    );
    if (!found) {
      throw new Error('Invalid email or password. Try a Demo Sandbox quick-login profile.');
    }
    if (found.password && found.password !== password) {
      throw new Error('Incorrect password.');
    }
    if (found.status === 'suspended') {
      throw new Error('This account has been suspended by moderation.');
    }
    localStorage.setItem(DEMO_SESSION_KEY, found.uid);
    setCurrentUser(found);
    return found;
  };

  const loginDemoPreset = (uid) => {
    if (isSupabaseConfigured) return null;
    localStorage.setItem(DEMO_SESSION_KEY, uid);
    return syncDemoUser(uid);
  };

  const logout = async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
      setCurrentUser(null);
    } else {
      localStorage.removeItem(DEMO_SESSION_KEY);
      setCurrentUser(null);
    }
  };

  const sendPasswordReset = async (email) => {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase());
      if (error) throw new Error(error.message);
      return 'Password reset email dispatched via Supabase Authentication.';
    }
    return `Demo Sandbox: Password reset flow simulated for ${email}. (Connect Supabase for live emails.)`;
  };

  const triggerEmailVerification = async () => {
    if (isSupabaseConfigured && supabase && currentUser?.email) {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: currentUser.email,
      });
      if (error) throw new Error(error.message);
      return 'Verification email resent to your registered address.';
    }
    if (!currentUser) return '';
    const state = loadDemoState();
    const u = state.users.find((item) => item.uid === currentUser.uid);
    if (u) {
      u.emailVerified = true;
      saveDemoState(state);
      setCurrentUser({ ...u });
    }
    return 'Demo Sandbox: Email marked verified locally.';
  };

  const updateProfile = async (updates) => {
    if (!currentUser) return;
    const safeUpdates = {
      displayName: updates.displayName ?? currentUser.displayName,
      role: ['learner', 'explainer', 'both'].includes(updates.role) ? updates.role : currentUser.role,
      bio: updates.bio ?? currentUser.bio,
      expertise: Array.isArray(updates.expertise) ? updates.expertise : currentUser.expertise,
      onlineStatus: updates.onlineStatus ?? currentUser.onlineStatus ?? 'available',
    };

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase
        .from('profiles')
        .update({
          display_name: safeUpdates.displayName,
          role: safeUpdates.role,
          bio: safeUpdates.bio,
          expertise: safeUpdates.expertise,
          online_status: safeUpdates.onlineStatus,
        })
        .eq('uid', currentUser.uid);
      if (error) throw new Error(error.message);
      setCurrentUser((prev) => ({ ...prev, ...safeUpdates }));
      return;
    }

    const state = loadDemoState();
    const u = state.users.find((item) => item.uid === currentUser.uid);
    if (u) {
      Object.assign(u, safeUpdates);
      saveDemoState(state);
      setCurrentUser({ ...u });
    }
  };

  const refreshCurrentUser = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      const { data } = await supabase.auth.getUser();
      if (data?.user) await loadSupabaseProfile(data.user);
    } else if (currentUser?.uid) {
      syncDemoUser(currentUser.uid);
    }
  }, [currentUser?.uid, loadSupabaseProfile, syncDemoUser]);

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        loading,
        authNotice,
        isLiveBackend: isSupabaseConfigured,
        register,
        login,
        loginDemoPreset,
        logout,
        sendPasswordReset,
        triggerEmailVerification,
        updateProfile,
        refreshCurrentUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
