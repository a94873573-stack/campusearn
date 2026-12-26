// Vercel Serverless Function: /api/postback
// CPAGrip jab offer verify karega, tab ye automatic student ke wallet mein coins add karega

const COINS_PER_USD = 500; // $1.00 (~Rs 84) par student ko 500 Coins (Rs 50) milenge, baaki aapka margin

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function getParams(req) {
  let bodyData = {};
  if (req.body) {
    if (typeof req.body === "string") {
      bodyData = Object.fromEntries(new URLSearchParams(req.body));
    } else if (typeof req.body === "object") {
      bodyData = req.body;
    }
  }
  return { ...(req.query || {}), ...bodyData };
}

function sbHeaders(secretKey) {
  const headers = {
    apikey: secretKey,
    "Content-Type": "application/json"
  };
  if (secretKey.startsWith("eyJ")) {
    headers.Authorization = `Bearer ${secretKey}`;
  }
  return headers;
}

module.exports = async (req, res) => {
  const SUPABASE_URL = process.env.SUPABASE_URL;
  const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY;
  const POSTBACK_SECRET = process.env.POSTBACK_SECRET;

  if (!SUPABASE_URL || !SUPABASE_SECRET_KEY || !POSTBACK_SECRET) {
    return res.status(500).json({ error: "Server environment variables missing" });
  }

  const params = getParams(req);

  // 1. Security password verify karein
  if (params.password !== POSTBACK_SECRET) {
    return res.status(403).json({ error: "Invalid postback password" });
  }

  const trackingId = (params.tracking_id || "").trim();
  const offerId = String(params.offer_id || "unknown").trim();
  const payoutUsd = parseFloat(params.payout || "0");

  if (!UUID_REGEX.test(trackingId)) {
    return res.status(400).json({ error: "Invalid tracking_id (user UUID required)" });
  }

  if (isNaN(payoutUsd) || payoutUsd <= 0) {
    return res.status(400).json({ error: "Invalid payout amount" });
  }

  const coinsToAdd = Math.max(1, Math.round(payoutUsd * COINS_PER_USD));
  const trackingRef = params.lead_id || params.transaction_id || `${trackingId}_${offerId}`;
  const headers = sbHeaders(SUPABASE_SECRET_KEY);

  try {
    // 2. Check karein ki student ka wallet exist karta hai
    const walletRes = await fetch(
      `${SUPABASE_URL}/rest/v1/wallets?user_id=eq.${trackingId}&select=coins`,
      { headers }
    );
    const walletRows = await walletRes.json();

    if (!Array.isArray(walletRows) || walletRows.length === 0) {
      return res.status(404).json({ error: "Student wallet not found" });
    }

    // 3. Offer log insert karein (duplicate credit rokne ke liye)
    const logRes = await fetch(`${SUPABASE_URL}/rest/v1/offer_logs`, {
      method: "POST",
      headers: { ...headers, Prefer: "return=minimal" },
      body: JSON.stringify({
        user_id: trackingId,
        offer_id: offerId,
        tracking_ref: trackingRef,
        payout_usd: payoutUsd,
        coins_credited: coinsToAdd
      })
    });

    if (logRes.status === 409) {
      return res.status(200).json({ ok: true, message: "Duplicate postback ignored" });
    }

    if (!logRes.ok) {
      const errText = await logRes.text();
      return res.status(500).json({ error: "Log insert failed", detail: errText });
    }

    // 4. Student ke wallet mein coins add karein
    const newCoins = Number(walletRows[0].coins || 0) + coinsToAdd;
    const updateRes = await fetch(
      `${SUPABASE_URL}/rest/v1/wallets?user_id=eq.${trackingId}`,
      {
        method: "PATCH",
        headers: { ...headers, Prefer: "return=minimal" },
        body: JSON.stringify({
          coins: newCoins,
          updated_at: new Date().toISOString()
        })
      }
    );

    if (!updateRes.ok) {
      const errText = await updateRes.text();
      return res.status(500).json({ error: "Wallet update failed", detail: errText });
    }

    return res.status(200).json({
      ok: true,
      user_id: trackingId,
      coins_credited: coinsToAdd,
      new_balance: newCoins
    });
  } catch (err) {
    return res.status(500).json({ error: "Internal server error", detail: err.message });
  }
};