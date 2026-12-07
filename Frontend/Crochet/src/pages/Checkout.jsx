import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../services/api";
import { RiSecurePaymentLine } from "react-icons/ri";
import { FaMapLocationDot } from "react-icons/fa6";
import { LuMapPinCheckInside } from "react-icons/lu";
import { IoCheckmarkOutline } from "react-icons/io5";
import { IoCashOutline } from "react-icons/io5";
import { MdOutlinePayment } from "react-icons/md";
import { SiRazorpay } from "react-icons/si";
import { CiDeliveryTruck } from "react-icons/ci";
import { MdOutlinePayments } from "react-icons/md";
import { IoIosArrowBack } from "react-icons/io";
import { FaCheck } from "react-icons/fa";


const EMPTY_ADDRESS = {
  fullName: "",
  phoneNumber: "",
  address: "",
  city: "",
  state: "",
  country: "",
  pincode: "",
};

const formatPrice = (amount = 0) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);

const Checkout = () => {
  const navigate = useNavigate();

  const [cart, setCart] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [selectedAddress, setSelectedAddress] = useState(null);
  const [newAddress, setNewAddress] = useState(EMPTY_ADDRESS);

  const [cartLoading, setCartLoading] = useState(true);
  const [addressLoading, setAddressLoading] = useState(true);
  const [showAddresses, setShowAddresses] = useState(false);
  const [showAddAddress, setShowAddAddress] = useState(false);

  const [savingAddress, setSavingAddress] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState("COD");
  const [paymentStage, setPaymentStage] = useState("idle");
  const [paymentResult, setPaymentResult] = useState(null);

  const cartItems = cart?.items || [];
  const subtotal = Number(cart?.totalPrice) || 0;
  const shippingPrice = Number(cart?.shippingPrice) || 0;
  const total = subtotal + shippingPrice;

  // Fetch cart and saved addresses.
  useEffect(() => {
    let active = true;

    const fetchCart = async () => {
      try {
        const response = await api.get("/cart");

        if (active) {
          setCart(response.data.cart);
        }
      } catch (error) {
        if (active) {
          toast.error(
            error.response?.data?.message || "Unable to load your cart."
          );
        }
      } finally {
        if (active) setCartLoading(false);
      }
    };

    const fetchAddresses = async () => {
      try {
        const response = await api.get("/addresses");
        const savedAddresses = response.data.addresses || [];

        if (!active) return;

        setAddresses(savedAddresses);

        const defaultAddress = savedAddresses.find(
          (address) => address.isDefault
        );

        if (defaultAddress) {
          setSelectedAddress(defaultAddress);
        } else if (savedAddresses.length === 1) {
          setSelectedAddress(savedAddresses[0]);
        }
      } catch (error) {
        if (active) {
          toast.error(
            error.response?.data?.message ||
            "Unable to load saved addresses."
          );
        }
      } finally {
        if (active) setAddressLoading(false);
      }
    };

    fetchCart();
    fetchAddresses();

    return () => {
      active = false;
    };
  }, []);

  // Load Razorpay checkout script.
  useEffect(() => {
    const scriptId = "razorpay-checkout-script";

    if (document.getElementById(scriptId)) return;

    const script = document.createElement("script");
    script.id = scriptId;
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;

    script.onerror = () => {
      console.error("Unable to load Razorpay checkout.");
    };

    document.body.appendChild(script);
  }, []);

  const handleSelectAddress = (address) => {
    setSelectedAddress(address);
    setShowAddresses(false);
  };

  const handleNewAddressChange = (event) => {
    const { name, value } = event.target;

    setNewAddress((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleAddNewAddress = async (event) => {
    event.preventDefault();

    if (savingAddress) return;

    setSavingAddress(true);

    try {
      const response = await api.post("/addresses", newAddress);
      const savedAddress = response.data.address;

      if (!savedAddress) {
        throw new Error("The server did not return the saved address.");
      }

      setAddresses((previous) => [...previous, savedAddress]);
      setSelectedAddress(savedAddress);
      setNewAddress({ ...EMPTY_ADDRESS });
      setShowAddAddress(false);
      setShowAddresses(false);

      toast.success("Address saved and selected.");
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        error.message ||
        "Unable to save address."
      );
    } finally {
      setSavingAddress(false);
    }
  };

  const handlePlaceOrder = async () => {
    if (isSubmitting) return;

    if (cartLoading || addressLoading) {
      toast.error("Please wait until checkout finishes loading.");
      return;
    }

    if (!cartItems.length) {
      toast.error("Your cart is empty.");
      return;
    }

    if (!selectedAddress) {
      toast.error("Please select a delivery address.");
      return;
    }

    const shippingAddress = {
      fullName: selectedAddress.fullName,
      phoneNumber: selectedAddress.phoneNumber,
      address: selectedAddress.address,
      city: selectedAddress.city,
      state: selectedAddress.state,
      country: selectedAddress.country,
      pincode: selectedAddress.pincode,
    };

    setIsSubmitting(true);
    setPaymentResult(null);

    // CASH ON DELIVERY
    if (paymentMethod === "COD") {
      setPaymentStage("placing");

      try {
        await api.post("/orders", {
          shippingAddress,
          paymentMethod: "COD",
        });

        setPaymentStage("idle");
        toast.success("Your order has been placed!");
        navigate("/orders");
      } catch (error) {
        setPaymentStage("idle");
        setIsSubmitting(false);

        toast.error(
          error.response?.data?.message || "Unable to place your order."
        );
      }

      return;
    }

    // ONLINE PAYMENT
    try {
      setPaymentStage("creating");

      // Your backend gets the cart from req.user.id.
      const response = await api.post("/payment/create-order");
      const razorpayOrder = response.data.order;

      if (!razorpayOrder?.id) {
        throw new Error("Unable to create the Razorpay order.");
      }

      if (!window.Razorpay) {
        throw new Error(
          "Razorpay is not ready. Please refresh and try again."
        );
      }

      const razorpayKey = import.meta.env.VITE_RAZORPAY_KEY_ID;

      if (!razorpayKey) {
        throw new Error("Razorpay key is missing from your environment.");
      }

      const razorpay = new window.Razorpay({
        key: razorpayKey,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency || "INR",

        name: "Soft Knot Crochet",
        image: "https://ik.imagekit.io/Deepuuu28/category_folder/category_image/category_1788348289463_geufP1kF32?updatedAt=1788348241124",
        description: "Your handmade crochet order",
        order_id: razorpayOrder.id,

        prefill: {
          name: shippingAddress.fullName,
          contact: shippingAddress.phoneNumber,
        },

        theme: {
          color: "#5F7355",
        },

        modal: {
          ondismiss: () => {
            setPaymentStage("idle");
            setIsSubmitting(false);
          },
        },

        handler: async (paymentResponse) => {
          setPaymentStage("verifying");

          try {
            const verificationResponse = await api.post("/payment/verify", {
              razorpay_order_id: paymentResponse.razorpay_order_id,
              razorpay_payment_id: paymentResponse.razorpay_payment_id,
              razorpay_signature: paymentResponse.razorpay_signature,
              shippingAddress,
            });

            if (!verificationResponse.data.success) {
              throw new Error("Payment verification was unsuccessful.");
            }

            setPaymentResult("success");
          } catch (error) {
            console.error("Payment verification error:", error);

            // A network error doesn't necessarily mean payment failed.
            setPaymentResult("pending");
          } finally {
            setPaymentStage("idle");
            setIsSubmitting(false);
          }
        },
      });

      razorpay.on("payment.failed", () => {
        setPaymentStage("idle");
        setIsSubmitting(false);
        setPaymentResult("failed");
      });

      setPaymentStage("idle");
      razorpay.open();
    } catch (error) {
      console.error("Online payment error:", error);

      setPaymentStage("idle");
      setIsSubmitting(false);

      toast.error(
        error.response?.data?.message ||
        error.message ||
        "Unable to start payment."
      );
    }
  };

  const isPaymentBusy = [
    "creating",
    "verifying",
    "placing",
  ].includes(paymentStage);

  return (
    <main className="min-h-screen bg-cream pb-16 pt-8 text-charcoal sm:pt-12">
      <div className="site-container">
        {/* HEADER */}
        <header className="mb-8 flex flex-col gap-4 border-b border-border pb-7 sm:mb-10 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow mb-3">SOFT KNOT CROCHET</p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl">
              Checkout
            </h1>
            <p className="mt-3 max-w-lg text-sm leading-6 text-charcoal/60 sm:text-base">
              A few final details, and your handmade favourites will be on
              their way to you.
            </p>
          </div>

          <div className="flex items-center gap-2 text-md text-sage">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-sage text-white">
              <RiSecurePaymentLine size={24} />
            </span>
            <span className="font-medium">Secure checkout</span>
          </div>
        </header>

        {cartLoading ? (
          <CheckoutSkeleton />
        ) : !cartItems.length ? (
          <section className="rounded-3xl border border-border bg-white px-6 py-16 text-center sm:px-10">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-sage-light text-sage">
              <CartIcon />
            </div>
            <h2 className="font-display text-2xl">Your cart is waiting</h2>
            <p className="mt-2 text-sm text-charcoal/60">
              Add something lovely before heading to checkout.
            </p>
            <button
              type="button"
              onClick={() => navigate("/cart")}
              className="btn-primary mt-6"
            >
              Return to cart
            </button>
          </section>
        ) : (
          <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-[minmax(0,1fr)_390px] lg:gap-10 xl:grid-cols-[minmax(0,1fr)_420px]">
            {/* LEFT COLUMN */}
            <div className="space-y-6">
              {/* DELIVERY ADDRESS */}
              <section className="overflow-hidden rounded-md border border-border bg-white">
                <div className="flex items-center justify-between gap-4 border-b border-border px-5 py-5 sm:px-7">
                  <div className="flex items-center gap-3">
                    <span className="flex h-12 w-12 items-center justify-center rounded-md bg-sage-light text-sage">
                      <FaMapLocationDot size={24} />
                    </span>
                    <div>
                      <h2 className="font-display text-xl sm:text-2xl">
                        Delivery address
                      </h2>
                      <p className="mt-1 text-xs text-charcoal/50 sm:text-sm">
                        Where should we send your order?
                      </p>
                    </div>
                  </div>

                  {!addressLoading && addresses.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddresses((previous) => !previous);
                        setShowAddAddress(false);
                      }}
                      className="shrink-0 btn-secondary text-sm font-semibold text-sage hover:text-charcoal"
                    >
                      {showAddresses ? "Close" : "Change"}
                    </button>
                  )}
                </div>

                <div className="p-5 sm:p-7">
                  {addressLoading ? (
                    <AddressSkeleton />
                  ) : (
                    <>
                      {selectedAddress && !showAddresses && (
                        <div className="rounded-md border border-sage/40 bg-sage-light/50 p-4 sm:p-5">
                          <div className="flex items-start gap-3">
                            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sage text-xs text-white">
                              <LuMapPinCheckInside size={18} />
                            </span>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="font-semibold">
                                  {selectedAddress.fullName}
                                </h3>

                                {selectedAddress.isDefault && (
                                  <span className="rounded-md bg-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-sage">
                                    Default
                                  </span>
                                )}
                              </div>

                              <p className="mt-2 text-sm leading-6 text-charcoal/70">
                                {selectedAddress.address}
                                <br />
                                {selectedAddress.city},{" "}
                                {selectedAddress.state}{" "}
                                {selectedAddress.pincode}
                                <br />
                                {selectedAddress.country}
                              </p>

                              <p className="mt-2 text-sm text-charcoal/60">
                                Phone: {selectedAddress.phoneNumber}
                              </p>
                            </div>
                          </div>
                        </div>
                      )}

                      {!selectedAddress && !showAddresses && (
                        <div className="rounded-md border border-dashed border-border bg-cream/70 p-6 text-center">
                          <p className="font-medium">
                            No delivery address selected
                          </p>
                          <p className="mt-1 text-sm text-charcoal/55">
                            Choose a saved address or add a new one.
                          </p>
                        </div>
                      )}

                      {showAddresses && (
                        <div className="space-y-3">
                          {addresses.map((address) => {
                            const selected =
                              selectedAddress?._id === address._id;

                            return (
                              <button
                                type="button"
                                key={address._id}
                                onClick={() => handleSelectAddress(address)}
                                className={`w-full rounded-md border p-4 text-left transition ${selected
                                    ? "border-sage bg-sage-light/50"
                                    : "border-border hover:border-sage/60 hover:bg-cream/60"
                                  }`}
                              >
                                <div className="flex items-start gap-3">
                                  <span
                                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${selected
                                        ? "border-sage bg-sage text-white"
                                        : "border-border bg-white"
                                      }`}
                                  >
                                    {selected && (
                                      <span className="text-xs"><IoCheckmarkOutline size={18} /></span>
                                    )}
                                  </span>

                                  <span className="min-w-0 flex-1">
                                    <span className="flex flex-wrap items-center gap-2 font-semibold">
                                      {address.fullName}
                                      {address.isDefault && (
                                        <span className="text-[10px] font-bold uppercase tracking-wide text-sage">
                                          Default
                                        </span>
                                      )}
                                    </span>

                                    <span className="mt-1 block text-sm leading-6 text-charcoal/60">
                                      {address.address}, {address.city},{" "}
                                      {address.state} {address.pincode}
                                    </span>

                                    <span className="mt-1 block text-xs text-charcoal/50">
                                      {address.phoneNumber}
                                    </span>
                                  </span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      <div className="mt-5 flex flex-wrap gap-3">


                        {addresses.length > 0 && !showAddresses && (
                          <button
                            type="button"
                            onClick={() => {
                              setShowAddresses(true);
                              setShowAddAddress(false);
                            }}
                            className="rounded-md px-4 py-3 text-sm btn-secondary font-semibold text-charcoal/65 transition  hover:text-charcoal"
                          >
                            View saved addresses
                          </button>
                        )}
                      </div>

                      {/* SEPARATE ADDRESS FORM */}

                    </>
                  )}
                </div>
              </section>

              {/* PAYMENT METHOD */}
              <section className="overflow-hidden rounded-md border border-border bg-white">
                <div className="flex items-center gap-3 border-b border-border px-5 py-5 sm:px-7">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-sage-light text-sage">
                    <MdOutlinePayment size={23} />
                  </span>
                  <div>
                    <h2 className="font-display text-xl sm:text-2xl">
                      Payment method
                    </h2>
                    <p className="mt-1 text-xs text-charcoal/50 sm:text-sm">
                      Choose how you would like to pay.
                    </p>
                  </div>
                </div>

                <div className="space-y-3 p-5 sm:p-7">
                  <PaymentOption
                    selected={paymentMethod === "COD"}
                    onClick={() => setPaymentMethod("COD")}
                    title="Cash on Delivery"
                    description="Pay when your order arrives."
                    icon={<IoCashOutline />}
                    tag="Pay later"
                  />

                  <PaymentOption
                    selected={paymentMethod === "ONLINE"}
                    onClick={() => setPaymentMethod("ONLINE")}
                    title="Pay Online"
                    description="Pay securely using Razorpay."
                    icon={<SiRazorpay />}
                    tag="Secure payment"
                  />

                  {paymentMethod === "ONLINE" && (
                    <div className="flex items-start gap-3 rounded-md bg-sage-light/60 p-4">
                      <span className="mt-0.5 text-sage">
                        <LockIcon />
                      </span>
                      <p className="text-xs leading-5 text-charcoal/65 sm:text-sm">
                        Your payment is handled by Razorpay. Keep this page
                        open while your payment is being verified.
                      </p>
                    </div>
                  )}
                </div>
              </section>
            </div>

            {/* RIGHT COLUMN: ORDER SUMMARY */}
            <aside className="lg:sticky lg:top-6">
              <section className="overflow-hidden rounded-md border border-border bg-white">
                <div className="border-b border-border px-5 py-5 sm:px-6">
                  <h2 className="font-display text-2xl">Your order</h2>
                  <p className="mt-1 text-sm text-charcoal/55">
                    {cartItems.length}{" "}
                    {cartItems.length === 1 ? "item" : "items"} in your bag
                  </p>
                </div>

                <div className="max-h-[380px] space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
                  {cartItems.map((item, index) => {
                    const product = item.product || item.productId || {};
                    const firstImage =
                      product.images?.[0] ||
                      item.images?.[0] ||
                      item.image ||
                      "";

                    const image =
                      typeof firstImage === "string"
                        ? firstImage
                        : firstImage?.url || "";

                    const name =
                      product.name || item.name || "Crochet product";
                    const quantity = Number(item.quantity) || 1;
                    const price = Number(item.priceAtAddition) || 0;

                    return (
                      <div
                        key={item._id || product._id || index}
                        className="flex gap-3"
                      >
                        <div className="relative h-[84px] w-[76px] shrink-0 overflow-hidden rounded-md bg-cream">
                          {image ? (
                            <img
                              src={image}
                              alt={name}
                              className="h-full w-full object-cover"
                              loading="lazy"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-sage">
                              <ProductIcon />
                            </div>
                          )}

                          <span className="absolute right-1 top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-cream px-1 text-[10px] font-semibold text-charcoal">
                            {quantity}
                          </span>
                        </div>

                        <div className="flex min-w-0 flex-1 flex-col justify-between py-1">
                          <div>
                            <p className="line-clamp-2 text-sm font-semibold leading-5">
                              {name}
                            </p>
                            <p className="mt-1 text-sm text-charcoal/50">
                              Qty: {quantity}
                            </p>
                          </div>

                          <p className="text-sm font-semibold">
                            {formatPrice(price * quantity)}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="border-t border-border px-5 py-5 sm:px-6">
                  <div className="space-y-3 text-sm">
                    <div className="flex items-center justify-between gap-4 text-charcoal/65">
                      <span>Subtotal</span>
                      <span className="font-medium text-charcoal">
                        {formatPrice(subtotal)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-4 text-charcoal/65">
                      <span className="flex gap-2 items-center"> Delivery<CiDeliveryTruck size={16} /></span>
                      <span
                        className={
                          shippingPrice === 0
                            ? "font-semibold text-sage"
                            : "font-medium text-charcoal"
                        }
                      >
                        {shippingPrice === 0
                          ? "Free"
                          : formatPrice(shippingPrice)}
                      </span>
                    </div>

                    <div className="my-2 border-t border-dashed border-border" />

                    <div className="flex items-end justify-between gap-4">
                      <div>
                        <p className="font-semibold">Total</p>
                        <p className="mt-1 text-xs text-charcoal/45">
                          {paymentMethod === "COD"
                            ? "Pay when delivered"
                            : "Pay securely online"}
                        </p>
                      </div>

                      <p className="font-sans text-2xl font-semibold">
                        {formatPrice(total)}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handlePlaceOrder}
                    disabled={
                      isSubmitting ||
                      isPaymentBusy ||
                      !selectedAddress ||
                      addressLoading ||
                      cartLoading
                    }
                    className="btn-primary mt-6 flex w-full items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isPaymentBusy ? (
                      <>
                        <Spinner />
                        {paymentStage === "placing"
                          ? "Placing order..."
                          : paymentStage === "verifying"
                            ? "Verifying payment..."
                            : "Preparing payment..."}
                      </>
                    ) : isSubmitting ? (
                      <>
                        <Spinner />
                        Processing...
                      </>
                    ) : paymentMethod === "COD" ? (
                      <>
                        <MdOutlinePayments size={18} />
                        Place order
                      </>

                    ) : (
                      <>
                        <RiSecurePaymentLine size={20} />
                        Continue to payment
                      </>
                    )}
                  </button>

                  {!selectedAddress && !addressLoading && (
                    <p className="mt-3 text-center text-xs text-amber-700">
                      Select or add a delivery address to continue.
                    </p>
                  )}

                  <div className="mt-5 flex items-center justify-center gap-2 text-xs text-charcoal/50">
                    <LockIcon />
                    <span>Your details are handled securely.</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => navigate("/cart")}
                    className="mt-4 flex items-center gap-2 w-full btn-secondary text-center text-sm font-semibold text-charcoal/60 transition hover:text-sage"
                  >
                    <IoIosArrowBack size={18} /> Back to cart
                  </button>
                </div>
              </section>

              <div className="mt-4 rounded-md border border-border bg-white/60 px-5 py-4">
                <p className="font-display text-lg">Handmade with love</p>
                <p className="mt-1 text-xs leading-5 text-charcoal/55">
                  Every Soft Knot Crochet piece is made with care, for little
                  moments that matter.
                </p>
              </div>
            </aside>
          </div>
        )}
      </div>

      {/* PAYMENT PROCESSING OVERLAY */}
      {isPaymentBusy && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-charcoal/40 p-5 backdrop-blur-sm">
          <div
            role="status"
            aria-live="polite"
            className="w-full max-w-sm rounded-md bg-cream px-7 py-9 text-center shadow-2xl"
          >
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-sage-light text-sage">
              <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-sage/20 border-t-sage" />
            </div>

            <h2 className="mt-6 font-display text-2xl">
              {paymentStage === "verifying"
                ? "Verifying your payment"
                : paymentStage === "placing"
                  ? "Placing your order"
                  : "Preparing secure payment"}
            </h2>

            <p className="mt-3 text-sm leading-6 text-charcoal/60">
              {paymentStage === "verifying"
                ? "Your payment response has arrived. Please wait while we confirm your order."
                : paymentStage === "placing"
                  ? "We're confirming your order details. Please don't close this page."
                  : "We're preparing your secure checkout. This should only take a moment."}
            </p>

            <div className="mt-6 h-1.5 overflow-hidden rounded-full bg-sage/10">
              <div className="h-full w-1/2 animate-pulse rounded-full bg-sage" />
            </div>

            <p className="mt-4 text-[11px] leading-5 text-charcoal/45">
              Please don't refresh or press the order button again.
            </p>
          </div>
        </div>
      )}

      {/* PAYMENT RESULT MODAL */}
      {paymentResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/50 p-4 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="payment-result-title"
            className="w-full max-w-md rounded-md bg-cream p-7 text-center shadow-2xl sm:p-9"
          >
            <div
              className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full text-2xl ${paymentResult === "success"
                  ? "bg-sage-light text-sage"
                  : paymentResult === "pending"
                    ? "bg-amber-100 text-amber-700"
                    : "bg-red-100 text-red-700"
                }`}
            >
              {paymentResult === "success"
                ? <FaCheck size={19} />
                : paymentResult === "pending"
                  ? "…"
                  : "!"}
            </div>

            <h2
              id="payment-result-title"
              className="mt-5 font-display text-2xl sm:text-3xl"
            >
              {paymentResult === "success"
                ? "Payment successful"
                : paymentResult === "pending"
                  ? "Payment status needs checking"
                  : "Payment wasn't completed"}
            </h2>

            <p className="mt-3 text-sm leading-6 text-charcoal/60">
              {paymentResult === "success"
                ? "Your payment has been verified. Thank you for supporting handmade crochet."
                : paymentResult === "pending"
                  ? "We couldn't confirm the payment right now. Check your orders before trying again, so you don't accidentally pay twice."
                  : "Your online payment wasn't completed. You can return to your cart or try again."}
            </p>

            <div className="mt-7 flex flex-col gap-3">
              {paymentResult === "success" && (
                <button
                  type="button"
                  onClick={() => navigate("/orders")}
                  className="btn-primary w-full"
                >
                  View my orders
                </button>
              )}

              {paymentResult === "pending" && (
                <button
                  type="button"
                  onClick={() => navigate("/orders")}
                  className="btn-primary w-full"
                >
                  Check my orders
                </button>
              )}

              {paymentResult === "failed" && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentResult(null);
                      setPaymentMethod("ONLINE");
                    }}
                    className="btn-primary w-full"
                  >
                    Try again
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate("/cart")}
                    className="btn-secondary w-full"
                  >
                    Return to cart
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => navigate("/")}
                className="w-full py-2 text-sm font-semibold text-charcoal/60 hover:text-sage"
              >
                Continue shopping
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};

/* ---------------- REUSABLE COMPONENTS ---------------- */

const AddressField = ({
  label,
  name,
  value,
  onChange,
  placeholder,
  required = false,
  inputMode,
}) => (
  <label className="block">
    <span className="mb-2 block text-sm font-semibold">{label}</span>
    <input
      type="text"
      name={name}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      required={required}
      inputMode={inputMode}
      autoComplete="shipping"
      className="w-full rounded-md border border-border bg-white px-4 py-3 text-sm outline-none transition placeholder:text-charcoal/35 focus:border-sage focus:ring-2 focus:ring-sage/10"
    />
  </label>
);

const PaymentOption = ({
  selected,
  onClick,
  title,
  description,
  icon,
  tag,
}) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={selected}
    className={`flex w-full items-center gap-4 rounded-md border p-4 text-left transition sm:p-5 ${selected
        ? "border-sage bg-sage-light/50"
        : "border-border bg-white hover:border-sage/50 hover:bg-cream/60"
      }`}
  >
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-sage shadow-sm">
      {icon}
    </span>

    <span className="min-w-0 flex-1">
      <span className="flex flex-wrap items-center gap-2 font-semibold">
        {title}
        <span className="rounded-full bg-white px-2 py-1 text-[9px] font-bold uppercase tracking-wide text-charcoal/50">
          {tag}
        </span>
      </span>

      <span className="mt-1 block text-xs leading-5 text-charcoal/55 sm:text-sm">
        {description}
      </span>
    </span>

    <span
      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${selected ? "border-sage bg-sage" : "border-charcoal/20 bg-white"
        }`}
    >
      {selected && <span className="h-2 w-2 rounded-full bg-white" />}
    </span>
  </button>
);

const CheckoutSkeleton = () => (
  <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-[minmax(0,1fr)_390px] lg:gap-10">
    <div className="space-y-6">
      <SkeletonCard>
        <div className="mb-6 flex items-center gap-3">
          <SkeletonBlock className="h-10 w-10 rounded-full" />
          <div className="flex-1 space-y-2">
            <SkeletonBlock className="h-5 w-44" />
            <SkeletonBlock className="h-3 w-56 max-w-full" />
          </div>
        </div>
        <AddressSkeleton />
        <SkeletonBlock className="mt-5 h-11 w-40 rounded-full" />
      </SkeletonCard>

      <SkeletonCard>
        <div className="mb-6 flex items-center gap-3">
          <SkeletonBlock className="h-10 w-10 rounded-full" />
          <div className="flex-1 space-y-2">
            <SkeletonBlock className="h-5 w-40" />
            <SkeletonBlock className="h-3 w-52 max-w-full" />
          </div>
        </div>

        <div className="space-y-3">
          <SkeletonBlock className="h-20 w-full rounded-2xl" />
          <SkeletonBlock className="h-20 w-full rounded-2xl" />
        </div>
      </SkeletonCard>
    </div>

    <SkeletonCard>
      <SkeletonBlock className="h-7 w-36" />
      <SkeletonBlock className="mt-2 h-3 w-24" />

      <div className="mt-6 space-y-5">
        {[1, 2, 3].map((item) => (
          <div key={item} className="flex gap-3">
            <SkeletonBlock className="h-[84px] w-[76px] shrink-0 rounded-xl" />
            <div className="flex-1 space-y-3 py-2">
              <SkeletonBlock className="h-4 w-4/5" />
              <SkeletonBlock className="h-3 w-1/3" />
              <SkeletonBlock className="h-4 w-1/2" />
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 space-y-4 border-t border-border pt-5">
        <SkeletonBlock className="h-4 w-full" />
        <SkeletonBlock className="h-4 w-full" />
        <SkeletonBlock className="h-7 w-full" />
        <SkeletonBlock className="h-12 w-full rounded-full" />
      </div>
    </SkeletonCard>
  </div>
);

const AddressSkeleton = () => (
  <div className="animate-pulse rounded-2xl border border-border p-4 sm:p-5">
    <div className="flex gap-3">
      <SkeletonBlock className="h-5 w-5 shrink-0 rounded-full" />
      <div className="flex-1 space-y-3">
        <SkeletonBlock className="h-4 w-36 max-w-full" />
        <SkeletonBlock className="h-3 w-4/5" />
        <SkeletonBlock className="h-3 w-3/5" />
        <SkeletonBlock className="h-3 w-2/5" />
      </div>
    </div>
  </div>
);

const SkeletonCard = ({ children }) => (
  <section className="rounded-3xl border border-border bg-white p-5 sm:p-7">
    {children}
  </section>
);

const SkeletonBlock = ({ className = "" }) => (
  <div
    className={`animate-pulse bg-stone-200/80 ${className}`}
    aria-hidden="true"
  />
);

/* ---------------- ICONS ---------------- */

const LocationIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className="h-5 w-5"
    stroke="currentColor"
    strokeWidth="1.7"
  >
    <path
      d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"
      strokeLinejoin="round"
    />
    <circle cx="12" cy="10" r="2.5" />
  </svg>
);

const PaymentIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className="h-5 w-5"
    stroke="currentColor"
    strokeWidth="1.7"
  >
    <rect x="3" y="5" width="18" height="14" rx="2.5" />
    <path d="M3 10h18M7 15h4" strokeLinecap="round" />
  </svg>
);

const CashIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className="h-5 w-5"
    stroke="currentColor"
    strokeWidth="1.7"
  >
    <rect x="3" y="6" width="18" height="12" rx="2" />
    <circle cx="12" cy="12" r="3" />
    <path d="M6 9h.01M18 15h.01" strokeLinecap="round" />
  </svg>
);

const LockIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className="h-4 w-4"
    stroke="currentColor"
    strokeWidth="1.7"
  >
    <rect x="4" y="10" width="16" height="11" rx="2" />
    <path
      d="M8 10V7a4 4 0 1 1 8 0v3"
      strokeLinecap="round"
    />
  </svg>
);

const CartIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className="h-7 w-7"
    stroke="currentColor"
    strokeWidth="1.5"
  >
    <path
      d="M3 3h2l2.2 11.2a2 2 0 0 0 2 1.6h7.9a2 2 0 0 0 2-1.6L21 8H6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="10" cy="20" r="1" />
    <circle cx="18" cy="20" r="1" />
  </svg>
);

const ProductIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className="h-7 w-7"
    stroke="currentColor"
    strokeWidth="1.5"
  >
    <path
      d="M12 21s-8-4.5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6.5-8 11-8 11Z"
      strokeLinejoin="round"
    />
  </svg>
);

const Spinner = () => (
  <span
    className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current/25 border-t-current"
    aria-hidden="true"
  />
);

export default Checkout;