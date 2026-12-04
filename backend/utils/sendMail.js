import {sendEmail, escapeHtml} from "./brevoMail.js";

export default async function sendOrderMail({customerName,customerEmail,orderId,amount}) {
  try {
    return await sendEmail({to:customerEmail,subject:"Order Confirmed - Sita Rama Putharekulu",html:`
        <div style="font-family:sans-serif;padding:20px;">
          <h2>Thank you for shopping with Sita Rama Putharekulu</h2>
          <p>Hello ${escapeHtml(customerName || "Customer")},</p>
          <p>Your order has been confirmed successfully.</p>
          <h3>Order ID: ${escapeHtml(orderId)}</h3>
          <h3>Amount: INR ${escapeHtml(amount)}</h3>
          <p>Use this Order ID in the Track Order page.</p>
          <p>Click here<a href="https://sita-rama-putharekulu.vercel.app/track-order" target="_blank"> to Track Your Order</a></p>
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
