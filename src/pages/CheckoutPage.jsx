import { useEffect, useState, useRef } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";


import { loadRazorpay } from "../utils/loadRazorpay";
import {
  cloudinarySrcSet,
  optimizeCloudinaryImage,
} from "../utils/image";
import { setSeoMeta } from "../utils/seo";

import { deliveryErrors, digits } from "../utils/checkoutValidation";
import { RTC_PICKUP_ROUTE, RTC_PICKUP_STATES } from "../../backend/services/rtcPickup.js";

const rtcPickupOnly = import.meta.env.VITE_RTC_PICKUP_ONLY === "true";

function CheckoutPage() {
  const navigate = useNavigate();
  const buyNow = useLocation().state?.buyNow;

  useEffect(() => {
    setSeoMeta({
      title: "Checkout | Sita Rama Putharekulu",
      description:
        "Secure checkout for authentic Atreyapuram Putharekulu. Complete your handmade sweets order and payment safely.",
      path: "/checkout",
      image: "/og-image.svg",
      noindex: true,
    });
  }, []);

  const [cart, setCart] = useState(() => {

    if (buyNow) return [{...buyNow, quantity: 1}];
    try {

      const saved =
        localStorage.getItem("cart");

      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed.filter(item => item && typeof item === "object") : [];

    } catch {

      return [];

    }

  });

  const [processing, setProcessing] =
    useState(false);

  const [customer, setCustomer] =
    useState({
      name: "",
      email: "",
      phone: "",
      address: "",
      pincode: "",
      pickupRouteId: "",
    });

  const [pickupState, setPickupState] = useState("");
  const [touched, setTouched] = useState({});
  const [paymentError, setPaymentError] = useState("");
  const [verificationPending, setVerificationPending] = useState(false);
  const busy = useRef(false);
  const errors = deliveryErrors(customer, { rtcPickupOnly });
  const valid = Object.keys(errors).length === 0;
  const release = () => { busy.current = false; setProcessing(false); };
  const API_BASE =
    import.meta.env.VITE_API_BASE ||
    (import.meta.env.DEV
      ? "http://localhost:5000"
      : "https://sita-rama-backend.onrender.com");

  const parseResponseJson = async (response) => {
    try {
      return await response.json();
    } catch {
      return null;
    }
  };

  /* TOTAL */

  const subtotal = cart.reduce(
    (total, item) =>
      total +
      item.price * item.quantity,
    0
  );

  const handlingFee =
    subtotal > 0 && subtotal < 500
      ? 15
      : subtotal >= 500
        ? 25
        : 0;

  const finalTotal =
    subtotal + handlingFee;

  /* PAYMENT */

  const handlePayment = async () => {
    if (busy.current || verificationPending || !valid || !cart.length) return;
    busy.current = true;
    setProcessing(true);
    setPaymentError("");
    let verifying = false;
    try {
      const key = import.meta.env.VITE_RAZORPAY_KEY || import.meta.env.VITE_RAZORPAY_KEY_ID;
      if (rtcPickupOnly && !import.meta.env.VITE_API_BASE) throw new Error("RTC pickup checkout needs an explicit staging API.");
      if (!key || ((rtcPickupOnly || import.meta.env.DEV) && !key.startsWith("rzp_test_"))) throw new Error("Payment configuration is unavailable or unsafe for local testing.");
      await loadRazorpay();
      const orderResponse = await fetch(API_BASE + "/api/payment/create-order", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({
          items:cart.map(item=>({id:String(item.id),quantity:item.quantity})),
          customer:rtcPickupOnly
            ? customer
            : {name:customer.name,email:customer.email,phone:customer.phone,address:customer.address,pincode:customer.pincode}
        })
      });
      const order = await parseResponseJson(orderResponse);
      if (!orderResponse.ok || !order?.id || !order?.amount) throw new Error(order?.message || "Unable to create payment order.");
      if (order.keyId && order.keyId !== key) throw new Error("Payment configuration mismatch. Contact support.");
      if (order.amount !== Math.round(finalTotal * 100)) throw new Error("Catalog prices changed. Refresh your cart before paying.");
      const razorpay = new window.Razorpay({
        key, amount:order.amount, currency:"INR", name:"Sita Rama Putharekulu",
        description:"Authentic Atreyapuram Sweets", order_id:order.id,
        handler:async response=>{
          verifying = true;
          setPaymentError("");
          try {
            const verifyResponse = await fetch(API_BASE + "/api/payment/verify", {
              method:"POST",headers:{"Content-Type":"application/json"},
              body:JSON.stringify({razorpay_order_id:response.razorpay_order_id,razorpay_payment_id:response.razorpay_payment_id,razorpay_signature:response.razorpay_signature})
            });
            const data = await parseResponseJson(verifyResponse);
            if (!verifyResponse.ok || !data?.success) throw new Error("Verification incomplete");
            if (!buyNow) localStorage.removeItem("cart");
            setCart([]);
            navigate("/success",{replace:true,state:{orderId:response.razorpay_order_id,amount:data.finalTotal,subtotal:data.subtotal,handlingFee:data.handlingFee,finalTotal:data.finalTotal,customerName:customer.name.trim(),emailSent:Boolean(data.emailSent),pickup:data.pickup}});
          } catch {
            setVerificationPending(true);
            setPaymentError("Payment confirmation is incomplete. Do not pay again. Contact support with payment ID " + response.razorpay_payment_id);
          } finally { release(); }
        },
        modal:{ondismiss:()=>{if (!verifying) release();}},
        prefill:{name:customer.name,email:customer.email,contact:customer.phone},
        theme:{color:"#ea580c"}
      });
      razorpay.on("payment.failed",()=>setPaymentError("Payment was unsuccessful. Retry inside the payment window or close it to choose another method."));
      razorpay.open();
    } catch (error) {
      setPaymentError(error?.message || "Unable to open checkout. Please try again.");
      release();
    }
  };

  return (

    <div className="sr-commerce adaptive-section safe-bottom min-h-screen bg-[#fffaf5] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">

      <div className="responsive-shell mx-auto">

        <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

          <Link
            to="/"
            className="text-orange-700 font-bold hover:text-orange-900"
          >
            ← Back To Store
          </Link>

          <h1 className="fluid-heading font-black text-stone-900">
            Checkout
          </h1>

        </div>

        <nav aria-label="Checkout progress" className="sr-steps"><Link to="/cart">Cart</Link><span aria-hidden="true">›</span><strong aria-current="step">{rtcPickupOnly ? "Pickup & payment" : "Delivery & payment"}</strong><span aria-hidden="true">›</span><span>Confirmation</span></nav>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] xl:gap-8">

          {/* LEFT */}

          <div className="sr-panel panel-shell adaptive-card p-5 sm:p-6 lg:p-8">

            <h2 className="text-2xl font-black text-stone-900 mb-6">
              Order Summary
            </h2>

            <div className="space-y-5">

              {cart.length === 0 ? (

                <div className="text-center py-16">

                  <span className="text-6xl">
                    🛒
                  </span>

                  <p className="mt-4 text-stone-500">
                    Your cart is empty
                  </p>

                </div>

              ) : (

                cart.map((item) => (

                  <div
                    key={item.id}
                    className="grid gap-4 border border-orange-100 rounded-2xl p-4 bg-orange-50/70 backdrop-blur-md sm:grid-cols-[auto,minmax(0,1fr)] sm:items-center"
                  >

                    <img
                      src={optimizeCloudinaryImage(
                        item.image || "/product-placeholder.svg",
                        240
                      )}
                      onError={e=>{e.currentTarget.onerror=null;e.currentTarget.removeAttribute("srcset");if (!e.currentTarget.src.endsWith("/product-placeholder.svg")) e.currentTarget.src="/product-placeholder.svg";}}
                      srcSet={item.image ? cloudinarySrcSet(
                        item.image,
                        [160, 240, 360]
                      ) : undefined}
                      sizes="(min-width: 640px) 7.5rem, 6.5rem"
                      alt={item.name}
                      loading="lazy"
                      decoding="async"
                      width="120"
                      height="120"
                      className="aspect-square w-full max-w-[6.5rem] rounded-2xl object-cover shadow-sm sm:max-w-[7.5rem]"
                    />

                    <div className="min-w-0">

                      <h3 className="font-bold text-stone-900">
                        {item.name}
                      </h3>

                      <p className="text-sm text-stone-500 mt-1">
                        Qty: {item.quantity}
                      </p>

                      <p className="text-xl font-black text-orange-700 mt-2">
                        ₹{item.price}
                      </p>

                    </div>

                  </div>

                ))

              )}

            </div>

            {cart.length > 0 && (

              <>

              <div className="border-t border-orange-100 mt-8 pt-6 flex items-center justify-between">

                <span className="text-lg font-semibold text-stone-600">
                  Subtotal
                </span>

                <span className="text-4xl font-black text-orange-700">
                  ₹{subtotal}
                </span>

              </div>

              <div className="flex items-center justify-between border-t border-orange-100 pt-4">

                <span className="text-lg font-semibold text-stone-600">
                  Handling Fee
                </span>

                <span className="text-2xl font-black text-orange-700">
                  ₹{handlingFee}
                </span>

              </div>

              <div className="flex items-center justify-between border-t border-orange-100 pt-4">

                <span className="text-lg font-semibold text-stone-600">
                  Final Total
                </span>

                <span className="text-4xl font-black text-orange-700">
                  ₹{finalTotal}
                </span>

              </div>

              </>

            )}

          </div>

          {/* RIGHT */}

          <div className="panel-shell adaptive-card p-5 sm:p-6 lg:p-8">

            <h2 className="text-2xl font-black text-stone-900 mb-6">
              {rtcPickupOnly ? "Contact & Pickup Details" : "Delivery Details"}
            </h2>

            <div className="space-y-5">

              <div>

                <label htmlFor="name" className="block text-xs font-bold uppercase tracking-wider text-stone-700 mb-2">
                  Full Name
                </label>

                <input
                  type="text"
                  placeholder="e.g., Hari Krishna"
                  id="name"
                  disabled={processing}
                  aria-invalid={Boolean(touched.name && errors.name)}
                  aria-describedby="name-error"
                  onBlur={()=>setTouched(old=>({...old,name:true}))}
                  maxLength={100}
                  
                  value={customer.name}
                  onChange={(e) =>
                    setCustomer({
                      ...customer,
                      name: e.target.value,
                    })
                  }
                  className="w-full rounded-2xl border border-orange-200 bg-white px-4 py-3 outline-none transition focus:border-orange-500"
                />
                {touched.name && errors.name && <p id="name-error" className="mt-2 text-sm text-red-700">{errors.name}</p>}

              </div>

              <div>

                <label htmlFor="email" className="block text-xs font-bold uppercase tracking-wider text-stone-700 mb-2">
                  Email Address
                </label>

                <input
                  type="email"
                  placeholder="e.g., example@gmail.com"
                  id="email"
                  disabled={processing}
                  aria-invalid={Boolean(touched.email && errors.email)}
                  aria-describedby="email-error"
                  onBlur={()=>setTouched(old=>({...old,email:true}))}
                  maxLength={254}
                  
                  value={customer.email}
                  onChange={(e) =>
                    setCustomer({
                      ...customer,
                      email: e.target.value,
                    })
                  }
                  className="w-full rounded-2xl border border-orange-200 bg-white px-4 py-3 outline-none transition focus:border-orange-500"
                />
                {touched.email && errors.email && <p id="email-error" className="mt-2 text-sm text-red-700">{errors.email}</p>}

              </div>

              <div>

                <label htmlFor="phone" className="block text-xs font-bold uppercase tracking-wider text-stone-700 mb-2">
                  Phone Number
                </label>

                <input
                  type="tel"
                  placeholder="e.g., 9876543210"
                  id="phone"
                  disabled={processing}
                  aria-invalid={Boolean(touched.phone && errors.phone)}
                  aria-describedby="phone-error"
                  onBlur={()=>setTouched(old=>({...old,phone:true}))}
                  maxLength={10}
                  inputMode="numeric"
                  value={customer.phone}
                  onChange={(e) =>
                    setCustomer({
                      ...customer,
                      phone: digits(e.target.value,10),
                    })
                  }
                  className="w-full rounded-2xl border border-orange-200 bg-white px-4 py-3 outline-none transition focus:border-orange-500"
                />
                {touched.phone && errors.phone && <p id="phone-error" className="mt-2 text-sm text-red-700">{errors.phone}</p>}

              </div>

              {rtcPickupOnly && (
                <div className="rounded-2xl bg-orange-50 p-4 text-stone-800">
                  <label htmlFor="pickup-state" className="block text-sm font-bold">Pickup state</label>
                  <select
                    id="pickup-state"
                    disabled={processing}
                    value={pickupState}
                    onChange={e => {setPickupState(e.target.value);setCustomer(old => ({...old,pickupRouteId:""}));}}
                    className="mb-3 mt-2 w-full rounded-xl border border-orange-200 bg-white p-3"
                  >
                    <option value="">Choose a pickup state</option>
                    {RTC_PICKUP_STATES.map(state => <option key={state} value={state}>{state}</option>)}
                  </select>
                  {pickupState === RTC_PICKUP_ROUTE.state && <>
                  <label htmlFor="pickup-route" className="block text-sm font-bold">RTC pickup destination</label>
                  <select
                    id="pickup-route"
                    disabled={processing}
                    required
                    value={customer.pickupRouteId}
                    onChange={e => setCustomer(old => ({...old,pickupRouteId:e.target.value}))}
                    className="mt-2 w-full rounded-xl border border-orange-200 bg-white p-3"
                    aria-describedby="pickup-instructions"
                  >
                    <option value="">Choose your pickup counter</option>
                    <option value={RTC_PICKUP_ROUTE.id}>{RTC_PICKUP_ROUTE.destination}</option>
                  </select>
                  </>}
                  {pickupState === "Telangana" && <p role="status" className="mt-2 text-sm">
                    No Telangana pickup counters are available for payment yet. Contact us to ask about your nearest counter.
                  </p>}
                  <p id="pickup-instructions" className="mt-2 text-sm">
                    We send parcels from {RTC_PICKUP_ROUTE.origin}. The address below is for your order record, not doorstep delivery.
                    Wait for pickup instructions before heading to the counter.
                  </p>
                </div>
              )}
              <div>

                <label htmlFor="address" className="block text-xs font-bold uppercase tracking-wider text-stone-700 mb-2">
                  {rtcPickupOnly ? "Your Address (not the pickup location)" : "Complete Delivery Address"}
                </label>

                <textarea
                  rows="4"
                  placeholder="Door Number, Street Name, Landmark, City/Village"
                  id="address"
                  disabled={processing}
                  aria-invalid={Boolean(touched.address && errors.address)}
                  aria-describedby="address-error"
                  onBlur={()=>setTouched(old=>({...old,address:true}))}
                  maxLength={500}
                  
                  value={customer.address}
                  onChange={(e) =>
                    setCustomer({
                      ...customer,
                      address: e.target.value,
                    })
                  }
                  className="w-full rounded-2xl border border-orange-200 bg-white px-4 py-3 outline-none transition focus:border-orange-500"
                />
                {touched.address && errors.address && <p id="address-error" className="mt-2 text-sm text-red-700">{errors.address}</p>}

              </div>

              <div>

                <label htmlFor="pincode" className="block text-xs font-bold uppercase tracking-wider text-stone-700 mb-2">
                  6-Digit Pincode
                </label>

                <input
                  type="text"
                  maxLength="6"
                  placeholder="e.g., 533214"
                  id="pincode"
                  disabled={processing}
                  aria-invalid={Boolean(touched.pincode && errors.pincode)}
                  aria-describedby="pincode-error"
                  onBlur={()=>setTouched(old=>({...old,pincode:true}))}
                  
                  inputMode="numeric"
                  value={customer.pincode}
                  onChange={(e) =>
                    setCustomer({
                      ...customer,
                      pincode: digits(e.target.value,6),
                    })
                  }
                  className="w-full rounded-2xl border border-orange-200 bg-white px-4 py-3 outline-none transition focus:border-orange-500"
                />
                {touched.pincode && errors.pincode && <p id="pincode-error" className="mt-2 text-sm text-red-700">{errors.pincode}</p>}

              </div>

              {paymentError && <p role="alert" className="rounded-xl bg-red-50 p-3 text-red-700">{paymentError}</p>}
              {!valid && <p className="text-sm text-stone-600">{rtcPickupOnly ? "Fill in your contact details and address, then choose an RTC pickup counter to enable payment." : "Complete all delivery details to enable payment."}</p>}
              <button
                onClick={handlePayment}
                disabled={processing || !valid || !cart.length || verificationPending}
                className="btn btn-primary w-full py-4 mt-6 text-base font-bold"
              >

                {processing ? (

                  <span className="flex items-center justify-center gap-2">

                    <svg
                      className="animate-spin h-5 w-5 text-stone-950"
                      fill="none"
                      viewBox="0 0 24 24"
                    >

                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />

                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                      />

                    </svg>

                    Processing Secure Order...

                  </span>

                ) : (

                  `Pay ₹${finalTotal}`

                )}

              </button>

            </div>

          </div>

        </div>

      </div>

    </div>

  );

}

export default CheckoutPage;
