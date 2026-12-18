// ============================================================
//  Heaven is Overrated — store Worker (Cloudflare)
// ============================================================
//
//  What this does, in plain words:
//
//   /buy/<release>       Someone presses Buy on an album page. This asks
//                        Stripe for a checkout page for that release and
//                        sends the buyer there.
//
//   /download?session_id=...
//                        After paying, Stripe sends the buyer to
//                        thanks.html on the site. That page calls this
//                        route. It asks Stripe "was this really paid?"
//                        (or made free with a 100% off gift code) and,
//                        if yes, hands back a download link that
//                        works for a limited time (LINK_HOURS).
//
//   /file?...            The download link itself. It is signed, so it
//                        can't be guessed or changed, and it stops
//                        working when it expires. The zip comes from the
//                        private R2 bucket; nothing in that bucket is
//                        public.
//
//  You should not need to edit this file. Releases, prices and zip
//  names live in releases.js. Settings live in wrangler.toml.
//  Secret keys are set with "npx wrangler secret put" and are never
//  written into any file.
// ============================================================

import { RELEASES } from "./releases.js";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(request, env) });
    }
    if (request.method !== "GET" && request.method !== "HEAD") {
      return text("Method not allowed", 405);
    }

    try {
      if (path === "/") return text("Heaven is Overrated store is running.");
      if (path.startsWith("/buy/")) return await handleBuy(path.slice(5), env);
      if (path === "/download") return await handleDownload(request, url, env);
      if (path === "/file") return await handleFile(url, env);
      return text("Not found", 404);
    } catch (err) {
      console.error(err && err.stack ? err.stack : String(err));
      return text("Something went wrong. Please try again in a minute.", 500);
    }
  },
};

// ---------- /buy/<release> ----------------------------------

async function handleBuy(slug, env) {
  checkSetup(env);
  const release = RELEASES[slug];
  if (!release) return text("That release isn't in the store.", 404);

  const priceId = (release.price[isTestKey(env) ? "test" : "live"] || "").trim();
  if (!priceId) {
    // Not for sale yet: send them back to the album page.
    return Response.redirect(siteUrl(env, release.page), 302);
  }

  const params = {
    mode: "payment",
    "line_items[0][price]": priceId,
    "line_items[0][quantity]": "1",
    success_url: siteUrl(env, "thanks.html") + "?session_id={CHECKOUT_SESSION_ID}",
    cancel_url: siteUrl(env, release.page),
    "metadata[release]": slug,
    "payment_intent_data[metadata][release]": slug,
    // Shows an "Add promotion code" box on Stripe's checkout page. A 100% off
    // code (a gift code) makes the order free, and Stripe skips the card.
    allow_promotion_codes: "true",
  };
  if (String(env.STRIPE_TAX || "").toLowerCase() === "on") {
    params["automatic_tax[enabled]"] = "true";
  }

  // Free orders need Stripe API version 2023-08-16 or later, so this call
  // names a version instead of relying on the account's default.
  const session = await stripe(env, "POST", "/v1/checkout/sessions", params, CHECKOUT_API_VERSION);
  return Response.redirect(session.url, 303);
}

// ---------- /download?session_id=... ------------------------

async function handleDownload(request, url, env) {
  checkSetup(env);
  const cors = corsHeaders(request, env);
  const sessionId = url.searchParams.get("session_id") || "";

  if (!/^cs_(test|live)_[A-Za-z0-9]+$/.test(sessionId)) {
    return json({ ok: false, reason: "not_found" }, 400, cors);
  }
  // A test purchase only works with a test key, a live one with a live key.
  if (sessionId.startsWith("cs_test_") !== isTestKey(env)) {
    return json({ ok: false, reason: "not_found" }, 404, cors);
  }

  let session;
  try {
    session = await stripe(
      env,
      "GET",
      "/v1/checkout/sessions/" + sessionId + "?expand[]=payment_intent.latest_charge"
    );
  } catch (err) {
    if (err.status === 404) return json({ ok: false, reason: "not_found" }, 404, cors);
    throw err;
  }

  const slug = session.metadata && session.metadata.release;
  const release = slug && RELEASES[slug];
  if (!release) return json({ ok: false, reason: "not_found" }, 404, cors);

  // "paid" is a normal purchase. "no_payment_required" is a free order from
  // a 100% off gift code; Stripe makes no payment for it, so there is nothing
  // to refund and the refund check below simply finds no charge.
  const settled = session.payment_status === "paid" || session.payment_status === "no_payment_required";
  if (session.status !== "complete" || !settled) {
    return json({ ok: false, reason: "unpaid", release: release.name }, 402, cors);
  }

  const charge = session.payment_intent && session.payment_intent.latest_charge;
  if (charge && typeof charge === "object" && charge.refunded) {
    return json({ ok: false, reason: "refunded", release: release.name }, 403, cors);
  }

  const days = Number(env.DOWNLOAD_DAYS || 30);
  if (Date.now() / 1000 > session.created + days * 86400) {
    return json({ ok: false, reason: "expired", release: release.name }, 410, cors);
  }

  const hours = Number(env.LINK_HOURS || 24);
  const exp = Math.floor(Date.now() / 1000) + Math.round(hours * 3600);
  const sig = await sign(env, sessionId + "|" + slug + "|" + exp);
  const fileUrl = new URL("/file", url.origin);
  fileUrl.searchParams.set("s", sessionId);
  fileUrl.searchParams.set("r", slug);
  fileUrl.searchParams.set("exp", String(exp));
  fileUrl.searchParams.set("sig", sig);

  return json(
    {
      ok: true,
      release: release.name,
      url: fileUrl.toString(),
      expiresAt: new Date(exp * 1000).toISOString(),
    },
    200,
    cors
  );
}

