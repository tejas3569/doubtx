import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from '../config/supabase';
import { DEMO_SEED_STATE } from '../data/demoSeed';
import {
  loadDemoState,
  resetDemoState,
  marketplaceService,
} from '../services/marketplaceService';
import { useAuth } from './AuthContext';

const MarketplaceContext = createContext(null);

const EMPTY_LIVE_STATE = {
  users: [],
  subjects: DEMO_SEED_STATE.subjects,
  questions: [],
  claims: [],
  answers: [],
  transactions: [],
  reviews: [],
  messages: [],
  notifications: [],
  reports: [],
};

export function MarketplaceProvider({ children }) {
  const { currentUser, refreshCurrentUser } = useAuth();
  const [data, setData] = useState(() =>
    isSupabaseConfigured ? EMPTY_LIVE_STATE : loadDemoState()
  );
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    try {
      setError('');
      if (isSupabaseConfigured) {
        setLoading(true);
        const live = await marketplaceService.fetchAllLive();
        if (live) setData(live);
      } else {
        setData(loadDemoState());
        refreshCurrentUser();
      }
    } catch (err) {
      setError(err?.message || 'Unable to load marketplace data.');
    } finally {
      setLoading(false);
    }
  }, [refreshCurrentUser]);

  useEffect(() => {
    refresh();
  }, [refresh, currentUser?.uid]);

  // Live Supabase Realtime sync across users/tabs
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return undefined;
    const channel = supabase
      .channel('doubtx-live-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'questions' }, () => refresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'answers' }, () => refresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'claims' }, () => refresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, () => refresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications' }, () => refresh())
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [refresh]);

  const actions = {
    async createQuestion(payload) {
      const q = await marketplaceService.createQuestion(payload, currentUser);
      await refresh();
      return q;
    },
    async deleteQuestion(questionId) {
      const res = await marketplaceService.deleteQuestion(questionId, currentUser);
      await refresh();
      return res;
    },
    async claimQuestion(questionId) {
      const res = await marketplaceService.claimQuestion(questionId, currentUser);
      await refresh();
      return res;
    },
    async releaseClaim(questionId, reason) {
      const res = await marketplaceService.releaseClaim(questionId, currentUser, reason);
      await refresh();
      return res;
    },
    async startProgress(questionId) {
      await marketplaceService.startProgress(questionId, currentUser);
      await refresh();
    },
    async submitExplanation(payload) {
      const ans = await marketplaceService.submitExplanation(payload, currentUser);
      await refresh();
      return ans;
    },
    async requestRevision(questionId, answerId, note) {
      await marketplaceService.requestRevision(questionId, answerId, note, currentUser);
      await refresh();
    },
    async approveAndSimulatePayment(questionId, answerId) {
      const tx = await marketplaceService.approveAndSimulatePayment(questionId, answerId, currentUser);
      await refresh();
      return tx;
    },
    async submitReview(payload) {
      const rev = await marketplaceService.submitReview(payload, currentUser);
      await refresh();
      return rev;
    },
    async sendMessage(payload) {
      const msg = await marketplaceService.sendMessage(payload, currentUser);
      await refresh();
      return msg;
    },
    async markNotificationRead(notifId) {
      await marketplaceService.markNotificationRead(notifId);
      await refresh();
    },
    async submitReport(payload) {
      await marketplaceService.submitReport(payload, currentUser);
      await refresh();
    },
    async blockUser(targetUserId) {
      await marketplaceService.blockUser(targetUserId, currentUser);
      await refresh();
    },
    async adminAction(payload) {
      await marketplaceService.adminAction(payload, currentUser);
      await refresh();
    },
    resetSandbox() {
      const seeded = resetDemoState();
      setData(seeded);
      refreshCurrentUser();
    },
  };

  return (
    <MarketplaceContext.Provider value={{ ...data, loading, error, refresh, actions }}>
      {children}
    </MarketplaceContext.Provider>
  );
}

export function useMarketplace() {
  const ctx = useContext(MarketplaceContext);
  if (!ctx) throw new Error('useMarketplace must be used inside MarketplaceProvider');
  return ctx;
}
