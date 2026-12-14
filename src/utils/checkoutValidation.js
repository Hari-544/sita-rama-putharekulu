import { RTC_PICKUP_ROUTE } from "../../backend/services/rtcPickup.js";

export function deliveryErrors(c = {}, { rtcPickupOnly = false } = {}) {
  const e = {};
  const value = key => typeof c?.[key] === "string" ? c[key].trim() : "";
  if (value("name").length < 2 || value("name").length > 100) e.name = "Enter your full name (2–100 characters).";
  if (value("email").length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value("email"))) e.email = "Enter a valid email address.";
  if (!/^[6-9]\d{9}$/.test(value("phone"))) e.phone = "Enter a valid 10-digit Indian mobile number.";
  if (rtcPickupOnly) {
    if (value("pickupRouteId") !== RTC_PICKUP_ROUTE.id) e.pickupRouteId = "Choose the Bhimavaram RTC parcel counter.";
  }
  if (value("address").length < 10 || value("address").length > 500) e.address = "Enter your complete address (10–500 characters).";
  if (!/^[1-9]\d{5}$/.test(value("pincode"))) e.pincode = "Enter a valid 6-digit pincode.";
  return e;
}
export function digits(value, max) { return value.replace(/\D/g, "").slice(0,max); }
