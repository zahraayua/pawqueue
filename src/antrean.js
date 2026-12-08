import { db } from "./firebase.js";
import { collection, onSnapshot } from "firebase/firestore";

const pilih = document.getElementById("pilih");
const angka = document.getElementById("angka");
const info = document.getElementById("info");

let semua = [];

function render() {
  const id = pilih.value;
  if (!id) {
    angka.textContent = "-";
    info.textContent = "Pilih pesanan untuk melihat urutan.";
    return;
  }
  const saya = semua.find((o) => o.id === id);
  if (!saya) {
    angka.textContent = "-";
    info.textContent = "Pesanan tidak ditemukan.";
    return;
  }
  if (saya.status === "menunggu") {
    angka.textContent = "-";
    info.textContent = "Menunggu konfirmasi admin.";
  } else if (saya.status === "selesai") {
    angka.textContent = "Selesai";
    info.textContent = "Petugas sudah selesai melayani.";
  } else {
    const n = semua.filter(
      (o) => o.status === "diterima" && o.urutan <= saya.urutan
    ).length;
    angka.textContent = "Urutan ke-" + n;
    info.textContent = n - 1 + " rumah lagi sebelum giliran Anda.";
  }
}

onSnapshot(collection(db, "orders"), (snap) => {
  semua = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const terpilih = pilih.value;
  pilih.innerHTML = '<option value="">-- Pilih pesanan --</option>';
  semua.forEach((o) => {
    const opsi = document.createElement("option");
    opsi.value = o.id;
    opsi.textContent = o.namaPemilik + " (" + o.hewan + ", " + o.kelurahan + ")";
    pilih.appendChild(opsi);
  });
  pilih.value = terpilih;
  render();
});

pilih.addEventListener("change", render);