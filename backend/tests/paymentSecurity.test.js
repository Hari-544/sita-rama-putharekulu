import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { validSignature, capturedPaymentMatches } from "../utils/paymentSecurity.js";

test("accepts only a valid signature", () => {
  const signature = crypto.createHmac("sha256", "test-secret").update("order_1|pay_1").digest("hex");
  assert.equal(validSignature("order_1", "pay_1", signature, "test-secret"), true);
  assert.equal(validSignature("order_1", "pay_2", signature, "test-secret"), false);
  assert.equal(validSignature("order_1", "pay_1", "invalid", "test-secret"), false);
  assert.equal(validSignature("order_1", "pay_1", signature, undefined), false);
});
test("requires captured INR payment matching order and amount", () => {
  const order = { id: "order_1", amount: 50000, currency: "INR" };
  const payment = { order_id: order.id, amount: order.amount, currency: "INR", status: "captured" };
  assert.equal(capturedPaymentMatches(payment, order), true);
  for (const patch of [{status:"authorized"}, {amount:1}, {order_id:"other"}, {currency:"USD"}]) {
    assert.equal(capturedPaymentMatches({...payment,...patch}, order), false);
  }
});
