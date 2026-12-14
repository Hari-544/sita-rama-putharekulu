// Pure pricing logic. The caller must load products from the trusted database.
export function quoteCart(items, products) {
  if (!Array.isArray(items) || !items.length || items.length > 50) throw new Error("Invalid cart");
  const seen = new Set();
  let subtotalPaise = 0;
  const lines = items.map(({id, quantity}) => {
    if (typeof id !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(id) || seen.has(id) ||
        !Number.isInteger(quantity) || quantity < 1 || quantity > 100) throw new Error("Invalid cart item");
    seen.add(id);
    const product = products.get(id);
    if (!product || product.stock !== true || typeof product.price !== "number") throw new Error("Product unavailable");
    const unit = Math.round(product.price * 100);
    if (!Number.isSafeInteger(unit) || unit <= 0 || unit > 10000000) throw new Error("Invalid catalog price");
    subtotalPaise += unit * quantity;
    return {id, quantity, name: String(product.name), price: unit / 100, image: String(product.image || "")};
  });
  const handlingPaise = subtotalPaise < 50000 ? 1500 : 2500;
  return {products: lines, subtotal: subtotalPaise / 100, handlingFee: handlingPaise / 100,
    finalTotal: (subtotalPaise + handlingPaise) / 100, amountPaise: subtotalPaise + handlingPaise};
}
