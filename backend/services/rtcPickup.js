export const RTC_PICKUP_STATES = Object.freeze(["Andhra Pradesh", "Telangana"]);

export const RTC_PICKUP_ROUTE = Object.freeze({
  method: "rtc-pickup",
  id: "ravulapalem-bhimavaram",
  state: "Andhra Pradesh",
  origin: "Ravulapalem RTC bus stand",
  destination: "Bhimavaram RTC parcel counter",
});

export function pickupForOrder(order) {
  return order?.pickup?.method === RTC_PICKUP_ROUTE.method &&
    order.pickup.id === RTC_PICKUP_ROUTE.id ? RTC_PICKUP_ROUTE : null;
}

export function fulfillmentStatus(status, pickup) {
  if (!pickup) return status;
  if (status === "Shipped") return "Dispatched to Bhimavaram";
  if (status === "Delivered") return "Collected";
  return status;
}
