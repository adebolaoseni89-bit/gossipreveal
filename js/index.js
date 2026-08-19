/* =========================================================
   GOSSIP REVEALS — index.js
   Single-admin blog engine. Runs entirely client-side using
   localStorage as the "database". Swap the storage functions
   for real API calls if you add a backend later.
   ========================================================= */

/* ---------- CONFIG: change these before you deploy! ---------- */
const ADMIN_CREDENTIALS = {
  username: "admin",
  password: "gossipqueen123" // ⚠️ change this before going live
};

/* ---------- TIP BOX CONFIG ----------
   This site has no server, so by default anonymous tips only save in the
   VISITOR'S OWN browser (gr_tips in localStorage) — they won't reach you
   unless you're testing on the same device.

   To actually receive tips from strangers, get a free form endpoint:
   1. Go to https://formspree.io and sign up free.
   2. Create a new form, point it at YOUR email.
   3. Copy the "endpoint" URL it gives you (looks like
      https://formspree.io/f/xxxxxxx) and paste it below.
   Once set, every tip is also emailed straight to you — the sender never
   enters a name or email, so it stays anonymous. Leave it blank to skip. */
const TIP_CONFIG = {
  formEndpoint: "" // e.g. "https://formspree.io/f/xxxxxxx"
};

/* ---------- STATE ---------- */
let posts = [];
let currentFilter = "all";
let searchTerm = "";
let isAdmin = false;
let editingPostId = null;

/* ---------- ID GENERATOR ----------
   crypto.randomUUID() only works in secure contexts (https / localhost).
   Opening this file directly (file://) throws an error and breaks the
   whole script, so we use a safe fallback that works everywhere. */
function generateId(){
  if (window.crypto && typeof window.crypto.randomUUID === "function"){
    try { return window.crypto.randomUUID(); } catch(err) { /* fall through */ }
  }
  return "id-" + Date.now() + "-" + Math.random().toString(16).slice(2);
}

/* ---------- STORAGE HELPERS ---------- */
function loadPosts(){
  const raw = localStorage.getItem("gr_posts");
  posts = raw ? JSON.parse(raw) : seedPosts();
  savePosts();
}
function savePosts(){
  localStorage.setItem("gr_posts", JSON.stringify(posts));
}
function seedPosts(){
  const now = Date.now();
  return [
    {
      id: generateId(),
      title: "Spotted: Uptown's Golden Couple Caught in a Very Public Fight",
      category: "Scandal",
      author: "Gossip Reveals",
      date: now - 1000 * 60 * 60 * 5,
      image: "",
      content: "Sources say the whispers started the moment they walked in separately... Was it just a lovers' spat, or the beginning of the end? We're watching closely, and so should you. XOXO."
    },
    {
      id: generateId(),
      title: "The Look Everyone Is Copying This Season",
      category: "Style",
      author: "Gossip Reveals",
      date: now - 1000 * 60 * 60 * 30,
      image: "",
      content: "Forget what the magazines told you. The real trendsetters are doing something no one saw coming, and it's already spreading across every rooftop party in the city."
    },
    {
      id: generateId(),
      title: "Exposed: Who Really Paid for That Rooftop Soirée?",
      category: "Exposed",
      author: "Gossip Reveals",
      date: now - 1000 * 60 * 60 * 72,
      image: "",
      content: "It definitely wasn't who they told you. Follow the receipts, follow the truth. Let's just say someone's trust fund got a workout this weekend."
    }
  ];
}

/* ---------- TIP STORAGE ---------- */
let tips = [];
function loadTips(){
  const raw = localStorage.getItem("gr_tips");
  tips = raw ? JSON.parse(raw) : [];
}
function saveTips(){
  localStorage.setItem("gr_tips", JSON.stringify(tips));
}

/* ---------- SESSION ---------- */
function loadSession(){
  isAdmin = sessionStorage.getItem("gr_admin") === "true";
  updateAdminUI();
}

/* ---------- DOM REFS ---------- */
const postsGrid = document.getElementById("postsGrid");
const emptyState = document.getElementById("emptyState");
const postCount = document.getElementById("postCount");

const loginBtn = document.getElementById("loginBtn");
const adminBtn = document.getElementById("adminBtn");
const logoutBtn = document.getElementById("logoutBtn");

