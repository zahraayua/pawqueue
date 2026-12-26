import { auth, login, register, getRole, HALAMAN_AWAL } from "./auth.js";

const form = document.getElementById("form-login");
const judul = document.getElementById("judul");
const email = document.getElementById("email");
const password = document.getElementById("password");
const pesan = document.getElementById("pesan-error");
const btnUtama = form.querySelector('button[type="submit"]');
const btnGanti = document.getElementById("btn-daftar");

let modeDaftar = false;

function aturMode(daftar) {
  modeDaftar = daftar;
  judul.textContent = daftar ? "Daftar Akun" : "Login";
  btnUtama.textContent = daftar ? "Daftar" : "Masuk";
  btnGanti.textContent = daftar ? "Sudah punya akun? Login" : "Belum punya akun? Daftar";
  pesan.textContent = "";
}

btnGanti.hidden = false;
btnGanti.addEventListener("click", () => {
  form.reset();
  aturMode(!modeDaftar);
});
aturMode(false);

const PESAN_ERROR = {
  "auth/email-already-in-use": "Email sudah terdaftar, silakan login.",
  "auth/invalid-credential": "Email atau password salah, atau akun belum terdaftar.",
  "auth/weak-password": "Password minimal 6 karakter.",
};

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  pesan.textContent = "";
  try {
    if (modeDaftar) {
      await register(email.value.trim(), password.value);
      await auth.signOut();
      form.reset();
      aturMode(false);
      pesan.textContent = "Akun berhasil dibuat. Silakan login.";
      return;
    }
    const { user } = await login(email.value.trim(), password.value);
    const role = await getRole(user);
    window.location.href = HALAMAN_AWAL[role] || HALAMAN_AWAL.user;
  } catch (err) {
    console.error(err);
    pesan.textContent = PESAN_ERROR[err.code] || "Gagal. Coba lagi.";
  }
});