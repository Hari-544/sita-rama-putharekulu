import test from "node:test";
import assert from "node:assert/strict";
import {normalizeLegacyPhone,uniqueOrder,existingPaidOrder,validOrderReference,findOrder} from "../utils/legacyOrders.js";
test("legacy Indian phone formats normalize without truncation",()=>{
 for(const value of ["9876543210","+91 98765-43210","919876543210","09876543210",9876543210]) assert.equal(normalizeLegacyPhone(value),"9876543210");
});
test("ambiguous or malformed phone numbers are rejected",()=>{
 for(const value of ["123456789","1239876543210","+44 9876543210","+9876543210","9876543210 ext 2",null,{}]) assert.equal(normalizeLegacyPhone(value),null);
});
test("same document found through multiple paths is not a duplicate",()=>{
 const doc={id:"legacy",exists:true};
 assert.equal(uniqueOrder([doc,doc,{exists:false}]),doc);
 assert.equal(uniqueOrder([]),null);
 assert.throws(()=>uniqueOrder([doc,{id:"other",exists:true}]),/Ambiguous/);
});
test("existing paid order must match both provider IDs and amount",()=>{
 const data={paymentStatus:"PAID",razorpayOrderId:"order_A",razorpayPaymentId:"pay_B",totalAmount:295};
 assert.ok(existingPaidOrder(data,"order_A","pay_B",29500));
 assert.equal(existingPaidOrder(data,"order_A","pay_C",29500),false);
 assert.equal(existingPaidOrder(data,"order_A","pay_B",29400),false);
 assert.equal(existingPaidOrder({...data,paymentStatus:"FAILED"},"order_A","pay_B",29500),false);
});
test("legacy and provider references are accepted without path traversal",()=>{
 assert.ok(validOrderReference("order_ABC")); assert.ok(validOrderReference("legacyABC"));
 assert.equal(validOrderReference("../orders"),false);
 assert.equal(validOrderReference("a".repeat(129)),false);
});
test("lookup supports legacy field and direct document reference",async()=>{
 const doc={id:"legacyABC",exists:true};
 const db={collection:()=>({doc:id=>({get:async()=>id===doc.id?doc:{exists:false}}),where:()=>({limit:()=>({get:async()=>({docs:[doc]})})})})};
 assert.equal(await findOrder(db,"order_ABC"),doc);
 assert.equal(await findOrder(db,"legacyABC"),doc);
});
