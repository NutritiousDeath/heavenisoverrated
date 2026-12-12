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
    price: { test: "", live: "" },
  },
  "warfront-act2": {
    usd: "9.99",
    name: "Warfront Frequencies: Act II",
    page: "music/warfront-act2.html",
    file: "warfront-frequencies-act-2.zip",
    price: { test: "", live: "" },
  },
  "warfront-act3": {
    usd: "9.99",
    name: "Warfront Frequencies: Act III",
    page: "music/warfront-act3.html",
    file: "warfront-frequencies-act-3.zip",
    price: { test: "", live: "" },
  },
  "destined-metal": {
    usd: "9.99",
    name: "Destined Metal",
    page: "music/destined-metal.html",
    file: "destined-metal.zip",
    price: { test: "", live: "" },
  },
  "eoe": {
    usd: "14.99",
    name: "The End of Everything",
    page: "music/eoe.html",
    file: "the-end-of-everything.zip",
    price: { test: "", live: "" },
  },
  "fafo": {
    usd: "",   // single: price not decided yet
    name: "F.A.F.O.",
    page: "music/fafo.html",
    file: "fafo.zip",
    price: { test: "", live: "" },
  },
  "novafide": {
    usd: "",   // single: price not decided yet
    name: "NovaFide",
    page: "music/novafide.html",
    file: "novafide.zip",
    price: { test: "", live: "" },
  },
  "ashes": {
    usd: "14.99",
    name: "Ashes of Ascension",
    page: "music/ashes.html",
    file: "ashes-of-ascension.zip",
    price: { test: "", live: "" },
  },
  "sparks": {
    usd: "",   // 2-track release: price not decided yet
    name: "Symphony of Sparks",
    page: "music/sparks.html",
    file: "symphony-of-sparks.zip",
    price: { test: "", live: "" },
  },
};
