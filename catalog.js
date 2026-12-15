// The shop catalogue. Used by the Merch page, the cart and the cart icon.
// To add an item: add it here AND to PRODUCTS in src/worker.js (same id, with its Stripe price).
// "price" is only what visitors see. Stripe charges the price set in src/worker.js.
const CATALOG = {
  "galatians-tee": {
    name: "Redeemed Galatians 3:13 Tee",
    description: "Black tee with the Redeemed crown of thorns design.",
    price: 28,
    image: "images/shop-tee-front.jpg",
    imageAlt: "Black Redeemed tee with crown of thorns graphic",
    sizes: ["S", "M", "L", "XL", "2XL"],
  },
};
