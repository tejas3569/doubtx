/**
 * DoubtX Future AI Architecture Layer
 * ------------------------------------------------------------------
 * Prepared integration contracts for future server-side AI services.
 * IMPORTANT: None of these functions call a live AI model yet.
 * They return explicit `not_connected` status payloads so the UI
 * accurately informs users that AI capabilities are architectural
 * placeholders awaiting backend LLM integration.
 */

export const AI_CAPABILITIES = [
  {
    id: 'categorization',
    title: 'AI Question Categorization',
    description: 'Auto-tag uploaded questions into granular subtopics and difficulty tiers.',
    endpointContract: 'POST /api/ai/categorize-question',
    status: 'architecture_ready',
  },
  {
    id: 'recommendations',
    title: 'Smart Explainer Recommendations',
    description: 'Match open doubts to explainers based on verified subject expertise and response speed.',
    endpointContract: 'POST /api/ai/recommend-explainers',
    status: 'architecture_ready',
  },
  {
    id: 'subject_detection',
    title: 'Automatic Subject Detection',
    description: 'Detect subject domain from text descriptions, equations, or uploaded PDFs/images.',
    endpointContract: 'POST /api/ai/detect-subject',
    status: 'architecture_ready',
  },
  {
    id: 'quality_check',
    title: 'AI-Assisted Explanation Quality Checks',
    description: 'Pre-screen written and transcripted explanations for clarity, completeness, and step rigor.',
    endpointContract: 'POST /api/ai/quality-check',
    status: 'architecture_ready',
  },
];

export async function aiCategorizeQuestion(_payload) {
  return {
    connected: false,
    status: 'not_connected',
    capability: 'AI Question Categorization',
    message: 'AI service is not connected. Manual subject and difficulty selection remain active.',
    suggestedTags: [],
  };
}

export async function aiRecommendExplainers(_questionId) {
  return {
    connected: false,
    status: 'not_connected',
    capability: 'Smart Explainer Recommendations',
    message: 'AI matching engine is not connected. Explainers claim questions directly in the Marketplace.',
    recommendations: [],
  };
}

export async function aiDetectSubject(_textOrAttachmentMeta) {
  return {
    connected: false,
    status: 'not_connected',
    capability: 'Automatic Subject Detection',
    message: 'Automatic subject detection awaits backend OCR/LLM integration.',
    detectedSubject: null,
  };
}

export async function aiCheckExplanationQuality(_answerDraft) {
  return {
    connected: false,
    status: 'not_connected',
    capability: 'AI-Assisted Explanation Quality Checks',
    message: 'AI quality check is not connected. Learners review explanations directly.',
    checks: [],
  };
}
