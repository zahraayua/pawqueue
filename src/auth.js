import { db } from "./firebase.js";
import { doc, getDoc } from "firebase/firestore";
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from "firebase/auth";

export const auth = getAuth(db.app);

export const HALAMAN_AWAL = {
  user: "/index.html",
  admin: "/admin.html",
  petugas: "/petugas.html",
};

export async function getRole(user) {
  const snap = await getDoc(doc(db, "users", user.uid));
  return snap.exists() ? snap.data().role : "user";
}

export function login(email, password) {
  return signInWithEmailAndPassword(auth, email, password);
}

export function register(email, password) {
  return createUserWithEmailAndPassword(auth, email, password);
}

export async function logout() {
  await signOut(auth);
  window.location.href = "/login.html";
}

// Dipasang di halaman yang hanya boleh dibuka peran tertentu
export function requireRole(role) {
  document.body.style.visibility = "hidden";
  const keLogin = () => window.location.replace(`/login.html?role=${role}`);

  onAuthStateChanged(auth, async (user) => {
    if (!user) return keLogin();
    try {
      if ((await getRole(user)) !== role) return keLogin();
      document.body.style.visibility = "visible";
    } catch (err) {
      console.error(err);
      keLogin();
    }
  });
}