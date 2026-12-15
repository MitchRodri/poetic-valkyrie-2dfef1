// The shopping cart. It lives in this browser (localStorage) and is shared by every page.
const Cart = (() => {
  const KEY = "redeemed-cart";
  const MAX_QTY = 10;

  function read() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || "[]");
      if (!Array.isArray(raw)) return [];
      return raw
        .filter((l) => CATALOG[l?.item]?.sizes.includes(l.size) && Number.isInteger(l.qty) && l.qty > 0)
        .map((l) => ({ item: l.item, size: l.size, qty: Math.min(l.qty, MAX_QTY) }));
    } catch {
      return [];
    }
  }

  let lines = read();

  function count() {
    return lines.reduce((n, l) => n + l.qty, 0);
  }

  function updateBadge() {
    const n = count();
    document.querySelectorAll(".cart-badge").forEach((badge) => {
      badge.textContent = n > 99 ? "99+" : n;
      badge.hidden = n === 0;
    });
    document.querySelectorAll(".cart-link").forEach((link) => {
      link.setAttribute("aria-label", n ? `Cart, ${n} item${n === 1 ? "" : "s"}` : "Cart");
    });
  }

  function set(next) {
    lines = next;
    try {
      localStorage.setItem(KEY, JSON.stringify(lines));
    } catch {
      // Storage can be blocked (private mode). The cart then lasts until the page is closed.
    }
    updateBadge();
    window.dispatchEvent(new Event("cart-changed"));
  }

  function add(item, size, qty) {
    const next = lines.map((l) => ({ ...l }));
    const existing = next.find((l) => l.item === item && l.size === size);
    if (existing) existing.qty = Math.min(existing.qty + qty, MAX_QTY);
    else next.push({ item, size, qty: Math.min(qty, MAX_QTY) });
    set(next);
  }

  // Keep other open tabs in step.
  window.addEventListener("storage", (event) => {
    if (event.key !== KEY) return;
    lines = read();
    updateBadge();
    window.dispatchEvent(new Event("cart-changed"));
  });
  document.addEventListener("DOMContentLoaded", updateBadge);

  return { MAX_QTY, get: () => lines.map((l) => ({ ...l })), set, add, count, updateBadge };
})();
