import assert from "node:assert/strict";
import test from "node:test";
import { validateCustomer } from "../services/customer.js";
import { fulfillmentStatus, pickupForOrder, RTC_PICKUP_ROUTE, RTC_PICKUP_STATES } from "../services/rtcPickup.js";
import { trackingLink } from "../utils/trackingLink.js";
import { deliveryErrors } from "../../src/utils/checkoutValidation.js";

const customer = {name:"Fixture Customer",email:"fixture@example.invalid",phone:"9876543210",address:"Example street, Bhimavaram",pincode:"534201"};
const rtc = {rtcPickupOnly:true};

test("RTC checkout keeps the customer's address and records the server-owned counter", () => {
  const input = {...customer,pickupRouteId:RTC_PICKUP_ROUTE.id};
  assert.deepEqual(deliveryErrors(input,rtc),{});
  const order = validateCustomer(input,rtc);
  assert.equal(order.address,customer.address);
  assert.equal(order.pincode,customer.pincode);
  assert.equal(pickupForOrder(order).destination,"Bhimavaram RTC parcel counter");
  assert.equal(order.pickup.origin,"Ravulapalem RTC bus stand");
  assert.deepEqual(RTC_PICKUP_STATES,["Andhra Pradesh","Telangana"]);
});

test("RTC checkout needs both a valid address and a supported route", () => {
  for (const input of [customer,{...customer,pickupRouteId:"unavailable"},{...customer,address:"",pickupRouteId:RTC_PICKUP_ROUTE.id}]) {
    assert.throws(() => validateCustomer(input,rtc));
    assert.notDeepEqual(deliveryErrors(input,rtc),{});
  }
});

test("RTC mode and legacy checkout do not silently accept each other's requests", () => {
  assert.equal(pickupForOrder(validateCustomer(customer)),null);
  assert.throws(() => validateCustomer({...customer,pickupRouteId:RTC_PICKUP_ROUTE.id}));
  assert.equal(fulfillmentStatus("Delivered",null),"Delivered");
  assert.equal(fulfillmentStatus("Delivered",RTC_PICKUP_ROUTE),"Collected");
});

test("email tracking links use the explicitly configured origin or omit the link", () => {
  assert.equal(trackingLink("order_fixture",undefined),null);
  assert.equal(trackingLink("order_fixture","https://preview.example.invalid/"),"https://preview.example.invalid/track-order?orderId=order_fixture");
  assert.equal(trackingLink("order_fixture","https://preview.example.invalid/other"),null);
  assert.equal(trackingLink("order_fixture","http://preview.example.invalid"),null);
});

test("featured cities and smaller towns are searchable and payable in test mode", async () => {
  const { RTC_PICKUP_ROUTES, searchPickupRoutes } = await import("../services/rtcPickup.js");
  for (const route of RTC_PICKUP_ROUTES) {
    const input = {...customer,pickupRouteId:route.id};
    assert.deepEqual(deliveryErrors(input,rtc),{});
    const order = validateCustomer(input,rtc);
    assert.equal(order.pickup.city,route.city);
    assert.equal(order.address,customer.address);
  }
  assert.equal(searchPickupRoutes("JBS","Telangana")[0].city,"Secunderabad");
  assert.equal(searchPickupRoutes("Vizag")[0].city,"Visakhapatnam");
  assert.equal(searchPickupRoutes("ambajipeta")[0].city,"Ambajipeta");
  assert.deepEqual(searchPickupRoutes("vizag","Telangana"),[]);
  assert.equal(pickupForOrder({pickup:{...RTC_PICKUP_ROUTE,destination:"Historical counter"}}).destination,"Historical counter");
});
