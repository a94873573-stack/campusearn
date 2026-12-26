// ===== SUPABASE CONFIG =====
// Supabase Project Settings -> API se apna URL aur anon key yahan paste karein
// ===== SUPABASE CONFIG =====
const SUPABASE_URL = "https://dzetagpmoabnazhrpqfp.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_LONBrtNPd38-Rwvjz4X17w_Than513m";
const isSupabaseReady =
  typeof window.supabase !== "undefined" &&
  SUPABASE_URL.startsWith("https://") &&
  !SUPABASE_URL.includes("YOUR_SUPABASE");

const sbClient = isSupabaseReady
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

let user = JSON.parse(localStorage.getItem("ce_user")) || null;
let coins = Number(localStorage.getItem("ce_coins")) || 0;
let historyData = JSON.parse(localStorage.getItem("ce_history")) || [];

function injectAuthModal() {
  if (document.getElementById("authModal")) return;

  const modalHTML = `
    <div class="modal-bg" id="authModal">
      <div class="modal">
        <h2 style="font-size: 1.2rem; margin-bottom: 6px;">Student Account</h2>
        <p style="font-size: 0.85rem; color: var(--muted); margin-bottom: 12px;">
          Apne coins save rakhne aur UPI payout ke liye login karein.
        </p>

        <div id="loggedInBox" class="user-pill" style="display: none;">
          <div>
            <strong id="modalUserName"></strong><br />
            <span id="modalUserEmail" style="color: var(--muted); font-size: 0.8rem;"></span>
          </div>
        </div>

        <div id="authOptions">
          <button type="button" class="btn-google" id="googleLoginBtn">
            <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
              <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
            </svg>
            Continue with Google
          </button>

          <div class="divider"><span>ya email se continue karein</span></div>

          <form id="loginForm">
            <label for="userName">Full Name</label>
            <input type="text" id="userName" placeholder="e.g. Abhishek" required />
            <label for="userEmail">Email Address</label>
            <input type="email" id="userEmail" placeholder="you@gmail.com" required />
            <button type="submit" class="btn btn-primary btn-full" style="margin-top: 16px;">Continue</button>
          </form>
        </div>

        <button id="logoutBtn" class="btn btn-outline btn-full" style="margin-top: 10px; color: #dc2626; display: none;">Logout</button>
        <button type="button" onclick="closeAuthModal()" style="width:100%; margin-top:8px; padding:8px; background:none; border:none; color:var(--muted); cursor:pointer;">Cancel</button>
      </div>
    </div>
  `;

  document.body.insertAdjacentHTML("beforeend", modalHTML);

  const modalBg = document.getElementById("authModal");
  modalBg.addEventListener("click", (e) => {
    if (e.target === modalBg) closeAuthModal();
  });

  document.getElementById("googleLoginBtn").addEventListener("click", loginWithGoogle);

  document.getElementById("loginForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("userName").value.trim();
    const email = document.getElementById("userEmail").value.trim();
    user = { id: "local_" + Date.now(), name, email };
    localStorage.setItem("ce_user", JSON.stringify(user));
    closeAuthModal();
    updateUI();
  });

  document.getElementById("logoutBtn").addEventListener("click", async () => {
    if (sbClient) {
      await sbClient.auth.signOut();
    }
    localStorage.removeItem("ce_user");
    user = null;
    closeAuthModal();
    location.reload();
  });
}

async function loginWithGoogle() {
  if (!sbClient) {
    alert("Google Login chalu karne ke liye pehle app.js mein apna Supabase Project URL aur Anon Key paste karein.");
    return;
  }

  const { error } = await sbClient.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: window.location.origin + window.location.pathname
    }
  });

  if (error) {
    alert("Google Login mein error aaya: " + error.message);
  }
}

function saveSupabaseUser(session) {
  if (session && session.user) {
    const meta = session.user.user_metadata || {};
    user = {
      id: session.user.id,
      name: meta.full_name || meta.name || session.user.email.split("@")[0],
      email: session.user.email
    };
    localStorage.setItem("ce_user", JSON.stringify(user));
    updateUI();
  }
}

async function initAuth() {
  if (!sbClient) return;

  const { data: { session } } = await sbClient.auth.getSession();
  if (session) saveSupabaseUser(session);

  sbClient.auth.onAuthStateChange((_event, session) => {
    if (session) saveSupabaseUser(session);
  });
}

function openAuthModal() {
  injectAuthModal();
  const loggedInBox = document.getElementById("loggedInBox");
  const authOptions = document.getElementById("authOptions");
  const logoutBtn = document.getElementById("logoutBtn");

  if (user) {
    document.getElementById("modalUserName").textContent = user.name || "Student";
    document.getElementById("modalUserEmail").textContent = user.email || "";
    loggedInBox.style.display = "flex";
    authOptions.style.display = "none";
    logoutBtn.style.display = "block";
  } else {
    loggedInBox.style.display = "none";
    authOptions.style.display = "block";
    logoutBtn.style.display = "none";
  }

  document.getElementById("authModal").classList.add("open");
}

function closeAuthModal() {
  const modal = document.getElementById("authModal");
  if (modal) modal.classList.remove("open");
}

function updateUI() {
  const headerCoins = document.getElementById("headerCoins");
  if (headerCoins) headerCoins.textContent = coins;

  const authBtn = document.getElementById("authBtn");
  if (authBtn) authBtn.textContent = user ? user.name.split(" ")[0] : "Login";

  const walletCoins = document.getElementById("walletCoins");
  const walletInr = document.getElementById("walletInr");
  const historyList = document.getElementById("historyList");

  if (walletCoins) walletCoins.textContent = coins;
  if (walletInr) walletInr.textContent = (coins / 10).toFixed(2);

  if (historyList) {
    if (historyData.length === 0) {
      historyList.innerHTML = `<p style="color: var(--muted); font-size: 0.9rem;">Abhi tak koi withdrawal request nahi hai.</p>`;
    } else {
      historyList.innerHTML = historyData
        .map(
          (item) => `
          <div class="history-item">
            <div>
              <strong>₹${(item.coins / 10).toFixed(0)}</strong> (${item.coins} Coins)<br/>
              <span style="color: var(--muted); font-size: 0.8rem;">${item.upi} • ${item.date}</span>
            </div>
            <div><span class="badge">${item.status}</span></div>
          </div>
        `
        )
        .join("");
    }
  }
}

document.addEventListener("DOMContentLoaded", () => {
  updateUI();
  initAuth();

  const withdrawForm = document.getElementById("withdrawForm");
  if (withdrawForm) {
    withdrawForm.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!user) {
        alert("Withdrawal se pehle Login karein.");
        openAuthModal();
        return;
      }

      const upi = document.getElementById("upiInput").value.trim();
      const reqCoins = Number(document.getElementById("amountInput").value);

      if (reqCoins < 500) {
        alert("Minimum withdrawal 500 Coins (₹50) hai.");
        return;
      }
      if (reqCoins > coins) {
        alert("Aapke wallet mein sufficient coins nahi hain.");
        return;
      }

      coins -= reqCoins;
      historyData.unshift({
        upi,
        coins: reqCoins,
        status: "Pending",
        date: new Date().toLocaleDateString("en-IN")
      });

      localStorage.setItem("ce_coins", coins);
      localStorage.setItem("ce_history", JSON.stringify(historyData));
      document.getElementById("amountInput").value = "";
      updateUI();
      alert("UPI withdrawal request submit ho gayi hai!");
    });
  }
});