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

If a purchase is refunded in Stripe, its download links stop working.

## Where everything lives

| What | Where |
| --- | --- |
| Buy buttons | Each page in `music/`, marked `data-buy="..."` |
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
| F.A.F.O. (single) | not decided | `fafo.zip` |
| NovaFide (single) | not decided | `novafide.zip` |
| Symphony of Sparks (2 tracks) | not decided | `symphony-of-sparks.zip` |

The price a buyer pays is whatever the Stripe Price says. The `usd` notes in
`releases.js` are only reminders.

## One-time setup

You need [Node.js](https://nodejs.org) (the LTS version) installed. Run every
command from inside the `worker` folder of this repository, one at a time.

### 1. Make the zips

Make one zip per release with the tracks and the cover art. Name each zip
exactly as in the table above.

### 2. Create the products in Stripe

Do this twice: once with Stripe's **Test mode** switch on, and once with it off
(live). Stripe keeps test and live products separate.

1. In the Stripe dashboard, go to **Product catalog** and choose **Add product**.
2. Name it after the release, for example "Ashes of Ascension (Download)".
3. Add a **one-off** price in USD (for example 14.99).
4. Save, then copy the Price ID. It starts with `price_`.
5. Paste it into `worker/src/releases.js`: test Price IDs go in `test: ""`,
   live ones in `live: ""`.

A release with an empty Price ID isn't for sale. Its Buy button just leads back
to the album page.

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

Then your Stripe secret key. Start with the **test** key (`sk_test_...`), from
Stripe's **Developers > API keys** page with Test mode on.

```
npx wrangler secret put STRIPE_SECRET_KEY
```

### 7. Turn on the buttons

Paste the Worker's address into `STORE_URL` in `js/store.js`, commit and push.
The Buy buttons appear once GitHub Pages updates.

## Testing in test mode

With the test key set:

1. Press Buy Download on an album page.
2. Pay with Stripe's test card `4242 4242 4242 4242`, any future date, any CVC.
3. Check that the thank-you page shows the download and the zip downloads.
4. In Stripe (Test mode), refund that payment, reload the thank-you page, and
   check that it now says the purchase was refunded.

No real money moves in test mode.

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
