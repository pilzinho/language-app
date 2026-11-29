// Project language-app-406ec. These values are public by design: they end up in
// the page source of every visitor. What protects the data is the Firestore
// rules and the list of authorised domains, not the secrecy of this file.
//
// The SDK is loaded as ES modules from the CDN, so there is no build step:
//   import { initializeApp } from `${FIREBASE_CDN}/firebase-app.js`;

export const FIREBASE_SDK = "13.4.0";
export const FIREBASE_CDN = `https://www.gstatic.com/firebasejs/${FIREBASE_SDK}`;

export const firebaseConfig = {
  apiKey: "AIzaSyAccOKqEqQnXTGcS82u3KR_Yv15TgyNKMw",
  authDomain: "language-app-406ec.firebaseapp.com",
  projectId: "language-app-406ec",
  storageBucket: "language-app-406ec.firebasestorage.app",
  messagingSenderId: "240642096541",
  appId: "1:240642096541:web:6c8145fbfb76dd23f18374"
};
