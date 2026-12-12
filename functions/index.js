const { onCall, HttpsError } = require("firebase-functions/v2/https");
const admin = require("firebase-admin");

admin.initializeApp();
const db = admin.firestore();

const PLATFORM_COMMISSION_RATE = 0.15;

function requireAuth(request) {
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "Authentication is required.");
  }
  return request.auth;
}

function requireAdmin(request) {
  const auth = requireAuth(request);
  if (auth.token.admin !== true) {
    throw new HttpsError("permission-denied", "Administrator privileges required.");
  }
  return auth;
}

/**
 * Atomically claim an open question so no two explainers can claim the same doubt.
 */
exports.claimQuestion = onCall(async (request) => {
  const auth = requireAuth(request);
  const { questionId } = request.data || {};

  if (!questionId || typeof questionId !== "string") {
    throw new HttpsError("invalid-argument", "Valid questionId is required.");
  }

  const explainerRef = db.collection("users").doc(auth.uid);
  const questionRef = db.collection("questions").doc(questionId);
  const claimRef = db.collection("claims").doc();

  const result = await db.runTransaction(async (tx) => {
    const [explainerSnap, questionSnap] = await Promise.all([
      tx.get(explainerRef),
      tx.get(questionRef),
    ]);

    if (!explainerSnap.exists) {
      throw new HttpsError("failed-precondition", "Complete your profile before claiming.");
    }

    const explainer = explainerSnap.data();
    if (explainer.status === "suspended") {
      throw new HttpsError("permission-denied", "Your account is suspended.");
    }
    if (!["explainer", "both"].includes(explainer.role)) {
      throw new HttpsError("permission-denied", "Switch role to Explainer or Both to claim questions.");
    }

    if (!questionSnap.exists) {
      throw new HttpsError("not-found", "Question not found.");
    }

    const question = questionSnap.data();
    if (question.status !== "open") {
      throw new HttpsError("failed-precondition", "This question has already been claimed.");
    }
    if (question.learnerId === auth.uid) {
      throw new HttpsError("failed-precondition", "You cannot claim your own question.");
    }

    const now = admin.firestore.FieldValue.serverTimestamp();

    tx.set(claimRef, {
      id: claimRef.id,
      questionId,
      learnerId: question.learnerId,
      explainerId: auth.uid,
      explainerName: explainer.displayName || "Explainer",
      status: "active",
      claimedAt: now,
    });

    tx.update(questionRef, {
      status: "claimed",
      assignedExplainerId: auth.uid,
      assignedExplainerName: explainer.displayName || "Explainer",
      claimId: claimRef.id,
      claimedAt: now,
      updatedAt: now,
    });

    const notifRef = db.collection("notifications").doc();
    tx.set(notifRef, {
      id: notifRef.id,
      userId: question.learnerId,
      title: "Your doubt has been claimed",
      message: `${explainer.displayName || "An explainer"} claimed "${question.title}".`,
      type: "claim",
      questionId,
      read: false,
      createdAt: now,
    });

    return { claimId: claimRef.id, questionId };
  });

  return result;
});

/**
 * Controlled cancellation / reassignment of a claim.
 */
exports.releaseClaim = onCall(async (request) => {
  const auth = requireAuth(request);
  const { questionId, reason } = request.data || {};
  if (!questionId) {
    throw new HttpsError("invalid-argument", "questionId is required.");
  }

  const questionRef = db.collection("questions").doc(questionId);

  return db.runTransaction(async (tx) => {
    const qSnap = await tx.get(questionRef);
    if (!qSnap.exists) {
      throw new HttpsError("not-found", "Question not found.");
    }

    const q = qSnap.data();
    const isAdminUser = auth.token.admin === true;
    const isAssignedExplainer = q.assignedExplainerId === auth.uid;
    const isLearner = q.learnerId === auth.uid;

    if (!isAdminUser && !isAssignedExplainer && !isLearner) {
      throw new HttpsError("permission-denied", "Not authorized to release this claim.");
    }

    if (!["claimed", "in_progress"].includes(q.status)) {
      throw new HttpsError("failed-precondition", "Only active claimed questions can be released.");
    }

    const now = admin.firestore.FieldValue.serverTimestamp();
    if (q.claimId) {
      tx.update(db.collection("claims").doc(q.claimId), {
        status: "released",
        releasedBy: auth.uid,
        releaseReason: reason || "Released for reassignment",
        releasedAt: now,
      });
    }

    tx.update(questionRef, {
      status: "open",
      assignedExplainerId: null,
      assignedExplainerName: null,
      claimId: null,
      updatedAt: now,
    });

    const targetNotifyId = isAssignedExplainer ? q.learnerId : q.assignedExplainerId;
    if (targetNotifyId) {
      const notifRef = db.collection("notifications").doc();
      tx.set(notifRef, {
        id: notifRef.id,
        userId: targetNotifyId,
        title: "Question returned to marketplace",
        message: `"${q.title}" is open again for claiming.`,
        type: "reassignment",
        questionId,
        read: false,
        createdAt: now,
      });
    }

    return { questionId, status: "open" };
  });
});

/**
 * Approves an explanation and records a SIMULATED INR escrow payout.
 * NOTE: Replace simulation block with server-side payment gateway webhook/capture verification
 * (e.g. Razorpay/Cashfree signature check) before processing real funds.
 */
