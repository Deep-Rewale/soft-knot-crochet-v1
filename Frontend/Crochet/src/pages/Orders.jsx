import { useCallback, useEffect, useRef, useState } from "react";
import { AlertDialog } from "@base-ui/react/alert-dialog";
import { Collapsible } from "@base-ui/react/collapsible";
import { Input } from "@base-ui/react/input";
import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import {
  ArrowRight, Check, ChevronDown, CircleAlert, ImageOff, Package, Search,
  ShoppingBag, Truck, UserRound, X,
} from "lucide-react";
import { LayoutGroup, motion, useReducedMotion } from "motion/react";
import { Link } from "react-router-dom";
import toast from "../components/common/storefrontToast";
import heartPhoto from "../assets/images/BrandStory/blue-heart-keychain.webp";
import { productPrice } from "../components/Products/productDisplay";
import { useAuth } from "../context/useAuth";
import api from "../services/api";
import "./orders.css";

const steps = ["Pending", "Confirmed", "Preparing", "Shipped", "Delivered"];
const inProgress = steps.slice(0, -1);
const filters = ["All orders", "In progress", "Delivered", "Cancelled"];
const orderDate = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" });

function reference(id) {
  return id ? `SKC-${String(id).slice(-8).toUpperCase()}` : "Reference unavailable";
}

function dateLabel(value) {
  const date = new Date(value);
  return value && !Number.isNaN(date.getTime()) ? orderDate.format(date) : null;
}

function priceLabel(value) {
  return value != null && Number.isFinite(Number(value)) ? productPrice.format(value) : "Price unavailable";
}

function matchesOrder(order, filter, term) {
  const status = order.orderStatus;
  if (filter === "In progress" && !inProgress.includes(status)) return false;
  if ((filter === "Delivered" || filter === "Cancelled") && status !== filter) return false;
  return !term
    || String(order._id ?? "").toLowerCase().includes(term)
    || reference(order._id).toLowerCase().includes(term)
    || order.items?.some(({ product }) => product?.name?.toLowerCase().includes(term));
}

function OrdersLayout({ children }) {
  return (
    <section className="orders-page" aria-label="Your orders">
      <header className="orders-masthead">
        <div className="orders-shell orders-masthead__inner">
          <div>
            <Link className="orders-chip" to="/profile"><UserRound size={15} aria-hidden="true" /> My account</Link>
            <h1>Your orders<span>.</span></h1>
            <p className="orders-masthead__intro">Follow your handmade finds from our studio to your doorstep.</p>
          </div>
          <figure className="orders-postcard" aria-hidden="true">
            <img src={heartPhoto} alt="" width="360" height="360" decoding="async" />
            <figcaption><Package size={19} /> <span>From our studio</span><strong>With love.</strong></figcaption>
          </figure>
        </div>
      </header>
      {children}
    </section>
  );
}

function OrdersFeedback({ Icon, title, description, children }) {
  return (
    <div className="orders-feedback">
      <span className="orders-icon" aria-hidden="true"><Icon size={24} /></span>
      <h3>{title}</h3>
      <p>{description}</p>
      {children}
    </div>
  );
}

function GuestOrders() {
  return (
    <OrdersFeedback Icon={UserRound} title="Sign in to view your orders"
      description="Your order history will be here when you sign in.">
      <Link className="brand-button" to="/login">Sign in <ArrowRight size={17} aria-hidden="true" /></Link>
    </OrdersFeedback>
  );
}

function OrderSkeleton() {
  return (
    <>
      <p role="status" className="sr-only">Loading your orders…</p>
      <div className="orders-toolbar orders-skeleton-toolbar" aria-hidden="true"><span /><span /></div>
      <div className="orders-list" aria-hidden="true">
        {[1, 2].map((id) => (
          <div className="orders-card orders-skeleton" key={id}>
            <div className="orders-skeleton__header"><span /><span /></div>
            <div className="orders-skeleton__body"><span /><span /><span /></div>
            <span className="orders-skeleton__button" />
          </div>
        ))}
      </div>
    </>
  );
}

