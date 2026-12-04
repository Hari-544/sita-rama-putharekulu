import test from "node:test";
import assert from "node:assert/strict";
import {validateCustomer} from "../services/customer.js";
import {deliveryErrors,digits} from "../../src/utils/checkoutValidation.js";
import {rateLimit} from "../utils/rateLimit.js";
const valid={name:"Test User",email:"test@example.com",phone:"9876543210",address:"123 Test Street",pincode:"534204"};
test("frontend and backend accept valid delivery details",()=>{
 assert.deepEqual(deliveryErrors(valid),{});
 assert.equal(validateCustomer(valid).phone,valid.phone);
});
test("frontend and backend reject invalid delivery fields",()=>{
 for(const [field,value] of Object.entries({name:"A",email:"bad",phone:"987654321",address:"short",pincode:"000000"})){
  const input={...valid,[field]:value};
  assert.ok(deliveryErrors(input)[field]);
  assert.throws(()=>validateCustomer(input));
 }
 assert.equal(digits("98a765432101",10),"9876543210");
});
test("rate limit rejects excess requests and resets after window",()=>{
 let time=0, passed=0, status=0, retry;
 const middleware=rateLimit({limit:2,windowMs:1000,now:()=>time});
 const res={status(n){status=n;return this;},json(){},setHeader(k,v){retry=v;}};
 const run=ip=>middleware({ip},res,()=>passed++);
 run("a");run("a");run("a");
 assert.equal(passed,2);assert.equal(status,429);assert.equal(retry,"1");
 run("b");assert.equal(passed,3);
 time=1000;run("a");assert.equal(passed,4);
});
