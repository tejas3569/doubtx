import { supabase, isSupabaseConfigured } from '../config/supabase';
import { DEMO_SEED_STATE } from '../data/demoSeed';
import {
  calculateCommissionSplit,
  formatFileSize,
  CLAIM_TIMEOUT_MS,
  ANSWER_RETENTION_MS,
} from '../utils/formatters';

const STORAGE_KEY = 'doubtx_sandbox_state_v1';

function cloneSeed() {
  return JSON.parse(JSON.stringify(DEMO_SEED_STATE));
}

export function expireStaleClaimsInState(state, nowMs = Date.now()) {
  let changed = false;
  for (const q of state.questions || []) {
    if (['claimed', 'in_progress'].includes(q.status) && q.claimedAt) {
      const claimedMs = new Date(q.claimedAt).getTime();
      if (!Number.isNaN(claimedMs) && nowMs - claimedMs >= CLAIM_TIMEOUT_MS) {
        const prevExplainerId = q.assignedExplainerId;
        if (q.claimId) {
          const c = (state.claims || []).find((item) => item.id === q.claimId);
          if (c) {
            c.status = 'released';
            c.releaseReason = 'Auto-released: 3-hour explanation window expired';
            c.releasedAt = new Date(nowMs).toISOString();
          }
        }
        q.status = 'open';
        q.assignedExplainerId = null;
        q.assignedExplainerName = null;
        q.claimId = null;
        q.claimedAt = null;
        changed = true;

        const nowIso = new Date(nowMs).toISOString();
        state.notifications = state.notifications || [];
        state.notifications.unshift({
          id: `notif-exp-${q.id}-${nowMs}`,
          userId: q.learnerId,
          title: 'Claim expired — question reopened',
          message: `No answer was submitted within 3 hours for "${q.title}". It is back in the Marketplace.`,
          type: 'reassignment',
          questionId: q.id,
          read: false,
          createdAt: nowIso,
        });
        if (prevExplainerId) {
          state.notifications.unshift({
            id: `notif-exp-e-${q.id}-${nowMs}`,
            userId: prevExplainerId,
            title: '3-hour claim window expired',
            message: `Your claim on "${q.title}" expired after 3 hours without a submitted explanation.`,
            type: 'reassignment',
            questionId: q.id,
            read: false,
            createdAt: nowIso,
          });
        }
      }
    }
  }
  return changed;
}

export function cleanupExpiredAnsweredInState(state, nowMs = Date.now()) {
  const expiredIds = new Set();
  for (const q of state.questions || []) {
    if (['submitted', 'revision_requested', 'completed'].includes(q.status)) {
      const refTime = q.answeredAt || q.completedAt;
      if (refTime) {
        const refMs = new Date(refTime).getTime();
        if (!Number.isNaN(refMs) && nowMs - refMs >= ANSWER_RETENTION_MS) {
          expiredIds.add(q.id);
        }
      }
    }
  }
  if (expiredIds.size === 0) return false;

  state.questions = (state.questions || []).filter((q) => !expiredIds.has(q.id));
  state.claims = (state.claims || []).filter((c) => !expiredIds.has(c.questionId));
  state.answers = (state.answers || []).filter((a) => !expiredIds.has(a.questionId));
  state.messages = (state.messages || []).filter((m) => !expiredIds.has(m.questionId));
  state.reviews = (state.reviews || []).filter((r) => !expiredIds.has(r.questionId));
  state.notifications = (state.notifications || []).filter((n) => !expiredIds.has(n.questionId));
  // Note: state.transactions is intentionally preserved as payment/earnings ledger
  return true;
}

export function loadDemoState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = cloneSeed();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw);
    const expiredClaims = expireStaleClaimsInState(parsed);
    const cleanedAnswered = cleanupExpiredAnsweredInState(parsed);
    if (expiredClaims || cleanedAnswered) {
      saveDemoState(parsed);
    }
    return parsed;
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
    if (file.size > 1.5 * 1024 * 1024 || file.type.startsWith('video/')) {
      return resolve(URL.createObjectURL(file));
    }
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => resolve(URL.createObjectURL(file));
    reader.readAsDataURL(file);
  });
}

