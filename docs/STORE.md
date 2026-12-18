# Selling downloads on heavenisoverrated.com

This explains how the store on the site works, how to set it up once, and how
someone else (family included) can run it or take it over. No secret keys or
passwords belong in this file or anywhere in this repository. The repository is
public.

## How it works

1. A fan presses **Buy Download** on an album page.
2. The button goes to a small program on Cloudflare (the "store Worker"). It asks
   Stripe for a checkout page for that album and sends the fan there.
3. The fan pays on Stripe's own checkout page. Card details never touch this site.
4. Stripe sends the fan back to `thanks.html` on the site.
5. That page asks the store Worker to check with Stripe that the payment really
   went through. If it did, the page shows a **Download Zip** button.
6. The download link works for 24 hours. Reloading the thank-you page gives a
   fresh link, for up to 30 days after the purchase.
7. The zip files sit in a private Cloudflare R2 bucket. Nobody can reach them
   without a valid, unexpired link.
8. Stripe pays the money out to the bank account connected in Stripe. There is no
   minimum payout amount to reach.

If a purchase is refunded in Stripe, its download links stop working. A free
order made with a 100% off gift code downloads the same way (see "Give an album
away free" below).

## Where everything lives

| What | Where |
| --- | --- |
| Buy buttons | Each release page in `music/` and `pills/`, marked `data-buy="..."` |
| Store address (turns the buttons on) | `js/store.js`, the `STORE_URL` line |
| Thank-you page | `thanks.html` |
| Refund wording | `contact.html`, the "Purchases & Refunds" section |
| Prices, Stripe Price IDs, zip names | `worker/src/releases.js` |
| Worker settings (bucket name, link times, tax) | `worker/wrangler.toml` |
| Worker code (no need to edit) | `worker/src/index.js` |
| Secret keys | Only in Cloudflare, set with `npx wrangler secret put` |
| Money, refunds, receipts | Stripe dashboard |
| Zip files | Cloudflare dashboard, R2, bucket `hisor-releases` |

While `STORE_URL` in `js/store.js` is empty, every Buy button stays hidden. That
is also the quickest way to pause the store: empty it and push.

## Prices

| Release | Price | Zip name in R2 |
| --- | --- | --- |
| Warfront Frequencies: Act I | $9.99 | `warfront-frequencies-act-1.zip` |
| Warfront Frequencies: Act II | $9.99 | `warfront-frequencies-act-2.zip` |
| Warfront Frequencies: Act III | $9.99 | `warfront-frequencies-act-3.zip` |
| Destined Metal | $9.99 | `destined-metal.zip` |
| The End of Everything | $14.99 | `the-end-of-everything.zip` |
| Ashes of Ascension | $14.99 | `ashes-of-ascension.zip` |
| F.A.F.O. (single) | $1.99 | `fafo.zip` |
| NovaFide (single) | $1.99 | `novafide.zip` |
| Symphony of Sparks (2 tracks) | $2.99 | `symphony-of-sparks.zip` |
| Pills on the Parmesian: The Darker Side of Life (15 tracks) | $9.99 | `pills-the-darker-side-of-life.zip` |
| Pills on the Parmesian: The Last Memory (11 tracks) | $9.99 | `pills-the-last-memory.zip` |
| Pills on the Parmesian: Static In My Veins (single) | $1.99 | `pills-static-in-my-veins.zip` |
| Pills on the Parmesian: For the Unmerry (6-track EP) | $9.99 | `pills-for-the-unmerry.zip` |
| Pills on the Parmesian: Hold the Storm (single) | $1.99 | `pills-hold-the-storm.zip` |

The price a buyer pays is whatever the Stripe Price says. The `usd` notes in
`releases.js` are only reminders.

## One-time setup

You need [Node.js](https://nodejs.org) (the LTS version) installed. Run every
command from inside the `worker` folder of this repository, one at a time.

### 1. Make the zips

Make one zip per release with the tracks and the cover art. Name each zip
exactly as in the table above.

### 2. Create the products in Stripe

Stripe keeps a **sandbox** (for testing, no real money) separate from your live
account. Products made in one don't carry over to the other.

**For testing, make just one product in the sandbox:**

1. In the Stripe dashboard, switch to your sandbox.
2. Go to **Product catalog**, choose **Add product**, and name it
   "Warfront Frequencies: Act I (Download)".
3. Add a **one-off** price of 9.99 USD and save.
4. Copy the Price ID (it starts with `price_`) into `worker/src/releases.js`,
   in `test: ""` under `"warfront-act1"`.

**For real sales, make every release in your live account** the same way, and
paste each Price ID into `live: ""` for that release.

A release with no Price ID for the current mode isn't for sale. Its Buy button
just leads back to the album page.

### 3. Sign in to Cloudflare

```
cd worker
```

```
npx wrangler login
```

### 4. Make the private bucket and upload the zips

```
npx wrangler r2 bucket create hisor-releases
```

Then upload each zip, one command per file, for example:

```
npx wrangler r2 object put hisor-releases/ashes-of-ascension.zip --file="C:\path\to\ashes-of-ascension.zip" --remote
```

Wrangler uploads files up to 315 MB. For bigger zips (for example WAV), Cloudflare
recommends [rclone](https://developers.cloudflare.com/r2/examples/rclone/).

### 5. Deploy the Worker

```
npx wrangler deploy
```

It prints the Worker's address, like `https://hisor-store.your-name.workers.dev`.

### 6. Add the two secrets

The download secret is a long random password used to sign download links. Make
one in your password manager and save it there.

```
npx wrangler secret put DOWNLOAD_SECRET
```

Then your Stripe secret key. Start with the **sandbox** key (`sk_test_...`), from
the **API keys** page in your Stripe sandbox.

```
npx wrangler secret put STRIPE_SECRET_KEY
```

### 7. Turn on the buttons

Paste the Worker's address into `STORE_URL` in `js/store.js`, commit and push.
The Buy buttons appear once GitHub Pages updates.

## Testing in the sandbox

With the sandbox key set:

1. Press Buy Download on the Warfront Frequencies: Act I page.
2. Pay with Stripe's test card `4242 4242 4242 4242`, any future date, any CVC.
3. Check that the thank-you page shows the download and the zip downloads.
4. In your Stripe sandbox, refund that payment, reload the thank-you page, and
   check that it now says the purchase was refunded.

No real money moves in the sandbox.

## Going live

1. Make sure every release you're selling has its live Price ID in
   `releases.js`.
2. Set the live secret key (`sk_live_...`):

```
npx wrangler secret put STRIPE_SECRET_KEY
```

3. Redeploy:

```
npx wrangler deploy
```

The Worker picks test or live Price IDs by itself, based on the key.

## Sales tax

Sales tax and VAT are yours to handle. Stripe Tax is optional: it adds the
right tax at checkout for a fee. To use it, turn it on in the Stripe dashboard,
set `STRIPE_TAX = "on"` in `wrangler.toml`, and redeploy.

## Everyday jobs

**Refund someone.** Stripe dashboard, **Payments**, open the payment, **Refund**.
Their download links stop working.

**Someone lost their download link.** In Stripe, open their payment and look in its details or events for the
Checkout Session ID (starts with `cs_live_`). Send them
`https://heavenisoverrated.com/thanks.html?session_id=` followed by that ID. It
works for 30 days after they bought. After that, email them the files.

**Give an album away free (gift code).** Checkout has an "Add promotion code"
box. A 100% off code makes the order free: Stripe skips the card, and the
person gets the normal thank-you page and download.

1. Stripe dashboard (live, not the sandbox), **Product catalog**, **Coupons**, **+ New**.
2. Name it (for example "Gift"), type **Percentage discount**, **100**% off,
   duration **Once**.
3. Optional: under **Apply to specific products**, pick the album, so the code
   only works for that one.
4. Turn on **Use customer-facing promotion codes**, type a code (for example
   `GIFT-ASHES-01`), and tick **Limit the number of times this code can be
   redeemed** with **1**. Add an expiration date if you like.
5. **Create coupon**, then send the person the album page and the code.

A one-use code stops working once it's used, so a shared code can't spread.
To cancel a code before it's used, open the coupon and archive the code. Free
orders show in Stripe under **Payments**, in the no-cost orders tab. To resend a
lost link for one, find its Checkout Session ID there.

**Change a price.** In Stripe, add a new price to the product and archive the old
one. Put the new Price ID in `releases.js`, then run `npx wrangler deploy`.

**Add a new release.** Make its zip and upload it (step 4), create its Stripe
product (step 2), add an entry in `releases.js`, and run `npx wrangler deploy`.
Then copy a Buy button from another album page into the new page and change
`data-buy="..."` to the new entry's name.

**Pause the store.** Empty `STORE_URL` in `js/store.js` and push.

## Taking it over

If someone else needs to run this, they need these four logins (keep them in a
password manager with emergency access):

- **Stripe:** where the money is, refunds, and the bank account payouts go to.
- **Cloudflare:** the store Worker and the zip files.
- **GitHub (NutritiousDeath):** the website itself.
- **The domain registrar** for heavenisoverrated.com, which needs renewing.

Nothing here runs on anyone's own computer. If the Worker or the files ever
break, empty `STORE_URL` to hide the buttons, and nothing else on the site is
affected. Stripe keeps a record of every sale either way.
