import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  getDoc,
} from "firebase/firestore";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth, db } from "./firebase-config.js";

const tbody = document.querySelector("#books-tbody");
const form = document.querySelector("#book-form");
const adminContent = document.querySelector("#admin-content");
const accessMessage = document.querySelector("#access-message");
const logoutBtn = document.querySelector("#logout-btn");

function showAccessMessage(text) {
  if (!accessMessage) return;
  accessMessage.textContent = text;
  accessMessage.classList.remove("hidden");
}

async function loadBooks() {
  tbody.innerHTML = "";
  const snap = await getDocs(collection(db, "books"));
  snap.forEach((bookDoc) => {
    const data = bookDoc.data();
    const tr = document.createElement("tr");
    tr.className = "border-t border-accent/60";
    tr.innerHTML = `
      <td class="p-2"><input class="w-full bg-transparent" data-field="title" value="${data.title ?? ""}" /></td>
      <td class="p-2"><input class="w-full bg-transparent" data-field="author" value="${data.author ?? ""}" /></td>
      <td class="p-2"><input class="w-20 bg-transparent" type="number" data-field="year" value="${data.year ?? ""}" /></td>
      <td class="p-2"><input class="w-full bg-transparent" data-field="genre" value="${data.genre ?? ""}" /></td>
      <td class="p-2 text-center whitespace-nowrap">
        <button class="save-btn px-2 py-1 text-surface bg-primary rounded cursor-pointer" data-id="${bookDoc.id}">✓</button>
        <button class="delete-btn px-2 py-1 text-surface bg-danger rounded cursor-pointer" data-id="${bookDoc.id}">✕</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

tbody?.addEventListener("click", async (event) => {
  const saveBtn = event.target.closest(".save-btn");
  const deleteBtn = event.target.closest(".delete-btn");

  if (saveBtn) {
    const id = saveBtn.dataset.id;
    const row = saveBtn.closest("tr");
    const payload = {};
    row.querySelectorAll("input[data-field]").forEach((input) => {
      const field = input.dataset.field;
      payload[field] = field === "year" ? Number(input.value) : input.value;
    });
    await updateDoc(doc(db, "books", id), payload);
    return;
  }

  if (deleteBtn) {
    const id = deleteBtn.dataset.id;
    await deleteDoc(doc(db, "books", id));
    await loadBooks();
  }
});

form?.addEventListener("submit", async (event) => {
  event.preventDefault();
  await addDoc(collection(db, "books"), {
    title: form.title.value.trim(),
    author: form.author.value.trim(),
    year: Number(form.year.value),
    genre: form.genre.value.trim(),
  });
  form.reset();
  await loadBooks();
});

logoutBtn?.addEventListener("click", async () => {
  await signOut(auth);
  window.location.href = "/index.html";
});

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "/index.html";
    return;
  }
  const userDoc = await getDoc(doc(db, "users", user.uid));
  const role = userDoc.exists() ? userDoc.data().role : null;

  if (role !== "admin") {
    showAccessMessage("Нет доступа");
    return;
  }
  adminContent.classList.remove("hidden");
  await loadBooks();
});