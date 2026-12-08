import { db } from "./firebase.js";
import { collection, onSnapshot, doc, updateDoc } from "firebase/firestore";

const elMenunggu = document.getElementById("menunggu");
const elRute = document.getElementById("rute");
const tombolAcc = document.getElementById("accSemua");

let semua = [];

function render() {
  const menunggu = semua.filter((o) => o.status === "menunggu");
  elMenunggu.innerHTML = menunggu.length ? "" : '<div class="kosong">Belum ada pesanan.</div>';
  menunggu.forEach((o) => {
    const div = document.createElement("div");
    div.className = "baris";
    div.textContent = o.namaPemilik + " - " + o.hewan + " - " + o.paket + " - " + o.kelurahan;
    elMenunggu.appendChild(div);
  });

  const diterima = semua
    .filter((o) => o.status === "diterima")
    .sort((a, b) => a.urutan - b.urutan);
  elRute.innerHTML = diterima.length ? "" : '<div class="kosong">Belum ada rute.</div>';
  diterima.forEach((o) => {
    const div = document.createElement("div");
    div.className = "baris";
    div.textContent = o.urutan + ". " + o.kelurahan + " (" + o.namaPemilik + ")";
    elRute.appendChild(div);
  });
  if (diterima.length) {
    const k = document.createElement("div");
    k.className = "baris";
    k.textContent = "Lalu pulang ke Kantor";
    elRute.appendChild(k);
  }
}

onSnapshot(collection(db, "orders"), (snap) => {
  semua = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  render();
});

tombolAcc.addEventListener("click", async () => {
  const menunggu = semua.filter((o) => o.status === "menunggu");
  if (!menunggu.length) return;
  tombolAcc.disabled = true;
  try {
    const sudah = semua.filter((o) => o.status === "diterima");
    const gabung = [...sudah, ...menunggu].sort((a, b) => a.rankJarak - b.rankJarak);
    for (let i = 0; i < gabung.length; i++) {
      await updateDoc(doc(db, "orders", gabung[i].id), {
        status: "diterima",
        urutan: i + 1,
      });
    }
  } catch (e) {
    console.error(e);
    alert("Gagal memproses pesanan.");
  } finally {
    tombolAcc.disabled = false;
  }
});