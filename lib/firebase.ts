import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import { getAnalytics, isSupported, type Analytics } from "firebase/analytics";
import { getFirestore, type Firestore } from "firebase/firestore";
import { getAuth, type Auth } from "firebase/auth";
import { getStorage, type FirebaseStorage } from "firebase/storage";

// Firebase config from your console
export const firebaseConfig = {
  apiKey: "AIzaSyDQwH7hsyYeK1cSZT6x4FTExXysxh1HTQU",
  authDomain: "it-inventory-77f15.firebaseapp.com",
  projectId: "it-inventory-77f15",
  storageBucket: "it-inventory-77f15.firebasestorage.app",
  messagingSenderId: "365473003393",
  appId: "1:365473003393:web:4fa10dc4248129e8721a80",
  measurementId: "G-6ZMWX6RKPK"
};

// Initialize Firebase (safely handle SSR / fast refresh in Next.js)
export const app: FirebaseApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// Initialize Firestore, Auth, and Storage
export const db: Firestore = getFirestore(app);
export const auth: Auth = getAuth(app);
export const storage: FirebaseStorage = getStorage(app);

// Initialize Analytics (client-side only)
export let analytics: Analytics | null = null;
if (typeof window !== "undefined") {
  isSupported().then((supported) => {
    if (supported) {
      analytics = getAnalytics(app);
    }
  });
}

export default app;
