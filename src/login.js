import { login, register, getRole, HALAMAN_AWAL } from "./auth.js";

const form = document.getElementById("form-login");
const email = document.getElementById("email");
const password = document.getElementById("password");
const pesanError = document.getElementById("pesan-error");
const btnDaftar = document.getElementById("btn-daftar");

btnDaftar.hidden = false;

async function proses(aksi) {
  pesanError.textContent = "";
  if (!form.reportValidity()) return;
  try {
    const { user } = await aksi(email.value.trim(), password.value);
    const role = await getRole(user);
    window.location.href = HALAMAN_AWAL[role] || HALAMAN_AWAL.user;
  } catch (err) {
    console.error(err);
    pesanError.textContent = "Gagal. Periksa email dan password (minimal 6 karakter).";
  }
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  proses(login);
});
btnDaftar.addEventListener("click", () => proses(register));