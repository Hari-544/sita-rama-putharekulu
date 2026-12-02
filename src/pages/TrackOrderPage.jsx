import { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { setSeoMeta } from "../utils/seo";

const steps = ["Pending", "Preparing", "Packed", "Shipped", "Delivered"];
const api = import.meta.env.VITE_API_BASE || (import.meta.env.DEV ? "http://localhost:5000" : "https://sita-rama-backend.onrender.com");

export default function TrackOrderPage() {
  const [params] = useSearchParams();
  const [orderId, setOrderId] = useState(params.get("orderId") || "");
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    setSeoMeta({title:"Track Order | Sita Rama Putharekulu", description:"Check your delivery status.", path:"/track-order", noindex:true});
  }, []);
  async function track(event) {
    event.preventDefault();
    if (loading) return;
    setOrder(null);
    setError("");
    if (!/^order_[A-Za-z0-9]+$/.test(orderId.trim())) return setError("Enter the Razorpay Order ID from your confirmation.");
    if (!/^\d{10}$/.test(phone)) return setError("Enter your 10-digit delivery phone number.");
    setLoading(true);
    try {
      const response = await fetch(api + "/api/order/track", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({orderId:orderId.trim(),phone})
      });
      if (response.status === 404) return setError("Order not found. Check your order ID and delivery phone number.");
      if (!response.ok) throw new Error("Tracking unavailable");
      setOrder(await response.json());
    } catch {
      setError("Unable to track your order right now. Please try again.");
    } finally { setLoading(false); }
  }
  return (
    <main className="min-h-screen bg-orange-50 px-4 py-10 text-stone-900">
      <div className="mx-auto max-w-2xl">
        <Link to="/" className="font-bold text-orange-800">← Back to store</Link>
        <section className="mt-6 rounded-3xl bg-white p-6 shadow-sm sm:p-10">
          <h1 className="text-3xl font-black">Track your order</h1>
          <p className="mt-3 text-stone-600">Enter your order ID and the phone number used during checkout.</p>
          <form onSubmit={track} className="mt-6 space-y-4">
            <label className="block font-semibold">Razorpay Order ID
              <input required value={orderId} onChange={e=>{setOrderId(e.target.value);setOrder(null);}} maxLength={128} placeholder="order_..." className="mt-2 block w-full rounded-xl border border-stone-300 p-3" />
            </label>
            <label className="block font-semibold">Delivery phone number
              <input required type="tel" inputMode="numeric" pattern="[0-9]{10}" maxLength={10} value={phone} onChange={e=>{setPhone(e.target.value.replace(/\D/g,"").slice(0,10));setOrder(null);}} className="mt-2 block w-full rounded-xl border border-stone-300 p-3" placeholder="10-digit mobile number" />
            </label>
            <button disabled={loading} className="btn btn-primary w-full py-4" type="submit">{loading?"Checking order…":"Track Order"}</button>
            {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-red-700">{error}</p>}
          </form>
        </section>
        {order && <section aria-live="polite" className="mt-6 rounded-3xl bg-white p-6 shadow-sm sm:p-10">
          <h2 className="text-2xl font-bold">Order status: {order.status}</h2>
          <p className="mt-3 break-all text-sm">{order.razorpayOrderId}</p>
          <p className="mt-2">Payment: {order.paymentStatus}</p>
          <p className="mt-2 font-bold">Total: {new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(order.totalAmount)}</p>
          {order.createdAt && <p className="mt-2">Placed: {new Date(order.createdAt).toLocaleString("en-IN")}</p>}
          <ol className="mt-6 space-y-3">{steps.map((step,index)=><li key={step} className={index<=steps.indexOf(order.status)?"font-bold text-green-700":"text-stone-500"}>{index<=steps.indexOf(order.status)?"✓":"○"} {step}</li>)}</ol>
          <p className="mt-4 text-sm text-stone-500">Select Track Order again to refresh the status.</p>
        </section>}
      </div>
    </main>
  );
}