export async function uploadAttachment(file, bucketName, folderPath) {
  if (!file) return null;
  if (isSupabaseConfigured && supabase) {
    const safeName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const objectPath = `${folderPath}/${safeName}`;
    const { error } = await supabase.storage.from(bucketName).upload(objectPath, file);
    if (error) throw new Error(error.message);
    const { data } = supabase.storage.from(bucketName).getPublicUrl(objectPath);
    return {
      name: file.name,
      type: file.type,
      sizeLabel: formatFileSize(file.size),
      url: data.publicUrl,
      storagePath: objectPath,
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

// Row mappers between Postgres snake_case and React camelCase
export function mapProfileRow(row) {
  if (!row) return null;
  return {
    uid: row.uid,
    displayName: row.display_name,
    email: row.email,
    role: row.role,
    bio: row.bio || '',
    expertise: row.expertise || [],
    emailVerified: Boolean(row.email_verified),
    isAdmin: Boolean(row.is_admin),
    status: row.status || 'active',
    totalEarnings: Number(row.total_earnings || 0),
    completedCount: Number(row.completed_count || 0),
    ratingAvg: Number(row.rating_avg || 0),
    reviewCount: Number(row.review_count || 0),
    onlineStatus: row.online_status || 'available',
    blockedUsers: row.blocked_users || [],
    createdAt: row.created_at,
  };
}

function mapQuestionRow(row) {
  return {
    id: row.id,
    learnerId: row.learner_id,
    learnerName: row.learner_name,
    title: row.title,
    description: row.description,
    subject: row.subject,
    topic: row.topic,
    difficulty: row.difficulty,
    expectedFormat: row.expected_format,
    deadline: row.deadline,
    offeredPrice: Number(row.offered_price),
    status: row.status,
    paymentStatus: row.payment_status,
    assignedExplainerId: row.assigned_explainer_id,
    assignedExplainerName: row.assigned_explainer_name,
    claimId: row.claim_id,
    reviewed: Boolean(row.reviewed),
    moderationNote: row.moderation_note || '',
    attachments: row.attachments || [],
    claimedAt: row.claimed_at,
    answeredAt: row.answered_at,
    completedAt: row.completed_at,
    createdAt: row.created_at,
  };
}

function mapAnswerRow(row) {
  return {
    id: row.id,
    questionId: row.question_id,
    learnerId: row.learner_id,
    explainerId: row.explainer_id,
    explainerName: row.explainer_name,
    method: row.method,
    title: row.title,
    summary: row.summary || '',
    steps: row.steps || [],
    richContent: row.rich_content || '',
    attachments: row.attachments || [],
    videoUrl: row.video_url || '',
    status: row.status,
    revisionNote: row.revision_note || '',
    createdAt: row.created_at,
  };
}

function mapTransactionRow(row) {
  return {
    id: row.id,
    questionId: row.question_id,
    questionTitle: row.question_title,
    learnerId: row.learner_id,
    explainerId: row.explainer_id,
    currency: row.currency,
    grossAmount: Number(row.gross_amount),
    platformCommission: Number(row.platform_commission),
    explainerEarnings: Number(row.explainer_earnings),
    mode: row.mode,
    status: row.status,
    createdAt: row.created_at,
  };
}

function mapReviewRow(row) {
  return {
    id: row.id,
    questionId: row.question_id,
    learnerId: row.learner_id,
    learnerName: row.learner_name,
    explainerId: row.explainer_id,
    rating: Number(row.rating),
    clarityRating: Number(row.clarity_rating),
    usefulnessRating: Number(row.usefulness_rating),
    comment: row.comment,
    createdAt: row.created_at,
  };
}

function mapMessageRow(row) {
  return {
    id: row.id,
    questionId: row.question_id,
    participants: row.participants || [],
    senderId: row.sender_id,
    senderName: row.sender_name,
    text: row.text,
    createdAt: row.created_at,
  };
}

function mapNotificationRow(row) {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    message: row.message,
    type: row.type,
    questionId: row.question_id,
    read: Boolean(row.read),
    createdAt: row.created_at,
  };
}

function mapReportRow(row) {
  return {
    id: row.id,
    reporterId: row.reporter_id,
    reporterName: row.reporter_name,
    targetType: row.target_type,
    targetId: row.target_id,
    reason: row.reason,
    status: row.status,
    resolutionNote: row.resolution_note || '',
    createdAt: row.created_at,
  };
}

export const marketplaceService = {
  async fetchAllLive() {
    if (!isSupabaseConfigured || !supabase) return null;
    try {
      await supabase.rpc('release_expired_claims');
    } catch {
      // Safe fallback if RPC hasn't been deployed yet
    }
    try {
      // Clean up storage objects for answered questions past 30-hour retention before DB delete
      const cutoffIso = new Date(Date.now() - ANSWER_RETENTION_MS).toISOString();
      const { data: expiredQs } = await supabase
        .from('questions')
        .select('id, attachments')
        .in('status', ['submitted', 'revision_requested', 'completed'])
        .lte('answered_at', cutoffIso);
      if (expiredQs && expiredQs.length > 0) {
        const qPaths = [];
        const qMarker = '/object/public/question-attachments/';
        for (const eq of expiredQs) {
          for (const att of eq.attachments || []) {
            if (att?.storagePath) qPaths.push(att.storagePath);
            else if (typeof att?.url === 'string' && att.url.includes(qMarker)) {
              qPaths.push(decodeURIComponent(att.url.split(qMarker)[1]));
            }
          }
        }
        if (qPaths.length > 0) {
          await supabase.storage.from('question-attachments').remove(qPaths);
        }
      }
      await supabase.rpc('cleanup_expired_answered_questions');
    } catch {
      // Safe fallback if retention RPC hasn't been deployed yet
    }
    const [
      profilesRes,
      subjectsRes,
      questionsRes,
      claimsRes,
      answersRes,
      txRes,
      reviewsRes,
      messagesRes,
      notifsRes,
      reportsRes,
    ] = await Promise.all([
      supabase.from('profiles').select('*'),
      supabase.from('subjects').select('*').order('name', { ascending: true }),
      supabase.from('questions').select('*').order('created_at', { ascending: false }),
      supabase.from('claims').select('*').order('claimed_at', { ascending: false }),
      supabase.from('answers').select('*').order('created_at', { ascending: false }),
      supabase.from('transactions').select('*').order('created_at', { ascending: false }),
      supabase.from('reviews').select('*').order('created_at', { ascending: false }),
      supabase.from('messages').select('*').order('created_at', { ascending: true }),
      supabase.from('notifications').select('*').order('created_at', { ascending: false }),
      supabase.from('reports').select('*').order('created_at', { ascending: false }),
    ]);

    if (questionsRes.error) {
      throw new Error(`Failed to load questions: ${questionsRes.error.message}`);
    }

    return {
      users: (profilesRes.data || []).map(mapProfileRow),
      subjects:
        subjectsRes.data && subjectsRes.data.length > 0
          ? subjectsRes.data
          : DEMO_SEED_STATE.subjects,
      questions: (questionsRes.data || []).map(mapQuestionRow),
      claims: claimsRes.data || [],
      answers: (answersRes.data || []).map(mapAnswerRow),
      transactions: (txRes.data || []).map(mapTransactionRow),
      reviews: (reviewsRes.data || []).map(mapReviewRow),
      messages: (messagesRes.data || []).map(mapMessageRow),
      notifications: (notifsRes.data || []).map(mapNotificationRow),
      reports: (reportsRes.data || []).map(mapReportRow),
    };
  },

  async createQuestion(payload, currentUser) {
    if (!currentUser) throw new Error('You must be signed in to post a doubt.');
    if (Number(payload.offeredPrice) < 50) {
      throw new Error('Minimum offered price is ₹50.');
    }

    if (isSupabaseConfigured && supabase) {
      const folder = `${currentUser.uid}/${Date.now()}`;
      const uploadedAttachments = [];
      for (const file of payload.files || []) {
        uploadedAttachments.push(
          await uploadAttachment(file, 'question-attachments', folder)
        );
      }
      const { data, error } = await supabase
        .from('questions')
        .insert({
          learner_id: currentUser.uid,
          learner_name: currentUser.displayName,
          title: payload.title.trim(),
          description: payload.description.trim(),
          subject: payload.subject,
          topic: payload.topic.trim(),
          difficulty: payload.difficulty,
          expected_format: payload.expectedFormat,
          deadline: payload.deadline,
          offered_price: Number(payload.offeredPrice),
          status: 'open',
          payment_status: 'simulated_escrow_held',
          attachments: uploadedAttachments,
        })
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      return mapQuestionRow(data);
    }

    const state = loadDemoState();
    const id = `q-${Date.now()}`;
    const attachments = [];
    for (const file of payload.files || []) {
      attachments.push(
        await uploadAttachment(file, 'question-attachments', `${currentUser.uid}/${id}`)
      );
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

  async deleteQuestion(questionId, currentUser) {
    if (!currentUser) throw new Error('You must be signed in to delete a question.');

    if (isSupabaseConfigured && supabase) {
      const { data: q, error: fetchErr } = await supabase
        .from('questions')
        .select('id, learner_id, status, attachments')
        .eq('id', questionId)
        .single();
      if (fetchErr || !q) throw new Error('Question not found.');

      if (q.learner_id !== currentUser.uid && !currentUser.isAdmin) {
        throw new Error('Only the question owner or an admin can delete this question.');
      }
      if (q.status === 'completed' && !currentUser.isAdmin) {
        throw new Error('Completed questions with settled records cannot be deleted.');
      }

      // Safely clean up this question's Storage objects without failing the DB delete
      try {
        const marker = '/object/public/question-attachments/';
        const paths = (q.attachments || [])
          .map((att) => {
            if (att?.storagePath) return att.storagePath;
            if (typeof att?.url === 'string' && att.url.includes(marker)) {
              return decodeURIComponent(att.url.split(marker)[1]);
            }
            return null;
          })
          .filter(Boolean);
        if (paths.length > 0) {
          await supabase.storage.from('question-attachments').remove(paths);
        }
      } catch {
        // Storage cleanup failure must never corrupt or block database deletion
      }

      const { error: delErr } = await supabase
        .from('questions')
        .delete()
        .eq('id', questionId);
      if (delErr) throw new Error(delErr.message);
      return { deletedId: questionId };
    }

    const state = loadDemoState();
    const q = state.questions.find((item) => item.id === questionId);
    if (!q) throw new Error('Question not found.');
    if (q.learnerId !== currentUser.uid && !currentUser.isAdmin) {
      throw new Error('Only the question owner or an admin can delete this question.');
    }
    if (q.status === 'completed' && !currentUser.isAdmin) {
      throw new Error('Completed questions cannot be deleted.');
    }

    state.questions = state.questions.filter((item) => item.id !== questionId);
    state.claims = state.claims.filter((c) => c.questionId !== questionId);
    state.answers = state.answers.filter((a) => a.questionId !== questionId);
    state.messages = state.messages.filter((m) => m.questionId !== questionId);
    state.notifications = state.notifications.filter((n) => n.questionId !== questionId);
    saveDemoState(state);
    return { deletedId: questionId };
  },

  async claimQuestion(questionId, explainer) {
    if (!explainer) throw new Error('Please sign in first.');
    if (!['explainer', 'both'].includes(explainer.role)) {
      throw new Error('Switch your profile role to Explainer or Both to claim questions.');
    }

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.rpc('claim_question', {
        p_question_id: questionId,
      });
      if (error) throw new Error(error.message);
      return data;
    }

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
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.rpc('release_claim', {
        p_question_id: questionId,
        p_reason: reason,
      });
      if (error) throw new Error(error.message);
      return data;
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
    if (isSupabaseConfigured && supabase) {
      await supabase
        .from('questions')
        .update({ status: 'in_progress' })
        .eq('id', questionId)
        .eq('assigned_explainer_id', explainer.uid);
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

    if (isSupabaseConfigured && supabase) {
      const { data: q, error: qErr } = await supabase
        .from('questions')
        .select('*')
        .eq('id', questionId)
        .single();
      if (qErr || !q) throw new Error('Question not found.');

      const folder = `${explainer.uid}/${questionId}`;
      const uploadedAttachments = [];
      for (const f of files || []) {
        uploadedAttachments.push(await uploadAttachment(f, 'answer-attachments', folder));
      }
      let videoUrl = payload.videoPreviewUrl || '';
      if (videoFile) {
        const videoMeta = await uploadAttachment(videoFile, 'answer-attachments', folder);
        videoUrl = videoMeta?.url || videoUrl;
      }

      await supabase.from('answers').delete().eq('question_id', questionId);
      const { data: ans, error: aErr } = await supabase
        .from('answers')
        .insert({
          question_id: questionId,
          learner_id: q.learner_id,
          explainer_id: explainer.uid,
          explainer_name: explainer.displayName,
          method,
          title,
          summary: summary || '',
          steps: (steps || []).filter(Boolean),
          rich_content: richContent || '',
          attachments: uploadedAttachments,
          video_url: videoUrl,
          status: 'submitted',
        })
        .select('*')
        .single();
      if (aErr) throw new Error(aErr.message);

      await supabase
        .from('questions')
        .update({ status: 'submitted', answered_at: new Date().toISOString() })
        .eq('id', questionId);
      await supabase.from('notifications').insert({
        user_id: q.learner_id,
        title: 'Explanation submitted',
        message: `${explainer.displayName} submitted a ${method} explanation for "${q.title}".`,
        type: 'answer',
        question_id: questionId,
      });

      return mapAnswerRow(ans);
    }

    const state = loadDemoState();
    const q = state.questions.find((item) => item.id === questionId);
    if (!q) throw new Error('Question not found.');
    if (q.assignedExplainerId !== explainer.uid) {
      throw new Error('Only the assigned explainer can submit an explanation.');
    }

    const attachments = [];
    for (const f of files || []) {
      attachments.push(
        await uploadAttachment(f, 'answer-attachments', `${explainer.uid}/${questionId}`)
      );
    }
    let videoUrl = payload.videoPreviewUrl || '';
    if (videoFile) {
      const videoMeta = await uploadAttachment(
        videoFile,
        'answer-attachments',
        `${explainer.uid}/${questionId}`
      );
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

    state.answers = state.answers.filter((a) => a.questionId !== questionId);
    state.answers.unshift(answer);
    q.status = 'submitted';
    q.answeredAt = now;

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
    if (isSupabaseConfigured && supabase) {
      await supabase
        .from('answers')
        .update({ status: 'revision_requested', revision_note: note })
        .eq('id', answerId);
      await supabase
        .from('questions')
        .update({ status: 'revision_requested' })
        .eq('id', questionId);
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
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.rpc(
        'approve_explanation_and_simulate_payment',
        { p_question_id: questionId, p_answer_id: answerId }
      );
      if (error) throw new Error(error.message);
      return data;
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
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.rpc('submit_review', {
        p_question_id: payload.questionId,
        p_explainer_id: payload.explainerId,
        p_rating: Number(payload.rating),
        p_clarity: Number(payload.clarityRating),
        p_usefulness: Number(payload.usefulnessRating),
        p_comment: payload.comment,
      });
      if (error) throw new Error(error.message);
      return data;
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
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('messages')
        .insert({
          question_id: questionId,
          participants: [sender.uid, recipientId],
          sender_id: sender.uid,
          sender_name: sender.displayName,
          text: text.trim(),
        })
        .select('*')
        .single();
      if (error) throw new Error(error.message);

      await supabase.from('notifications').insert({
        user_id: recipientId,
        title: `New message from ${sender.displayName}`,
        message: text.trim().slice(0, 90),
        type: 'message',
        question_id: questionId,
      });

      return mapMessageRow(data);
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
    if (isSupabaseConfigured && supabase) {
      await supabase.from('notifications').update({ read: true }).eq('id', notifId);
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
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('reports').insert({
        reporter_id: reporter.uid,
        reporter_name: reporter.displayName,
        target_type: targetType,
        target_id: targetId,
        reason,
        status: 'open',
      });
      if (error) throw new Error(error.message);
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
    if (isSupabaseConfigured && supabase) {
      await supabase
        .from('profiles')
        .update({ blocked_users: updated })
        .eq('uid', currentUser.uid);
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

    if (isSupabaseConfigured && supabase) {
      if (['setUserStatus', 'moderateQuestion', 'resolveReport'].includes(action)) {
        const { error } = await supabase.rpc('admin_action', {
          p_action: action,
          p_target_id: targetId,
          p_payload: payload || {},
        });
        if (error) throw new Error(error.message);
        return { ok: true };
      }

      if (action === 'addSubject') {
        const slug = payload.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        const { error } = await supabase.from('subjects').insert({
          name: payload.name,
          slug,
          icon: 'BookOpen',
          active: true,
        });
        if (error) throw new Error(error.message);
        return { ok: true };
      }

      if (action === 'toggleSubject') {
        await supabase.from('subjects').update({ active: payload.active }).eq('id', targetId);
        return { ok: true };
      }

      if (action === 'deleteSubject') {
        await supabase.from('subjects').delete().eq('id', targetId);
        return { ok: true };
      }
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
