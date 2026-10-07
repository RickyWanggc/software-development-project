import { initializeApp, getApps, getApp } from "firebase/app";
import { getAnalytics, isSupported } from "firebase/analytics";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { getStorage } from "firebase/storage";

// Firebase config from your console
const firebaseConfig = {
  apiKey: "AIzaSyDQwH7hsyYeK1cSZT6x4FTExXysxh1HTQU",
  authDomain: "it-inventory-77f15.firebaseapp.com",
  projectId: "it-inventory-77f15",
  storageBucket: "it-inventory-77f15.firebasestorage.app",
  messagingSenderId: "365473003393",
  appId: "1:365473003393:web:4fa10dc4248129e8721a80",
  measurementId: "G-6ZMWX6RKPK"
};

// Initialize Firebase (avoid re-initialization during Next.js hot-reloads)
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// Initialize Firestore, Auth, and Storage
const db = getFirestore(app);
const auth = getAuth(app);
const storage = getStorage(app);

// Initialize Analytics (only available in browser client environments)
let analytics = null;
if (typeof window !== "undefined") {
  isSupported().then((supported) => {
    if (supported) {
      analytics = getAnalytics(app);
    }
  });
}

export { app, analytics, db, auth, storage, firebaseConfig };
export default app;

