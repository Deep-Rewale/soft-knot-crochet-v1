import { useEffect, useRef, useState } from "react";
import api from "../services/api";

const paymentKey = import.meta.env.VITE_RAZORPAY_KEY_ID;
let sdkRequest;

function loadRazorpay() {
  if (typeof window.Razorpay === "function") return Promise.resolve(window.Razorpay);
  if (sdkRequest) return sdkRequest;

  sdkRequest = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;

    function finish() {
      window.clearTimeout(timeout);
      script.onload = null;
      script.onerror = null;
      if (typeof window.Razorpay === "function") {
        resolve(window.Razorpay);
      } else {
        script.remove();
        reject(new Error("The secure payment window couldn’t load. Please try again."));
      }
    }

    const timeout = window.setTimeout(finish, 10000);
    script.onload = finish;
    script.onerror = finish;
    document.head.appendChild(script);
  }).finally(() => { sdkRequest = null; });

  return sdkRequest;
}

export default function useCheckoutPayment({ expireSession, refreshCart }) {
  const active = useRef(null);
  const [stage, setStage] = useState("idle");
  const [result, setResult] = useState(null);
  const [notice, setNotice] = useState("");

  useEffect(() => () => {
    const attempt = active.current;
    active.current = null;
    attempt?.request.abort();
    if (attempt?.phase === "open") attempt.checkout?.close?.();
  }, []);

  async function start({ address, total }) {
    if (active.current || result) return;
    const attempt = { phase: "creating", request: new AbortController() };
    active.current = attempt;
    setNotice("");
    setStage("creating");

    function finish(nextResult = null) {
      if (active.current !== attempt) return;
      attempt.phase = "finished";
      if (!nextResult) active.current = null;
      setStage("idle");
      setResult(nextResult);
    }

    try {
      if (!paymentKey) throw new Error("Online payment is unavailable. Please try again later.");
      const Razorpay = await loadRazorpay();
      if (active.current !== attempt) return;

      const { data } = await api.post("/payment/create-order", undefined, {
        signal: attempt.request.signal, timeout: 15000,
      });
      if (active.current !== attempt) return;
      const order = data?.order;
      const amount = Number(order?.amount);
      if (data?.success !== true || !order?.id || !Number.isSafeInteger(amount) || amount <= 0 || order.currency !== "INR") {
        throw new Error("We couldn’t confirm the payment details. Please try again.");
      }
      if (amount !== Math.round(total * 100)) {
        refreshCart();
        throw new Error("Your order total changed. Review the refreshed total before trying again.");
      }

      const shippingAddress = {
        fullName: address.fullName,
        phoneNumber: address.phoneNumber,
        address: address.address,
        city: address.city,
        state: address.state,
        country: address.country,
        pincode: address.pincode,
      };

      const checkout = new Razorpay({
        key: paymentKey,
        amount,
        currency: order.currency,
        order_id: order.id,
        name: "Soft Knot Crochet",
        image: "https://ik.imagekit.io/Deepuuu28/category_folder/category_image/category_1788348289463_geufP1kF32?updatedAt=1788348241124",
        description: "Your handmade crochet order",
        prefill: { name: shippingAddress.fullName, contact: shippingAddress.phoneNumber },
        theme: { color: "#5F7355" },
        retry: { enabled: false },
        modal: {
          ondismiss() {
            if (active.current !== attempt || attempt.phase !== "open") return;
            setNotice("The payment window was closed. You can continue when you’re ready.");
            finish();
          },
        },
        async handler({ razorpay_order_id, razorpay_payment_id, razorpay_signature } = {}) {
          if (active.current !== attempt || attempt.phase !== "open") return;
          if (razorpay_order_id !== order.id || !razorpay_payment_id || !razorpay_signature) {
            finish({ type: "pending" });
            return;
          }
          attempt.phase = "verifying";
          setStage("verifying");
          try {
            const { data: verification } = await api.post("/payment/verify", {
              razorpay_order_id, razorpay_payment_id, razorpay_signature, shippingAddress,
            }, { timeout: 20000 });
            if (active.current !== attempt) return;
            if (verification?.success !== true) throw new Error("Unconfirmed payment");
            finish({ type: "success" });
            refreshCart();
          } catch (error) {
            // A verification error does not prove that the payment failed.
            if (active.current !== attempt) return;
            const expired = error.response?.status === 401;
            finish({
              type: "pending",
              message: expired ? "Your session expired during verification. Sign in and check your orders before trying again." : undefined,
            });
            if (expired) expireSession();
          }
        },
      });

      attempt.checkout = checkout;
      checkout.on("payment.failed", () => {
        if (active.current !== attempt || attempt.phase !== "open") return;
        finish({ type: "failed" });
        checkout.close?.();
      });
      attempt.phase = "open";
      setStage("open");
      checkout.open();
    } catch (error) {
      if (active.current !== attempt) return;
      if (error.response?.status === 401) {
        finish();
        expireSession();
        return;
      }
      const message = error.response?.data?.message;
      finish({
        type: "initialization",
        message: typeof message === "string" ? message
          : error.isAxiosError ? "We couldn’t connect to secure payment. Please try again."
            : error.message,
      });
    }
  }

  function dismissResult() {
    active.current = null;
    setResult(null);
  }

  return { stage, result, notice, start, dismissResult };
}
