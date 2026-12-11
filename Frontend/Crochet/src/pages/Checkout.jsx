import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Dialog } from "@base-ui/react/dialog";
import { AlertCircle, ArrowUpRight, Clock3, ShieldCheck } from "lucide-react";
import { useReducedMotion } from "motion/react";
import api from "../services/api";
import { useAuth } from "../context/useAuth";
import CartNumber from "../components/Cart/CartNumber";
import { readBag } from "../components/Cart/useShoppingBag";
import CheckoutAction from "../components/common/CheckoutAction";
import useCheckoutPayment from "./useCheckoutPayment";
import { RiSecurePaymentLine } from "react-icons/ri";
import { LuMapPinCheckInside } from "react-icons/lu";
import { IoCheckmarkOutline } from "react-icons/io5";
import { SiRazorpay } from "react-icons/si";
import { CiDeliveryTruck } from "react-icons/ci";
import { IoIosArrowBack } from "react-icons/io";
import "./checkout.css";

const checkoutLogin = { returnToCheckout: true };

async function readAddresses(signal) {
  const { data } = await api.get("/addresses", { signal, timeout: 10000 });
  if (!Array.isArray(data?.addresses)) throw new Error("Invalid address response");
  return data.addresses;
}

function useCheckoutRead(user, read, expireSession) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!user) return;
    const request = new AbortController();
    read(request.signal).then((data) => {
      if (!request.signal.aborted) setResult({ user, attempt, status: "ready", data });
    }).catch((error) => {
      if (request.signal.aborted) return;
      if (error.response?.status === 401) expireSession();
      else setResult({ user, attempt, status: "error" });
    });
    return () => request.abort();
  }, [user, attempt, read, expireSession]);

  const current = result?.user === user && result?.attempt === attempt ? result : null;
  return {
    status: current?.status ?? "loading",
    data: current?.data,
    retry: () => setAttempt((previous) => previous + 1),
  };
}

const formatPrice = (amount = 0) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);

