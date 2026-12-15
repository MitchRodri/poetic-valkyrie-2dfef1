// Merch page: shows the catalogue and adds items to the cart. Checkout happens on cart.html.
const grid = document.getElementById("catalog");

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

function productCard(id, product) {
  const select = el("select", { name: "size", required: true }, el("option", { value: "", textContent: "Choose" }));
  product.sizes.forEach((size) => select.append(el("option", { value: size, textContent: size })));
  const qty = el("input", { type: "number", name: "qty", min: 1, max: Cart.MAX_QTY, value: 1, required: true });
  const note = el("p", { className: "added-note", hidden: true }, "Added to your cart. ", el("a", { href: "cart.html", textContent: "View cart" }));

  const form = el(
    "form",
    {},
    el("p", {}, el("label", {}, "Size ", select), el("label", {}, "Qty ", qty)),
    el("button", { type: "submit", textContent: "Add to cart" }),
    note
  );
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const amount = Math.min(Math.max(parseInt(qty.value, 10) || 1, 1), Cart.MAX_QTY);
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
