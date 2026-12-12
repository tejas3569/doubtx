import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendEmailVerification,
  sendPasswordResetEmail,
  onAuthStateChanged,
  updateProfile as updateFirebaseAuthProfile,
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '../config/firebase';
import { loadDemoState, saveDemoState } from '../services/marketplaceService';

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

  useEffect(() => {
    if (isFirebaseConfigured && auth) {
      const unsub = onAuthStateChanged(auth, async (fbUser) => {
        if (!fbUser) {
          setCurrentUser(null);
          setLoading(false);
          return;
        }
        try {
          const tokenResult = await fbUser.getIdTokenResult();
          const userSnap = await getDoc(doc(db, 'users', fbUser.uid));
          const profile = userSnap.exists() ? userSnap.data() : {};
          setCurrentUser({
            uid: fbUser.uid,
            email: fbUser.email,
            displayName: profile.displayName || fbUser.displayName || fbUser.email?.split('@')[0],
            emailVerified: fbUser.emailVerified,
            role: profile.role || 'learner',
            bio: profile.bio || '',
            expertise: profile.expertise || [],
            status: profile.status || 'active',
            totalEarnings: profile.totalEarnings || 0,
            completedCount: profile.completedCount || 0,
            ratingAvg: profile.ratingAvg || 0,
            reviewCount: profile.reviewCount || 0,
            blockedUsers: profile.blockedUsers || [],
            isAdmin: tokenResult.claims?.admin === true,
          });
        } catch {
          setCurrentUser({
            uid: fbUser.uid,
            email: fbUser.email,
            displayName: fbUser.displayName || 'DoubtX User',
            emailVerified: fbUser.emailVerified,
            role: 'learner',
            isAdmin: false,
          });
        } finally {
          setLoading(false);
        }
      });
      return unsub;
    }

    // Demo Sandbox Session
    const savedUid = localStorage.getItem(DEMO_SESSION_KEY);
    syncDemoUser(savedUid);
    setLoading(false);
  }, [syncDemoUser]);

  const register = async ({ displayName, email, password, role, expertise = [], bio = '' }) => {
    setAuthNotice('');
    if (!['learner', 'explainer', 'both'].includes(role)) {
      throw new Error('Please select Learner, Explainer, or Both.');
    }

    if (isFirebaseConfigured && auth && db) {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await updateFirebaseAuthProfile(cred.user, { displayName });
      await sendEmailVerification(cred.user);
      const userDoc = {
        uid: cred.user.uid,
        displayName: displayName.trim(),
        email: email.trim().toLowerCase(),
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
        createdAt: serverTimestamp(),
      };
      await setDoc(doc(db, 'users', cred.user.uid), userDoc);
      setAuthNotice('Verification email sent! Please verify your inbox.');
      return userDoc;
    }

    // Demo Sandbox registration
    const state = loadDemoState();
    const exists = state.users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (exists) {
      throw new Error('An account with this email already exists in the sandbox.');
    }
    const newUser = {
      uid: `demo-user-${Date.now()}`,
      displayName: displayName.trim(),
      email: email.trim().toLowerCase(),
      password, // stored locally only in sandbox demo
      role,
      bio: bio.trim(),
      expertise,
      emailVerified: false,
      isAdmin: false, // Never assignable via public registration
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
    setAuthNotice('Sandbox verification link simulated — click "Verify Email" in Profile or Auth banner.');
    return newUser;
  };

  const login = async (email, password) => {
    setAuthNotice('');
    if (isFirebaseConfigured && auth) {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      return cred.user;
    }

    const state = loadDemoState();
    const found = state.users.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase()
    );
    if (!found) {
      throw new Error('Invalid email or password. Try a Demo Sandbox quick-login profile below.');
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
    if (isFirebaseConfigured) return;
    localStorage.setItem(DEMO_SESSION_KEY, uid);
    return syncDemoUser(uid);
  };

  const logout = async () => {
    if (isFirebaseConfigured && auth) {
      await signOut(auth);
    } else {
      localStorage.removeItem(DEMO_SESSION_KEY);
      setCurrentUser(null);
    }
  };

  const sendPasswordReset = async (email) => {
    if (isFirebaseConfigured && auth) {
      await sendPasswordResetEmail(auth, email);
      return 'Password reset email dispatched via Firebase Authentication.';
    }
    return `Demo Sandbox: Password reset flow simulated for ${email}. (Connect Firebase Auth for live emails.)`;
  };

  const triggerEmailVerification = async () => {
    if (isFirebaseConfigured && auth?.currentUser) {
      await sendEmailVerification(auth.currentUser);
      return 'Verification email sent to your registered address.';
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

    if (isFirebaseConfigured && db) {
      await updateDoc(doc(db, 'users', currentUser.uid), safeUpdates);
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

  const refreshCurrentUser = useCallback(() => {
    if (!isFirebaseConfigured && currentUser?.uid) {
      syncDemoUser(currentUser.uid);
    }
  }, [currentUser?.uid, syncDemoUser]);

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        loading,
        authNotice,
        isLiveFirebase: isFirebaseConfigured,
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
