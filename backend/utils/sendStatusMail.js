import {sendEmail, escapeHtml} from "./brevoMail.js";

export default async function sendStatusMail({customerName,customerEmail,orderId,status}) {
  try {
    return await sendEmail({to:customerEmail,subject:`Order Status Updated - ${status}`,html:`
        <div style="font-family:sans-serif;padding:20px;">
          <h2>Order Status Updated</h2>
          <p>Hello ${escapeHtml(customerName || "Customer")},</p>
          <p>Your order status has been updated.</p>
          <h3>Order ID: ${escapeHtml(orderId || "Not available")}</h3>
          <h3>New Status: ${escapeHtml(status)}</h3>
          <p>click <a href="https://sita-rama-putharekulu.vercel.app/track-order">here</a> to track your order.</p>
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
