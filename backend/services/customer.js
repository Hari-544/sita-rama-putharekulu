import { getPickupRoute } from "./rtcPickup.js";

export function validateCustomer(input, { rtcPickupOnly = false } = {}) {
  const fields = {name:100,email:254,phone:20,address:500,pincode:6};
  const c = {};
  for (const [key,max] of Object.entries(fields)) {
    if (typeof input?.[key] !== "string" || !input[key].trim() || input[key].trim().length > max) throw new Error("Invalid delivery details");
    c[key] = input[key].trim();
  }
  if(c.name.length < 2) throw new Error("Invalid contact details");
  if (!/^[6-9][0-9]{9}$/.test(c.phone) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email)) throw new Error("Invalid contact details");
  if (c.address.length < 10 || !/^[1-9][0-9]{5}$/.test(c.pincode)) throw new Error("Invalid customer address");
  const contact = {customerName:c.name,customerEmail:c.email,phone:c.phone,address:c.address,pincode:c.pincode};
  if (rtcPickupOnly) {
    const pickup = getPickupRoute(input.pickupRouteId);
    if (!pickup) throw new Error("Unsupported RTC pickup route");
    return {...contact,pickup};
  }
  if (input.pickupRouteId != null) throw new Error("RTC pickup is not enabled");
  return contact;
}
