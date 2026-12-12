/* ============================================================
   STORE — Buy buttons and the thank-you page
   ============================================================

   STORE_URL is the address of the store Worker on Cloudflare.
   You get it when you run "npx wrangler deploy" in the worker
   folder. It looks like:
       https://hisor-store.YOUR-NAME.workers.dev

   Paste it between the quotes below. While it is empty, every
   Buy button stays hidden, so nothing half-finished shows on
   the site.

   Prices, Stripe Price IDs and zip names are NOT here. They are
   in worker/src/releases.js.
   ============================================================ */

var STORE_URL = "https://hisor-store.nutritiousdeath.workers.dev";


/* ---- You shouldn't need to edit below this line. ---- */

(function () {
  var base = String(STORE_URL || "").trim().replace(/\/+$/, "");
  if (!/^https:\/\/[^\s"'<>]+$/.test(base)) base = "";

  // Buy buttons: <a data-buy="ashes" hidden ...>
  var buttons = document.querySelectorAll("[data-buy]");
  for (var i = 0; i < buttons.length; i++) {
    var btn = buttons[i];
    if (!base) continue;
    btn.href = base + "/buy/" + encodeURIComponent(btn.getAttribute("data-buy"));
    btn.hidden = false;
  }

  // Thank-you page: <div id="downloadBox"> on thanks.html
  var box = document.getElementById("downloadBox");
  if (!box) return;

  var title = document.getElementById("downloadTitle");
  var message = document.getElementById("downloadMessage");
  var button = document.getElementById("downloadButton");
  var sessionId = new URLSearchParams(window.location.search).get("session_id") || "";

  function show(heading, text) {
    if (heading) title.textContent = heading;
    message.textContent = text;
  }

  if (!base) {
    show("Store not set up", "The store isn't switched on yet. If you were charged, please email contact@heavenisoverrated.com.");
    return;
  }
  if (!sessionId) {
    show("No purchase found", "This page needs the link Stripe sent you to after paying. If you bought something and lost that link, email contact@heavenisoverrated.com.");
    return;
  }

  fetch(base + "/download?session_id=" + encodeURIComponent(sessionId))
    .then(function (res) { return res.json(); })
    .then(function (data) {
      if (data.ok) {
        title.textContent = "Thank you";
        var expires = new Date(data.expiresAt);
        show(null, data.release + " is ready. The link works until " +
          expires.toLocaleString() + ". Bookmark this page: reloading it gives you a fresh link for 30 days after you bought.");
        button.href = data.url;
        button.hidden = false;
      } else if (data.reason === "unpaid") {
        show("Payment still processing", "Stripe hasn't confirmed the payment yet. Reload this page in a few minutes.");
      } else if (data.reason === "expired") {
        show("Link window closed", "Fresh download links stop 30 days after purchase. Email contact@heavenisoverrated.com and we'll send the files.");
      } else if (data.reason === "refunded") {
        show("Purchase refunded", "This purchase was refunded, so the download is no longer available.");
      } else {
        show("Purchase not found", "We couldn't find this purchase. Email contact@heavenisoverrated.com and include your Stripe receipt.");
      }
    })
    .catch(function () {
      show("Couldn't reach the store", "Please reload this page in a minute. If it keeps happening, email contact@heavenisoverrated.com.");
    });
})();
