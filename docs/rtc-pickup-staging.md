# RTC parcel pickup on the v2 branch

Confirmed route: Ravulapalem RTC bus stand → Bhimavaram RTC parcel counter, Andhra Pradesh. Telangana is shown but has no payable counter yet. Leave other routes off until the receiving counter, parcel acceptance, fees and collection instructions are confirmed. Keep the customer address and PIN separate from the counter. Do not use them for doorstep delivery.

## Enable in isolated staging only

- Frontend preview: set `VITE_RTC_PICKUP_ONLY=true` and point it at the staging API. Verify it uses staging Firebase and a Razorpay test key.
- Staging API: set `RTC_PICKUP_ONLY=true` and `STOREFRONT_PUBLIC_URL` to the preview's HTTPS origin. The API omits email tracking links if the origin is missing or invalid; it does not fall back to the production storefront.
- When leaving both pickup flags unset, the old address-based checkout remains available. A mismatch between flags rejects order creation for the mismatched form; do not work around that error by changing the live store.
- Do not change existing production settings, orders, or prices. The new route adds no parcel surcharge. This iteration permits only Razorpay test keys in RTC mode; live activation is a separate decision.

## Handoff

In staging, verify Cart and Buy Now, mobile address and counter entry, the Telangana unavailable message, a Razorpay test payment, the matching order in Admin, tracking, and both email types. Verify email links open staging and no address appears in tracking. Mark a parcel dispatched after handing it to RTC. Only mark it collected after the customer has collected it. Existing orders retain their original statuses and delivery address. Confirm separately how customers will receive pickup instructions and who pays any carrier fee before production enablement.
