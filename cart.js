// Publishable key (safe to be public). Never put the secret key in this file.
const STRIPE_PUBLISHABLE_KEY = "pk_test_51TZPUU3J8pA7QM6LeqmLwcBpmVBRqtvirn0QlMA1hlpwicR6YIPxph8kTo5gT0BldIw6xZ8gKNfbghrHcmxYMVvf00kLz6y7Rb";

const appearance = {
  theme: "night",
  labels: "auto",
  inputs: "spaced",
  variables: {
    borderRadius: "4px",
    colorBackground: "#ffffff",
    colorDanger: "#df1b41",
    colorPrimary: "#0570de",
    colorSuccess: "#00c853",
    colorText: "#30313d",
    fontFamily: "default",
    fontSizeBase: "16px",
    spacingUnit: "4px",
  },
};

const cartSection = document.getElementById("cart");
const checkoutSection = document.getElementById("checkout");
const message = document.getElementById("shop-message");

function say(text) {
  message.textContent = text;
  message.hidden = !text;
}

function money(n) {
  return "$" + (Number.isInteger(n) ? n : n.toFixed(2));
}

function renderCart() {
  const cart = Cart.get();
  const checkingOut = !checkoutSection.hidden;
  cartSection.hidden = checkingOut;
  document.getElementById("cart-empty").hidden = cart.length > 0;
  document.getElementById("cart-content").hidden = cart.length === 0;

  const list = document.getElementById("cart-items");
  list.replaceChildren();
  let total = 0;
  cart.forEach((line, index) => {
    const product = CATALOG[line.item];
    total += product.price * line.qty;
    const li = document.createElement("li");

    const name = document.createElement("span");
    name.className = "cart-name";
    name.textContent = `${product.name} (${line.size})`;

    const button = (label, action, text) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = text;
      b.setAttribute("aria-label", `${label} ${product.name} ${line.size}`);
      b.dataset.action = action;
      b.dataset.index = index;
      return b;
    };
    const qty = document.createElement("span");
    qty.textContent = line.qty;
    const price = document.createElement("span");
    price.textContent = money(product.price * line.qty);

    li.append(name, button("Fewer", "minus", "−"), qty, button("More", "plus", "+"), price, button("Remove", "remove", "Remove"));
    list.append(li);
  });
  document.getElementById("cart-total").textContent = money(total);
}

document.getElementById("cart-items").addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const cart = Cart.get();
  const line = cart[Number(button.dataset.index)];
  if (!line) return;
  if (button.dataset.action === "plus") line.qty = Math.min(line.qty + 1, Cart.MAX_QTY);
  if (button.dataset.action === "minus") line.qty -= 1;
  if (button.dataset.action === "remove") line.qty = 0;
  Cart.set(cart.filter((l) => l.qty > 0));
});

document.getElementById("clear-btn").addEventListener("click", () => Cart.set([]));
window.addEventListener("cart-changed", renderCart);

async function fetchJson(url, options) {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Something went wrong. Please try again.");
  return data;
}

async function startCheckout(cart) {
  checkoutSection.hidden = false;
  renderCart();
  say("Loading secure checkout...");

  try {
    const { client_secret: clientSecret } = await fetchJson("/api/create-checkout-session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cart }),
    });
    const stripe = Stripe(STRIPE_PUBLISHABLE_KEY);
    const checkout = stripe.initCheckoutFormSdk({ clientSecret, appearance });
    const form = checkout.createForm({ layout: "expanded" });
    form.mount("#checkout-form");

    const loadActionsResult = await checkout.loadActions();
    if (loadActionsResult.type !== "success") throw new Error("Checkout could not load.");
    say("");

    form.on("confirm", async (event) => {
      try {
        const result = await loadActionsResult.actions.confirm({ formConfirmEvent: event });
        if (result?.type === "error") say(result.error.message);
      } catch (error) {
        console.error("Payment confirmation error:", error);
        say("Payment could not be completed. Please try again.");
      }
    });
  } catch (error) {
    console.error(error);
    say(error.message);
  }
}

async function showOrderStatus(sessionId) {
  checkoutSection.hidden = false;
  renderCart();
  say("Checking your order...");
  try {
    const order = await fetchJson(`/api/session-status?session_id=${encodeURIComponent(sessionId)}`);
    if (order.status === "complete" && order.payment_status === "paid") {
      Cart.set([]);
      say("Thank you! Your payment went through and your order is in.");
    } else if (order.status === "complete") {
      Cart.set([]);
      say("Your order was received and the payment is still processing.");
    } else {
      say("Your payment was not completed. Your cart is still saved, so you can go back and try again.");
    }
  } catch (error) {
    say(error.message);
  }
}

document.getElementById("checkout-btn").addEventListener("click", () => {
  const cart = Cart.get();
  if (cart.length) startCheckout(cart);
});

renderCart();
const sessionId = new URLSearchParams(window.location.search).get("session_id");
if (sessionId) showOrderStatus(sessionId);
