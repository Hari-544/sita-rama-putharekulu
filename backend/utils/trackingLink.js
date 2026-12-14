export function trackingLink(orderId, origin) {
  if (!origin) return null;
  try {
    const site = new URL(origin);
    if (site.protocol !== "https:" || site.username || site.password ||
        site.pathname !== "/" || site.search || site.hash) return null;
    const url = new URL("/track-order", site.origin);
    if (orderId) url.searchParams.set("orderId", orderId);
    return url.href;
  } catch {
    return null;
  }
}
