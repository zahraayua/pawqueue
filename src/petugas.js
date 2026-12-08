import { db } from "./firebase.js";
import { collection, onSnapshot, doc, updateDoc } from "firebase/firestore";

const el = document.getElementById("tugas");

onSnapshot(collection(db, "orders"), (snap) => {
  const daftar = snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .filter((o) => o.status === "diterima")
    .sort((a, b) => a.urutan - b.urutan);

  el.innerHTML = daftar.length ? "" : "Tidak ada tugas.";
  daftar.forEach((o) => {
    const div = document.createElement("div");
    div.className = "baris";
    const teks = document.createElement("span");
    teks.textContent = o.urutan + ". " + o.namaPemilik + " (" + o.hewan + ", " + o.kelurahan + ")";
    const b = document.createElement("button");
    b.textContent = "Selesai Dilayani";
    b.addEventListener("click", async () => {
      b.disabled = true;
      try {
        await updateDoc(doc(db, "orders", o.id), { status: "selesai" });
      } catch (e) {
        console.error(e);
        b.disabled = false;
      }
    });
    div.appendChild(teks);
    div.appendChild(b);
    el.appendChild(div);
  });
});