const loginModal = document.getElementById("loginModal");
const loginForm = document.getElementById("loginForm");
const loginError = document.getElementById("loginError");

const postModal = document.getElementById("postModal");
const postForm = document.getElementById("postForm");
const postModalTitle = document.getElementById("postModalTitle");
const postImageInput = document.getElementById("postImage");
const postImagePreview = document.getElementById("postImagePreview");
const cancelPost = document.getElementById("cancelPost");

const readModal = document.getElementById("readModal");
const dashModal = document.getElementById("dashModal");
const dashList = document.getElementById("dashList");

const tipBtn = document.getElementById("tipBtn");
const inboxBtn = document.getElementById("inboxBtn");
const tipBadge = document.getElementById("tipBadge");
const tipModal = document.getElementById("tipModal");
const tipForm = document.getElementById("tipForm");
const tipImageInput = document.getElementById("tipImage");
const tipImagePreview = document.getElementById("tipImagePreview");
const tipError = document.getElementById("tipError");
const tipBoxModal = document.getElementById("tipBoxModal");
const tipBoxList = document.getElementById("tipBoxList");

const dimToggle = document.getElementById("dimToggle");
const searchToggle = document.getElementById("searchToggle");
const searchBar = document.getElementById("searchBar");
const searchInput = document.getElementById("searchInput");
const searchClose = document.getElementById("searchClose");
const burgerBtn = document.getElementById("burgerBtn");
const mainNav = document.getElementById("mainNav");
const toast = document.getElementById("toast");

/* ---------- INIT ---------- */
document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("year").textContent = new Date().getFullYear();
  loadTheme();
  loadPosts();
  loadTips();
  loadSession();
  renderPosts();
});

/* ---------- RENDER POSTS ---------- */
function renderPosts(){
  const filtered = posts
    .filter(p => currentFilter === "all" || p.category === currentFilter)
    .filter(p => p.title.toLowerCase().includes(searchTerm) || p.content.toLowerCase().includes(searchTerm))
    .sort((a,b) => b.date - a.date);

  postsGrid.innerHTML = "";
  emptyState.style.display = filtered.length ? "none" : "block";
  postCount.textContent = `${filtered.length} post${filtered.length !== 1 ? "s" : ""}`;

  filtered.forEach((p, i) => {
    const card = document.createElement("div");
    card.className = "post-card";
    card.style.animationDelay = `${i * 0.05}s`;

    const img = p.image
      ? `<img class="post-card-img" src="${p.image}" alt="">`
      : `<div class="post-card-img"></div>`;

    card.innerHTML = `
      ${img}
      <div class="post-card-body">
        <span class="tag">${iconFor(p.category)} ${p.category}</span>
        <h3>${escapeHtml(p.title)}</h3>
        <p class="excerpt">${escapeHtml(p.content).slice(0, 100)}${p.content.length > 100 ? "…" : ""}</p>
        <p class="post-meta"><i class="fa-solid fa-user-secret"></i> ${p.author} &nbsp;•&nbsp; <i class="fa-regular fa-clock"></i> ${timeAgo(p.date)}</p>
        ${isAdmin ? `<div class="card-admin-row">
          <button class="edit-btn" data-id="${p.id}"><i class="fa-solid fa-pen"></i> Edit</button>
          <button class="delete-btn" data-id="${p.id}"><i class="fa-solid fa-trash"></i> Delete</button>
        </div>` : ""}
      </div>
    `;

    card.addEventListener("click", (e) => {
      if (e.target.closest(".card-admin-row")) return;
      openReadModal(p);
    });

    postsGrid.appendChild(card);
  });

  if (isAdmin){
    postsGrid.querySelectorAll(".edit-btn").forEach(b => b.addEventListener("click", (e) => {
      e.stopPropagation();
      openEditPost(b.dataset.id);
    }));
    postsGrid.querySelectorAll(".delete-btn").forEach(b => b.addEventListener("click", (e) => {
      e.stopPropagation();
      deletePost(b.dataset.id);
    }));
  }
}

function iconFor(category){
  const map = {
    Scandal: '<i class="fa-solid fa-mask"></i>',
    Style: '<i class="fa-solid fa-gem"></i>',
    Parties: '<i class="fa-solid fa-martini-glass-citrus"></i>',
    Exposed: '<i class="fa-solid fa-eye"></i>'
  };
  return map[category] || "";
}

