# DoubtX — Ask. Explain. Earn.

DoubtX is an educational knowledge-sharing marketplace built with **React + Vite + Tailwind CSS** and **Firebase (Auth, Firestore, Storage, Cloud Functions)**.

## Key Features
- **Dual-Role Marketplace:** Learners upload doubts (text, images, PDFs) with an Indian Rupee (₹) offer; Explainers claim open doubts atomically and submit step-by-step written or recorded video explanations. Single users can operate as **Learner**, **Explainer**, or **Both**.
- **Atomic Claiming & Controlled Release:** Cloud Functions (`claimQuestion`, `releaseClaim`) use Firestore transactions so two explainers never claim the same doubt simultaneously.
- **Simulated INR Payment Mode:** Displays Learner Offer, 15% Platform Commission, and 85% Explainer Net Earnings. Real funds are never charged until a compliant gateway and server-side webhook/signature verification are configured.
- **Ratings, Messaging, Moderation & Admin Console:** 1–5 star + clarity/usefulness reviews, direct 1:1 question threads, notifications, report/block tools, and an admin panel protected by server-assigned custom claims.
- **Future AI Architecture Stubs:** Interfaces for AI categorization, smart explainer matching, subject detection, and explanation quality checks (`src/services/aiArchitecture.js`), clearly marked as not connected until wired to an LLM backend.

## Running Locally (Interactive Demo Sandbox Mode)
When `.env` is not configured with live Firebase credentials, DoubtX automatically runs in **Interactive Demo Sandbox Mode** with browser `localStorage` persistence and clearly labeled sample data:

```bash
npm install
npm run dev
```

## Connecting Live Firebase
1. Copy `.env.example` to `.env` and fill in your public `VITE_FIREBASE_*` client config values.
2. Deploy Firestore & Storage rules and Cloud Functions:
   ```bash
   firebase deploy --only firestore,storage,functions
   ```
3. **Granting Admin Privileges Securely:** Admin access cannot be selected during signup. Assign the `admin: true` custom claim server-side using the Firebase Admin SDK:
   ```js
   await admin.auth().setCustomUserClaims(targetUid, { admin: true });
   ```

## Testing & Build
```bash
npm test
npm run build
```
