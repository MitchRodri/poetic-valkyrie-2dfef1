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

const catalog = document.getElementById("catalog");
const checkoutSection = document.getElementById("checkout");
const message = document.getElementById("shop-message");

function say(text) {
  message.textContent = text;
  message.hidden = !text;
}

async function fetchJson(url, options) {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Something went wrong. Please try again.");
  return data;
}

async function startCheckout(item, size) {
  catalog.hidden = true;
  checkoutSection.hidden = false;
  say("Loading secure checkout...");

  try {
    const { client_secret: clientSecret } = await fetchJson("/api/create-checkout-session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ item, size }),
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
  catalog.hidden = true;
  checkoutSection.hidden = false;
  say("Checking your order...");
  try {
    const order = await fetchJson(`/api/session-status?session_id=${encodeURIComponent(sessionId)}`);
    if (order.status === "complete" && order.payment_status === "paid") {
      say("Thank you! Your payment went through and your order is in.");
    } else if (order.status === "complete") {
      say("Your order was received and the payment is still processing.");
    } else {
      say("Your payment was not completed. You can go back to the shop and try again.");
    }
  } catch (error) {
    say(error.message);
  }
}

document.querySelectorAll("form[data-item]").forEach((form) => {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    startCheckout(form.dataset.item, new FormData(form).get("size"));
  });
});

const sessionId = new URLSearchParams(window.location.search).get("session_id");
if (sessionId) showOrderStatus(sessionId);