/* ---------- READ MODAL ---------- */
function openReadModal(p){
  document.getElementById("readImage").src = p.image || "";
  document.getElementById("readImage").style.display = p.image ? "block" : "none";
  document.getElementById("readTag").innerHTML = `${iconFor(p.category)} ${p.category}`;
  document.getElementById("readTitle").textContent = p.title;
  document.getElementById("readAuthor").textContent = p.author;
  document.getElementById("readDate").textContent = timeAgo(p.date);
  document.getElementById("readBody").textContent = p.content;
  openModal(readModal);
}

/* ---------- ADMIN LOGIN ---------- */
loginForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  const u = document.getElementById("loginUser").value.trim();
  const p = document.getElementById("loginPass").value;

  if (u === ADMIN_CREDENTIALS.username && p === ADMIN_CREDENTIALS.password){
    isAdmin = true;
    sessionStorage.setItem("gr_admin", "true");
    updateAdminUI();
    closeModal(loginModal);
    loginForm.reset();
    loginError.textContent = "";
    showToast("Welcome back. XOXO.", "fa-crown");
    renderPosts();
  } else {
    loginError.textContent = "Nice try. That's not it.";
  }
});

logoutBtn?.addEventListener("click", () => {
  isAdmin = false;
  sessionStorage.removeItem("gr_admin");
  updateAdminUI();
  renderPosts();
  showToast("Logged out. Your secret's safe.", "fa-user-secret");
});

function updateAdminUI(){
  loginBtn.style.display = isAdmin ? "none" : "flex";
  adminBtn.style.display = isAdmin ? "flex" : "none";
  logoutBtn.style.display = isAdmin ? "flex" : "none";
  inboxBtn.style.display = isAdmin ? "flex" : "none";
  updateTipBadge();
}

/* ---------- SEND A TIP (public, anonymous) ---------- */
tipBtn?.addEventListener("click", () => {
  tipForm.reset();
  tipImagePreview.style.display = "none";
  tipImagePreview.src = "";
  tipError.textContent = "";
  openModal(tipModal);
});

tipImageInput?.addEventListener("change", () => {
  const file = tipImageInput.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    tipImagePreview.src = e.target.result;
    tipImagePreview.style.display = "block";
  };
  reader.readAsDataURL(file);
});

tipForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const message = document.getElementById("tipMessage").value.trim();
  const image = tipImagePreview.style.display !== "none" ? tipImagePreview.src : "";
  if (!message) return;

  const tip = {
    id: generateId(),
    message,
    image,
    date: Date.now()
  };

  // Always keep a local copy so a same-device admin sees it immediately.
  tips.unshift(tip);
  saveTips();
  updateTipBadge();

  // If a real form backend is configured, also send it off-device so it
  // reaches the admin no matter whose browser this is.
  if (TIP_CONFIG.formEndpoint){
    try{
      await fetch(TIP_CONFIG.formEndpoint, {
        method: "POST",
        headers: { "Accept": "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({ message, hasImage: !!image, sentAt: new Date().toISOString() })
      });
    } catch(err){
      // Fails silently for the sender — they still get the "sent" confirmation
      // since the local copy saved fine; admin can wire up monitoring separately.
    }
  }

  closeModal(tipModal);
  showToast("Tip sent anonymously. Thank you.", "fa-user-secret");
});

/* ---------- TIP BOX (admin only) ---------- */
inboxBtn?.addEventListener("click", () => {
  renderTipBox();
  openModal(tipBoxModal);
});

function updateTipBadge(){
  if (!isAdmin || tips.length === 0){
    tipBadge.style.display = "none";
    return;
  }
  tipBadge.textContent = tips.length > 9 ? "9+" : tips.length;
  tipBadge.style.display = "flex";
}

