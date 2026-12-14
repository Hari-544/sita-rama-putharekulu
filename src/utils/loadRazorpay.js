const RAZORPAY_SCRIPT = "https://checkout.razorpay.com/v1/checkout.js";
const LOAD_TIMEOUT_MS = 15000;

let pendingLoad;

export const loadRazorpay = () => {
  if (typeof window.Razorpay === "function") return Promise.resolve(true);
  if (pendingLoad) return pendingLoad;

  pendingLoad = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = RAZORPAY_SCRIPT;
    script.async = true;

    const finish = (error) => {
      clearTimeout(timer);
      script.onload = null;
      script.onerror = null;
      if (error) {
        script.remove();
        reject(error);
      } else {
        resolve(true);
      }
    };

    const timer = setTimeout(() => {
      finish(new Error("Razorpay checkout took too long to load. Please try again."));
    }, LOAD_TIMEOUT_MS);

    script.onload = () => {
      finish(typeof window.Razorpay === "function"
        ? null
        : new Error("Razorpay checkout did not initialize. Please try again."));
    };
    script.onerror = () => finish(new Error("Failed to load Razorpay checkout. Please try again."));

    try {
      document.body.appendChild(script);
    } catch {
      finish(new Error("Failed to load Razorpay checkout. Please try again."));
    }
  }).finally(() => {
    pendingLoad = undefined;
  });

  return pendingLoad;
};
