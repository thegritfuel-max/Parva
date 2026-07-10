import { initializeApp, FirebaseApp } from 'firebase/app';
import { getFirestore, Firestore } from 'firebase/firestore';
import { getAuth, Auth } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

let app: FirebaseApp | null = null;
let db: Firestore | null = null;
let auth: Auth | null = null;

const getFirebase = () => {
  if (!app) {
    if (!firebaseConfig.apiKey) {
      throw new Error('Firebase API key is missing. Please check your Firebase configuration.');
    }
    app = initializeApp(firebaseConfig);
    db = getFirestore(app);
    auth = getAuth(app);
  }
  return { db: db!, auth: auth! };
};

export const getDb = () => getFirebase().db;
export const getAuthInstance = () => getFirebase().auth;
