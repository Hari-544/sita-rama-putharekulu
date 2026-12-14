/* global process */
import express from "express";
import {normalizeLegacyPhone,uniqueOrder,existingPaidOrder,validOrderReference,findOrder} from "./utils/legacyOrders.js";
import { rateLimit } from "./utils/rateLimit.js";
import cors from "cors";
import dotenv from "dotenv";
import Razorpay from "razorpay";
import { firebaseServices, requireAdmin } from "./services/firebaseAdmin.js";
import { quoteCart } from "./services/pricing.js";
import { validateCustomer } from "./services/customer.js";
import { pickupForOrder } from "./services/rtcPickup.js";
import { FieldValue } from "firebase-admin/firestore";
import { randomUUID, createHmac, timingSafeEqual } from "node:crypto";
import { validSignature, capturedPaymentMatches } from "./utils/paymentSecurity.js";
import path from "path";
import { fileURLToPath } from "url";
import sendOrderMail from "./utils/sendMail.js";
import sendStatusMail from "./utils/sendStatusMail.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({
  path: path.resolve(__dirname, ".env"),
});

const app = express();
const rtcPickupOnly = process.env.RTC_PICKUP_ONLY === "true";

app.disable("x-powered-by");
if (process.env.TRUST_PROXY_HOPS === "1") app.set("trust proxy", 1);
const allowedOrigins = (process.env.ALLOWED_ORIGINS || "https://sita-rama-putharekulu.vercel.app,http://localhost:5173").split(",").map(v => v.trim());
app.use(cors({ origin(origin, callback) { callback(null, !origin || allowedOrigins.includes(origin)); } }));
app.use((req, res, next) => {
  if (req.get("origin") && !allowedOrigins.includes(req.get("origin"))) return res.status(403).json({message:"Origin not allowed"});
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Cache-Control", "no-store");
  next();
});

app.post("/api/payment/webhook", express.raw({type:"application/json",limit:"128kb"}), async (req,res)=>{
  const secret=process.env.RAZORPAY_WEBHOOK_SECRET;
  if(!secret) return res.sendStatus(503);
  const sig=req.get("x-razorpay-signature") || "";
  if(!Buffer.isBuffer(req.body) || !/^[a-f0-9]{64}$/i.test(sig)) return res.sendStatus(400);
  const expected=createHmac("sha256",secret).update(req.body).digest();
  if(!timingSafeEqual(expected,Buffer.from(sig,"hex"))) return res.sendStatus(401);
  try {
    const event=JSON.parse(req.body.toString("utf8"));
    if(event.event!=="payment.captured") return res.sendStatus(200);
    const entity=event.payload?.payment?.entity;
    const id=entity?.order_id, pid=entity?.id;
    if(typeof id!=="string" || typeof pid!=="string" || !/^order_[A-Za-z0-9]+$/.test(id) || !/^pay_[A-Za-z0-9]+$/.test(pid)) return res.sendStatus(400);
    const {db}=firebaseServices();
    if(!(await db.collection("paymentIntents").doc(id).get()).exists && !(await findOrder(db,id))) { console.warn("[WEBHOOK] No matching intent or order"); return res.sendStatus(409); }
    const [payment,order]=await Promise.all([razorpay.payments.fetch(pid),razorpay.orders.fetch(id)]);
    if(payment.id!==pid || order.id!==id || !capturedPaymentMatches(payment,order)) return res.sendStatus(409);
    await finalizePayment(db,id,pid,payment);
    return res.sendStatus(200);
  } catch { return res.sendStatus(500); }
});
app.use(express.json({ limit: "32kb" }));

/* RAZORPAY */

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

async function finalizePayment(db,id,pid,payment) {
    const intentRef = db.collection("paymentIntents").doc(id);
    const orderRef = db.collection("orders").doc(id);
    const result = await db.runTransaction(async tx=>{
      const col=db.collection("orders");
      const [intent,direct,byOrder,byPayment] = await Promise.all([
        tx.get(intentRef),tx.get(orderRef),
        tx.get(col.where("razorpayOrderId","==",id).limit(2)),
        tx.get(col.where("razorpayPaymentId","==",pid).limit(2))
      ]);
      const existing=uniqueOrder([direct,...byOrder.docs,...byPayment.docs]);
      if(existing) {
        if(!existingPaidOrder(existing.data(),id,pid,payment.amount)) throw new Error("Existing order conflict");
        return {fresh:false,data:existing.data()};
      }
      if (!intent.exists || intent.data().amountPaise !== payment.amount) throw new Error("Intent mismatch");
      const data = {...intent.data(),totalAmount:payment.amount/100,paymentStatus:"PAID",status:"Pending",razorpayPaymentId:pid,razorpayOrderId:id};
      tx.create(orderRef,{...data,createdAt:FieldValue.serverTimestamp()});
      tx.update(intentRef,{completedAt:FieldValue.serverTimestamp(),paymentId:pid});
      return {fresh:true,data};
    });
    let emailSent = Boolean(result.data.emailSent);
    if(result.fresh) {
      try { emailSent = Boolean(await sendOrderMail({customerName:result.data.customerName,customerEmail:result.data.customerEmail,orderId:id,amount:result.data.finalTotal,pickup:pickupForOrder(result.data)})); } catch { /* order remains paid */ }
      if(emailSent) await orderRef.update({emailSent:true}).catch(()=>{});
    }

    return {result,emailSent};
}

