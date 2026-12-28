import admin from 'firebase-admin';
import { env } from './env.js';

let firebaseApp = null;

export const isFirebaseAdminConfigured = () => {
  return Boolean(
    env.firebase.projectId && env.firebase.clientEmail && env.firebase.privateKey
  );
};

export const getFirebaseAuth = () => {
  if (!isFirebaseAdminConfigured()) {
    return null;
  }

  if (!firebaseApp) {
    firebaseApp =
      admin.apps.length > 0
        ? admin.apps[0]
        : admin.initializeApp({
            credential: admin.credential.cert({
              projectId: env.firebase.projectId,
              clientEmail: env.firebase.clientEmail,
              privateKey: env.firebase.privateKey,
            }),
          });
  }

  return admin.auth(firebaseApp);
};
