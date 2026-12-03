import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link } from "react-router-dom";
import { collection, getDocs } from "firebase/firestore";

import Footer from "../components/Footer";
import hero from "../assets/premiumHero.jpg";
import storyImage from "../assets/images/jaggery.jpg";
import { db } from "../firebase";
import {
  cloudinarySrcSet,
  cloudinarySquareSrcSet,
  optimizeCloudinaryImage,
  optimizeCloudinarySquareImage,
} from "../utils/image";
import {
  setPreloadImage,
  setSeoMeta,
} from "../utils/seo";

const DELIVERY_STEPS = ["Preparing", "Packed", "Shipped", "Delivered"];

const PRODUCT_CARD_BADGES = ["Handmade", "Pure Ghee"];

const currencyFormatter = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 0,
});

const pageShell = "responsive-shell";

const BRAND_PILLARS = [
  "Freshly prepared only after order",
  "No stored sweets, ever",
  "Traditional Atreyapuram preparation",
  "Pure ingredients and handcrafted quality",
];

const formatPrice = (value) => {
  const amount = Number(value);
  return currencyFormatter.format(Number.isFinite(amount) ? amount : 0);
};

const normalizeCategory = (value) => {
  if (!value) return "Traditional Putharekulu";
  return String(value).trim() || "Traditional Putharekulu";
};

const toMillis = (value) => {
  if (!value) return 0;

  if (typeof value?.toMillis === "function") {
    return value.toMillis();
  }

  if (typeof value?.seconds === "number") {
    return value.seconds * 1000;
  }

  const parsed = new Date(value).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
};

const sortProducts = (items) =>
  [...items].sort((left, right) => {
    const featuredDelta = Number(Boolean(right.featured)) - Number(Boolean(left.featured));

    if (featuredDelta !== 0) {
      return featuredDelta;
    }

    const dateDelta = toMillis(right.createdAt) - toMillis(left.createdAt);

    if (dateDelta !== 0) {
      return dateDelta;
    }

    return String(left.name || "").localeCompare(String(right.name || ""));
  });

const loadFallbackProducts = async () => {
  const { products } = await import("../data/products");
  return products.map((product) => ({
    ...product,
    id: String(product.id),
  }));
};

const scheduleIdleTask = (callback) => {
  if ("requestIdleCallback" in window) {
    const id = window.requestIdleCallback(callback, {
      timeout: 1200,
    });

    return () => window.cancelIdleCallback(id);
  }

  const id = window.setTimeout(callback, 250);
  return () => window.clearTimeout(id);
};

const getCurrentStepIndex = (status) => {
  const currentStatus = status || "Preparing";
  const index = DELIVERY_STEPS.indexOf(currentStatus);
  return index === -1 ? 0 : index;
};

const formatDate = (value) => {
  if (!value) return "Not available";

  const date = value?.toDate
    ? value.toDate()
    : value instanceof Date
      ? value
      : new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
};

function DeferredSection({
  id,
  minHeight = 720,
  rootMargin = "360px",
  render,
}) {
  const [shouldRender, setShouldRender] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (shouldRender) {
      return undefined;
    }

    const element = ref.current;

    if (!element || !("IntersectionObserver" in window)) {
      setShouldRender(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShouldRender(true);
          observer.disconnect();
        }
      },
      {
        rootMargin,
      }
    );

    observer.observe(element);

    return () => observer.disconnect();
  }, [rootMargin, shouldRender]);

  return (
    <div
      id={id}
      ref={ref}
      className="perf-deferred"
      style={{
        minHeight: shouldRender ? undefined : minHeight,
      }}
    >
      {shouldRender ? render() : null}
    </div>
  );
}

const FAQS = [
  {
    question: "Are the sweets freshly prepared?",
    answer:
      "Every order is freshly prepared only after receiving your order. We do not store previously prepared sweets, ensuring authentic taste, freshness, and premium quality.",
  },
  {
    question: "Do you store sweets before shipping?",
    answer:
      "No. We prepare sweets only after an order is placed. Our goal is to deliver freshly made traditional sweets directly to our customers.",
  },
  {
    question: "How long do Putharekulu stay fresh?",
    answer:
      "Putharekulu stay fresh for approximately 10 days when stored properly in a cool and dry place away from direct sunlight.",
  },
  {
    question: "How long does delivery take?",
    answer:
      "Delivery usually takes 3–5 business days depending on your location and courier service availability.",
  },
  {
    question: "What ingredients are used in your Putharekulu?",
    answer:
      "Our Putharekulu are prepared using premium-quality ingredients such as rice starch sheets, pure ghee, jaggery, sugar, dry fruits, and other traditional ingredients.",
  },
  {
    question: "Do you use pure ghee?",
    answer:
      "Yes. We use quality ingredients, including pure ghee in applicable varieties, to preserve the authentic traditional taste of Atreyapuram Putharekulu.",
  },
  {
    question: "Do you deliver across India?",
    answer:
      "Yes. We provide delivery services across India through trusted courier partners.",
  },
  {
    question: "Can I place bulk orders for events or gifting?",
    answer:
      "Yes. We accept bulk orders for festivals, weddings, corporate gifting, family functions, and other special occasions. For bulk orders and customized requirements, please contact us directly through WhatsApp or phone call and we will be happy to assist you.",
  },
  {
    question: "How can I track my order?",
    answer:
      "After placing an order, you can use your Order ID on the Order Tracking page to check the latest status of your order.",
  },
];

