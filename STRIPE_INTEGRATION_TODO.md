# Stripe setup: what is left

Do all of this in Stripe **test mode** first. Do not publish the Merch page to your live site until step 5.

## Values to replace

**Files containing placeholders:**
- [src/worker.js](src/worker.js)
- [merch.js](merch.js)

| Field | Current value | What to set |
|---|---|---|
| line_items[].price | price_... | The Price ID of the tee (https://dashboard.stripe.com/prices) |
| STRIPE_PUBLISHABLE_KEY (merch.js) | pk_test_... | Your publishable key |
| STRIPE_SECRET_KEY (Cloudflare secret) | not set | Your secret key. Never put it in a file you commit |
| mode | payment | Correct for one-time merch sales |
| return_url | /cart?session_id={CHECKOUT_SESSION_ID} | Already points to the cart page |

Also check the shop details, which came from a draft in index.html or were assumed:
price shown ($28, must match the Stripe Price), sizes (S to 2XL), product name and description.

## Decide before going live

- **Shipping cost:** no `shipping_options` are set, so shipping is free.
- **Countries:** the configured list ships almost worldwide. Trim `allowed_countries` to where you will really ship. Some listed places may be restricted by sanctions or by Stripe.
- **Sales tax:** `automatic_tax` is off. Check what you need to collect.

## Configured parameters

**File:** [src/worker.js](src/worker.js)

| Parameter | Value |
|---|---|
| ui_mode | form |
| billing_address_collection | required |
| phone_number_collection.enabled | false |
| automatic_tax.enabled | false |
| submit_type | auto |
| shipping_address_collection | the configured country list |
| name_collection | individual required, business optional |
| saved_payment_method_options.payment_method_save | enabled |
| integration_identifier | custom_embedded_web_0001 |

`payment_method_collection` is left out because it applies only to subscriptions.
`customer_creation: "always"` was added because saving a card needs a Customer.

## Setup

1. Create a product and a $28 price in the Stripe Dashboard (test mode).
2. Fill in the placeholders above.
3. In the Cloudflare dashboard, open the Worker, then Settings > Variables and Secrets, and add `STRIPE_SECRET_KEY` as type Secret. Use the runtime setting, not the build variables. Cloudflare installs the `stripe` package from package.json.
   `name` in [wrangler.jsonc](wrangler.jsonc) must match your Worker's name exactly. The deploy command is `npx wrangler deploy`.
   Previews do not inherit production secrets, so give Previews their own `STRIPE_SECRET_KEY` (your test key) before testing there.
4. Deploy a preview and buy a shirt with card `4242 4242 4242 4242`, any future date, any CVC. Use `4000 0025 0000 3155` to test authentication, `4000 0000 0000 9995` to test a decline.
   If Stripe says the account lacks access to `ui_mode: "form"`, request access from Stripe.
5. Switch to live keys and a live Price ID, then publish.

This setup is for Cloudflare Workers. A Cloudflare Pages project (a `.pages.dev` address) needs a different layout.

## How it works

Buy now → `/api/create-checkout-session` creates a session → Stripe's form loads on merch.html → the customer returns to merch.html, which asks `/api/session-status` for the result.

New files: `merch.html`, `merch.js`, `src/worker.js`, `wrangler.jsonc`, `.assetsignore`, `package.json`, `.dev.vars.example`, `.gitignore`, a resized shirt photo.

## Next steps

- Orders appear under Payments in the Stripe Dashboard, with the size in the description. Turn on email receipts and payment notifications.
- For automatic fulfillment or order emails, add a `checkout.session.completed` webhook.
- Resources: https://support.stripe.com and https://docs.stripe.com/mcp

## Adding another item to the shop

1. In Stripe, create the product and a price, and copy the `price_` ID (same mode as your keys).
2. In [catalog.js](catalog.js), copy the item block. Change its id, name, description, price, photo and sizes. The Merch page and cart pick it up automatically.
3. In [src/worker.js](src/worker.js), add the same id to `PRODUCTS` with its name, `price_` ID and sizes.

The cart (cart.html) holds up to 10 of each item and size, and 15 different item and size combinations per order. Sizes and quantities show in the order's description in the Stripe Dashboard. After paying, customers return to /cart.