// ---------- /file?s=&r=&exp=&sig= ---------------------------

async function handleFile(url, env) {
  checkSetup(env);
  const s = url.searchParams.get("s") || "";
  const r = url.searchParams.get("r") || "";
  const exp = Number(url.searchParams.get("exp") || 0);
  const sig = url.searchParams.get("sig") || "";

  const release = RELEASES[r];
  if (!release || !s || !exp || !sig) return text("This download link isn't valid.", 404);
  if (!(await verify(env, s + "|" + r + "|" + exp, sig))) {
    return text("This download link isn't valid.", 403);
  }
  if (Date.now() / 1000 > exp) {
    return text(
      "This download link has expired. Go back to your thank-you page and reload it for a fresh link.",
      410
    );
  }

  const object = await env.RELEASES_BUCKET.get(release.file);
  if (!object) {
    console.error("Missing zip in R2: " + release.file);
    return text("This download isn't available right now. Please email us and we'll sort it out.", 404);
  }

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("Content-Type", "application/zip");
  headers.set("Content-Disposition", 'attachment; filename="' + release.file + '"');
  headers.set("Content-Length", String(object.size));
  headers.set("Cache-Control", "private, no-store");
  return new Response(object.body, { headers });
}

// ---------- helpers -----------------------------------------

function checkSetup(env) {
  if (!env.STRIPE_SECRET_KEY) throw new Error("STRIPE_SECRET_KEY secret is not set");
  if (!env.DOWNLOAD_SECRET) throw new Error("DOWNLOAD_SECRET secret is not set");
  if (!env.RELEASES_BUCKET) throw new Error("RELEASES_BUCKET R2 binding is missing");
}

function isTestKey(env) {
  return /^(sk|rk)_test_/.test(env.STRIPE_SECRET_KEY || "");
}

function siteUrl(env, page) {
  const base = String(env.SITE_URL || "https://heavenisoverrated.com").replace(/\/+$/, "");
  return base + "/" + page.replace(/^\/+/, "");
}

// Stripe API version for creating checkout pages (see handleBuy).
const CHECKOUT_API_VERSION = "2024-06-20";

async function stripe(env, method, path, params, apiVersion) {
  const init = {
    method,
    headers: { Authorization: "Bearer " + env.STRIPE_SECRET_KEY },
  };
  if (apiVersion) init.headers["Stripe-Version"] = apiVersion;
  if (params) {
    init.headers["Content-Type"] = "application/x-www-form-urlencoded";
    init.body = new URLSearchParams(params).toString();
  }
  const res = await fetch("https://api.stripe.com" + path, init);
  const data = await res.json();
  if (!res.ok) {
    const err = new Error("Stripe " + res.status + ": " + ((data.error && data.error.message) || "error"));
    err.status = res.status;
    throw err;
  }
  return data;
}

function corsHeaders(request, env) {
  const allowed = String(env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);
  const origin = request.headers.get("Origin") || "";
  const headers = { Vary: "Origin" };
  if (allowed.includes(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Methods"] = "GET, OPTIONS";
  }
  return headers;
}

const enc = new TextEncoder();

async function hmacKey(env) {
  return crypto.subtle.importKey(
    "raw",
    enc.encode(env.DOWNLOAD_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

async function sign(env, data) {
  const sig = await crypto.subtle.sign("HMAC", await hmacKey(env), enc.encode(data));
  return toBase64Url(new Uint8Array(sig));
}

async function verify(env, data, sig) {
  let bytes;
  try {
    bytes = fromBase64Url(sig);
  } catch (e) {
    return false;
  }
  return crypto.subtle.verify("HMAC", await hmacKey(env), bytes, enc.encode(data));
}

function toBase64Url(bytes) {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str) {
  const b64 = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function text(body, status = 200) {
  return new Response(body, { status, headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

function json(body, status, extra) {
  return new Response(JSON.stringify(body), {
    status,
    headers: Object.assign(
      { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
      extra || {}
    ),
  });
}