exports.approveExplanationAndSimulatePayment = onCall(async (request) => {
  const auth = requireAuth(request);
  const { questionId, answerId } = request.data || {};

  if (!questionId || !answerId) {
    throw new HttpsError("invalid-argument", "questionId and answerId are required.");
  }

  const questionRef = db.collection("questions").doc(questionId);
  const answerRef = db.collection("answers").doc(answerId);

  return db.runTransaction(async (tx) => {
    const [qSnap, aSnap] = await Promise.all([tx.get(questionRef), tx.get(answerRef)]);
    if (!qSnap.exists || !aSnap.exists) {
      throw new HttpsError("not-found", "Question or answer not found.");
    }

    const q = qSnap.data();
    const a = aSnap.data();

    if (q.learnerId !== auth.uid) {
      throw new HttpsError("permission-denied", "Only the question owner can approve.");
    }
    if (q.status === "completed") {
      throw new HttpsError("failed-precondition", "Already completed and settled.");
    }

    const grossAmount = Number(q.offeredPrice);
    const platformCommission = Math.round(grossAmount * PLATFORM_COMMISSION_RATE);
    const explainerEarnings = grossAmount - platformCommission;
    const now = admin.firestore.FieldValue.serverTimestamp();

    tx.update(answerRef, { status: "approved", updatedAt: now });
    tx.update(questionRef, {
      status: "completed",
      paymentStatus: "simulated_released",
      completedAt: now,
      updatedAt: now,
    });

    if (q.claimId) {
      tx.update(db.collection("claims").doc(q.claimId), {
        status: "completed",
        completedAt: now,
      });
    }

    const txRef = db.collection("transactions").doc();
    tx.set(txRef, {
      id: txRef.id,
      questionId,
      questionTitle: q.title,
      learnerId: q.learnerId,
      explainerId: a.explainerId,
      currency: "INR",
      grossAmount,
      platformCommission,
      explainerEarnings,
      mode: "simulation",
      status: "simulated_settled",
      createdAt: now,
    });

    const explainerRef = db.collection("users").doc(a.explainerId);
    tx.update(explainerRef, {
      totalEarnings: admin.firestore.FieldValue.increment(explainerEarnings),
      completedCount: admin.firestore.FieldValue.increment(1),
    });

    const notifRef = db.collection("notifications").doc();
    tx.set(notifRef, {
      id: notifRef.id,
      userId: a.explainerId,
      title: "Explanation approved (Simulated Payout)",
      message: `₹${explainerEarnings} simulated earnings credited for "${q.title}".`,
      type: "payment",
      questionId,
      read: false,
      createdAt: now,
    });

    return {
      transactionId: txRef.id,
      grossAmount,
      platformCommission,
      explainerEarnings,
      mode: "simulation",
    };
  });
});

/**
 * Submit a rating & review and update explainer aggregate reputation.
 */
exports.submitReview = onCall(async (request) => {
  const auth = requireAuth(request);
  const { questionId, explainerId, rating, clarityRating, usefulnessRating, comment } = request.data || {};

  if (!questionId || !explainerId || !rating || rating < 1 || rating > 5) {
    throw new HttpsError("invalid-argument", "Valid review fields are required.");
  }

  const questionRef = db.collection("questions").doc(questionId);
  const explainerRef = db.collection("users").doc(explainerId);
  const reviewRef = db.collection("reviews").doc(`${questionId}_${auth.uid}`);

  return db.runTransaction(async (tx) => {
    const [qSnap, eSnap, rSnap] = await Promise.all([
      tx.get(questionRef),
      tx.get(explainerRef),
      tx.get(reviewRef),
    ]);

    if (!qSnap.exists || qSnap.data().learnerId !== auth.uid || qSnap.data().status !== "completed") {
      throw new HttpsError("failed-precondition", "You can only review completed questions you own.");
    }
    if (rSnap.exists) {
      throw new HttpsError("already-exists", "You have already reviewed this explanation.");
    }

    const e = eSnap.data() || {};
    const prevCount = Number(e.reviewCount || 0);
    const prevAvg = Number(e.ratingAvg || 0);
    const newCount = prevCount + 1;
    const newAvg = Number((((prevAvg * prevCount) + Number(rating)) / newCount).toFixed(2));
    const now = admin.firestore.FieldValue.serverTimestamp();

    tx.set(reviewRef, {
      id: reviewRef.id,
      questionId,
      learnerId: auth.uid,
      explainerId,
      rating: Number(rating),
      clarityRating: Number(clarityRating || rating),
      usefulnessRating: Number(usefulnessRating || rating),
      comment: String(comment || "").slice(0, 1000),
      createdAt: now,
    });

    tx.update(explainerRef, {
      ratingAvg: newAvg,
      reviewCount: newCount,
    });

    tx.update(questionRef, { reviewed: true });

    return { reviewId: reviewRef.id, newAvg, newCount };
  });
});

/**
 * Admin-only actions: suspend/activate users, moderate questions, resolve reports.
 */
exports.adminAction = onCall(async (request) => {
  requireAdmin(request);
  const { action, targetId, payload } = request.data || {};
  const now = admin.firestore.FieldValue.serverTimestamp();

  if (action === "setUserStatus") {
    await db.collection("users").doc(targetId).update({
      status: payload.status === "suspended" ? "suspended" : "active",
      updatedAt: now,
    });
    return { ok: true };
  }

  if (action === "moderateQuestion") {
    await db.collection("questions").doc(targetId).update({
      status: payload.status,
      moderationNote: payload.note || "",
      updatedAt: now,
    });
    return { ok: true };
  }

  if (action === "resolveReport") {
    await db.collection("reports").doc(targetId).update({
      status: "resolved",
      resolutionNote: payload.note || "Resolved by administrator",
      resolvedAt: now,
    });
    return { ok: true };
  }

  throw new HttpsError("invalid-argument", "Unsupported admin action.");
});
