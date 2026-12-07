import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../services/api";
import { CiSearch } from "react-icons/ci";
import { IoBagHandleSharp } from "react-icons/io5";
import { FaRegStar } from "react-icons/fa";

const STATUSES = [
  "Pending",
  "Confirmed",
  "Preparing",
  "Shipped",
  "Delivered",
];

const FILTERS = ["All orders", "In progress", "Delivered", "Cancelled"];

const orderReference = (id) =>
  `SKC-${String(id || "").slice(-8).toUpperCase()}`;

const formatDate = (date) => {
  if (!date) return "Date unavailable";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const formatPrice = (price) =>
  `₹${Number(price || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;

const statusColors = {
  Pending: "bg-[#F4EBDD] text-[#85663D]",
  Confirmed: "bg-[#EAF0E6] text-[#53684A]",
  Preparing: "bg-[#F0E9F5] text-[#795F8A]",
  Shipped: "bg-[#E8EFF5] text-[#526F89]",
  Delivered: "bg-[#E5F0E6] text-[#46704D]",
  Cancelled: "bg-[#F7E9E6] text-[#A05246]",
};

function StatusTimeline({ status }) {
  if (status === "Cancelled") {
    return (
      <div className="mt-6 border-t border-[#E9E4DC] pt-4">
        <p className="text-sm text-[#A05246]">
          This order has been cancelled.
        </p>
      </div>
    );
  }

  const activeIndex = STATUSES.indexOf(status);

  return (
    <div className="mt-7">
      <div className="flex items-center">
        {STATUSES.map((step, index) => {
          const complete = activeIndex >= 0 && index <= activeIndex;

          return (
            <React.Fragment key={step}>
              <div className="flex shrink-0 flex-col items-center">
                <span
                  className={`h-[9px] w-[9px] rounded-full ${
                    complete
                      ? "bg-[#5F7355] ring-4 ring-[#E8EFE4]"
                      : "border border-[#CFC8BC] bg-white"
                  }`}
                />
                <span
                  className={`mt-3 text-[10px] sm:text-[11px] ${
                    complete
                      ? "font-medium text-[#465440]"
                      : "text-[#A19A8E]"
                  }`}
                >
                  {step}
                </span>
              </div>

              {index < STATUSES.length - 1 && (
                <div
                  className={`mb-[18px] h-px min-w-2 flex-1 ${
                    activeIndex > index
                      ? "bg-[#5F7355]"
                      : "bg-[#E5E0D8]"
                  }`}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}

function OrderItemImage({ item }) {
  const product = item.product;
  const firstImage = product?.images?.[0];
  const imageUrl =
    typeof firstImage === "string" ? firstImage : firstImage?.url;

  return (
    <div className="relative h-[76px] w-[68px] shrink-0 overflow-hidden bg-[#F4F1EB] sm:h-[90px] sm:w-[78px]">
      {imageUrl ? (
        <img
          src={imageUrl}
          alt={product?.name || "Crochet product"}
          loading="lazy"
          className="h-full w-full object-cover rounded-md transition duration-500 hover:scale-105"
        />
      ) : (
        <div className="grid h-full place-items-center text-xl text-[#9BA58F]">
           <FaRegStar />
        </div>
      )}
      <span className="absolute bottom-1  right-1 bg-white/90 px-1.5 py-0.5 text-[10px] text-[#292724]">
        ×{item.quantity}
      </span>
    </div>
  );
}

function OrderCard({ order, onCancel, cancelling }) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const status = order.orderStatus || "Pending";
  const items = order.items || [];
  const canCancel = ["Pending", "Confirmed"].includes(status);

  return (
    <article className="border-b border-[#E4DED4] py-7 first:pt-2 sm:py-9">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#918A7E]">
            Order reference
          </p>
          <h2 className="mt-1.5 text-sm font-semibold tracking-[0.1em] text-[#292724] sm:text-base">
            {orderReference(order._id)}
          </h2>
          <p className="mt-2 text-xs text-[#898276]">
            Placed on {formatDate(order.createdAt)}
          </p>
        </div>

        <div className="flex flex-col items-start gap-2 sm:items-end">
          <span
            className={`inline-flex items-center gap-2 text-xs ${
              statusColors[status] || "bg-[#F0EDE7] text-[#6F6A60]"
            } px-2.5 py-1.5`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-current" />
            {status}
          </span>
          <p className="text-sm font-medium text-[#292724]">
            {formatPrice(order.totalPrice)}
          </p>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 gap-2.5">
          {items.slice(0, 3).map((item, index) => (
            <OrderItemImage
              key={item._id || `${item.product?._id || "item"}-${index}`}
              item={item}
            />
          ))}

          {items.length > 3 && (
            <div className="grid h-[76px] w-14 shrink-0 place-items-center bg-[#F4F1EB] text-xs text-[#746F65] sm:h-[90px]">
              +{items.length - 3}
            </div>
          )}

          <div className="ml-2 min-w-0 self-center">
            <p className="text-sm text-[#292724]">
              {items.length} {items.length === 1 ? "item" : "items"}
            </p>
            <p className="mt-1 max-w-[230px] text-xs leading-5 text-[#898276]">
              {items
                .slice(0, 2)
                .map((item) => item.product?.name || "Handmade product")
                .join(", ")}
              {items.length > 2 ? " and more" : ""}
            </p>
          </div>
        </div>

        <div className="sm:min-w-[130px] sm:text-right">
          <p className="text-[10px] uppercase tracking-[0.14em] text-[#918A7E]">
            Payment
          </p>
          <p className="mt-1.5 text-sm text-[#554F46]">
            {order.paymentMethod || "Not specified"}
          </p>
          {order.paymentStatus && (
            <p className="mt-1 text-[13px] text-[#898276]">
              {order.paymentStatus}
            </p>
          )}
        </div>
      </div>

      <StatusTimeline status={status} />

      <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-[#EEE9E1] pt-4">
        <button
          type="button"
          onClick={() => setDetailsOpen((value) => !value)}
          className="text-xs font-medium text-[#526849]  decoration-[#BFC8B7] underline-offset-4 transition hover:text-[#292724] btn-secondary"
        >
          {detailsOpen ? "Hide details" : "Order details"}
        </button>

        {canCancel && (
          <button
            type="button"
            disabled={cancelling}
            onClick={() => onCancel(order._id)}
            className="text-xs text-[#A05246]  decoration-[#E2C1BA] underline-offset-4 transition hover:text-[#783B33] disabled:opacity-50 btn-secondary"
          >
            {cancelling ? "Cancelling order…" : "Cancel order"}
          </button>
        )}
      </div>

      {detailsOpen && (
        <div className="mt-5 bg-[#F5F3EE] p-4 sm:p-6">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-[10px] uppercase tracking-[0.18em] text-[#918A7E]">
                Order summary
              </p>
              <p className="mt-1 text-sm font-medium text-[#292724]">
                {orderReference(order._id)}
              </p>
            </div>
            <p className="text-xs text-[#898276]">
              {formatDate(order.createdAt)}
            </p>
          </div>

          <div className="space-y-4">
            {items.map((item, index) => (
              <div
                key={item._id || `${item.product?._id || "item"}-${index}`}
                className="flex items-start justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="text-sm text-[#292724]">
                    {item.product?.name || "Handmade product"}
                  </p>
                  <p className="mt-1 text-xs text-[#898276]">
                    Quantity: {item.quantity}
                  </p>
                </div>
                <p className="shrink-0 text-sm text-[#292724]">
                  {formatPrice(
                    (item.priceAtOrder ?? item.product?.price ?? 0) *
                      item.quantity
                  )}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-5 border-t border-[#DFD9CF] pt-4">
            <div className="flex justify-between gap-4 text-xs">
              <span className="text-[#898276]">Payment method</span>
              <span className="text-right text-[#554F46]">
                {order.paymentMethod || "—"}
              </span>
            </div>
            {order.paymentStatus && (
              <div className="mt-3 flex justify-between gap-4 text-xs">
                <span className="text-[#898276]">Payment status</span>
                <span className="text-right text-[#554F46]">
                  {order.paymentStatus}
                </span>
              </div>
            )}
            <div className="mt-4 flex justify-between gap-4 border-t border-[#DFD9CF] pt-4">
              <span className="text-sm font-medium text-[#292724]">
                Total
              </span>
              <span className="text-sm font-semibold text-[#292724]">
                {formatPrice(order.totalPrice)}
              </span>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [filter, setFilter] = useState("All orders");
  const [search, setSearch] = useState("");
  const [cancellingId, setCancellingId] = useState(null);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setLoadError(false);

    try {
      const response = await api.get("/orders");
      setOrders(response.data.orders ?? []);
    } catch (error) {
      console.error("Fetch orders error:", error);
      setLoadError(true);
      toast.error(
        error.response?.data?.message || "Unable to load your orders"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const counts = useMemo(
    () => ({
      total: orders.length,
      active: orders.filter(
        (order) =>
          !["Delivered", "Cancelled"].includes(order.orderStatus)
      ).length,
      delivered: orders.filter(
        (order) => order.orderStatus === "Delivered"
      ).length,
    }),
    [orders]
  );

  const filteredOrders = useMemo(() => {
    const term = search.trim().toLowerCase();

    return orders.filter((order) => {
      const status = order.orderStatus;

      let matchesFilter = true;

      if (filter === "In progress") {
        matchesFilter = !["Delivered", "Cancelled"].includes(status);
      } else if (filter === "Delivered" || filter === "Cancelled") {
        matchesFilter = status === filter;
      }

      const matchesSearch =
        !term ||
        String(order._id).toLowerCase().includes(term) ||
        orderReference(order._id).toLowerCase().includes(term) ||
        order.items?.some((item) =>
          item.product?.name?.toLowerCase().includes(term)
        );

      return matchesFilter && matchesSearch;
    });
  }, [orders, filter, search]);

  async function handleCancel(orderId) {
    const confirmed = window.confirm(
      "Would you like to cancel this order?"
    );

    if (!confirmed) return;

    setCancellingId(orderId);

    try {
      // This matches your actual Express route and HTTP method.
      await api.post(`/order/${orderId}/cancel`);

      toast.success("Order cancelled");
      await fetchOrders();
    } catch (error) {
      console.error("Cancel order error:", error);
      toast.error(
        error.response?.data?.message || "Unable to cancel this order"
      );
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <main className="min-h-screen bg-[#FAF9F6] text-[#292724]">
      <section className="border-b border-[#E5E0D8] bg-[#F3F1E9]">
        <div className="mx-auto max-w-6xl px-5 pb-9 pt-10 sm:px-8 sm:pb-12 sm:pt-14">
          <p className="text-[10px] font-medium uppercase tracking-[0.24em] text-[#718166]">
            SOFT KNOT CROCHET / YOUR ACCOUNT
          </p>

          <div className="mt-4 flex flex-col justify-between gap-7 sm:flex-row sm:items-end">
            <div>
              <h1 className="font-display text-4xl leading-tight sm:text-5xl">
                Your orders<span className="text-[#859779]">.</span>
              </h1>
              <p className="mt-3 max-w-md text-sm leading-6 text-[#777166]">
                Every little piece, made with care. Follow your handmade
                treasures from our studio to your doorstep.
              </p>
            </div>

            <div className="flex gap-7 sm:gap-9">
              <div>
                <p className="font-display text-2xl sm:text-3xl">
                  {counts.total}
                </p>
                <p className="mt-1 text-[10px] uppercase tracking-[0.12em] text-[#898276]">
                  Orders
                </p>
              </div>
              <div>
                <p className="font-display text-2xl sm:text-3xl">
                  {counts.active}
                </p>
                <p className="mt-1 text-[10px] uppercase tracking-[0.12em] text-[#898276]">
                  In progress
                </p>
              </div>
              <div>
                <p className="font-display text-2xl sm:text-3xl">
                  {counts.delivered}
                </p>
                <p className="mt-1 text-[10px] uppercase tracking-[0.12em] text-[#898276]">
                  Delivered
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-16 pt-9 sm:px-8 sm:pt-12">
        <div className="flex flex-col justify-between gap-5 border-b border-[#E5E0D8] pb-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#918A7E]">
              ACCOUNT OVERVIEW
            </p>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl">
              Order history
            </h2>
          </div>

          <label className="flex w-full items-center gap-3 border-b border-[#D7D0C5] pb-2 sm:max-w-[270px]">
            <CiSearch size={20} />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Find an order or product"
              aria-label="Find an order or product"
              className="w-full bg-transparent text-sm text-[#292724] outline-none placeholder:text-[#A19A8E]"
            />
          </label>
        </div>

        <div className="flex gap-5 overflow-x-auto border-b border-[#E5E0D8] pt-5">
          {FILTERS.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setFilter(option)}
              className={`relative shrink-0 pb-3 text-xs transition ${
                filter === option
                  ? "font-semibold text-[#3F5038]"
                  : "text-[#898276] hover:text-[#292724]"
              }`}
            >
              {option}
              {filter === option && (
                <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#5F7355]" />
              )}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="divide-y divide-[#E5E0D8]">
            {[1, 2, 3].map((item) => (
              <div key={item} className="animate-pulse py-8">
                <div className="h-3 w-28 bg-[#EAE5DC]" />
                <div className="mt-3 h-3 w-44 bg-[#F0ECE5]" />
                <div className="mt-6 flex gap-3">
                  <div className="h-20 w-20 bg-[#EEE9E1]" />
                  <div className="h-20 w-20 bg-[#EEE9E1]" />
                  <div className="h-20 flex-1 bg-[#F0ECE5]" />
                </div>
                <div className="mt-6 h-px bg-[#EAE5DC]" />
              </div>
            ))}
          </div>
        ) : loadError ? (
          <div className="py-16 text-center">
            <h3 className="font-display text-2xl">
              Your orders aren’t available right now
            </h3>
            <p className="mt-3 text-sm text-[#898276]">
              Please check your connection and try again.
            </p>
            <button
              type="button"
              onClick={fetchOrders}
              className="mt-4 text-xs font-medium text-[#526849] underline underline-offset-4"
            >
              Try again
            </button>
          </div>
        ) : orders.length === 0 ? (
          <div className="py-16 sm:py-24">
            <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#718166]">
              A LITTLE SOMETHING MADE JUST FOR YOU
            </p>
            <h3 className="mt-3 font-display text-3xl sm:text-4xl">
              Your story starts with a stitch.
            </h3>
            <p className="mt-4 max-w-md text-sm leading-7 text-[#898276]">
              You haven’t placed an order yet. Explore our handmade crochet
              pieces and find your next little favourite.
            </p>
            <Link
              to="/shop"
              className="mt-5 inline-block text-xs font-semibold text-[#526849] underline decoration-[#BFC8B7] underline-offset-4 transition hover:text-[#292724]"
            >
              <div className="flex items-center gap-2">Explore the collection <IoBagHandleSharp /></div>
            </Link>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="py-16">
            <h3 className="font-display text-2xl">Nothing here just yet.</h3>
            <p className="mt-2 text-sm text-[#898276]">
              Try a different status or search term.
            </p>
            <button
              type="button"
              onClick={() => {
                setFilter("All orders");
                setSearch("");
              }}
              className="mt-4 text-xs font-medium text-[#526849] btn-secondary underline-offset-4"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="pt-7">
            {filteredOrders.map((order) => (
              <OrderCard
                key={order._id}
                order={order}
                onCancel={handleCancel}
                cancelling={cancellingId === order._id}
              />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