/* TEST ROUTE */

app.get("/", (req, res) => {
  res.send("Backend Running ✅");
});

app.post("/api/payment/create-order", rateLimit({limit:10}), async (req,res) => {
  if (rtcPickupOnly && !process.env.RAZORPAY_KEY_ID?.startsWith("rzp_test_")) {
    return res.status(503).json({message:"RTC pickup is only enabled for test payments."});
  }
  let customer, items;
  try {
    customer = validateCustomer(req.body.customer,{rtcPickupOnly});
    items = req.body.items;
    if (!Array.isArray(items) || !items.length || items.length > 50 || items.some(x=>!x || typeof x.id !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(x.id))) throw new Error();
  } catch { return res.status(400).json({message:rtcPickupOnly?"Check your cart, address and RTC pickup selection.":"Invalid cart or delivery details"}); }
  try {
    const {db} = firebaseServices();
    const docs = await db.getAll(...[...new Set(items.map(x=>x.id))].map(id=>db.collection("products").doc(id)));
    let quote;
    try { quote = quoteCart(items,new Map(docs.filter(d=>d.exists).map(d=>[d.id,d.data()]))); }
    catch { return res.status(400).json({message:"Cart contains unavailable or invalid items"}); }
    const order = await razorpay.orders.create({amount:quote.amountPaise,currency:"INR",receipt:randomUUID()});
    await db.collection("paymentIntents").doc(order.id).create({...customer,...quote,createdAt:FieldValue.serverTimestamp()});
    res.json({id:order.id,keyId:process.env.RAZORPAY_KEY_ID,amount:order.amount,subtotal:quote.subtotal,handlingFee:quote.handlingFee,finalTotal:quote.finalTotal});
  } catch { res.status(500).json({message:"Order creation failed"}); }
});
app.post("/api/payment/verify", rateLimit({limit:30}), async (req,res) => {
  const {razorpay_order_id:id,razorpay_payment_id:pid,razorpay_signature:sig} = req.body || {};
  if (!/^order_[A-Za-z0-9]+$/.test(id || "") || !/^pay_[A-Za-z0-9]+$/.test(pid || "") || !validSignature(id,pid,sig,process.env.RAZORPAY_KEY_SECRET)) return res.status(400).json({message:"Invalid payment signature"});
  try {
    const {db} = firebaseServices();
    const [payment,order] = await Promise.all([razorpay.payments.fetch(pid),razorpay.orders.fetch(id)]);
    if (payment.id!==pid || order.id!==id || !capturedPaymentMatches(payment,order)) return res.status(409).json({message:"Payment not captured or order mismatch"});
    const {result,emailSent} = await finalizePayment(db,id,pid,payment);
    res.json({success:true,orderId:id,emailSent,pickup:pickupForOrder(result.data),subtotal:result.data.subtotal,handlingFee:result.data.handlingFee,finalTotal:result.data.finalTotal});
  } catch { res.status(500).json({message:"Verification incomplete. Contact support with your payment ID before retrying payment."}); }
});
app.post("/api/order/status-mail", rateLimit({limit:30}), requireAdmin, async (req,res)=>{
  try {
    const {orderId,status} = req.body;
    if(typeof orderId !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(orderId) || !["Preparing","Packed","Shipped","Delivered"].includes(status)) return res.sendStatus(400);
    const {db}=firebaseServices();
    const match=await findOrder(db,orderId);
    if(!match) return res.sendStatus(404);
    const order=match.data();
    if(order.status!==status || order.paymentStatus!=="PAID") return res.sendStatus(409);
    await sendStatusMail({customerName:order.customerName,customerEmail:order.customerEmail,orderId,status,pickup:pickupForOrder(order)});
    res.json({success:true});
  } catch { res.status(500).json({message:"Status notification failed"}); }
});
app.post("/api/order/track", rateLimit({limit:15}), async (req,res)=>{
  const {orderId,phone}=req.body || {};
  if(!validOrderReference(orderId) || typeof phone!=="string" || !normalizeLegacyPhone(phone)) return res.sendStatus(400);
  try {
    const {db}=firebaseServices();
    const match=await findOrder(db,orderId);
    const data=match?.data();
    if(!data || normalizeLegacyPhone(data.phone)!==normalizeLegacyPhone(phone)) return res.sendStatus(404);
    res.json({razorpayOrderId:data.razorpayOrderId || match.id,status:data.status || "Pending",paymentStatus:data.paymentStatus,totalAmount:data.totalAmount,pickup:pickupForOrder(data),createdAt:data.createdAt?.toDate?.()?.toISOString() || null});
  } catch { res.sendStatus(500); }
});
app.use((err,req,res,next)=>{ if(res.headersSent) return next(err); res.status(err.status===413?413:err.status===400?400:500).json({message:"Unable to process request"}); });
app.listen(process.env.PORT || 5000);
