// ============================================================
//  STORE CONFIG — the only file you edit to sell a release.
// ============================================================
//
//  One entry per release. The key on the left (like "ashes")
//  must match the data-buy="..." name on that album's page.
//
//  For each release, fill in:
//    price.test  a Price ID from your Stripe SANDBOX, only needed for
//                releases you want to test (starts with price_)
//    price.live  the Price ID from your LIVE Stripe account (starts with price_)
//    file        the zip's name in the R2 bucket, exactly as uploaded
//    usd         just a note of the price you set in Stripe. Stripe's
//                Price decides what buyers pay; changing this changes nothing.
//
//  Stripe keeps sandbox and live prices separately. The Worker picks
//  the right one by itself, based on whether the secret key you set is
//  a sandbox (test) key or a live key.
//
//  Leave a price "" and that release simply isn't for sale yet:
//  its Buy button sends people back to the album page.
//
//  After editing, redeploy the Worker:  npx wrangler deploy
// ============================================================

export const RELEASES = {
  "warfront-act1": {
    usd: "9.99",
    name: "Warfront Frequencies: Act I",
    page: "music/warfront-act1.html",
    file: "warfront-frequencies-act-1.zip",
    price: { test: "price_1Uliy0DnRS2LqkWCxLSg6x36", live: "price_1UljRBDnRS2LqkWCidzo2tDS" },
  },
  "warfront-act2": {
    usd: "9.99",
    name: "Warfront Frequencies: Act II",
    page: "music/warfront-act2.html",
    file: "warfront-frequencies-act-2.zip",
    price: { test: "", live: "price_1UljbODnRS2LqkWCV4thHlR8" },
  },
  "warfront-act3": {
    usd: "9.99",
    name: "Warfront Frequencies: Act III",
    page: "music/warfront-act3.html",
    file: "warfront-frequencies-act-3.zip",
    price: { test: "", live: "price_1UljjZDnRS2LqkWCpUosDS69" },
  },
  "destined-metal": {
    usd: "9.99",
    name: "Destined Metal",
    page: "music/destined-metal.html",
    file: "destined-metal.zip",
    price: { test: "", live: "price_1Uljn0DnRS2LqkWCMSgQe1Rr" },
  },
  "eoe": {
    usd: "14.99",
    name: "The End of Everything",
    page: "music/eoe.html",
    file: "the-end-of-everything.zip",
    price: { test: "", live: "price_1Uljo3DnRS2LqkWCCkNubE0j" },
  },
  "fafo": {
    usd: "1.99",
    name: "F.A.F.O.",
    page: "music/fafo.html",
    file: "fafo.zip",
    price: { test: "", live: "price_1UljtfDnRS2LqkWCP1saKQjh" },
  },
  "novafide": {
    usd: "1.99",
    name: "NovaFide",
    page: "music/novafide.html",
    file: "novafide.zip",
    price: { test: "", live: "price_1UljukDnRS2LqkWCQu3sQNtH" },
  },
  "ashes": {
    usd: "14.99",
    name: "Ashes of Ascension",
    page: "music/ashes.html",
    file: "ashes-of-ascension.zip",
    price: { test: "", live: "price_1UljrsDnRS2LqkWCmclJdRnT" },
  },
  "sparks": {
    usd: "2.99",
    name: "Symphony of Sparks",
    page: "music/sparks.html",
    file: "symphony-of-sparks.zip",
    price: { test: "", live: "price_1UljvsDnRS2LqkWCKSpt1ywu" },
  },

  // ---- Pills on the Parmesian (pages in pills/) ----
  "pills-darkerside": {
    usd: "9.99",
    name: "Pills on the Parmesian: The Darker Side of Life",
    page: "pills/darkerside.html",
    file: "pills-the-darker-side-of-life.zip",
    price: { test: "", live: "price_1UljybDnRS2LqkWCNh9Uf0UU" },
  },
  "pills-last-memory": {
    usd: "9.99",
    name: "Pills on the Parmesian: The Last Memory",
    page: "pills/the-last-memory.html",
    file: "pills-the-last-memory.zip",
    price: { test: "", live: "price_1Ulk0kDnRS2LqkWC9SqisicJ" },
  },
  "pills-static": {
    usd: "1.99",
    name: "Pills on the Parmesian: Static In My Veins",
    page: "pills/static-in-my-veins.html",
    file: "pills-static-in-my-veins.zip",
    price: { test: "", live: "price_1Ulk5YDnRS2LqkWC16cYwfce" },
  },
  "pills-unmerry": {
    usd: "9.99",
    name: "Pills on the Parmesian: For the Unmerry",
    page: "pills/for-the-unmerry.html",
    file: "pills-for-the-unmerry.zip",
    price: { test: "", live: "price_1Ulk6cDnRS2LqkWC2VduqLJk" },
  },
  "pills-hold-the-storm": {
    usd: "1.99",
    name: "Pills on the Parmesian: Hold the Storm",
    page: "pills/hold-the-storm.html",
    file: "pills-hold-the-storm.zip",
    price: { test: "", live: "price_1Ulk7zDnRS2LqkWCzOf8J1XZ" },
  },
  "pills-aura-book": {
    usd: "",
    name: "AURA: The Signal That Survives (Art Book)",
    page: "pills/artbook.html",
    file: "pills-aura-art-book.zip",
    price: { test: "", live: "price_1UoslxDnRS2LqkWCAG8SCp0J" },
  },
};
