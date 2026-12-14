import { initializeApp, cert, getApps } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getAuth } from "firebase-admin/auth";
export function firebaseServices() {
  const app = getApps()[0] || initializeApp({credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON))});
  return {db:getFirestore(app), auth:getAuth(app)};
}
export async function requireAdmin(req,res,next) {
  try {
    const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
    if (!token) return res.sendStatus(401);
    const user = await firebaseServices().auth.verifyIdToken(token,true);
    if (user.admin !== true) return res.sendStatus(403);
    next();
  } catch { res.sendStatus(401); }
}
