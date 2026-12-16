// The shop catalogue. Used by the Merch page, the cart and the cart icon.
// To add an item: add it here AND to PRODUCTS in src/worker.js (same id, with its Stripe price).
// "price" is only what visitors see. Stripe charges the price set in src/worker.js.
// "stock" is how many of each size you have left. Update the numbers by hand.
// A size with 0 (or missing) counts as sold out.
const CATALOG = {
  "galatians-tee": {
    name: "Redeemed Galatians 3:13 Tee",
    description: "Black tee with the Redeemed crown of thorns design.",
    price: 30,
    image: "images/shop-tee-front.jpg",
    imageAlt: "Black Redeemed tee with crown of thorns graphic",
    sizes: ["S", "M", "L", "XL", "2XL"],
    stock: { S: 10, M: 10, L: 0, XL: 10, "2XL": 10 },
  },
};

// Returns how many of a given size are left (0 if sold out or not listed).
function getStock(productId, size) {
  const product = CATALOG[productId];
  if (!product || !product.stock) return 0;
  return Math.max(0, product.stock[size] || 0);
}
