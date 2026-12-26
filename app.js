// ===== SUPABASE CONFIG =====
const SUPABASE_URL = "https://dzetagpmoabnazhrpqfp.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_LONBrtNPd38-Rwvjz4X17w_Than513m";

const sbClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let user = null;
let coins = 0;
let historyData = [];
let offerwallLoadedFor = null;

function injectAuthModal() {
  if (document.getElementById("authModal")) return;

  const modalHTML = `
    <div class="modal-bg" id="authModal">
      <div class="modal">
        <h2 style="font-size: 1.2rem; margin-bottom: 6px;">Student Account</h2>
        <p style="font-size: 0.85rem; color: var(--muted); margin-bottom: 12px;">
          Apne real coins save rakhne aur UPI payout ke liye Google se login karein.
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

  document.getElementById("logoutBtn").addEventListener("click", async () => {
    await sbClient.auth.signOut();
    user = null;
    coins = 0;
    historyData = [];
    offerwallLoadedFor = null;
    closeAuthModal();
    location.reload();
  });
}

async function loginWithGoogle() {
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

async function fetchUserData() {
  if (!user) {
    coins = 0;
    historyData = [];
    updateUI();
    renderOfferwall();
    return;
  }

  const { data: walletRow } = await sbClient
    .from("wallets")
    .select("coins")
    .eq("user_id", user.id)
    .maybeSingle();

  coins = walletRow ? Number(walletRow.coins) : 0;

  if (document.getElementById("historyList")) {
    const { data: wdRows } = await sbClient
      .from("withdrawals")
      .select("upi_id, coins, inr_amount, status, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    historyData = wdRows || [];
  }

  updateUI();
  renderOfferwall();
}

function renderOfferwall() {
  const container = document.getElementById("offerwallContainer");
  if (!container) return;

  if (!user) {
    offerwallLoadedFor = null;
    container.innerHTML = `
      <div style="text-align: center; padding: 48px 16px;">
        <h2 style="font-size: 1.15rem; margin-bottom: 8px;">Login karke Tasks Unlock Karein</h2>
        <p style="font-size: 0.9rem; color: var(--muted); max-width: 400px; margin: 0 auto 18px;">
          Aapke complete kiye gaye tasks ke coins aapke account mein credit hone ke liye pehle Google se login karna zaroori hai.
        </p>
        <button class="btn btn-primary" onclick="openAuthModal()">Continue with Google</button>
      </div>
    `;
    return;
  }

  if (offerwallLoadedFor === user.id) return;
  offerwallLoadedFor = user.id;

  const scriptUrl = `https://ridefiles.net/script_include.php?id=1925168&tracking_id=${encodeURIComponent(user.id)}`;
  const safeUrl = scriptUrl.replace(/&/g, "&");

  container.innerHTML = "";

  const iframe = document.createElement("iframe");
  iframe.title = "CampusEarn Tasks";
  iframe.style.width = "100%";
  iframe.style.height = "700px";
  iframe.style.border = "none";
  iframe.style.display = "block";
  iframe.style.borderRadius = "10px";

  iframe.srcdoc = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <base target="_blank" />
  <style>
    body { margin: 0; padding: 8px; font-family: system-ui, -apple-system, sans-serif; background: #fff; }
    .fallback { text-align: center; color: #64748b; font-size: 14px; padding: 40px 16px; line-height: 1.5; }
  </style>
</head>
<body>
  <p id="err" class="fallback" style="display:none;">Tasks load nahi ho paye. AdBlocker, VPN ya Private DNS band karke page refresh karein.</p>
  <script type="text/javascript" src="${safeUrl}" onerror="document.getElementById('err').style.display='block';"><\/script>
</body>
</html>`;

  container.appendChild(iframe);
}

async function applySession(session) {
  if (session && session.user) {
    const meta = session.user.user_metadata || {};
    user = {
      id: session.user.id,
      name: meta.full_name || meta.name || session.user.email.split("@")[0],
      email: session.user.email
    };
  } else {
    user = null;
  }
  await fetchUserData();
}

async function initAuth() {
  const { data: { session } } = await sbClient.auth.getSession();
  await applySession(session);

  sbClient.auth.onAuthStateChange((_event, newSession) => {
    applySession(newSession);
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
    if (!user) {
      historyList.innerHTML = `<p style="color: var(--muted); font-size: 0.9rem;">Withdrawal history dekhne ke liye Login karein.</p>`;
    } else if (historyData.length === 0) {
      historyList.innerHTML = `<p style="color: var(--muted); font-size: 0.9rem;">Abhi tak koi withdrawal request nahi hai.</p>`;
    } else {
      historyList.innerHTML = historyData
        .map((item) => {
          const dt = new Date(item.created_at).toLocaleDateString("en-IN");
          return `
            <div class="history-item">
              <div>
                <strong>₹${Number(item.inr_amount).toFixed(0)}</strong> (${item.coins} Coins)<br/>
                <span style="color: var(--muted); font-size: 0.8rem;">${item.upi_id} • ${dt}</span>
              </div>
              <div><span class="badge">${item.status}</span></div>
            </div>
          `;
        })
        .join("");
    }
  }
}

document.addEventListener("DOMContentLoaded", () => {
  updateUI();
  initAuth();

  const withdrawForm = document.getElementById("withdrawForm");
  if (withdrawForm) {
    withdrawForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!user) {
        alert("Withdrawal se pehle Google se Login karein.");
        openAuthModal();
        return;
      }

      const upi = document.getElementById("upiInput").value.trim();
      const reqCoins = Number(document.getElementById("amountInput").value);
      const submitBtn = withdrawForm.querySelector('button[type="submit"]');

      if (reqCoins < 500) {
        alert("Minimum withdrawal 500 Coins (₹50) hai.");
        return;
      }
      if (reqCoins > coins) {
        alert("Aapke wallet mein sufficient coins nahi hain.");
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = "Submitting...";

      const { error } = await sbClient.rpc("request_withdrawal", {
        p_upi_id: upi,
        p_coins: reqCoins
      });

      submitBtn.disabled = false;
      submitBtn.textContent = "Request UPI Payout";

      if (error) {
        alert("Error: " + error.message);
        return;
      }

      document.getElementById("amountInput").value = "";
      await fetchUserData();
      alert("UPI withdrawal request submit ho gayi hai!");
    });
  }
});
