import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getFirestore,
  collection,
  addDoc,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  query,
  orderBy
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyAl9i6YgXN-flQuLSjOZw_G6IkJ4mGupEA",
  authDomain: "digi-khata-463aa.firebaseapp.com",
  projectId: "digi-khata-463aa",
  storageBucket: "digi-khata-463aa.firebasestorage.app",
  messagingSenderId: "136135243481",
  appId: "1:136135243481:web:79f34c7b5d3dd6a58ef0c8"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

export {
  db,
  collection,
  addDoc,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  query,
  orderBy
};
