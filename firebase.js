// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBbU9-Hq-GTt7zvkdvaurZJL1Mi0yi0O2g",
  authDomain: "check-8c0f2.firebaseapp.com",
  projectId: "check-8c0f2",
  storageBucket: "check-8c0f2.firebasestorage.app",
  messagingSenderId: "183148503916",
  appId: "1:183148503916:web:33582dba5c36e3ca594949",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