function renderTipBox(){
  tipBoxList.innerHTML = "";
  if (!tips.length){
    tipBoxList.innerHTML = `<div class="empty-state" style="padding:30px 0"><i class="fa-solid fa-inbox"></i><p>No tips yet. The streets are quiet.</p></div>`;
    return;
  }
  tips.slice().sort((a,b) => b.date - a.date).forEach(t => {
    const row = document.createElement("div");
    row.className = "dash-item tip-item";
    row.innerHTML = `
      ${t.image ? `<img src="${t.image}" alt="">` : `<div style="width:56px;height:56px;border-radius:8px;background:var(--card-hover);display:flex;align-items:center;justify-content:center;color:var(--gold)"><i class="fa-solid fa-user-secret"></i></div>`}
      <div class="dash-item-info">
        <h4>Anonymous Tip</h4>
        <span>${timeAgo(t.date)}</span>
        <p class="tip-text">${escapeHtml(t.message)}</p>
      </div>
      <div class="dash-item-actions">
        <button class="tip-use wide" data-id="${t.id}"><i class="fa-solid fa-feather-pointed"></i> Post</button>
        <button class="tip-discard danger" data-id="${t.id}"><i class="fa-solid fa-trash"></i></button>
      </div>
    `;
    tipBoxList.appendChild(row);
  });

  tipBoxList.querySelectorAll(".tip-use").forEach(b => b.addEventListener("click", () => useTip(b.dataset.id)));
  tipBoxList.querySelectorAll(".tip-discard").forEach(b => b.addEventListener("click", () => discardTip(b.dataset.id)));
}

function useTip(id){
  const t = tips.find(x => x.id === id);
  if (!t) return;
  closeModal(tipBoxModal);
  openNewPost();
  document.getElementById("postContent").value = t.message;
  if (t.image){
    tipImagePreviewToPost(t.image);
  }
}

function tipImagePreviewToPost(imageDataUrl){
  postImagePreview.src = imageDataUrl;
  postImagePreview.style.display = "block";
}

function discardTip(id){
  tips = tips.filter(t => t.id !== id);
  saveTips();
  updateTipBadge();
  renderTipBox();
}

/* ---------- NEW / EDIT POST ---------- */
adminBtn?.addEventListener("click", () => openNewPost());

function openNewPost(){
  editingPostId = null;
  postModalTitle.innerHTML = `<i class="fa-solid fa-feather-pointed"></i> New Reveal`;
  postForm.reset();
  postImagePreview.style.display = "none";
  postImagePreview.src = "";
  openModal(postModal);
}

function openEditPost(id){
  const p = posts.find(x => x.id === id);
  if (!p) return;
  editingPostId = id;
  postModalTitle.innerHTML = `<i class="fa-solid fa-pen"></i> Edit Reveal`;
  document.getElementById("postTitle").value = p.title;
  document.getElementById("postCategory").value = p.category;
  document.getElementById("postContent").value = p.content;
  if (p.image){
    postImagePreview.src = p.image;
    postImagePreview.style.display = "block";
  } else {
    postImagePreview.style.display = "none";
  }
  openModal(postModal);
}

postImageInput?.addEventListener("change", () => {
  const file = postImageInput.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    postImagePreview.src = e.target.result;
    postImagePreview.style.display = "block";
  };
  reader.readAsDataURL(file);
});

postForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!isAdmin) return;

  const title = document.getElementById("postTitle").value.trim();
  const category = document.getElementById("postCategory").value;
  const content = document.getElementById("postContent").value.trim();
  const image = postImagePreview.style.display !== "none" ? postImagePreview.src : "";

  if (editingPostId){
    const p = posts.find(x => x.id === editingPostId);
    Object.assign(p, { title, category, content, image });
    showToast("Reveal updated.", "fa-pen");
  } else {
    posts.unshift({
      id: generateId(),
      title, category, content, image,
      author: "Gossip Reveals",
      date: Date.now()
    });
    showToast("Published. The city is talking.", "fa-paper-plane");
  }

  savePosts();
  closeModal(postModal);
  renderPosts();
});

cancelPost?.addEventListener("click", () => closeModal(postModal));

function deletePost(id){
  if (!confirm("Delete this reveal forever?")) return;
  posts = posts.filter(p => p.id !== id);
  savePosts();
  renderPosts();
  renderDash();
  showToast("Deleted. Like it never happened.", "fa-trash");
}

