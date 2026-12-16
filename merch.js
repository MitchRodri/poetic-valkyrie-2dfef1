// Merch page: shows the catalogue and adds items to the cart. Checkout happens on cart.html.
const grid = document.getElementById("catalog");

// Show "(N left)" in the size menu when a size has this many or fewer.
const LOW_STOCK = 5;

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

function sizeLabel(size, left) {
  if (left <= 0) return `${size} (sold out)`;
  if (left <= LOW_STOCK) return `${size} (${left} left)`;
  return size;
}

function productCard(id, product) {
  const select = el("select", { name: "size", required: true }, el("option", { value: "", textContent: "Choose" }));
  product.sizes.forEach((size) => {
    const left = getStock(id, size);
    select.append(el("option", { value: size, textContent: sizeLabel(size, left), disabled: left <= 0 }));
  });

  const totalLeft = product.sizes.reduce((sum, size) => sum + getStock(id, size), 0);

  const qty = el("input", { type: "number", name: "qty", min: 1, max: Cart.MAX_QTY, value: 1, required: true });
  const note = el("p", { className: "added-note", hidden: true }, "Added to your cart. ", el("a", { href: "cart.html", textContent: "View cart" }));
  const button = el("button", {
    type: "submit",
    textContent: totalLeft > 0 ? "Add to cart" : "Sold out",
    disabled: totalLeft <= 0,
  });

  const form = el(
    "form",
    {},
    el("p", {}, el("label", {}, "Size ", select), el("label", {}, "Qty ", qty)),
    button,
    note
  );

  // When a size is picked, don't let the quantity go above what's in stock.
  select.addEventListener("change", () => {
    const left = getStock(id, select.value);
    const limit = left > 0 ? Math.min(Cart.MAX_QTY, left) : Cart.MAX_QTY;
    qty.max = limit;
    if (parseInt(qty.value, 10) > limit) qty.value = limit;
    note.hidden = true;
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const left = getStock(id, select.value);
    if (left <= 0) return;
    const amount = Math.min(Math.max(parseInt(qty.value, 10) || 1, 1), Cart.MAX_QTY, left);
    Cart.add(id, select.value, amount);
    note.hidden = false;
  });

  return el(
    "article",
    { className: "merch-card" },
    el("img", { src: product.image, alt: product.imageAlt }),
    el("h4", { textContent: product.name }),
    el("p", { textContent: product.description }),
    el("span", { className: "merch-price", textContent: `$${product.price}` }),
    form
  );
}

Object.entries(CATALOG).forEach(([id, product]) => grid.append(productCard(id, product)));
