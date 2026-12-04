# Phase 3 staging checklist
Do not merge or deploy to production yet.
- Use a separate Firebase project and Razorpay test credentials.
- Set FIREBASE_SERVICE_ACCOUNT_JSON on the backend only, never in VITE variables or GitHub.
- Set ALLOWED_ORIGINS to the staging frontend origin.
- Grant the intended administrator the Firebase custom claim admin: true using a trusted Admin SDK script; sign out and back in.
- Review firestore.rules against actual collections and deploy only to staging first.
- Regenerate backend/package-lock.json using npm install in backend and commit it before using npm ci.
- Test captured payment, repeated verification, changed prices, invalid carts, tracking, admin authorization and mail failures.
- Existing fallback static products are not payable unless present in Firestore.
- Webhook reconciliation, durable email retry, rate limiting and abandoned intent cleanup remain required before production.
