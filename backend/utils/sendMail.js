/* global process */
import {sendEmail, escapeHtml} from "./brevoMail.js";
import {trackingLink} from "./trackingLink.js";

export default async function sendOrderMail({customerName,customerEmail,orderId,amount,pickup}) {
  const link = trackingLink(orderId, process.env.STOREFRONT_PUBLIC_URL);
  try {
    return await sendEmail({to:customerEmail,subject:"Order Confirmed - Sita Rama Putharekulu",html:`
        <div style="font-family:sans-serif;padding:20px;">
          <h2>Thank you for shopping with Sita Rama Putharekulu</h2>
          <p>Hello ${escapeHtml(customerName || "Customer")},</p>
          <p>Your order has been confirmed successfully.</p>
          <h3>Order ID: ${escapeHtml(orderId)}</h3>
          <h3>Amount: INR ${escapeHtml(amount)}</h3>
          <p>Use this Order ID in the Track Order page.</p>
          ${pickup ? `<p>RTC pickup: ${escapeHtml(pickup.destination)}. ${"This is not a home delivery. Wait for pickup instructions before going to the counter."}</p>` : ""}
          ${link ? `<p><a href="${escapeHtml(link)}">Track your order</a></p>` : ""}
          <p>If you have any questions, feel free to reply to this email.</p>
          <br/>
          <p>- Sita Rama Putharekulu</p>
        </div>
      `});
  } catch(error) {
    console.error("[MAIL] "+error.message);
    throw error;
  }
}
