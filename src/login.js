import { auth, login, register, getRole, HALAMAN_AWAL } from "./auth.js";

const param = new URLSearchParams(window.location.search).get("role");
const role = ["user", "admin", "petugas"].includes(param) ? param : "user";

const form = document.getElementById("form-login");
const email = document.getElementById("email");
const password = document.getElementById("password");
const pesanError = document.getElementById("pesan-error");
const btnDaftar = document.getElementById("btn-daftar");

document.getElementById("judul").textContent =
  { user: "Login User", admin: "Login Admin", petugas: "Login Petugas" }[role];
btnDaftar.hidden = role !== "user";

async function proses(aksi) {
  pesanError.textContent = "";
  if (!form.reportValidity()) return;
  try {
    const { user } = await aksi(email.value.trim(), password.value);
    if ((await getRole(user)) !== role) {
      await auth.signOut();
      pesanError.textContent = `Akun ini bukan akun ${role}.`;
      return;
    }
    window.location.href = HALAMAN_AWAL[role];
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