function OrderToolbar({ filter, setFilter, search, setSearch }) {
  const searchInput = useRef(null);
  const reduced = useReducedMotion();

  return (
    <div className="orders-toolbar">
      <LayoutGroup>
        <RadioGroup className="orders-filters" aria-label="Filter by order status" value={filter} onValueChange={setFilter}>
          {filters.map((option) => (
            <Radio.Root className="orders-filter" value={option} key={option}>
              {filter === option && (
                <motion.span aria-hidden="true" className="orders-filter__indicator"
                  layoutId={reduced ? undefined : "orders-filter"} transition={{ duration: 0.2 }} />
              )}
              <span>{option}</span>
            </Radio.Root>
          ))}
        </RadioGroup>
      </LayoutGroup>
      <div className="orders-search">
        <label className="orders-search__field">
          <span className="orders-search__icon" aria-hidden="true"><Search size={21} /></span>
          <span className="orders-search__copy">
            <span className="orders-search__label">Search orders</span>
            <Input ref={searchInput} type="search" value={search}
              placeholder="Order # or product name" onChange={(event) => setSearch(event.target.value)} />
          </span>
        </label>
        {search && (
          <button type="button" aria-label="Clear search" onClick={() => { setSearch(""); searchInput.current?.focus(); }}>
            <X size={18} aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}

function OrderPhoto({ product, quantity }) {
  const original = product?.images?.[0];
  const url = typeof original === "string" ? original : original?.url;
  const [failedUrl, setFailedUrl] = useState(null);

  return (
    <span className="order-photo" aria-hidden="true">
      {url && failedUrl !== url
        ? <img src={url} alt="" loading="lazy" decoding="async" onError={() => setFailedUrl(url)} />
        : <ImageOff size={20} />}
      {quantity != null && <span className="order-photo__quantity">×{quantity}</span>}
    </span>
  );
}

function StatusJourney({ status }) {
  const current = steps.indexOf(status);
  return (
    <div className="orders-journey">
      <p className="orders-kicker"><Truck size={17} aria-hidden="true" /> Order journey</p>
      {status === "Cancelled" ? <p className="orders-journey__note">This order has been cancelled.</p>
        : current < 0 ? <p className="orders-journey__note">Tracking status is unavailable.</p>
          : (
            <ol aria-label="Order progress">
              {steps.map((step, index) => (
                <li key={step} aria-current={index === current ? "step" : undefined} data-complete={index < current ? "" : undefined}>
                  <span className="orders-journey__dot" aria-hidden="true">
                    {index < current && <Check size={12} strokeWidth={2.5} />}
                  </span>
                  <span>{step}</span>
                  {index < current && <span className="sr-only"> (completed)</span>}
                </li>
              ))}
            </ol>
          )}
    </div>
  );
}

function OrderDetails({ items, order }) {
  return (
    <div className="orders-details">
      <StatusJourney status={order.orderStatus} />
      <section aria-label="Items in this order">
        <h3>Items in this order</h3>
        {items.length ? (
          <ul className="orders-details__items">
            {items.map((item, index) => (
              <li key={item._id ?? index}>
                <OrderPhoto product={item.product} />
                <div>
                  <p>{item.product?.name || "Product unavailable"}</p>
                  <p>Quantity: {item.quantity ?? "Unavailable"}</p>
                </div>
                <strong>{priceLabel(item.priceAtOrder == null || item.quantity == null ? null : item.priceAtOrder * item.quantity)}</strong>
              </li>
            ))}
          </ul>
        ) : <p className="orders-muted">Item details are unavailable.</p>}
      </section>
      <section aria-label="Payment summary">
        <h3>Payment summary</h3>
        <dl className="orders-details__payment">
          <div><dt>Method</dt><dd>{order.paymentMethod || "Not specified"}</dd></div>
          {order.paymentStatus && <div><dt>Payment status</dt><dd>{order.paymentStatus}</dd></div>}
          <div><dt>Total</dt><dd>{priceLabel(order.totalPrice)}</dd></div>
        </dl>
      </section>
    </div>
  );
}

function OrderCard({ order, onCancel, busy }) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const items = order.items ?? [];
  const status = order.orderStatus;
  const itemCount = items.reduce((quantity, item) => quantity + (Number(item.quantity) || 0), 0);
  const id = `order-${order._id}`;
  const orderNumber = reference(order._id);
  const placedDate = dateLabel(order.createdAt);

  return (
    <Collapsible.Root render={<article />} className="orders-card" aria-labelledby={id}
      open={detailsOpen} onOpenChange={setDetailsOpen}>
      <header className="orders-card__header">
        <div>
          <p className="orders-kicker">Order reference</p>
          <h3 id={id}>{orderNumber}</h3>
          <p className="orders-muted">{placedDate ? `Placed on ${placedDate}` : "Date unavailable"}</p>
        </div>
        <div className="orders-card__total">
          <span className="orders-status" data-status={status}><span aria-hidden="true" />{status || "Status unavailable"}</span>
          <strong>{priceLabel(order.totalPrice)}</strong>
        </div>
      </header>
      <div className="orders-card__body">
        <div className="orders-card__products">
          {items.length > 0 && (
            <div className="orders-card__photos" aria-hidden="true">
              {items.slice(0, 3).map((item, index) => <OrderPhoto key={item._id ?? index} product={item.product} quantity={item.quantity} />)}
              {items.length > 3 && <span className="order-photo order-photo--more">+{items.length - 3}</span>}
            </div>
          )}
          <div className="orders-card__item-copy">
            <p>{itemCount ? `${itemCount} ${itemCount === 1 ? "item" : "items"}` : "Items unavailable"}
              {order.paymentStatus && <span> · {order.paymentStatus === "Paid" ? "Paid" : `Payment: ${order.paymentStatus}`}</span>}
            </p>
            {items.length > 0 && <p className="orders-muted">
              {items.slice(0, 2).map(({ product }) => product?.name || "Product unavailable").join(", ")}
              {items.length > 2 ? " and more" : ""}
            </p>}
          </div>
        </div>
        <div className="orders-card__actions">
          <Collapsible.Trigger className="brand-button brand-button--quiet orders-details-trigger"
            aria-label={`${detailsOpen ? "Hide" : "Show"} details for ${orderNumber}`}>
            {detailsOpen ? "Hide details" : "Order details"} <ChevronDown size={17} aria-hidden="true" />
          </Collapsible.Trigger>
          {["Pending", "Confirmed"].includes(status) && (
            <button className="orders-cancel" type="button" aria-haspopup="dialog" disabled={busy}
              aria-label={`Cancel order ${orderNumber}`}
              onClick={(event) => onCancel(order, event.currentTarget)}>
              Cancel order
            </button>
          )}
        </div>
      </div>
      <Collapsible.Panel className="orders-details-panel">
        <OrderDetails items={items} order={order} />
      </Collapsible.Panel>
    </Collapsible.Root>
  );
}

function OrderHistory() {
  const [orders, setOrders] = useState(null);
  const [loadStatus, setLoadStatus] = useState("loading");
  const [filter, setFilter] = useState(filters[0]);
  const [search, setSearch] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState("");
  const heading = useRef(null);
  const keepOrder = useRef(null);
  const cancelTrigger = useRef(null);
  const listRequest = useRef(null);
  const cancelRequest = useRef(null);

  const loadOrders = useCallback(async () => {
    listRequest.current?.abort();
    const request = new AbortController();
    listRequest.current = request;
    setLoadStatus("loading");
    try {
      const { data } = await api.get("/orders", { signal: request.signal });
      if (request.signal.aborted) return;
      setOrders(data.orders ?? []);
      setLoadStatus("ready");
    } catch (error) {
      if (request.signal.aborted) return;
      if (error.response?.status === 401) {
        setOrders(null);
        setLoadStatus("guest");
      } else {
        setLoadStatus("error");
      }
    }
  }, []);

  useEffect(() => {
    loadOrders();
    return () => {
      listRequest.current?.abort();
      cancelRequest.current?.abort();
    };
  }, [loadOrders]);

  function openCancel(order, trigger) {
    cancelTrigger.current = trigger;
    setCancelError("");
    setSelectedOrder(order);
  }

  async function confirmCancel() {
    if (!selectedOrder || cancelRequest.current) return;
    const request = new AbortController();
    cancelRequest.current = request;
    setCancelling(true);
    setCancelError("");
    try {
      const { data } = await api.post(`/order/${selectedOrder._id}/cancel`, undefined, { signal: request.signal });
      if (request.signal.aborted) return;
      setOrders((current) => current?.map((order) => order._id === selectedOrder._id
        ? { ...order, orderStatus: data.orderStatus ?? order.orderStatus } : order));
      setSelectedOrder(null);
      toast.success("Order cancelled");
      loadOrders();
    } catch (error) {
      if (request.signal.aborted) return;
      const status = error.response?.status;
      const message = error.response?.data?.message || "Unable to cancel this order. Please try again.";
      if (status === 401) {
        listRequest.current?.abort();
        setSelectedOrder(null);
        setOrders(null);
        setLoadStatus("guest");
      } else if (status === 409) {
        setSelectedOrder(null);
        toast.error(message);
        loadOrders();
      } else {
        setCancelError(message);
      }
    } finally {
      cancelRequest.current = null;
      if (!request.signal.aborted) setCancelling(false);
    }
  }

  function clearFilters() {
    setSearch("");
    setFilter(filters[0]);
    heading.current?.focus();
  }

  const term = search.trim().toLowerCase();
  const visibleOrders = orders?.filter((order) => matchesOrder(order, filter, term));

  return (
    <OrdersLayout>
      <div className="orders-shell orders-history">
        <h2 ref={heading} tabIndex={-1}>Order history</h2>
        {orders?.length > 0 && (
          <OrderToolbar filter={filter} setFilter={setFilter} search={search} setSearch={setSearch} />
        )}
        {loadStatus === "loading" && !orders && <OrderSkeleton />}
        {loadStatus === "loading" && orders && <p className="sr-only" role="status">Refreshing your orders…</p>}
        {loadStatus === "guest" && <GuestOrders />}
        {loadStatus === "error" && (
          <div role="alert">
            <OrdersFeedback Icon={CircleAlert} title={orders ? "Couldn’t refresh your orders" : "Couldn’t load your orders"}
              description={orders ? "You’re seeing the last loaded order history." : "Please check your connection and try again."}>
              <button className="brand-button brand-button--quiet" type="button" onClick={loadOrders}>Try again</button>
            </OrdersFeedback>
          </div>
        )}
        {orders?.length === 0 && loadStatus !== "error" && (
          <OrdersFeedback Icon={ShoppingBag} title="Your story starts with a stitch."
            description="You haven’t placed an order yet. Find your next handmade favourite in the shop.">
            <Link className="brand-button" to="/products">Explore products <ArrowRight size={17} aria-hidden="true" /></Link>
          </OrdersFeedback>
        )}
        {orders?.length > 0 && (
          <>
            <p className="orders-results" role="status">{visibleOrders.length} {visibleOrders.length === 1 ? "order" : "orders"}</p>
            {!visibleOrders.length && (
              <OrdersFeedback Icon={Search} title="No matching orders" description="Try a different search or status filter.">
                <button className="brand-button brand-button--quiet" type="button" onClick={clearFilters}>Clear filters</button>
              </OrdersFeedback>
            )}
            <div className="orders-list orders-list--ready">
              {visibleOrders.map((order) => (
                <OrderCard key={order._id} order={order} onCancel={openCancel} busy={cancelling} />
              ))}
            </div>
          </>
        )}
      </div>

      <AlertDialog.Root open={Boolean(selectedOrder)} onOpenChange={(open) => {
        if (!open && !cancelRequest.current) setSelectedOrder(null);
      }}>
        <AlertDialog.Portal>
          <AlertDialog.Backdrop className="orders-dialog-backdrop" />
          <AlertDialog.Popup className="orders-dialog" initialFocus={keepOrder}
            finalFocus={() => cancelTrigger.current?.isConnected ? cancelTrigger.current : heading.current}>
            <span className="orders-icon" aria-hidden="true"><CircleAlert size={22} /></span>
            <AlertDialog.Title>Cancel this order?</AlertDialog.Title>
            <AlertDialog.Description>
              {selectedOrder ? `This will cancel order ${reference(selectedOrder._id)}.` : "This will cancel your order."}
            </AlertDialog.Description>
            {cancelError && <p className="orders-dialog__error" role="alert">{cancelError}</p>}
            {cancelling && <p className="sr-only" role="status">Cancelling your order…</p>}
            <div className="orders-dialog__actions">
              <AlertDialog.Close ref={keepOrder} className="brand-button brand-button--quiet" disabled={cancelling}>
                Keep order
              </AlertDialog.Close>
              <button className="brand-button orders-dialog__confirm" type="button" onClick={confirmCancel} disabled={cancelling}>
                {cancelling ? "Cancelling…" : "Cancel order"}
              </button>
            </div>
          </AlertDialog.Popup>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </OrdersLayout>
  );
}

export default function Orders() {
  const { user, loading } = useAuth();
  if (!loading && user) {
    return <OrderHistory key={user._id ?? user.id ?? user.email ?? user.username ?? "session"} />;
  }
  return (
    <OrdersLayout>
      <div className="orders-shell orders-history">
        <h2>Order history</h2>
        {loading ? <OrderSkeleton /> : <GuestOrders />}
      </div>
    </OrdersLayout>
  );
}
