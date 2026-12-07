import { db } from "./firebase.js";
import { collection, addDoc } from "firebase/firestore";

const rankJarak = { Sarijadi: 1, Gegerkalong: 2, Sukajadi: 3 };

const tombol = document.getElementById("tombol");
const pesan = document.getElementById("pesan");

function tampil(teks, kelas) {
  pesan.className = kelas;
  pesan.textContent = teks;
}

tombol.addEventListener("click", async () => {
  const nama = document.getElementById("nama").value.trim();
  const hewan = document.getElementById("hewan").value;
  const paket = document.getElementById("paket").value;
  const kelurahan = document.getElementById("kelurahan").value;
  const jendela = document.getElementById("jendela").value;

  if (!nama || !hewan || !paket || !kelurahan || !jendela) {
    tampil("Semua kolom wajib diisi.", "error");
    return;
  }

  tombol.disabled = true;
  try {
    await addDoc(collection(db, "orders"), {
      namaPemilik: nama,
      hewan,
      paket,
      kelurahan,
      jendela,
      rankJarak: rankJarak[kelurahan],
      status: "menunggu",
      urutan: null,
    });
    tampil("Pesanan terkirim, menunggu konfirmasi.", "sukses");
    document.getElementById("nama").value = "";
    document.getElementById("hewan").value = "";
    document.getElementById("paket").value = "";
    document.getElementById("kelurahan").value = "";
    document.getElementById("jendela").value = "";
  } catch (e) {
    console.error(e);
    tampil("Gagal mengirim pesanan. Coba lagi.", "error");
  } finally {
    tombol.disabled = false;
  }
});