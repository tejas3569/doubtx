import {
  collection,
  doc,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  getDoc,
  getDocs,
  query,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { httpsCallable } from 'firebase/functions';
import { db, storage, functions, isFirebaseConfigured } from '../config/firebase';
import { DEMO_SEED_STATE } from '../data/demoSeed';
import { calculateCommissionSplit, formatFileSize } from '../utils/formatters';

const STORAGE_KEY = 'doubtx_sandbox_state_v1';

function cloneSeed() {
  return JSON.parse(JSON.stringify(DEMO_SEED_STATE));
}

export function loadDemoState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = cloneSeed();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    return JSON.parse(raw);
  } catch {
    return cloneSeed();
  }
}

export function saveDemoState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota warnings for large local previews
  }
}

export function resetDemoState() {
  const seed = cloneSeed();
  saveDemoState(seed);
  return seed;
}

function fileToPreviewUrl(file) {
  return new Promise((resolve) => {
    if (!file) return resolve('');
    // For video or large files (>1.5MB), use an object URL to avoid localStorage quota overflow
    if (file.size > 1.5 * 1024 * 1024 || file.type.startsWith('video/')) {
      return resolve(URL.createObjectURL(file));
    }
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => resolve(URL.createObjectURL(file));
    reader.readAsDataURL(file);
  });
}

export async function uploadAttachment(file, folderPath) {
  if (!file) return null;
  if (isFirebaseConfigured && storage) {
    const safeName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const storageRef = ref(storage, `${folderPath}/${safeName}`);
    await uploadBytes(storageRef, file);
    const url = await getDownloadURL(storageRef);
    return {
      name: file.name,
      type: file.type,
      sizeLabel: formatFileSize(file.size),
      url,
    };
  }

  const url = await fileToPreviewUrl(file);
  return {
    name: file.name,
    type: file.type,
    sizeLabel: formatFileSize(file.size),
    url,
    isLocalPreview: true,
  };
}

