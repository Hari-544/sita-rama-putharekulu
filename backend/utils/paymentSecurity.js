import crypto from "node:crypto";

export function validSignature(orderId, paymentId, signature, secret) {
  if (![orderId, paymentId, signature, secret].every(v => typeof v === "string" && v.length)) return false;
  if (!/^[a-f0-9]{64}$/i.test(signature)) return false;
  const expected = crypto.createHmac("sha256", secret).update(orderId + "|" + paymentId).digest();
  return crypto.timingSafeEqual(expected, Buffer.from(signature, "hex"));
}

export function capturedPaymentMatches(payment, order) {
  return Boolean(payment && order && payment.order_id === order.id &&
    payment.currency === "INR" && order.currency === "INR" &&
    Number.isSafeInteger(order.amount) && order.amount > 0 &&
    payment.amount === order.amount && payment.status === "captured");
}
