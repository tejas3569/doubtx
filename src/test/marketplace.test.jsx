import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { calculateCommissionSplit, formatINR } from '../utils/formatters';
import { marketplaceService, resetDemoState, expireStaleClaimsInState, cleanupExpiredAnsweredInState, loadDemoState, saveDemoState } from '../services/marketplaceService';
import { AuthProvider } from '../context/AuthContext';
import { MarketplaceProvider } from '../context/MarketplaceContext';
import { MarketplacePage } from '../pages/MarketplacePage';
import { aiCategorizeQuestion, aiDetectSubject } from '../services/aiArchitecture';
import { normalizeSupabaseUrl } from '../config/supabase';
import App from '../App';

describe('DoubtX Core Marketplace & Architecture Tests', () => {
  beforeEach(() => {
    localStorage.clear();
    resetDemoState();
  });

  it('calculates INR platform commission (15%) and explainer net (85%) accurately', () => {
    const split = calculateCommissionSplit(1000);
    expect(split.gross).toBe(1000);
    expect(split.commission).toBe(150);
    expect(split.net).toBe(850);
    expect(formatINR(1000)).toContain('1,000');
  });

  it('prevents duplicate atomic claims and supports controlled claim release', async () => {
    const explainer1 = { uid: 'demo-explainer-1', displayName: 'Vikramaditya Rao', role: 'explainer' };
    const explainer2 = { uid: 'demo-explainer-2', displayName: 'Meera Krishnan', role: 'explainer' };

    const claimRes = await marketplaceService.claimQuestion('q-101', explainer1);
    expect(claimRes.questionId).toBe('q-101');

    // Second explainer cannot claim an already-claimed question
    await expect(marketplaceService.claimQuestion('q-101', explainer2)).rejects.toThrow(
      /already claimed/i
    );

    // Controlled release returns it to open
    const releaseRes = await marketplaceService.releaseClaim('q-101', explainer1, 'Schedule conflict');
    expect(releaseRes.status).toBe('open');

    // Now second explainer can claim it
    const claimRes2 = await marketplaceService.claimQuestion('q-101', explainer2);
    expect(claimRes2.questionId).toBe('q-101');
  });

  it('completes explanation submission, simulated payment settlement, and review flow', async () => {
    const learner = { uid: 'demo-learner-1', displayName: 'Ananya Sharma', role: 'both' };
    const explainer = { uid: 'demo-explainer-2', displayName: 'Meera Krishnan', role: 'explainer' };

    await marketplaceService.claimQuestion('q-101', explainer);
    const ans = await marketplaceService.submitExplanation(
      {
        questionId: 'q-101',
        method: 'written',
        title: 'Bellman-Ford Induction Proof',
        summary: 'Complete negative cycle proof',
        steps: ['Base case k=0', 'Inductive step k=V-1'],
        richContent: 'Proof details...',
      },
      explainer
    );
    expect(ans.status).toBe('submitted');

    const tx = await marketplaceService.approveAndSimulatePayment('q-101', ans.id, learner);
    expect(tx.mode).toBe('simulation');
    expect(tx.grossAmount).toBe(600);
    expect(tx.platformCommission).toBe(90);
    expect(tx.explainerEarnings).toBe(510);

    const review = await marketplaceService.submitReview(
      {
        questionId: 'q-101',
        explainerId: explainer.uid,
        rating: 5,
        clarityRating: 5,
        usefulnessRating: 5,
        comment: 'Clear proof!',
      },
      learner
    );
    expect(review.rating).toBe(5);
  });

  it('returns explicit not_connected status from future AI architecture stubs', async () => {
    const cat = await aiCategorizeQuestion({ title: 'Test' });
    const det = await aiDetectSubject('Test');
    expect(cat.connected).toBe(false);
    expect(cat.status).toBe('not_connected');
    expect(det.connected).toBe(false);
    expect(det.status).toBe('not_connected');
  });

  it('allows owner to delete shared non-completed question safely without affecting other records', async () => {
    const owner = { uid: 'demo-learner-1', displayName: 'Ananya Sharma', role: 'both' };
    const otherUser = { uid: 'demo-explainer-1', displayName: 'Vikramaditya Rao', role: 'explainer' };

    // Non-owner cannot delete
    await expect(marketplaceService.deleteQuestion('q-101', otherUser)).rejects.toThrow(
      /only the question owner/i
    );

    // Completed question cannot be deleted by learner
    await expect(marketplaceService.deleteQuestion('q-105', owner)).rejects.toThrow(
      /completed questions/i
    );

    // Owner deletes open question cleanly
    const res = await marketplaceService.deleteQuestion('q-101', owner);
    expect(res.deletedId).toBe('q-101');
  });

  it('auto-resets claimed questions to open if explainer does not answer within 3 hours', async () => {
    const explainer = { uid: 'demo-explainer-2', displayName: 'Meera Krishnan', role: 'explainer' };
    await marketplaceService.claimQuestion('q-101', explainer);

    const state = loadDemoState();
    const claimedQ = state.questions.find((q) => q.id === 'q-101');
    expect(claimedQ.status).toBe('claimed');

    // Simulate 3h + 1m passing without an explanation submitted
    const futureNow = new Date(claimedQ.claimedAt).getTime() + 3 * 60 * 60 * 1000 + 60000;
    const changed = expireStaleClaimsInState(state, futureNow);
    expect(changed).toBe(true);
    saveDemoState(state);

    const refreshed = loadDemoState();
    const resetQ = refreshed.questions.find((q) => q.id === 'q-101');
    expect(resetQ.status).toBe('open');
    expect(resetQ.assignedExplainerId).toBeNull();

    // Already submitted question (q-104) must NOT reset even after 3 hours
    const submittedQ = refreshed.questions.find((q) => q.id === 'q-104');
    expect(submittedQ.status).toBe('submitted');
  });

  it('auto-deletes answered questions 30 hours after answer while preserving transactions and open questions', async () => {
    const state = loadDemoState();
    const submittedQ = state.questions.find((q) => q.id === 'q-104');
    expect(submittedQ).toBeDefined();

    // Simulate 30 hours + 1 minute after q-104 was answered
    const futureNow = new Date(submittedQ.answeredAt).getTime() + 30 * 60 * 60 * 1000 + 60000;
    const cleaned = cleanupExpiredAnsweredInState(state, futureNow);
    expect(cleaned).toBe(true);
    saveDemoState(state);

    const after = loadDemoState();
    // Answered question and its answer are removed after 30h
    expect(after.questions.find((q) => q.id === 'q-104')).toBeUndefined();
    expect(after.answers.find((a) => a.questionId === 'q-104')).toBeUndefined();
    // Open question (q-101) and settled transactions (tx-105) remain intact
    expect(after.questions.find((q) => q.id === 'q-101')).toBeDefined();
    expect(after.transactions.find((tx) => tx.id === 'tx-105')).toBeDefined();
  });

  it('supports filtering Marketplace between Open Questions Only, Answered & Reviewed, and All Posted Questions', () => {
    localStorage.setItem('doubtx_demo_uid_v1', 'demo-explainer-2');
    render(
      <MemoryRouter>
        <AuthProvider>
          <MarketplaceProvider>
            <MarketplacePage />
          </MarketplaceProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    // Default Open Questions Only shows open question (q-101) and hides answered/completed
    expect(screen.getByText(/Bellman-Ford negative cycle detection/i)).toBeInTheDocument();
    expect(screen.queryByText(/Eigenvalue decomposition vs SVD/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Backpropagation Jacobian dimensions/i)).not.toBeInTheDocument();

    // Answered & Reviewed shows submitted (q-104) and completed/reviewed (q-105)
    fireEvent.click(screen.getByRole('button', { name: /Answered & Reviewed/i }));
    expect(screen.getByText(/Eigenvalue decomposition vs SVD/i)).toBeInTheDocument();
    expect(screen.getByText(/Backpropagation Jacobian dimensions/i)).toBeInTheDocument();
    expect(screen.queryByText(/Bellman-Ford negative cycle detection/i)).not.toBeInTheDocument();

    // All Posted Questions shows open, answered, and reviewed questions from everyone
    fireEvent.click(screen.getByRole('button', { name: /All Posted Questions/i }));
    expect(screen.getByText(/Bellman-Ford negative cycle detection/i)).toBeInTheDocument();
    expect(screen.getByText(/Eigenvalue decomposition vs SVD/i)).toBeInTheDocument();
    expect(screen.getByText(/Backpropagation Jacobian dimensions/i)).toBeInTheDocument();
  });

  it('normalizes Supabase URLs by stripping /rest/v1 or trailing paths', () => {
    expect(normalizeSupabaseUrl('https://abc123.supabase.co/rest/v1')).toBe('https://abc123.supabase.co');
    expect(normalizeSupabaseUrl('  https://abc123.supabase.co/  ')).toBe('https://abc123.supabase.co');
  });

  it('renders DoubtX homepage branding, hero CTA buttons, and tagline', () => {
    render(<App />);
    expect(screen.getByText(/Every doubt deserves an/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /I Have a Doubt/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /I Can Explain/i })).toBeInTheDocument();
    expect(screen.getAllByText(/Ask\. Explain\. Earn\./i).length).toBeGreaterThan(0);
  });
});