export const marketplaceService = {
  async fetchAllLive() {
    if (!isFirebaseConfigured || !db) return null;
    const [
      usersSnap,
      subjectsSnap,
      questionsSnap,
      claimsSnap,
      answersSnap,
      txSnap,
      reviewsSnap,
      messagesSnap,
      notifsSnap,
      reportsSnap,
    ] = await Promise.all([
      getDocs(collection(db, 'users')),
      getDocs(collection(db, 'subjects')),
      getDocs(query(collection(db, 'questions'), orderBy('createdAt', 'desc'))),
      getDocs(collection(db, 'claims')),
      getDocs(collection(db, 'answers')),
      getDocs(collection(db, 'transactions')),
      getDocs(collection(db, 'reviews')),
      getDocs(query(collection(db, 'messages'), orderBy('createdAt', 'asc'))),
      getDocs(query(collection(db, 'notifications'), orderBy('createdAt', 'desc'))),
      getDocs(collection(db, 'reports')),
    ]);

    const mapSnap = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    return {
      users: mapSnap(usersSnap),
      subjects: subjectsSnap.empty ? DEMO_SEED_STATE.subjects : mapSnap(subjectsSnap),
      questions: mapSnap(questionsSnap),
      claims: mapSnap(claimsSnap),
      answers: mapSnap(answersSnap),
      transactions: mapSnap(txSnap),
      reviews: mapSnap(reviewsSnap),
      messages: mapSnap(messagesSnap),
      notifications: mapSnap(notifsSnap),
      reports: mapSnap(reportsSnap),
    };
  },

  async createQuestion(payload, currentUser) {
    if (!currentUser) throw new Error('You must be signed in to post a doubt.');
    if (Number(payload.offeredPrice) < 50) {
      throw new Error('Minimum offered price is ₹50.');
    }

    if (isFirebaseConfigured && db) {
      const qRef = doc(collection(db, 'questions'));
      const uploadedAttachments = [];
      for (const file of payload.files || []) {
        uploadedAttachments.push(
          await uploadAttachment(file, `questions/${currentUser.uid}/${qRef.id}`)
        );
      }
      const docData = {
        id: qRef.id,
        learnerId: currentUser.uid,
        learnerName: currentUser.displayName,
        title: payload.title.trim(),
        description: payload.description.trim(),
        subject: payload.subject,
        topic: payload.topic.trim(),
        difficulty: payload.difficulty,
        expectedFormat: payload.expectedFormat,
        deadline: payload.deadline,
        offeredPrice: Number(payload.offeredPrice),
        status: 'open',
        paymentStatus: 'simulated_escrow_held',
        assignedExplainerId: null,
        assignedExplainerName: null,
        claimId: null,
        attachments: uploadedAttachments,
        createdAt: serverTimestamp(),
      };
      await setDoc(qRef, docData);
      return docData;
    }

    const state = loadDemoState();
    const id = `q-${Date.now()}`;
    const attachments = [];
    for (const file of payload.files || []) {
      attachments.push(await uploadAttachment(file, `questions/${currentUser.uid}/${id}`));
    }
    const newQuestion = {
      id,
      learnerId: currentUser.uid,
      learnerName: currentUser.displayName,
      title: payload.title.trim(),
      description: payload.description.trim(),
      subject: payload.subject,
      topic: payload.topic.trim(),
      difficulty: payload.difficulty,
      expectedFormat: payload.expectedFormat,
      deadline: payload.deadline,
      offeredPrice: Number(payload.offeredPrice),
      status: 'open',
      paymentStatus: 'simulated_escrow_held',
      assignedExplainerId: null,
      assignedExplainerName: null,
      claimId: null,
      attachments,
      createdAt: new Date().toISOString(),
      isSampleDemo: false,
    };
    state.questions.unshift(newQuestion);
    saveDemoState(state);
    return newQuestion;
  },

  async claimQuestion(questionId, explainer) {
    if (!explainer) throw new Error('Please sign in first.');
    if (!['explainer', 'both'].includes(explainer.role)) {
      throw new Error('Switch your profile role to Explainer or Both to claim questions.');
    }

    if (isFirebaseConfigured && functions) {
      const callable = httpsCallable(functions, 'claimQuestion');
      const res = await callable({ questionId });
      return res.data;
    }

    // Atomic-style lock simulation in local sandbox state
    const state = loadDemoState();
    const q = state.questions.find((item) => item.id === questionId);
    if (!q) throw new Error('Question not found.');
    if (q.status !== 'open') {
      throw new Error('This question was already claimed and is no longer available.');
    }
    if (q.learnerId === explainer.uid) {
      throw new Error('You cannot claim your own question.');
    }

    const now = new Date().toISOString();
    const claimId = `claim-${Date.now()}`;
    q.status = 'claimed';
    q.assignedExplainerId = explainer.uid;
    q.assignedExplainerName = explainer.displayName;
    q.claimId = claimId;
    q.claimedAt = now;

    state.claims.unshift({
      id: claimId,
      questionId,
      learnerId: q.learnerId,
      explainerId: explainer.uid,
      explainerName: explainer.displayName,
      status: 'active',
      claimedAt: now,
    });

    state.notifications.unshift({
      id: `notif-${Date.now()}`,
      userId: q.learnerId,
      title: 'Your doubt has been claimed',
      message: `${explainer.displayName} claimed "${q.title}".`,
      type: 'claim',
      questionId,
      read: false,
      createdAt: now,
    });

    saveDemoState(state);
    return { claimId, questionId };
  },

  async releaseClaim(questionId, user, reason = 'Released for reassignment') {
    if (isFirebaseConfigured && functions) {
      const callable = httpsCallable(functions, 'releaseClaim');
      const res = await callable({ questionId, reason });
      return res.data;
    }

    const state = loadDemoState();
    const q = state.questions.find((item) => item.id === questionId);
    if (!q) throw new Error('Question not found.');
    const canRelease =
      user.isAdmin ||
      q.assignedExplainerId === user.uid ||
      q.learnerId === user.uid;
    if (!canRelease) throw new Error('Not authorized to release this claim.');
    if (!['claimed', 'in_progress'].includes(q.status)) {
      throw new Error('Only active claimed questions before approval can be released.');
    }

    const prevExplainerId = q.assignedExplainerId;
    const claim = state.claims.find((c) => c.id === q.claimId);
    if (claim) {
      claim.status = 'released';
      claim.releaseReason = reason;
      claim.releasedAt = new Date().toISOString();
    }

    q.status = 'open';
    q.assignedExplainerId = null;
    q.assignedExplainerName = null;
    q.claimId = null;

    const notifyTarget = user.uid === prevExplainerId ? q.learnerId : prevExplainerId;
    if (notifyTarget) {
      state.notifications.unshift({
        id: `notif-${Date.now()}`,
        userId: notifyTarget,
        title: 'Claim released for reassignment',
        message: `"${q.title}" is back in the open marketplace. Reason: ${reason}`,
        type: 'reassignment',
        questionId,
        read: false,
        createdAt: new Date().toISOString(),
      });
    }

    saveDemoState(state);
    return { questionId, status: 'open' };
  },

  async startProgress(questionId, explainer) {
    if (isFirebaseConfigured && db) {
      await updateDoc(doc(db, 'questions', questionId), { status: 'in_progress' });
      return;
    }
    const state = loadDemoState();
    const q = state.questions.find((item) => item.id === questionId);
    if (q && q.assignedExplainerId === explainer.uid && q.status === 'claimed') {
      q.status = 'in_progress';
      saveDemoState(state);
    }
  },

  async submitExplanation(payload, explainer) {
    const { questionId, method, title, summary, steps, richContent, files, videoFile } = payload;

    if (isFirebaseConfigured && db) {
      const qSnap = await getDoc(doc(db, 'questions', questionId));
      if (!qSnap.exists()) throw new Error('Question not found.');
      const q = qSnap.data();

      const uploadedAttachments = [];
      for (const f of files || []) {
        uploadedAttachments.push(await uploadAttachment(f, `answers/${explainer.uid}/${questionId}`));
      }
      let videoUrl = '';
      if (videoFile) {
        const videoMeta = await uploadAttachment(videoFile, `answers/${explainer.uid}/${questionId}`);
        videoUrl = videoMeta?.url || '';
      }

      const ansRef = await addDoc(collection(db, 'answers'), {
        questionId,
        learnerId: q.learnerId,
        explainerId: explainer.uid,
        explainerName: explainer.displayName,
        method,
        title,
        summary,
        steps: steps || [],
        richContent: richContent || '',
        attachments: uploadedAttachments,
        videoUrl,
        status: 'submitted',
        createdAt: serverTimestamp(),
      });

      await updateDoc(doc(db, 'questions', questionId), {
        status: 'submitted',
        updatedAt: serverTimestamp(),
      });

      return { id: ansRef.id };
    }

    const state = loadDemoState();
    const q = state.questions.find((item) => item.id === questionId);
    if (!q) throw new Error('Question not found.');
    if (q.assignedExplainerId !== explainer.uid) {
      throw new Error('Only the assigned explainer can submit an explanation.');
    }

    const attachments = [];
    for (const f of files || []) {
      attachments.push(await uploadAttachment(f, `answers/${explainer.uid}/${questionId}`));
    }
    let videoUrl = payload.videoPreviewUrl || '';
    if (videoFile) {
      const videoMeta = await uploadAttachment(videoFile, `answers/${explainer.uid}/${questionId}`);
      videoUrl = videoMeta?.url || videoUrl;
    }

    const now = new Date().toISOString();
    const answer = {
      id: `ans-${Date.now()}`,
      questionId,
      learnerId: q.learnerId,
      explainerId: explainer.uid,
      explainerName: explainer.displayName,
      method,
      title,
      summary,
      steps: (steps || []).filter(Boolean),
      richContent: richContent || '',
      attachments,
      videoUrl,
      status: 'submitted',
      createdAt: now,
    };

    // Replace previous draft/revision if updating
    state.answers = state.answers.filter((a) => a.questionId !== questionId);
    state.answers.unshift(answer);
    q.status = 'submitted';

    state.notifications.unshift({
      id: `notif-${Date.now()}`,
      userId: q.learnerId,
      title: 'Explanation submitted',
      message: `${explainer.displayName} submitted a ${method} explanation for "${q.title}".`,
      type: 'answer',
      questionId,
      read: false,
      createdAt: now,
    });

    saveDemoState(state);
    return answer;
  },

  async requestRevision(questionId, answerId, note, learner) {
    if (isFirebaseConfigured && db) {
      await updateDoc(doc(db, 'answers', answerId), {
        status: 'revision_requested',
        revisionNote: note,
        updatedAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'questions', questionId), {
        status: 'revision_requested',
        updatedAt: serverTimestamp(),
      });
      return;
    }

    const state = loadDemoState();
    const q = state.questions.find((item) => item.id === questionId);
    const a = state.answers.find((item) => item.id === answerId);
    if (!q || !a || q.learnerId !== learner.uid) {
      throw new Error('Unable to request revision.');
    }
    const now = new Date().toISOString();
    a.status = 'revision_requested';
    a.revisionNote = note;
    q.status = 'revision_requested';
    state.notifications.unshift({
      id: `notif-${Date.now()}`,
      userId: a.explainerId,
      title: 'Revision requested',
      message: `${learner.displayName} requested a revision on "${q.title}": ${note}`,
      type: 'revision',
      questionId,
      read: false,
      createdAt: now,
    });
    saveDemoState(state);
  },

  async approveAndSimulatePayment(questionId, answerId, learner) {
    if (isFirebaseConfigured && functions) {
      const callable = httpsCallable(functions, 'approveExplanationAndSimulatePayment');
      const res = await callable({ questionId, answerId });
      return res.data;
    }

    const state = loadDemoState();
    const q = state.questions.find((item) => item.id === questionId);
    const a = state.answers.find((item) => item.id === answerId);
    if (!q || !a) throw new Error('Question or explanation not found.');
    if (q.learnerId !== learner.uid) throw new Error('Only the question owner can approve.');
    if (q.status === 'completed') throw new Error('Already completed.');

    const { gross, commission, net } = calculateCommissionSplit(q.offeredPrice);
    const now = new Date().toISOString();

    a.status = 'approved';
    q.status = 'completed';
    q.paymentStatus = 'simulated_released';
    q.completedAt = now;

    const claim = state.claims.find((c) => c.id === q.claimId);
    if (claim) {
      claim.status = 'completed';
      claim.completedAt = now;
    }

    const tx = {
      id: `tx-${Date.now()}`,
      questionId,
      questionTitle: q.title,
      learnerId: q.learnerId,
      explainerId: a.explainerId,
      currency: 'INR',
      grossAmount: gross,
      platformCommission: commission,
      explainerEarnings: net,
      mode: 'simulation',
      status: 'simulated_settled',
      createdAt: now,
    };
    state.transactions.unshift(tx);

    const explainerUser = state.users.find((u) => u.uid === a.explainerId);
    if (explainerUser) {
      explainerUser.totalEarnings = Number(explainerUser.totalEarnings || 0) + net;
      explainerUser.completedCount = Number(explainerUser.completedCount || 0) + 1;
    }

    state.notifications.unshift({
      id: `notif-${Date.now()}`,
      userId: a.explainerId,
      title: 'Explanation Approved (Simulated Payment)',
      message: `₹${net} simulated net earnings recorded for "${q.title}".`,
      type: 'payment',
      questionId,
      read: false,
      createdAt: now,
    });

    saveDemoState(state);
    return tx;
  },

  async submitReview(payload, learner) {
    if (isFirebaseConfigured && functions) {
      const callable = httpsCallable(functions, 'submitReview');
      const res = await callable(payload);
      return res.data;
    }

    const state = loadDemoState();
    const { questionId, explainerId, rating, clarityRating, usefulnessRating, comment } = payload;
    const q = state.questions.find((item) => item.id === questionId);
    if (!q || q.learnerId !== learner.uid || q.status !== 'completed') {
      throw new Error('Only completed questions can be reviewed.');
    }

    const review = {
      id: `rev-${Date.now()}`,
      questionId,
      learnerId: learner.uid,
      learnerName: learner.displayName,
      explainerId,
      rating: Number(rating),
      clarityRating: Number(clarityRating),
      usefulnessRating: Number(usefulnessRating),
      comment: comment.trim(),
      createdAt: new Date().toISOString(),
    };

    state.reviews.unshift(review);
    q.reviewed = true;

    const explainerReviews = state.reviews.filter((r) => r.explainerId === explainerId);
    const explainerUser = state.users.find((u) => u.uid === explainerId);
    if (explainerUser && explainerReviews.length) {
      const avg =
        explainerReviews.reduce((acc, r) => acc + Number(r.rating), 0) /
        explainerReviews.length;
      explainerUser.ratingAvg = Number(avg.toFixed(2));
      explainerUser.reviewCount = explainerReviews.length;
    }

    saveDemoState(state);
    return review;
  },

  async sendMessage({ questionId, recipientId, text }, sender) {
    if (!text.trim()) return null;
    if (isFirebaseConfigured && db) {
      const msgData = {
        questionId,
        participants: [sender.uid, recipientId],
        senderId: sender.uid,
        senderName: sender.displayName,
        text: text.trim(),
        createdAt: serverTimestamp(),
      };
      const refDoc = await addDoc(collection(db, 'messages'), msgData);
      return { id: refDoc.id, ...msgData };
    }

    const state = loadDemoState();
    const msg = {
      id: `msg-${Date.now()}`,
      questionId,
      participants: [sender.uid, recipientId],
      senderId: sender.uid,
      senderName: sender.displayName,
      text: text.trim(),
      createdAt: new Date().toISOString(),
    };
    state.messages.push(msg);
    state.notifications.unshift({
      id: `notif-${Date.now()}`,
      userId: recipientId,
      title: `New message from ${sender.displayName}`,
      message: text.trim().slice(0, 90),
      type: 'message',
      questionId,
      read: false,
      createdAt: new Date().toISOString(),
    });
    saveDemoState(state);
    return msg;
  },

  async markNotificationRead(notifId) {
    if (isFirebaseConfigured && db) {
      await updateDoc(doc(db, 'notifications', notifId), { read: true });
      return;
    }
    const state = loadDemoState();
    const n = state.notifications.find((item) => item.id === notifId);
    if (n) {
      n.read = true;
      saveDemoState(state);
    }
  },

  async submitReport({ targetType, targetId, reason }, reporter) {
    if (isFirebaseConfigured && db) {
      await addDoc(collection(db, 'reports'), {
        reporterId: reporter.uid,
        reporterName: reporter.displayName,
        targetType,
        targetId,
        reason,
        status: 'open',
        createdAt: serverTimestamp(),
      });
      return;
    }
    const state = loadDemoState();
    state.reports.unshift({
      id: `rep-${Date.now()}`,
      reporterId: reporter.uid,
      reporterName: reporter.displayName,
      targetType,
      targetId,
      reason,
      status: 'open',
      createdAt: new Date().toISOString(),
    });
    saveDemoState(state);
  },

  async blockUser(targetUserId, currentUser) {
    const existing = currentUser.blockedUsers || [];
    if (existing.includes(targetUserId)) return existing;
    const updated = [...existing, targetUserId];
    if (isFirebaseConfigured && db) {
      await updateDoc(doc(db, 'users', currentUser.uid), { blockedUsers: updated });
      return updated;
    }
    const state = loadDemoState();
    const u = state.users.find((item) => item.uid === currentUser.uid);
    if (u) {
      u.blockedUsers = updated;
      saveDemoState(state);
    }
    return updated;
  },

  async adminAction({ action, targetId, payload }, adminUser) {
    if (!adminUser?.isAdmin) {
      throw new Error('Administrator privileges required.');
    }

    if (isFirebaseConfigured && functions && ['setUserStatus', 'moderateQuestion', 'resolveReport'].includes(action)) {
      const callable = httpsCallable(functions, 'adminAction');
      const res = await callable({ action, targetId, payload });
      return res.data;
    }

    if (isFirebaseConfigured && db && action === 'addSubject') {
      const sRef = doc(collection(db, 'subjects'));
      await setDoc(sRef, { id: sRef.id, ...payload, active: true, questionCount: 0 });
      return;
    }

    if (isFirebaseConfigured && db && action === 'toggleSubject') {
      await updateDoc(doc(db, 'subjects', targetId), { active: payload.active });
      return;
    }

    if (isFirebaseConfigured && db && action === 'deleteSubject') {
      await deleteDoc(doc(db, 'subjects', targetId));
      return;
    }

    const state = loadDemoState();
    if (action === 'setUserStatus') {
      const u = state.users.find((item) => item.uid === targetId);
      if (u) u.status = payload.status;
    } else if (action === 'moderateQuestion') {
      const q = state.questions.find((item) => item.id === targetId);
      if (q) {
        q.status = payload.status;
        q.moderationNote = payload.note || '';
      }
    } else if (action === 'resolveReport') {
      const r = state.reports.find((item) => item.id === targetId);
      if (r) {
        r.status = 'resolved';
        r.resolutionNote = payload.note || 'Resolved by admin';
      }
    } else if (action === 'addSubject') {
      state.subjects.push({
        id: `sub-${Date.now()}`,
        name: payload.name,
        slug: payload.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        questionCount: 0,
        active: true,
        icon: 'BookOpen',
      });
    } else if (action === 'toggleSubject') {
      const s = state.subjects.find((item) => item.id === targetId);
      if (s) s.active = payload.active;
    } else if (action === 'deleteSubject') {
      state.subjects = state.subjects.filter((item) => item.id !== targetId);
    }

    saveDemoState(state);
    return { ok: true };
  },
};