function SectionHeading({ eyebrow, title, description, action }) {
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div className="max-w-3xl">
        <span className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white/80 px-4 py-2 text-[11px] font-black uppercase tracking-[0.3em] text-orange-600 shadow-sm backdrop-blur-xl">
          {eyebrow}
        </span>

        <h2 className="sr-section-title mt-4 text-[clamp(1.95rem,4vw,3.8rem)] font-black leading-[0.95] tracking-tight text-stone-950">
          {title}
        </h2>

        {description ? (
          <p className="mt-4 max-w-2xl text-sm leading-7 text-stone-600 sm:text-base">
            {description}
          </p>
        ) : null}
      </div>

      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

function ProductSkeletonCard() {
  return (
    <article className="overflow-hidden rounded-[28px] border border-white/70 bg-white/80 shadow-[0_18px_60px_rgba(249,115,22,0.08)] backdrop-blur-xl">
      <div className="p-4">
        <div className="flex gap-2">
          <div className="h-6 w-20 animate-pulse rounded-full bg-orange-100" />
          <div className="h-6 w-16 animate-pulse rounded-full bg-orange-50" />
        </div>

        <div className="mt-4 fluid-image-frame animate-pulse rounded-[24px] bg-gradient-to-br from-orange-100 via-orange-50 to-amber-100" />

        <div className="mt-5 space-y-3">
          <div className="h-6 w-3/4 animate-pulse rounded-full bg-stone-100" />
          <div className="h-4 w-full animate-pulse rounded-full bg-stone-100" />
          <div className="h-4 w-5/6 animate-pulse rounded-full bg-stone-100" />

          <div className="flex items-center justify-between rounded-2xl border border-orange-100 bg-orange-50/70 px-4 py-3">
            <div className="h-4 w-16 animate-pulse rounded-full bg-orange-100" />
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 animate-pulse rounded-full bg-white" />
              <div className="h-5 w-5 animate-pulse rounded-full bg-orange-100" />
              <div className="h-10 w-10 animate-pulse rounded-full bg-orange-100" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="h-12 animate-pulse rounded-2xl bg-orange-100" />
            <div className="h-12 animate-pulse rounded-2xl bg-orange-50" />
          </div>
        </div>
      </div>
    </article>
  );
}

const ProductCard = memo(function ProductCard({product,quantity,onAdd,onDecrease}) {
  const available=product.stock===true;
  const image=product.image || "/product-placeholder.svg";
  return <article className="sr-product">
    <div className="sr-product-image">
      <img src={optimizeCloudinarySquareImage(image,480) || image} alt={product.name} loading="lazy" width="480" height="480" onError={e=>{if(!e.currentTarget.src.endsWith("/product-placeholder.svg"))e.currentTarget.src="/product-placeholder.svg";}} />
      {product.featured && <span className="sr-product-tag">Featured</span>}
    </div>
    <div className="sr-product-body">
      <span className="sr-kicker">{available?"Made to order":"Currently unavailable"}</span>
      <h3>{product.name}</h3>
      <p className="sr-product-description">{product.sizes || product.description || "Traditional handmade sweet"}</p>
      <strong className="sr-price">₹{formatPrice(product.price)}</strong>
      <div className="sr-quantity"><button type="button" disabled={quantity<=0} onClick={()=>onDecrease(product.id)} aria-label={"Decrease "+product.name}>−</button><span aria-live="polite">{quantity}</span><button type="button" disabled={!available || quantity>=100} onClick={()=>onAdd(product)} aria-label={"Increase "+product.name}>+</button></div>
      <button className="sr-primary" type="button" disabled={!available || quantity>=100} onClick={()=>onAdd(product)}>{quantity?"Add another":"Add to cart"}</button>
      {available && <Link className="sr-secondary" to={"/buy/"+encodeURIComponent(product.id)}>Buy now</Link>}
    </div>
  </article>;
});

function HeroSection(){
 return <section className="sr-editorial-hero">
   <div className="sr-editorial-inner">
     <div className="sr-editorial-copy">
       <p className="sr-kicker">From the heart of Atreyapuram</p>
       <h1>Tradition in<br/>every <em>bite.</em></h1>
       <p>Delicate layers. Timeless recipes. Discover authentic handmade Putharekulu, freshly prepared for your sweetest moments.</p>
       <div className="sr-hero-actions"><a className="sr-primary" href="#shop">Explore sweets →</a><Link className="sr-secondary" to="/track-order">Track order</Link></div>
     </div>
     <div className="sr-editorial-photo sr-original-hero"><img src={hero} alt="Sita Rama Putharekulu — authentic Atreyapuram style" width="960" height="720" fetchPriority="high"/><span>Handcrafted in Andhra Pradesh</span></div>
   </div>
   <div className="sr-trust-strip"><span>✦ Freshly made to order</span><span>✦ Traditional recipes</span><span>✦ Secure payments</span></div>
 </section>;
}

function FeaturedSection(){return null;}

function CategorySection({category,products,cartMap,onAdd,onDecrease}){
 return <section className="sr-collection"><h3>{category}</h3><div className="sr-product-grid">{products.map(product=><ProductCard key={product.id} product={product} quantity={cartMap.get(product.id)||0} onAdd={onAdd} onDecrease={onDecrease}/>)}</div></section>;
}

function TrackOrderSection({
  sectionId = "track-order",
  trackPhone,
  setTrackPhone,
  trackOrderId,
  setTrackOrderId,
  tracking,
  trackedOrder,
  trackError,
  hasSearched,
  onSearch,
}) {
  const currentStep = getCurrentStepIndex(trackedOrder?.status);
  const paymentBadgeClass = trackedOrder?.paymentStatus === "PAID"
    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
    : trackedOrder?.paymentStatus === "FAILED"
      ? "border-red-200 bg-red-50 text-red-700"
      : "border-amber-200 bg-amber-50 text-amber-700";

  return (
    <section id={sectionId} className="relative overflow-hidden bg-gradient-to-b from-orange-50 via-white to-orange-50 py-16 sm:py-24">
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,#fffaf5_0%,#fffdfb_18%,#fff7ef_100%)]" />
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-orange-200 to-transparent" />

      <div className={pageShell}>
        <div className="mx-auto mb-12 max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white/85 px-4 py-2 text-[11px] font-black uppercase tracking-[0.3em] text-orange-600 shadow-sm backdrop-blur-xl">
            Live tracking
          </span>

          <h2 className="mt-4 text-[clamp(2.2rem,5vw,4.4rem)] font-black leading-[0.92] tracking-tight text-stone-950">
            Track your order in real time
          </h2>

          <p className="mx-auto mt-4 max-w-3xl text-sm leading-7 text-stone-600 sm:text-base">
            Check payment status, delivery progress, and order details from the same premium homepage experience.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-[0.95fr_1.45fr]">
          <aside className="rounded-[2rem] border border-white/80 bg-white/85 p-6 shadow-[0_24px_70px_rgba(249,115,22,0.08)] backdrop-blur-xl sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-black uppercase tracking-[0.3em] text-orange-600">
                  Secure lookup
                </p>
                <h3 className="mt-2 text-[clamp(1.5rem,2.4vw,2.2rem)] font-black tracking-tight text-stone-950">
                  Find your parcel
                </h3>
              </div>

              <div className="rounded-2xl border border-orange-100 bg-orange-50 px-4 py-3 text-right">
                <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-stone-400">
                  Mobile friendly
                </p>
                <p className="mt-1 text-sm font-black text-orange-700">
                  Fast lookup
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-4">
              <div>
                <label className="mb-2 block text-xs font-black uppercase tracking-[0.22em] text-stone-700">
                  Phone Number
                </label>
                <input
                  type="text"
                  placeholder="Phone number used at checkout"
                  value={trackPhone}
                  onChange={(event) => setTrackPhone(event.target.value)}
                  className="w-full rounded-2xl border border-orange-100 bg-white px-5 py-4 outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-black uppercase tracking-[0.22em] text-stone-700">
                  Razorpay Order ID
                </label>
                <input
                  type="text"
                  placeholder="Order ID from payment"
                  value={trackOrderId}
                  onChange={(event) => setTrackOrderId(event.target.value)}
                  className="w-full rounded-2xl border border-orange-100 bg-white px-5 py-4 outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-100"
                />
              </div>

              <button
                type="button"
                onClick={onSearch}
                disabled={tracking}
                className="inline-flex w-full items-center justify-center gap-3 rounded-2xl bg-linear-to-r from-orange-600 to-amber-500 px-6 py-4 text-lg font-black text-black shadow-lg shadow-orange-200 transition duration-300 hover:-translate-y-0.5 hover:from-orange-500 hover:to-amber-400 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {tracking ? (
                  <>
                    <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    Searching...
                  </>
                ) : (
                  "Track Order"
                )}
              </button>

              <p className="text-xs leading-6 text-stone-500">
                Enter the same phone number and Razorpay order ID used during checkout.
              </p>
            </div>

            {trackError ? (
              <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
                {trackError}
              </div>
            ) : null}

            {tracking ? (
              <div className="mt-6 space-y-3 rounded-[1.5rem] border border-orange-100 bg-orange-50/60 p-4">
                <div className="h-5 w-1/2 animate-pulse rounded-full bg-orange-200" />
                <div className="h-4 w-full animate-pulse rounded-full bg-orange-100" />
                <div className="h-4 w-5/6 animate-pulse rounded-full bg-orange-100" />
                <div className="h-32 rounded-[1.25rem] bg-white/80" />
              </div>
            ) : null}

            {!tracking && !trackedOrder && !trackError ? (
              <div className="mt-6 rounded-[1.5rem] border border-dashed border-orange-200 bg-orange-50/60 p-6 text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-white text-3xl shadow-sm">
                  🧡
                </div>
                <h4 className="mt-4 text-lg font-black text-stone-950">
                  Ready to track
                </h4>
                <p className="mt-2 text-sm leading-6 text-stone-500">
                  Your order timeline will appear here once a valid order is found.
                </p>
              </div>
            ) : null}
          </aside>

          <article className="rounded-[2rem] border border-white/80 bg-white/90 p-5 shadow-[0_24px_70px_rgba(249,115,22,0.08)] backdrop-blur-xl sm:p-6 lg:p-8">
            {tracking ? (
              <div className="space-y-5 rounded-[1.75rem] border border-orange-100 bg-gradient-to-b from-orange-50 to-white p-6">
                <div className="h-8 w-2/5 animate-pulse rounded-full bg-orange-100" />
                <div className="h-5 w-1/4 animate-pulse rounded-full bg-orange-100" />
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="h-20 animate-pulse rounded-2xl bg-white" />
                  <div className="h-20 animate-pulse rounded-2xl bg-white" />
                </div>
                <div className="h-44 animate-pulse rounded-[1.5rem] bg-white" />
              </div>
            ) : !trackedOrder ? (
              <div className="flex min-h-[420px] flex-col items-center justify-center rounded-[1.5rem] border border-dashed border-orange-200 bg-gradient-to-b from-orange-50/70 to-white p-8 text-center">
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-white text-4xl shadow-sm">
                  📍
                </div>
                <h3 className="mt-5 text-[clamp(1.5rem,2.8vw,2.2rem)] font-black text-stone-950">
                  {hasSearched ? "No Order Found" : "Search for an order"}
                </h3>
                <p className="mt-3 max-w-md text-sm leading-7 text-stone-500">
                  {hasSearched
                    ? "Try again with the exact phone number and Razorpay order ID used at checkout."
                    : "Enter your phone number and Razorpay order ID to see the live delivery progress, order details, and products."}
                </p>
              </div>
            ) : (
              <div className="space-y-8">
                <div className="overflow-hidden rounded-[1.75rem] border border-orange-100 bg-gradient-to-br from-orange-50 via-white to-amber-50 p-5 shadow-sm sm:p-6">
                  <div className="flex flex-col gap-6 xl:flex-row xl:items-start xl:justify-between">
                    <div className="space-y-4">
                      <div>
                        <p className="text-[11px] font-black uppercase tracking-[0.3em] text-orange-600">
                          Order overview
                        </p>
                        <h3 className="mt-2 text-[clamp(1.8rem,3vw,2.7rem)] font-black tracking-tight text-stone-950">
                          {trackedOrder.customerName || "Customer"}
                        </h3>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="rounded-2xl bg-white/90 px-4 py-3 shadow-sm ring-1 ring-orange-100">
                          <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-stone-400">
                            Phone Number
                          </p>
                          <p className="mt-1 text-sm font-semibold text-stone-950">
                            {trackedOrder.phone || "Not available"}
                          </p>
                        </div>

                        <div className="rounded-2xl bg-white/90 px-4 py-3 shadow-sm ring-1 ring-orange-100">
                          <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-stone-400">
                            Created Date
                          </p>
                          <p className="mt-1 text-sm font-semibold text-stone-950">
                            {formatDate(trackedOrder.createdAt)}
                          </p>
                        </div>

                        <div className="rounded-2xl bg-white/90 px-4 py-3 shadow-sm ring-1 ring-orange-100 sm:col-span-2">
                          <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-stone-400">
                            Delivery Address
                          </p>
                          <p className="mt-1 text-sm font-semibold leading-6 text-stone-950">
                            {trackedOrder.address || "Not available"}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2 xl:min-w-[260px] xl:grid-cols-1">
                      <div className="rounded-2xl bg-white/95 px-4 py-4 shadow-sm ring-1 ring-orange-100">
                        <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-stone-400">
                          Order ID
                        </p>
                        <p className="mt-1 break-all text-sm font-black text-stone-950">
                          {trackedOrder.razorpayOrderId || trackedOrder.id}
                        </p>
                      </div>

                      <div className="rounded-2xl bg-white/95 px-4 py-4 shadow-sm ring-1 ring-orange-100">
                        <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-stone-400">
                          Order Amount
                        </p>
                        <p className="mt-1 text-3xl font-black tracking-tight text-orange-700">
                          ₹{formatPrice(trackedOrder.totalAmount)}
                        </p>
                      </div>

                      <div className={`rounded-2xl border px-4 py-4 shadow-sm ${paymentBadgeClass}`}>
                        <p className="text-[10px] font-bold uppercase tracking-[0.24em] opacity-70">
                          Payment Status
                        </p>
                        <p className="mt-1 text-sm font-black">
                          {trackedOrder.paymentStatus || "PENDING"}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="rounded-[1.75rem] border border-orange-100 bg-white p-5 shadow-sm sm:p-6">
                  <div className="mb-6 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-[11px] font-black uppercase tracking-[0.3em] text-orange-600">
                        Delivery progress
                      </p>
                      <h4 className="mt-2 text-[clamp(1.35rem,2.2vw,2rem)] font-black text-stone-950">
                        Live status
                      </h4>
                    </div>

                    <div className="rounded-full bg-orange-50 px-4 py-2 text-sm font-bold text-orange-700">
                      Current: {trackedOrder.status || "Preparing"}
                    </div>
                  </div>

                  <div className="relative">
                    <div className="absolute left-4 right-4 top-4 hidden h-0.5 bg-stone-200 sm:block" />

                    <div className="grid gap-4 sm:grid-cols-4 sm:gap-2">
                      {DELIVERY_STEPS.map((step, index) => {
                        const isCompleted = index < currentStep;
                        const isActive = index === currentStep;
                        const isFuture = index > currentStep;

                        return (
                          <div
                            key={step}
                            className="relative z-10 flex flex-col items-start gap-3 rounded-[1.25rem] border border-orange-100 bg-orange-50/30 p-4 sm:items-center sm:text-center"
                          >
                            <div
                              className={`flex h-11 w-11 items-center justify-center rounded-full border-2 text-sm font-black transition ${isCompleted
                                ? "border-emerald-500 bg-emerald-500 text-white shadow-[0_0_0_8px_rgba(16,185,129,0.12)]"
                                : isActive
                                  ? "border-orange-600 bg-orange-600 text-white shadow-[0_0_0_8px_rgba(249,115,22,0.16)]"
                                  : "border-stone-300 bg-white text-stone-400"
                                }`}
                            >
                              {isCompleted ? "✓" : index + 1}
                            </div>

                            <div className="space-y-1 sm:max-w-[120px]">
                              <p className={`text-sm font-black ${isActive ? "text-stone-950" : isCompleted ? "text-emerald-700" : "text-stone-500"}`}>
                                {step}
                              </p>
                              <p className={`text-xs leading-5 ${isFuture ? "text-stone-400" : "text-stone-500"}`}>
                                {isCompleted ? "Completed" : isActive ? "In progress" : "Pending"}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="rounded-[1.75rem] border border-orange-100 bg-white p-5 shadow-sm sm:p-6">
                  <div className="mb-5 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-[11px] font-black uppercase tracking-[0.3em] text-orange-600">
                        Products
                      </p>
                      <h4 className="mt-2 text-[clamp(1.35rem,2.2vw,2rem)] font-black text-stone-950">
                        Ordered items
                      </h4>
                    </div>

                    <div className="rounded-full bg-orange-50 px-4 py-2 text-sm font-bold text-orange-700">
                      {trackedOrder.products?.length || 0} item(s)
                    </div>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-1">
                    {trackedOrder.products?.map((product, index) => (
                      <article
                        key={`${product.name || "item"}-${index}`}
                        className="group overflow-hidden rounded-3xl border border-orange-100 bg-gradient-to-br from-white to-orange-50/60 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(249,115,22,0.12)]"
                      >
                        <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                          <div className="fluid-image-frame w-full overflow-hidden rounded-2xl bg-orange-100 sm:w-24 sm:flex-shrink-0">
                            <img
                              src={optimizeCloudinarySquareImage(
                                product.image || hero,
                                200
                              )}
                              srcSet={cloudinarySquareSrcSet(
                                product.image,
                                [160, 200, 320]
                              )}
                              sizes="(min-width: 640px) 6rem, 100vw"
                              alt={product.name || "Order item"}
                              loading="lazy"
                              decoding="async"
                              width="240"
                              height="180"
                              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                            />
                          </div>

                          <div className="min-w-0 flex-1 space-y-2">
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                              <div>
                                <h5 className="text-lg font-black text-stone-950">
                                  {product.name}
                                </h5>
                                <p className="mt-1 text-sm text-stone-500">
                                  Quantity and item price
                                </p>
                              </div>

                              <div className="rounded-full bg-orange-100 px-3 py-1 text-xs font-black uppercase tracking-[0.18em] text-orange-700">
                                Qty {product.quantity}
                              </div>
                            </div>

                            <div className="flex items-center justify-between gap-3 border-t border-dashed border-orange-100 pt-3">
                              <p className="text-sm font-semibold text-stone-500">
                                Unit Price
                              </p>
                              <p className="text-xl font-black text-orange-700">
                                ₹{formatPrice(product.price)}
                              </p>
                            </div>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </article>
        </div>
      </div>
    </section>
  );
}

function HomePage() {
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);

  const [cart, setCart] = useState(() => {
    try {
      const savedCart = localStorage.getItem("cart");
      return savedCart ? JSON.parse(savedCart) : [];
    } catch {
      return [];
    }
  });

  const [trackPhone, setTrackPhone] = useState("");
  const [trackOrderId, setTrackOrderId] = useState("");
  const [tracking, setTracking] = useState(false);
  const [trackedOrder, setTrackedOrder] = useState(null);
  const [trackError, setTrackError] = useState("");
  const [hasSearched, setHasSearched] = useState(false);

  const cartMap = useMemo(
    () => new Map(cart.map((item) => [item.id, item.quantity])),
    [cart]
  );

  const totalCartCount = useMemo(
    () => cart.reduce((count, item) => count + item.quantity, 0),
    [cart]
  );

  useEffect(() => {
    const cleanupPreload = setPreloadImage({
      id: "home-hero-preload",
      href: hero,
      type: "image/jpeg",
    });

    setSeoMeta({
      title: "Sita Rama Putharekulu | Authentic Atreyapuram Putharekulu Online",
      description:
        "Buy authentic handmade Atreyapuram Putharekulu online. Freshly prepared homemade sweets made only after order using pure ghee, jaggery, and premium ingredients.",
      path: "/",
      image: "/og-image.svg",
      keywords:
        "Atreyapuram Putharekulu, homemade sweets, Andhra sweets, traditional sweets, pure ghee sweets, online sweets delivery, handmade sweets, freshly prepared sweets, authentic Atreyapuram Putharekulu, traditional handmade sweets",
    });

    return () => cleanupPreload();
  }, []);

  const normalizedProducts = useMemo(() => sortProducts(products), [products]);

  const featuredProducts = useMemo(
    () => normalizedProducts.filter((product) => product.featured),
    [normalizedProducts]
  );

  const categorySections = useMemo(() => {
    const grouped = new Map();

    normalizedProducts.forEach((product) => {
      const category = normalizeCategory(product.category);

      if (!grouped.has(category)) {
        grouped.set(category, []);
      }

      grouped.get(category).push(product);
    });

    return Array.from(grouped.entries()).map(([category, items]) => ({
      category,
      items,
    }));
  }, [normalizedProducts]);

  useEffect(() => {
    localStorage.setItem("cart", JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    let isActive = true;
    let cancelIdleTask = () => {};

    const loadProducts = async () => {
      try {
        const snapshot = await getDocs(
          collection(db, "products")
        );

        if (!isActive) {
          return;
        }

        setProducts(
          snapshot.docs.map((document) => ({
            ...document.data(),
            id: document.id,
          }))
        );
      } catch (setupError) {
        console.error("Failed to load products:", setupError);

        const fallback = await loadFallbackProducts();

        if (isActive) {
          setProducts(fallback.map(product=>({...product,stock:false})));
        }
      } finally {
        if (isActive) {
          setProductsLoading(false);
        }
      }
    };

    cancelIdleTask = scheduleIdleTask(loadProducts);

    return () => {
      isActive = false;
      cancelIdleTask();
    };
  }, []);

  const addToCart = useCallback((product) => {
    if (product.stock === false) {
      return;
    }

    setCart((currentCart) => {
      const existingItem = currentCart.find((item) => item.id === product.id);

      if (existingItem) {
        return currentCart.map((item) =>
          item.id === product.id
            ? {
                ...item,
                quantity: item.quantity + 1,
              }
            : item
        );
      }

      return [
        ...currentCart,
        {
          ...product,
          quantity: 1,
        },
      ];
    });
  }, []);

  const decreaseQty = useCallback((id) => {
    setCart((currentCart) => {
      const itemExists = currentCart.find((item) => item.id === id);

      if (!itemExists) {
        return currentCart;
      }

      return currentCart
        .map((item) =>
          item.id === id
            ? {
                ...item,
                quantity: item.quantity - 1,
              }
            : item
        )
        .filter((item) => item.quantity > 0);
    });
  }, []);

  const searchTrackedOrder = async () => {
    try {
      const sanitizedPhone = trackPhone.trim();
      const sanitizedOrderId = trackOrderId.trim();

      if (!sanitizedPhone || !sanitizedOrderId) {
        setTrackedOrder(null);
        setTrackError("Enter both phone number and Razorpay order ID");
        setHasSearched(true);
        return;
      }

      setTracking(true);
      setTrackError("");
      setTrackedOrder(null);
      setHasSearched(true);

      const api = import.meta.env.VITE_API_BASE || (import.meta.env.DEV ? "http://localhost:5000" : "https://sita-rama-backend.onrender.com");
      const response = await fetch(api+"/api/order/track",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({phone:sanitizedPhone,orderId:sanitizedOrderId})});
      if (!response.ok && response.status!==404) throw new Error("Tracking unavailable");
      const foundOrder = response.ok ? await response.json() : null;

      if (foundOrder) {
        setTrackedOrder(foundOrder);
      } else {
        setTrackError("Order not found");
      }
    } catch {
      setTrackError("Something went wrong");
    } finally {
      setTracking(false);
    }
  };

  return (
    <div className="sr-store min-h-screen overflow-x-hidden bg-[#fffaf5]">
      <header className="sr-header sticky top-0 z-50 border-b border-orange-100/80 bg-white/88 shadow-[0_10px_30px_rgba(249,115,22,0.06)] backdrop-blur-xl">
        <div className={`${pageShell} flex items-center justify-between py-4 sm:py-5`}>
          <Link to="/" className="leading-none transition hover:opacity-90">
            <span className="block sr-brand text-[clamp(1.1rem,2vw,1.75rem)]">
              SITA RAMA
            </span>

            <span className="text-[10px] font-black uppercase tracking-[0.34em] text-orange-600 sm:text-xs">
              Putharekulu
            </span>
          </Link>

          <nav className="flex items-center gap-2 sm:gap-3">
            <a
              href="#shop"
              className="hidden rounded-full px-4 py-2 text-sm font-bold text-stone-600 transition hover:bg-orange-50 hover:text-orange-700 md:inline-flex"
            >
              Shop
            </a>

            <a
              href="/track-order"
              className="hidden rounded-full px-4 py-2 text-sm font-bold text-stone-600 transition hover:bg-orange-50 hover:text-orange-700 md:inline-flex"
            >
              Track
            </a>

            <Link
              to="/reviews"
              className="hidden rounded-full px-4 py-2 text-sm font-bold text-stone-600 transition hover:bg-orange-50 hover:text-orange-700 lg:inline-flex"
            >
              Reviews
            </Link>

            <Link
              to="/cart"
              className="inline-flex items-center gap-2 rounded-full bg-linear-to-r from-orange-600 to-amber-500 px-4 py-2.5 text-sm font-black text-stone-950 shadow-lg shadow-orange-200 transition duration-300 hover:-translate-y-0.5 hover:from-orange-500 hover:to-amber-400 sm:px-5"
            >
              Cart
              <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-black text-orange-700">
                {totalCartCount}
              </span>
            </Link>
          </nav>
        </div>
      </header>

      <HeroSection
        totalProducts={normalizedProducts.length}
        featuredCount={featuredProducts.length}
        categoryCount={categorySections.length}
        totalCartCount={totalCartCount}
      />

      <main>
        <FeaturedSection
          products={featuredProducts}
          loading={productsLoading}
          cartMap={cartMap}
          onAdd={addToCart}
          onDecrease={decreaseQty}
        />

        <section id="shop" className="sr-shop scroll-mt-24">
            <>
              {productsLoading ? (
                <section className="py-10 sm:py-12 lg:py-14">
                  <div className={pageShell}>
                    <SectionHeading
                      eyebrow="Shop by category"
                      title="Signature Collection"
                      description="Our handcrafted sweets are loading."
                    />

                    <div className="mt-8 grid gap-6 [grid-template-columns:repeat(auto-fit,minmax(min(100%,18rem),1fr))]">
                      {Array.from({ length: 2 }).map((_, index) => (
                        <ProductSkeletonCard key={index} />
                      ))}
                    </div>
                  </div>
                </section>
              ) : categorySections.length ? (
                <section className="py-10 sm:py-12 lg:py-14">
                  <div className={pageShell}>
                    <SectionHeading
                      eyebrow="Shop by category"
                      title="Signature Collection"
                      description="Find your favourite traditional sweet, freshly prepared for you."
                    />

                    <div className="mt-8 grid grid-cols-1 gap-8">
                      {categorySections.map((section) => (
                        <CategorySection
                          key={section.category}
                          category={section.category}
                          products={section.items}
                          cartMap={cartMap}
                          onAdd={addToCart}
                          onDecrease={decreaseQty}
                        />
                      ))}
                    </div>
                  </div>
                </section>
              ) : (
                <section className="py-12 sm:py-16">
                  <div className={pageShell}>
                    <div className="rounded-[2rem] border border-dashed border-orange-200 bg-white/85 p-8 text-center shadow-[0_20px_60px_rgba(249,115,22,0.08)] backdrop-blur-xl sm:p-12">
                      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-orange-50 text-3xl shadow-sm">
                        🍬
                      </div>
                      <h2 className="mt-5 text-2xl font-black text-stone-950">
                        No products available yet
                      </h2>
                      <p className="mt-3 text-sm leading-7 text-stone-500">
                        Please check back soon for our sweets.
                      </p>
                    </div>
                  </div>
                </section>
              )}
            </>
        </section>

        <section className="py-10 sm:py-14 lg:py-16 scroll-mt-24">
          <div className={pageShell}>
            <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr] lg:items-center xl:gap-10">
              <div className="overflow-hidden rounded-[2rem] border border-white/80 bg-white/90 p-3 shadow-[0_20px_70px_rgba(249,115,22,0.08)] backdrop-blur-xl sm:p-4">
                <div className="fluid-image-frame overflow-hidden rounded-[1.5rem] bg-orange-50">
                  <img
                    src={storyImage}
                    alt="Freshly prepared Atreyapuram Putharekulu sweets"
                    loading="lazy"
                    decoding="async"
                    width="960"
                    height="720"
                    className="h-full w-full object-cover transition duration-500 hover:scale-105"
                  />
                </div>
              </div>

              <div className="space-y-5 rounded-[2rem] border border-orange-100 bg-gradient-to-br from-white via-orange-50/60 to-amber-50/40 p-6 shadow-[0_20px_70px_rgba(249,115,22,0.08)] sm:p-8 lg:p-10">
                <SectionHeading
                  eyebrow="Brand Story"
                  title="Why Choose Sita Rama Putharekulu"
                  description="Rooted in Atreyapuram, our sweets are handcrafted using traditional recipes and prepared fresh for every order."
                />

                <p className="text-sm leading-7 text-stone-600 sm:text-base">
                  Made with care, for everyday joy and special celebrations.
                </p>

                <div className="grid gap-3 sm:grid-cols-2">
                  {BRAND_PILLARS.map((pillar) => (
                    <div
                      key={pillar}
                      className="flex items-start gap-3 rounded-2xl border border-orange-100 bg-white/90 px-4 py-4 shadow-sm"
                    >
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-orange-100 text-sm font-black text-orange-700">
                        ✓
                      </span>
                      <p className="text-sm font-semibold leading-6 text-stone-700">
                        {pillar}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <section className="sr-faq bg-gradient-to-b from-white to-orange-50 py-10 sm:py-14 scroll-mt-24">
        <div className={pageShell}>
          <div className="mx-auto max-w-4xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white px-4 py-2 text-[11px] font-black uppercase tracking-[0.3em] text-orange-600 shadow-sm">
              FAQ
            </span>

            <h2 className="mt-4 text-[clamp(2rem,4vw,3.5rem)] font-black text-stone-950">
              Frequently Asked Questions
            </h2>

            <p className="mt-4 text-stone-600 leading-7">
              Everything you need to know about our freshly prepared homemade Atreyapuram Putharekulu.
            </p>
          </div>

          <div className="mx-auto mt-6 max-w-3xl space-y-2">
            {FAQS.map((faq) => (
              <details
                key={faq.question}
                className="group overflow-hidden rounded-3xl border border-orange-100 bg-white shadow-sm transition hover:shadow-md"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-4 py-3 font-semibold text-stone-900 sm:px-6">
                  <span className="text-sm leading-6 sm:text-base">{faq.question}</span>

                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange-50 text-2xl text-orange-600 transition duration-300 group-open:rotate-45 group-open:bg-orange-100">
                    +
                  </span>
                </summary>

                <div className="px-5 pb-5 sm:px-6 sm:pb-6">
                  <p className="rounded-2xl bg-orange-50/70 px-4 py-4 text-sm leading-7 text-stone-600 sm:text-base">
                    {faq.answer}
                  </p>
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>

      <nav className="sr-mobile-nav fixed bottom-4 left-4 right-4 z-50 rounded-full border border-orange-100 bg-white/95 px-3 py-2 shadow-[0_18px_50px_rgba(249,115,22,0.18)] backdrop-blur-xl md:hidden">
        <div className="grid grid-cols-4 gap-2 text-center text-[11px] font-bold text-stone-600">
          <a href="#" className="flex flex-col items-center gap-1 rounded-full px-2 py-2 transition hover:bg-orange-50 hover:text-orange-700">
            <span className="text-base">🏠</span>
            Home
          </a>

          <a href="#shop" className="flex flex-col items-center gap-1 rounded-full px-2 py-2 transition hover:bg-orange-50 hover:text-orange-700">
            <span className="text-base">▦</span>
            Shop
          </a>

          <a href="/track-order" className="flex flex-col items-center gap-1 rounded-full px-2 py-2 transition hover:bg-orange-50 hover:text-orange-700">
            <span className="text-base">📦</span>
            Track
          </a>

          <Link to="/cart" className="flex flex-col items-center gap-1 rounded-full px-2 py-2 transition hover:bg-orange-50 hover:text-orange-700">
            <span className="text-base">🛒</span>
            Cart
          </Link>
        </div>
      </nav>

      

      <Footer />
    </div>
  );
}

export default HomePage;
