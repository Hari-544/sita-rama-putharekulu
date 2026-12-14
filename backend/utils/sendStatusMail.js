/* global process */
import {sendEmail, escapeHtml} from "./brevoMail.js";
import {trackingLink} from "./trackingLink.js";
import {fulfillmentStatus} from "../services/rtcPickup.js";

export default async function sendStatusMail({customerName,customerEmail,orderId,status,pickup}) {
  const link = trackingLink(orderId, process.env.STOREFRONT_PUBLIC_URL);
  const displayStatus = fulfillmentStatus(status, pickup);
  try {
    return await sendEmail({to:customerEmail,subject:`Order Status Updated - ${displayStatus}`,html:`
        <div style="font-family:sans-serif;padding:20px;">
          <h2>Order Status Updated</h2>
          <p>Hello ${escapeHtml(customerName || "Customer")},</p>
          <p>Your order status has been updated.</p>
          <h3>Order ID: ${escapeHtml(orderId || "Not available")}</h3>
          <h3>New Status: ${escapeHtml(displayStatus)}</h3>
          ${pickup ? `<p>RTC pickup: ${escapeHtml(pickup.destination)}. ${status === "Delivered" ? "This parcel has been marked as collected." : "Wait for pickup instructions before going to the counter."}</p>` : ""}
          ${link ? `<p><a href="${escapeHtml(link)}">Track your order</a></p>` : ""}
          <p>  </p>
          <p>Thank you for shopping with Sita Rama Putharekulu.</p>
          <br />
          <p>If you have any questions, feel free to reply to this email or contact our support team.</p>
        </div>
      `});
  } catch(error) {
    console.error("[MAIL] "+error.message);
    throw error;
  }
}
