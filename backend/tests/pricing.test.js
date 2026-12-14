import test from "node:test";
import assert from "node:assert/strict";
import {quoteCart} from "../services/pricing.js";
import {validateCustomer} from "../services/customer.js";
const products = new Map([["a",{name:"Sweet",price:250,stock:true}]]);
test("trusted price and handling threshold",()=>{
 assert.equal(quoteCart([{id:"a",quantity:1,price:1}],products).amountPaise,26500);
 assert.equal(quoteCart([{id:"a",quantity:2}],products).amountPaise,52500);
});
test("reject invalid carts",()=>{
 for(const items of [[{id:"a",quantity:0}],[{id:"missing",quantity:1}],[{id:"a",quantity:1},{id:"a",quantity:1}]]) assert.throws(()=>quoteCart(items,products));
});
test("validates delivery data",()=>{
 assert.throws(()=>validateCustomer({name:"A"}));
 assert.equal(validateCustomer({name:"Test User",email:"a@example.com",phone:"9876543210",address:"123 Test Street",pincode:"530001"}).phone,"9876543210");
});
