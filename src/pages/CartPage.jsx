import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  cloudinarySrcSet,
  optimizeCloudinaryImage,
} from "../utils/image";
import { setSeoMeta } from "../utils/seo";

const rtcPickupOnly = import.meta.env.VITE_RTC_PICKUP_ONLY === "true";

function CartPage() {

  useEffect(() => {
    setSeoMeta({
      title: "Your Cart | Sita Rama Putharekulu",
      description:
        "Review and update your selected Atreyapuram Putharekulu sweets before checkout.",
      path: "/cart",
      image: "/og-image.svg",
      noindex: true,
    });
  }, []);

  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem("cart");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  /* SAVE CART */

  useEffect(() => {

    localStorage.setItem(
      "cart",
      JSON.stringify(cart)
    );

  }, [cart]);

  /* INCREASE */

  const increaseQty = (id) => {

    setCart((currentCart) =>
      currentCart.map((item) =>
        item.id === id
          ? {
              ...item,
              quantity: item.quantity + 1,
            }
          : item
      )
    );

  };

  /* DECREASE */

  const decreaseQty = (id) => {

    setCart((currentCart) =>
      currentCart
        .map((item) =>
          item.id === id
            ? {
                ...item,
                quantity: item.quantity - 1,
              }
            : item
        )
        .filter((item) => item.quantity > 0)
    );

  };

  /* REMOVE */

  const removeItem = (id) => {

    setCart((currentCart) =>
      currentCart.filter(
        (item) => item.id !== id
      )
    );

  };

  /* CLEAR */

  const clearCart = () => {
    setCart([]);
  };

  /* TOTAL */

  const totalAmount = cart.reduce(
    (total, item) =>
      total + item.price * item.quantity,
    0
  );

  return (

    <div className="sr-commerce adaptive-section safe-bottom min-h-screen bg-[#fffaf5] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">

      <div className="responsive-shell mx-auto">

        {/* HEADER */}

          <div className="mb-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">

          <div>

            <p className="text-xs font-black uppercase tracking-[0.28em] text-orange-600">
              Shopping Cart
            </p>

            <h1 className="mt-2 fluid-heading font-black text-stone-900">
              Your Basket
            </h1>

          </div>

          <div className="flex flex-wrap items-center gap-3 sm:flex-nowrap">

            <Link
              to="/"
              className="btn btn-secondary w-full sm:w-auto text-sm"
            >
              ← Continue Shopping
            </Link>

            {cart.length > 0 && (

              <button
                onClick={clearCart}
                className="btn btn-danger w-full sm:w-auto text-sm"
              >
                Clear Cart
              </button>

            )}

          </div>

        </div>

        {/* EMPTY */}

        {cart.length === 0 ? (

          <div className="rounded-[36px] border border-orange-100 bg-white p-6 text-center shadow-sm sm:p-10 lg:p-14">

            <div className="mx-auto flex aspect-square h-20 w-20 items-center justify-center rounded-full bg-orange-50 text-4xl sm:h-24 sm:w-24 sm:text-5xl lg:h-28 lg:w-28 lg:text-6xl">
              🛒
            </div>

            <h2 className="mt-8 fluid-heading font-black text-stone-900">
              Your cart is empty
            </h2>

            <p className="mt-3 text-stone-500">
              Add delicious sweets to continue shopping.
            </p>

            <Link
              to="/"
              className="btn btn-primary mt-8 w-full sm:w-auto"
            >
              Explore Products
            </Link>

          </div>

        ) : (

          <div className="grid gap-8 xl:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)]">

            {/* CART ITEMS */}

            <div className="space-y-6">

              {cart.map((item) => (

                <div
                  key={item.id}
                  className="sr-panel flex flex-col gap-5 rounded-[32px] border border-orange-100 bg-white p-4 shadow-[0_10px_35px_rgba(249,115,22,0.06)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_20px_45px_rgba(249,115,22,0.12)] sm:flex-row sm:p-5"
                >

                  {/* IMAGE */}

                 <div className="relative overflow-hidden bg-gradient-to-b from-orange-50 to-white p-3 sm:p-4">
                  <div className="overflow-hidden rounded-[24px] bg-white">
                    <div className="fluid-image-frame w-full overflow-hidden rounded-[24px] bg-white">
                      <img
                        src={optimizeCloudinaryImage(
                          item.image || "/product-placeholder.svg",
                          420
                        )}
                        srcSet={cloudinarySrcSet(
                          item.image,
                          [240, 360, 480]
                        )}
                        sizes="(min-width: 640px) 14rem, 100vw"
                        onError={e=>{e.currentTarget.removeAttribute("srcset");if(!e.currentTarget.src.endsWith("/product-placeholder.svg"))e.currentTarget.src="/product-placeholder.svg";}}
                        alt={item.name}
                        loading="lazy"
                        decoding="async"
                        width="420"
                        height="315"
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    </div>
                  </div>
                </div>

                  {/* CONTENT */}

                  <div className="flex flex-1 flex-col justify-between">

                    {/* TOP */}

                    <div>

                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">

                        <div>

                          <h3 className="text-2xl font-black text-stone-900">
                            {item.name}
                          </h3>

                          <p className="mt-2 text-sm text-stone-500">
                            {item.sizes}
                          </p>

                        </div>

                        <button
                          onClick={() => removeItem(item.id)}
                          className="btn btn-danger w-full sm:w-auto text-sm"
                        >
                          Remove
                        </button>

                      </div>

                      {/* TAGS */}

                      <div className="mt-5 flex flex-wrap gap-2">

                        <span className="rounded-full border border-orange-100 bg-orange-50 px-3 py-1 text-xs font-bold text-orange-700">
                          Handmade
                        </span>

                        <span className="rounded-full border border-green-100 bg-green-50 px-3 py-1 text-xs font-bold text-green-700">
                          Fresh Stock
                        </span>

                        <span className="rounded-full border border-amber-100 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">
                          Premium Quality
                        </span>

                      </div>

                    </div>

                    {/* BOTTOM */}

                    <div className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">

                      {/* PRICE */}

                      <div>

                        <p className="text-4xl font-black text-orange-700">
                          ₹{item.price * item.quantity}
                        </p>

                        <p className="mt-1 text-sm text-stone-400">
                          ₹{item.price} each
                        </p>

                      </div>

                      {/* QTY */}

                      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-orange-100 bg-orange-50 px-4 py-3 sm:flex-nowrap sm:rounded-full">

                        <button
                          onClick={() => decreaseQty(item.id)}
                          className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-2xl font-black text-orange-700 shadow-sm transition hover:bg-orange-100"
                        >
                          −
                        </button>

                        <span className="w-8 text-center text-xl font-black text-stone-900">
                          {item.quantity}
                        </span>

                        <button
                          onClick={() => increaseQty(item.id)}
                          className="flex h-11 w-11 items-center justify-center rounded-full bg-orange-600 text-2xl font-black text-white shadow-md transition hover:bg-orange-700"
                        >
                          +
                        </button>

                      </div>

                    </div>

                  </div>

                </div>

              ))}

            </div>

            {/* SUMMARY */}

            <div className="sr-panel sr-summary h-fit rounded-[32px] border border-orange-100 bg-white p-7 shadow-[0_10px_35px_rgba(249,115,22,0.06)]">

              <p className="text-xs font-black uppercase tracking-[0.28em] text-orange-600">
                Order Summary
              </p>

              <h2 className="mt-2 text-3xl font-black text-stone-900">
                Payment Details
              </h2>

              <div className="mt-8 space-y-5">

                <div className="flex items-center justify-between">

                  <span className="text-stone-500">
                    Subtotal
                  </span>

                  <span className="font-black text-stone-900">
                    ₹{totalAmount}
                  </span>

                </div>

                <div className="flex items-center justify-between">

                  <span className="text-stone-500">
                    {rtcPickupOnly ? "Fulfillment" : "Delivery"}
                  </span>

                  <span className="font-black text-green-600">
                    {rtcPickupOnly ? "RTC pickup" : "FREE"}
                  </span>

                </div>

                <div className="border-t border-dashed border-orange-100 pt-5">

                  <div className="flex items-center justify-between">

                    <span className="text-lg font-bold text-stone-900">
                      Total Amount
                    </span>

                    <span className="text-4xl font-black text-orange-700">
                      ₹{totalAmount}
                    </span>

                  </div>

                </div>

              </div>

              {/* BUTTONS */}

              <div className="mt-8 space-y-4">

                <Link
                  to="/checkout"
                  className="block rounded-full bg-linear-to-r from-orange-600 to-amber-500 py-4 text-center text-lg font-black text-stone-950 shadow-lg transition hover:scale-[1.02]"
                >
                  Proceed To Checkout
                </Link>

                <Link
                  to="/"
                  className="block rounded-full border border-orange-200 bg-white py-4 text-center font-bold text-orange-700 transition hover:bg-orange-50"
                >
                  Continue Shopping
                </Link>

              </div>

              {/* FEATURES */}

              <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-3">

                <div className="rounded-2xl border border-orange-100 bg-orange-50 p-3 text-center">

                  <p className="text-2xl">
                    🔒
                  </p>

                  <p className="mt-2 text-xs font-bold text-stone-700">
                    Secure Payment
                  </p>

                </div>

                <div className="rounded-2xl border border-orange-100 bg-orange-50 p-3 text-center">

                  <p className="text-2xl">
                    🚚
                  </p>

                  <p className="mt-2 text-xs font-bold text-stone-700">
                    {rtcPickupOnly ? "RTC Parcel Pickup" : "Fast Delivery"}
                  </p>

                </div>

                <div className="rounded-2xl border border-orange-100 bg-orange-50 p-3 text-center">

                  <p className="text-2xl">
                    ⭐
                  </p>

                  <p className="mt-2 text-xs font-bold text-stone-700">
                    Premium Quality
                  </p>

                </div>

              </div>

            </div>

          </div>

        )}

      </div>

    </div>
  );
}

export default CartPage;
