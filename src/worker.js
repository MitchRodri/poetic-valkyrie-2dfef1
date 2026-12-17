import Stripe from "stripe";

// Workers have no Node networking, so Stripe has to use fetch.
function stripeClient(env) {
  return new Stripe(env.STRIPE_SECRET_KEY, {
    apiVersion: "2026-03-25.dahlia",
    httpClient: Stripe.createFetchHttpClient(),
  });
}

// The server decides what each item costs. Never accept a price from the browser.
const PRODUCTS = {
  "galatians-tee": {
    name: "Redeemed Galatians 3:13 Tee",
    price: "price_1TyipU3J8pA7QM6L23cT75GO",
    sizes: ["S", "M", "L", "XL", "2XL"],
  },
};

// Shipping rate made in the Stripe Dashboard (Product catalog > Shipping rates). Must be a LIVE mode rate.
const SHIPPING_RATE = "shr_1UnVhP3J8pA7QM6LXOIFgufC";

const MAX_QTY = 10; // per item and size
const MAX_LINES = 15; // different item and size combinations per order

// Checks a cart sent by the browser and returns clean lines, or null if anything is wrong.
function cleanCart(cart) {
  if (!Array.isArray(cart) || cart.length === 0 || cart.length > MAX_LINES) return null;
  const merged = new Map();
  for (const line of cart) {
    const product = Object.hasOwn(PRODUCTS, line?.item) ? PRODUCTS[line.item] : null;
    if (!product || !product.sizes.includes(line.size)) return null;
    if (!Number.isInteger(line.qty) || line.qty < 1 || line.qty > MAX_QTY) return null;
    const key = `${line.item}|${line.size}`;
    const qty = (merged.get(key)?.qty || 0) + line.qty;
    if (qty > MAX_QTY) return null;
    merged.set(key, { item: line.item, size: line.size, qty });
  }
  return [...merged.values()];
}

async function createCheckoutSession(req, env) {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });

  const body = await req.json().catch(() => null);
  const cart = cleanCart(body?.cart);
  if (!cart) return Response.json({ error: "Your cart is empty or has an unknown item." }, { status: 400 });

  // Stripe wants one line per Price, so add up quantities across sizes.
  const totals = new Map();
  for (const line of cart) totals.set(line.item, (totals.get(line.item) || 0) + line.qty);
  const lineItems = [...totals].map(([item, quantity]) => ({ price: PRODUCTS[item].price, quantity }));

  // Readable summary so the sizes show up on the order in the Stripe Dashboard.
  const summary = cart.map((l) => `${PRODUCTS[l.item].name} (${l.size}) x${l.qty}`).join("; ");
  const domain = env.DOMAIN || new URL(req.url).origin;
  const details = { cart: summary.slice(0, 500) };

  try {
    const stripe = stripeClient(env);
    const session = await stripe.checkout.sessions.create({
      ui_mode: "form",
      mode: "payment",
      billing_address_collection: "required",
      phone_number_collection: { enabled: false },
      automatic_tax: { enabled: false },
      submit_type: "auto",
      shipping_address_collection: {
        allowed_countries: (
          "CA MX US AG AI AW BB BL BM BQ BS BZ CR CW DM DO GD GL GP GT HN HT JM KN KY LC MF MQ MS NI PA PM PR SV SX TC TT VC VG " +
          "AR BO BR BV CL CO EC FK GF GS GY PE PY SR UY VE " +
          "AD AL AT AX BA BE BG BY CH CZ DE DK EE ES FI FO FR GB GG GI GR HR HU IE IM IS IT JE LI LT LU LV MC MD ME MK MT NL NO PL PT RO RS RU SE SI SJ SK SM UA VA " +
          "AE AF AM AZ BD BH BN BT CN CY GE HK ID IL IN IQ JO JP KG KH KR KW KZ LA LB LK MM MN MO MV MY NP OM PH PK QA SA SG TH TJ TL TM TR TW UZ VN YE " +
          "AO BF BI BJ BW CD CF CG CI CM CV DJ DZ EG ER ET GA GH GM GN GQ GW IO KE KM LR LS LY MA MG ML MR MU MW MZ NA NE NG RE RW SC SH SL SN SO SS ST SZ TD TF TG TN TZ UG YT ZA ZM ZW " +
          "AU CK FJ GU KI NC NR NU NZ PF PG PN SB TK TO TV VU WF WS"
        ).split(" "),
      },
      shipping_options: [{ shipping_rate: SHIPPING_RATE }],
      name_collection: {
        individual: { enabled: true },
        business: { enabled: true, optional: true },
      },
      // Saving a card needs a Stripe Customer, hence customer_creation.
      customer_creation: "always",
      saved_payment_method_options: { payment_method_save: "enabled" },
      integration_identifier: "custom_embedded_web_0001",
      return_url: `${domain}/cart?session_id={CHECKOUT_SESSION_ID}`,
      line_items: lineItems,
      // So the size shows up with the order in the Stripe Dashboard.
      metadata: details,
      payment_intent_data: { description: summary.slice(0, 1000), metadata: details },
    });
    return Response.json({ client_secret: session.client_secret });
  } catch (error) {
    console.error("Could not create Checkout Session:", error.message);
    return Response.json({ error: "Checkout is unavailable right now." }, { status: 500 });
  }
}

async function sessionStatus(req, env) {
  const id = new URL(req.url).searchParams.get("session_id");
  if (!id?.startsWith("cs_")) return Response.json({ error: "Missing session." }, { status: 400 });

  try {
    const stripe = stripeClient(env);
    const session = await stripe.checkout.sessions.retrieve(id);
    return Response.json({ status: session.status, payment_status: session.payment_status });
  } catch (error) {
    console.error("Could not retrieve Checkout Session:", error.message);
    return Response.json({ error: "Could not check your order." }, { status: 500 });
  }
}

export default {
  async fetch(req, env) {
    const { pathname } = new URL(req.url);
    if (pathname === "/api/create-checkout-session") return createCheckoutSession(req, env);
    if (pathname === "/api/session-status") return sessionStatus(req, env);
    return env.ASSETS.fetch(req);
  },
};