const Checkout = () => {
  const navigate = useNavigate();
  const { user, sessionStatus, getCurrentUser, expireSession } = useAuth();
  const cartRead = useCheckoutRead(user, readBag, expireSession);
  const addressRead = useCheckoutRead(user, readAddresses, expireSession);
  const { stage: paymentStage, result: paymentResult, notice, start, dismissResult } = useCheckoutPayment({
    expireSession, refreshCart: cartRead.retry,
  });
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [showAddresses, setShowAddresses] = useState(false);

  const cart = cartRead.data;
  const addresses = addressRead.data ?? [];
  const selectedAddress = addresses.find((address) => address._id === selectedAddressId)
    ?? addresses.find((address) => address.isDefault)
    ?? (addresses.length === 1 ? addresses[0] : null);
  const cartItems = cart?.items || [];
  const subtotal = Number(cart?.totalPrice) || 0;
  const shippingPrice = Number(cart?.shippingPrice) || 0;
  const total = subtotal + shippingPrice;
  const addressLoading = addressRead.status === "loading";
  const isPaymentBusy = paymentStage === "creating" || paymentStage === "verifying";
  const isSubmitting = paymentStage !== "idle";
  const paymentOutcome = paymentResult?.type;
  const canPay = sessionStatus === "ready" && cartRead.status === "ready" && cartItems.length > 0
    && addressRead.status === "ready" && selectedAddress && !isSubmitting && !paymentResult;

  const handleSelectAddress = (address) => {
    setSelectedAddressId(address._id);
    setShowAddresses(false);
  };

  const reducedMotion = useReducedMotion();

  return (
    <section className="checkout-page" aria-labelledby="checkout-heading">
      <div className="catalog-shell" inert={isPaymentBusy}>
        {/* HEADER */}
        <header className="checkout-heading">
          <div>
            <p className="checkout-eyebrow">The Soft Knot shop</p>
            <h1 id="checkout-heading" tabIndex={-1}>Checkout<span>.</span></h1>
            <p className="checkout-heading__intro">A few final details before your handmade favourites are on their way.</p>
          </div>

          <div className="checkout-secure">
            <span className="checkout-icon"><ShieldCheck size={20} aria-hidden="true" /></span>
            <span>Secure checkout</span>
          </div>
        </header>

        {sessionStatus === "loading" ? (
          <CheckoutSkeleton message="Checking your sign-in session." />
        ) : sessionStatus === "guest" || sessionStatus === "expired" ? (
          <CheckoutState title={sessionStatus === "expired" ? "Your session has expired" : "Sign in to check out"}
            description="Sign in to load your bag and delivery addresses.">
            <Link to="/login" state={checkoutLogin} className="brand-button">Sign in</Link>
            <Link to="/products" className="brand-button checkout-quiet">Continue shopping</Link>
          </CheckoutState>
        ) : sessionStatus === "error" ? (
          <CheckoutState error title="We couldn’t check your session" description="Try again to reconnect to your account.">
            <button type="button" className="brand-button" onClick={getCurrentUser}>Try again</button>
            <Link to="/products" className="brand-button checkout-quiet">Continue shopping</Link>
          </CheckoutState>
        ) : cartRead.status === "loading" ? (
          <CheckoutSkeleton message="Loading your cart." />
        ) : cartRead.status === "error" ? (
          <CheckoutState error title="We couldn’t load your cart" description="Try again to load the items in your bag.">
            <button type="button" className="brand-button" onClick={cartRead.retry}>Try again</button>
            <Link to="/cart" className="brand-button checkout-quiet">Return to cart</Link>
          </CheckoutState>
        ) : !cartItems.length ? (
          <CheckoutState title="Your cart is empty" description="Add something lovely before heading to checkout.">
            <Link to="/products" className="brand-button">Browse products</Link>
          </CheckoutState>
        ) : (
          <div className="checkout-layout checkout-layout--ready">
            {/* LEFT COLUMN */}
            <div className="space-y-6">
              {/* DELIVERY ADDRESS */}
              <section className="checkout-panel" aria-labelledby="checkout-delivery-heading">
                <div className="checkout-panel__heading checkout-panel__heading--actions">
                  <div className="checkout-step">
                    <span className="checkout-icon" aria-hidden="true">01</span>
                    <div>
                      <h2 id="checkout-delivery-heading">Delivery address</h2>
                      <p>Where should we send your order?</p>
                    </div>
                  </div>

                  {!addressLoading && addresses.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowAddresses((previous) => !previous)}
                      className="brand-button checkout-quiet"
                      aria-expanded={showAddresses}
                    >
                      {showAddresses ? "Close" : selectedAddress ? "Change" : "Choose"}
                    </button>
                  )}
                </div>

                <div className="checkout-panel__body">
                  {addressLoading ? (
                    <>
                      <p className="sr-only" role="status">Loading delivery addresses.</p>
                      <AddressSkeleton />
                    </>
                  ) : addressRead.status === "error" ? (
                    <div className="checkout-choice checkout-choice--empty">
                      <p role="alert" className="font-medium">We couldn’t load your delivery addresses.</p>
                      <button type="button" className="brand-button checkout-quiet mt-4" onClick={addressRead.retry}>
                        Retry addresses
                      </button>
                    </div>
                  ) : (
                    <>
                      {selectedAddress && !showAddresses && (
                        <div className="checkout-choice checkout-choice--selected">
                          <div className="flex items-start gap-3">
                            <span className="checkout-choice__icon">
                              <LuMapPinCheckInside size={18} aria-hidden="true" />
                            </span>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="font-semibold">
                                  {selectedAddress.fullName}
                                </h3>

                                {selectedAddress.isDefault && (
                                  <span className="checkout-choice__tag">Default</span>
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
                        <div className="checkout-choice checkout-choice--empty">
                          <p className="font-medium">
                            No delivery address selected
                          </p>
                          <p className="mt-1 text-sm text-charcoal/65">
                            {addresses.length ? "Choose one of your saved addresses to continue." : "Save an address before placing your order."}
                          </p>
                          {!addresses.length && <Link className="brand-button checkout-quiet mt-4" to="/addresses">
                            Manage addresses <ArrowUpRight size={16} aria-hidden="true" />
                          </Link>}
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
                                className="checkout-choice w-full text-left"
                                aria-pressed={selected}
                              >
                                <span className="flex items-start gap-3">
                                  <span
                                    className="checkout-choice__mark"
                                    aria-hidden="true"
                                  >
                                    {selected && (
                                      <span className="text-xs"><IoCheckmarkOutline size={18} /></span>
                                    )}
                                  </span>

                                  <span className="min-w-0 flex-1">
                                    <span className="flex flex-wrap items-center gap-2 font-semibold">
                                      {address.fullName}
                                      {address.isDefault && (
                                        <span className="checkout-choice__tag">Default</span>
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
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}

                    </>
                  )}
                </div>
              </section>

              {/* PAYMENT METHOD */}
              <section className="checkout-panel" aria-labelledby="checkout-payment-heading">
                <div className="checkout-panel__heading checkout-step">
                  <span className="checkout-icon" aria-hidden="true">02</span>
                  <div>
                    <h2 id="checkout-payment-heading">Payment method</h2>
                    <p>Pay securely online.</p>
                  </div>
                </div>

                <div className="checkout-panel__body space-y-3">
                  <div className="checkout-choice checkout-choice--selected checkout-payment-option">
                    <span className="checkout-choice__icon" aria-hidden="true"><SiRazorpay /></span>
                    <div className="min-w-0">
                      <p className="font-semibold">Razorpay <span className="checkout-choice__tag">Online payment</span></p>
                      <p className="mt-1 text-sm text-charcoal/70">
                        Keep this page open while your payment is being verified.
                      </p>
                    </div>
                  </div>
                </div>
              </section>
            </div>

            {/* RIGHT COLUMN: ORDER SUMMARY */}
            <aside className="checkout-summary" aria-labelledby="checkout-summary-heading">
              <section className="checkout-panel">
                <div className="checkout-panel__heading">
                  <h2 id="checkout-summary-heading">Order summary</h2>
                  <p>
                    {cartItems.length}{" "}
                    {cartItems.length === 1 ? "item" : "items"} in your bag
                  </p>
                </div>

                <div className="checkout-summary__items checkout-panel__body">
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
                        className="checkout-summary__item"
                      >
                        <div className="checkout-summary__photo">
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
                        </div>

                        <div className="flex min-w-0 flex-1 flex-col justify-between py-1">
                          <div>
                            <p className="checkout-summary__name">
                              {name}
                            </p>
                            <p className="checkout-summary__quantity">Qty {quantity}</p>
                          </div>

                          <p className="text-sm font-semibold">
                            {formatPrice(price * quantity)}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="checkout-panel__body checkout-summary__details">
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
                            ? "font-semibold text-[var(--brand-green)]"
                            : "font-medium text-charcoal"
                        }
                      >
                        {shippingPrice === 0
                          ? "Free"
                          : formatPrice(shippingPrice)}
                      </span>
                    </div>

                    <div className="checkout-summary__total">
                      <div>
                        <p className="font-semibold">Total</p>
                        <p className="mt-1 text-xs text-charcoal/65">Pay securely online</p>
                      </div>

                      <p className="checkout-summary__amount">
                        <CartNumber text={formatPrice(total)} value={total} reduced={reducedMotion} />
                      </p>
                    </div>
                  </div>

                  <CheckoutAction
                    onClick={() => { if (canPay) start({ address: selectedAddress, total }); }}
                    disabled={!canPay}
                    className="checkout-summary__submit"
                  >
                    {isPaymentBusy ? (
                      <>
                        <Spinner />
                        {paymentStage === "verifying" ? "Verifying payment..." : "Preparing payment..."}
                      </>
                    ) : isSubmitting ? (
                      <>
                        <Spinner />
                        Processing...
                      </>
                    ) : (
                      <>
                        <RiSecurePaymentLine size={20} aria-hidden="true" />
                        Continue to payment
                      </>
                    )}
                  </CheckoutAction>

                  {notice && <p className="mt-3 text-center text-sm" role="status">{notice}</p>}
                  {!selectedAddress && addressRead.status === "ready" && (
                    <p className="mt-3 text-center text-xs text-charcoal/70">
                      A delivery address is required to continue.
                    </p>
                  )}

                  <div className="mt-5 flex items-center justify-center gap-2 text-xs text-charcoal/50">
                    <LockIcon />
                    <span>Your details are handled securely.</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => navigate("/cart")}
                    className="brand-button checkout-quiet mt-4 w-full"
                  >
                    <IoIosArrowBack size={18} aria-hidden="true" /> Back to cart
                  </button>
                </div>
              </section>
            </aside>
          </div>
        )}
      </div>

      {/* PAYMENT PROCESSING OVERLAY */}
      {isPaymentBusy && (
        <div className="checkout-feedback__overlay">
          <div role="status" aria-live="polite" aria-atomic="true" className="checkout-feedback">
            <span className="checkout-feedback__mark checkout-feedback__mark--loading" aria-hidden="true">
              <ShieldCheck size={27} />
            </span>
            <p className="checkout-eyebrow">Soft Knot Crochet</p>
            <h2>
              {paymentStage === "verifying"
                ? "Verifying your payment"
                : "Preparing secure payment"}
            </h2>

            <p className="checkout-feedback__copy">
              {paymentStage === "verifying"
                ? "Your payment response has arrived. Please wait while we confirm your order."
                : "We're preparing your secure checkout. This should only take a moment."}
            </p>

            <p className="checkout-feedback__note">Please keep this page open.</p>
          </div>
        </div>
      )}

      {/* PAYMENT RESULT MODAL */}
      {paymentResult && (
        <Dialog.Root open disablePointerDismissal>
          <Dialog.Portal>
            <Dialog.Backdrop className="checkout-feedback__backdrop" />
            <Dialog.Popup className="checkout-feedback checkout-feedback--result" data-result={paymentOutcome}
              initialFocus={() => document.getElementById("payment-result-title")}
              finalFocus={() => document.querySelector(".checkout-summary__submit:not(:disabled)")
                ?? document.getElementById("checkout-heading")}>
              <span className="checkout-feedback__mark" aria-hidden="true">
                {paymentOutcome === "success" ? (
                  <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor"
                    strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round">
                    <path className="checkout-feedback__check" pathLength="1" d="m5 12 4 4 10-9" />
                  </svg>
                ) : paymentOutcome === "pending" ? <Clock3 size={27} /> : <AlertCircle size={27} />}
              </span>
              <p className="checkout-eyebrow">Soft Knot Crochet</p>
              <Dialog.Title id="payment-result-title" tabIndex={-1}>
                {paymentOutcome === "success"
                  ? "Payment successful"
                  : paymentOutcome === "pending"
                    ? "Payment status needs checking"
                    : paymentOutcome === "initialization" ? "We couldn’t start your payment" : "Payment wasn't completed"}
              </Dialog.Title>

              <Dialog.Description className="checkout-feedback__copy">
                {paymentOutcome === "success"
                  ? "Your payment has been verified. Thank you for supporting handmade crochet."
                  : paymentOutcome === "pending"
                    ? paymentResult.message ?? "We couldn't confirm the payment right now. Check your orders before trying again, so you don't accidentally pay twice."
                    : paymentOutcome === "initialization" ? paymentResult.message
                      : "Your online payment wasn't completed. You can return to your cart or try again."}
              </Dialog.Description>

              <div className="checkout-feedback__actions">
                {paymentOutcome === "failed" || paymentOutcome === "initialization" ? (
                  <>
                    <CheckoutAction onClick={dismissResult}>
                      Try again
                    </CheckoutAction>
                    <button
                      type="button"
                      onClick={() => navigate("/cart")}
                      className="brand-button checkout-quiet w-full"
                    >
                      Return to cart
                    </button>
                  </>
                ) : (
                  <CheckoutAction onClick={() => navigate("/orders")}>
                    {paymentOutcome === "success" ? "View my orders" : "Check my orders"}
                  </CheckoutAction>
                )}
                <button
                  type="button"
                  onClick={() => navigate("/")}
                  className="brand-button checkout-quiet w-full"
                >
                  Continue shopping
                </button>
              </div>
            </Dialog.Popup>
          </Dialog.Portal>
        </Dialog.Root>
      )}
    </section>
  );
};

/* ---------------- REUSABLE COMPONENTS ---------------- */

const CheckoutState = ({ title, description, error, children }) => (
  <section className="checkout-panel checkout-empty" aria-labelledby="checkout-state-title">
    <div className="checkout-icon mx-auto mb-5" aria-hidden="true">
      {error ? <AlertCircle size={26} /> : <CartIcon />}
    </div>
    <div role={error ? "alert" : "status"}>
      <h2 className="font-display text-2xl" id="checkout-state-title">{title}</h2>
      <p className="mt-2 text-sm text-charcoal/70">{description}</p>
    </div>
    <div className="mt-6 flex flex-wrap justify-center gap-2">{children}</div>
  </section>
);

const CheckoutSkeleton = ({ message }) => (
  <div className="checkout-layout">
    <p role="status" className="col-span-full text-sm text-charcoal/70">{message}</p>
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
  <section className="checkout-panel checkout-panel__body" aria-hidden="true">
    {children}
  </section>
);

const SkeletonBlock = ({ className = "" }) => (
  <div
    className={`checkout-skeleton-block animate-pulse ${className}`}
    aria-hidden="true"
  />
);

/* ---------------- ICONS ---------------- */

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
