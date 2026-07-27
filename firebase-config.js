// 1. Go to Firebase Console > Project Settings > Your apps
// 2. Copy your firebaseConfig object and paste it below, replacing the placeholder values
// 3. Save this file — do NOT rename the variable "firebaseConfig"

const firebaseConfig = {
  apiKey: "AIzaSyC6S1J4zWlV9F8bISNOG-oRzep7GjyyiFE",
  authDomain: "anonymous-doubt-asking-s-f37b3.firebaseapp.com",
  projectId: "anonymous-doubt-asking-s-f37b3",
  storageBucket: "anonymous-doubt-asking-s-f37b3.firebasestorage.app",
  messagingSenderId: "653552333446",
  appId: "1:653552333446:web:becb5a4e746bf7eea11707"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const auth = firebase.auth();
// Firebase Storage is not enabled for this project (requires the Blaze plan as of Feb 2026).
// File/photo/PDF attachments are disabled for now — see README for how to re-enable later.