/* ---------- DASHBOARD (admin quick manage, opened via crown icon in login state) ---------- */
function renderDash(){
  dashList.innerHTML = "";
  posts.slice().sort((a,b) => b.date - a.date).forEach(p => {
    const row = document.createElement("div");
    row.className = "dash-item";
    row.innerHTML = `
      ${p.image ? `<img src="${p.image}" alt="">` : `<div style="width:56px;height:56px;border-radius:8px;background:var(--card-hover)"></div>`}
      <div class="dash-item-info">
        <h4>${escapeHtml(p.title)}</h4>
        <span>${p.category} • ${timeAgo(p.date)}</span>
      </div>
      <div class="dash-item-actions">
        <button class="dash-edit" data-id="${p.id}"><i class="fa-solid fa-pen"></i></button>
        <button class="dash-delete danger" data-id="${p.id}"><i class="fa-solid fa-trash"></i></button>
      </div>
    `;
    dashList.appendChild(row);
  });
  dashList.querySelectorAll(".dash-edit").forEach(b => b.addEventListener("click", () => {
    closeModal(dashModal);
    openEditPost(b.dataset.id);
  }));
  dashList.querySelectorAll(".dash-delete").forEach(b => b.addEventListener("click", () => deletePost(b.dataset.id)));
}

/* ---------- FILTERS ---------- */
function bindFilterButtons(selector){
  document.querySelectorAll(selector).forEach(btn => {
    btn.addEventListener("click", () => {
      currentFilter = btn.dataset.filter;
      document.querySelectorAll(".chip").forEach(c => c.classList.toggle("active", c.dataset.filter === currentFilter));
      document.querySelectorAll(".nav-link").forEach(n => n.classList.toggle("active", n.dataset.filter === currentFilter));
      renderPosts();
      mainNav.classList.remove("open");
    });
  });
}

/* ---------- SEARCH ---------- */
searchToggle?.addEventListener("click", () => {
  searchBar.classList.toggle("open");
  if (searchBar.classList.contains("open")) searchInput.focus();
});
searchClose?.addEventListener("click", () => {
  searchBar.classList.remove("open");
  searchInput.value = "";
  searchTerm = "";
  renderPosts();
});
searchInput?.addEventListener("input", () => {
  searchTerm = searchInput.value.trim().toLowerCase();
  renderPosts();
});

/* ---------- DIM MODE (dark/light theme toggle) ---------- */
function loadTheme(){
  const saved = localStorage.getItem("gr_theme") || "dark";
  applyTheme(saved);
}
function applyTheme(theme){
  if (theme === "light"){
    document.body.setAttribute("data-theme", "light");
    dimToggle.innerHTML = `<i class="fa-solid fa-sun"></i>`;
  } else {
    document.body.removeAttribute("data-theme");
    dimToggle.innerHTML = `<i class="fa-solid fa-moon"></i>`;
  }
  localStorage.setItem("gr_theme", theme);
}
dimToggle?.addEventListener("click", () => {
  const current = document.body.getAttribute("data-theme") === "light" ? "light" : "dark";
  applyTheme(current === "light" ? "dark" : "light");
});

/* ---------- MOBILE NAV ---------- */
burgerBtn?.addEventListener("click", () => mainNav.classList.toggle("open"));

/* ---------- MODAL HELPERS ---------- */
function openModal(modal){ modal.classList.add("open"); }
function closeModal(modal){ modal.classList.remove("open"); }

document.querySelectorAll("[data-close]").forEach(btn => {
  btn.addEventListener("click", () => closeModal(document.getElementById(btn.dataset.close)));
});
document.querySelectorAll(".modal-overlay").forEach(overlay => {
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) closeModal(overlay);
  });
});

loginBtn?.addEventListener("click", () => openModal(loginModal));

/* long-press / double-click the crown-worthy admin icon to open the manage dashboard */
adminBtn?.addEventListener("dblclick", (e) => {
  e.stopPropagation();
  renderDash();
  openModal(dashModal);
});

/* ---------- TOAST ---------- */
let toastTimer;
function showToast(msg, icon = "fa-circle-check"){
  clearTimeout(toastTimer);
  toast.innerHTML = `<i class="fa-solid ${icon}"></i> ${msg}`;
  toast.classList.add("show");
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2800);
}

/* ---------- UTILITIES ---------- */
function escapeHtml(str){
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}
function timeAgo(timestamp){
  const diff = Date.now() - timestamp;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(timestamp).toLocaleDateString();
}

/* bind filter buttons once DOM is ready */
document.addEventListener("DOMContentLoaded", () => {
  bindFilterButtons(".chip");
  bindFilterButtons(".nav-link");
});