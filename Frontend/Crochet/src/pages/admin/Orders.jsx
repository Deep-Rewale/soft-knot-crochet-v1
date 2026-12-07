
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  RefreshCw,
  ShoppingBag,
  Clock3,
  Package,
  Truck,
  CheckCircle2,
  XCircle,
  CalendarDays,
  MapPin,
  Phone,
  UserRound,
  IndianRupee,
  CreditCard,
  Banknote,
  ClipboardList,
  ArrowUpRight,
  X,
  Loader2,
  AlertCircle,
  PackageCheck,
} from "lucide-react";

import api from "../../services/api";
import toast from "react-hot-toast";

/* ================= HELPERS ================= */

const ORDER_STATUSES = [
  "Pending",
  "Confirmed",
  "Preparing",
  "Shipped",
  "Delivered",
  "Cancelled",
];

const formatCurrency = (amount = 0) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);

const formatDate = (date) => {
  if (!date) return "—";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatDateTime = (date) => {
  if (!date) return "—";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

// Use a stored reference when available.
// The ObjectId fallback is only a display label, not a permanent order number.
const getOrderReference = (order) => {
  const savedReference = order?.orderNumber || order?.orderReference;

  if (savedReference) {
    const reference = String(savedReference).toUpperCase();

    return reference.startsWith("SKC-")
      ? reference
      : `SKC-${reference}`;
  }

  return `SKC-${String(order?._id || "")
    .slice(-8)
    .toUpperCase()}`;
};

const normalizeStatus = (status = "") =>
  status.toLowerCase().replace(/[\s_-]/g, "");

const statusStyles = {
  pending: "bg-amber-50 text-amber-800 ring-amber-200",
  confirmed: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  preparing: "bg-violet-50 text-violet-800 ring-violet-200",
  shipped: "bg-sky-50 text-sky-800 ring-sky-200",
  delivered: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  cancelled: "bg-rose-50 text-rose-800 ring-rose-200",
};

const getStatusStyle = (status) =>
  statusStyles[normalizeStatus(status)] ||
  "bg-stone-100 text-stone-600 ring-stone-200";

const getStatusIcon = (status) => {
  const icons = {
    pending: Clock3,
    confirmed: CheckCircle2,
    preparing: Package,
    shipped: Truck,
    delivered: PackageCheck,
    cancelled: XCircle,
  };

  return icons[normalizeStatus(status)] || ShoppingBag;
};

/* ================= STATUS BADGE ================= */

const StatusBadge = ({ status }) => (
  <span
    className={`inline-flex items-center gap-1.5 whitespace-nowrap  px-3 py-1.5 text-xs font-medium capitalize ring-1 ring-inset ${getStatusStyle(status)}`}
  >
    {status || "Unknown"}
  </span>
);

/* ================= SUMMARY CARD ================= */

const SummaryCard = ({
  title,
  value,
  description,
  icon: Icon,
  iconStyle,
  loading,
}) => (
  <div className="rounded-md border border-[#EAE6DE] bg-white p-5 transition duration-300 hover:border-[#D5DDCE] hover:shadow-lg hover:shadow-[#292724]/[0.04]">
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-sm text-[#817D75]">{title}</p>

        <p className="mt-3 text-3xl font-semibold tracking-tight text-[#292724]">
          {loading ? "—" : value}
        </p>
      </div>

      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconStyle}`}
      >
        <Icon size={21} strokeWidth={1.8} />
      </div>
    </div>

    <p className="mt-3 text-xs leading-5 text-[#969087]">
      {description}
    </p>
  </div>
);

/* ================= ORDER DETAILS MODAL ================= */

const OrderDetailsModal = ({
  order,
  orderStatus,
  setOrderStatus,
  onClose,
  onSave,
  saving,
}) => {
  if (!order) return null;

  const address = order.shippingAddress || {};
  const customer = order.user || {};
  const items = Array.isArray(order.items) ? order.items : [];

  const subtotal = items.reduce(
    (sum, item) =>
      sum +
      (Number(item.priceAtOrder) || 0) *
        (Number(item.quantity) || 0),
    0
  );

  const fullAddress = [
    address.address,
    address.district,
    address.city,
    address.state,
    address.country,
    address.pincode,
  ]
    .filter(Boolean)
    .join(", ");

  const handleOverlayClick = (event) => {
    if (event.target === event.currentTarget && !saving) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#292724]/45 p-3 backdrop-blur-sm sm:p-5"
      onMouseDown={handleOverlayClick}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-details-title"
        className="flex max-h-[94dvh] w-full max-w-5xl flex-col overflow-hidden rounded-md border border-[#EAE6DE] bg-white shadow-2xl shadow-[#292724]/15"
      >
        {/* Modal header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#F0EDE7] px-5 py-5 sm:px-7">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#718365]">
              ORDER MANAGEMENT
            </p>

            <h2
              id="order-details-title"
              className="mt-2 break-words font-display text-2xl text-[#292724] sm:text-3xl"
            >
              Order details
            </h2>

            <p className="mt-2 break-all text-sm font-medium tracking-wide text-[#5F7355]">
              {getOrderReference(order)}
            </p>

            <p className="mt-1 text-xs text-[#817D75]">
              Placed on {formatDateTime(order.createdAt)}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close order details"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-[#817D75] transition hover:bg-[#F3F1EC] disabled:opacity-50"
          >
            <X size={19} />
          </button>
        </div>

        {/* Modal body */}
        <div className="space-y-6 overflow-y-auto p-5 sm:p-7">
          {/* Customer and shipping information */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <section className="rounded-md border border-[#EAE6DE] p-4 sm:p-5">
              <div className="mb-4 flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E8EFE4] text-[#5F7355]">
                  <UserRound size={18} />
                </div>

                <h3 className="font-semibold text-[#292724]">
                  Customer information
                </h3>
              </div>

              <div className="space-y-3 text-sm">
                <div>
                  <p className="text-xs text-[#8D8981]">Customer name</p>
                  <p className="mt-1 break-words font-medium text-[#292724]">
                    {address.fullName || customer.username || "Unknown customer"}
                  </p>
                </div>

                {customer.email && (
                  <div>
                    <p className="text-xs text-[#8D8981]">Email</p>
                    <p className="mt-1 break-all text-[#45443E]">
                      {customer.email}
                    </p>
                  </div>
                )}

                <div>
                  <p className="text-xs text-[#8D8981]">Phone number</p>
                  <p className="mt-1 flex items-center gap-2 break-words text-[#45443E]">
                    <Phone size={14} className="shrink-0 text-[#8D8981]" />
                    {address.phoneNumber || "Not provided"}
                  </p>
                </div>
              </div>
            </section>

            <section className="rounded-md border border-[#EAE6DE] p-4 sm:p-5">
              <div className="mb-4 flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F3EBDD] text-[#99764A]">
                  <MapPin size={18} />
                </div>

                <h3 className="font-semibold text-[#292724]">
                  Shipping address
                </h3>
              </div>

              <div className="space-y-2 text-sm leading-6 text-[#68645D]">
                {fullAddress ? (
                  <>
                    {address.fullName && (
                      <p className="font-medium text-[#292724]">
                        {address.fullName}
                      </p>
                    )}

                    <p className="break-words">{address.address || "—"}</p>

                    {address.district && (
                      <p>{address.district}</p>
                    )}

                    <p>
                      {[address.city, address.state]
                        .filter(Boolean)
                        .join(", ")}
                    </p>

                    <p>
                      {[address.country, address.pincode]
                        .filter(Boolean)
                        .join(" - ")}
                    </p>
                  </>
                ) : (
                  <p className="text-[#8D8981]">
                    Shipping address is not available.
                  </p>
                )}
              </div>
            </section>
          </div>

          {/* Payment and status */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-md border border-[#EAE6DE] p-4">
              <p className="text-xs text-[#8D8981]">Payment method</p>

              <div className="mt-2 flex items-center gap-2">
                {String(order.paymentMethod || "")
                  .toLowerCase()
                  .includes("cod") ||
                String(order.paymentMethod || "")
                  .toLowerCase()
                  .includes("cash") ? (
                  <Banknote size={18} className="text-[#5F7355]" />
                ) : (
                  <CreditCard size={18} className="text-[#5F7355]" />
                )}

                <span className="break-words text-sm font-semibold capitalize text-[#292724]">
                  {order.paymentMethod || "—"}
                </span>
              </div>
            </div>

            <div className="rounded-md border border-[#EAE6DE] p-4">
              <p className="text-xs text-[#8D8981]">Current status</p>

              <div className="mt-2">
                <StatusBadge status={order.orderStatus} />
              </div>
            </div>

            <div className="rounded-md border border-[#EAE6DE] p-4">
              <p className="text-xs text-[#8D8981]">Order total</p>

              <p className="mt-2 text-xl font-semibold tabular-nums text-[#292724]">
                {formatCurrency(order.totalPrice)}
              </p>
            </div>
          </section>

          {/* Products */}
          <section>
            <div className="mb-4 flex items-center justify-between gap-3">
              <h3 className="text-base font-semibold text-[#292724]">
                Ordered products
              </h3>

              <span className="text-xs text-[#8D8981]">
                {items.length} item type{items.length === 1 ? "" : "s"}
              </span>
            </div>

            {items.length > 0 ? (
              <div className="overflow-hidden rounded-md border border-[#EAE6DE]">
                <div className="divide-y divide-[#F0EDE7]">
                  {items.map((item, index) => {
                    const product = item.product || {};
                    const image = product.images?.[0]?.url;
                    const quantity = Number(item.quantity) || 0;
                    const unitPrice = Number(item.priceAtOrder) || 0;

                    return (
                      <div
                        key={item._id || `${product._id || "item"}-${index}`}
                        className="flex min-w-0 items-center gap-3 p-3 sm:gap-4 sm:p-4"
                      >
                        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-md bg-[#F1EFE9] sm:h-20 sm:w-20">
                          {image ? (
                            <img
                              src={image}
                              alt={product.name || "Ordered product"}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-[#9A958B]">
                              <Package size={24} />
                            </div>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="break-words text-sm font-semibold text-[#292724]">
                            {product.name || "Product unavailable"}
                          </p>

                          <p className="mt-1 text-xs text-[#817D75]">
                            Unit price: {formatCurrency(unitPrice)}
                          </p>

                          <p className="mt-1 text-xs text-[#817D75]">
                            Qty: {quantity}
                          </p>
                        </div>

                        <p className="shrink-0 text-sm font-semibold tabular-nums text-[#292724]">
                          {formatCurrency(unitPrice * quantity)}
                        </p>
                      </div>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between gap-4 border-t border-[#EAE6DE] bg-[#FCFBF9] px-4 py-4">
                  <div>
                    <p className="text-xs text-[#817D75]">
                      Items subtotal
                    </p>
                    <p className="mt-1 text-xs text-[#A09A90]">
                      Calculated from item prices and quantities
                    </p>
                  </div>

                  <p className="text-base font-semibold tabular-nums text-[#292724]">
                    {formatCurrency(subtotal)}
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-md border border-dashed border-[#DCD8CF] p-8 text-center text-sm text-[#817D75]">
                No product items were returned for this order.
              </div>
            )}
          </section>

          {/* Update status */}
          <section className="rounded-md border border-[#DCE5D7] bg-[#F7F8F4] p-4 sm:p-5">
            <h3 className="font-semibold text-[#292724]">
              Update order status
            </h3>

            <p className="mt-1 text-xs leading-5 text-[#817D75]">
              Select the current fulfilment stage and save your changes.
            </p>

            <label
              htmlFor="order-status"
              className="mb-2 mt-4 block text-sm font-medium text-[#45443E]"
            >
              Order status
            </label>

            <select
              id="order-status"
              value={orderStatus}
              onChange={(event) => setOrderStatus(event.target.value)}
              disabled={saving}
              className="w-full rounded-md border border-[#E5E0D8] bg-white px-4 py-3 text-sm text-[#292724] outline-none focus:border-[#829477] focus:ring-4 focus:ring-[#5F7355]/10 disabled:opacity-60"
            >
              {!ORDER_STATUSES.includes(orderStatus) && orderStatus && (
                <option value={orderStatus}>{orderStatus}</option>
              )}

              {ORDER_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </section>
        </div>

        {/* Modal footer */}
        <div className="flex flex-col-reverse gap-3 border-t border-[#F0EDE7] bg-[#FCFBF9] px-5 py-4 sm:flex-row sm:justify-end sm:px-7">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="rounded-md border border-[#E5E0D8] bg-white px-5 py-3 text-sm font-medium text-[#68645D] transition hover:bg-[#F5F4EF] disabled:opacity-50"
          >
            Close
          </button>

          <button
            type="button"
            disabled={saving || orderStatus === order.orderStatus}
            onClick={onSave}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-[#5F7355] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#4C6043] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Updating...
              </>
            ) : (
              <>
                <CheckCircle2 size={16} />
                Save status
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ================= MAIN ORDERS PAGE ================= */

const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [orderStatus, setOrderStatus] = useState("");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [savingStatus, setSavingStatus] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");

  /* ---------- Fetch orders ---------- */

  const fetchOrders = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);

    setLoadError(false);

    try {
      const response = await api.get("/auth/admin/orders");
      setOrders(response.data.orders || []);
    } catch (error) {
      setLoadError(true);

      toast.error(
        error?.response?.data?.message || "Unable to load orders."
      );
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  /* ---------- Search and filters ---------- */

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();

    return orders.filter((order) => {
      const orderReference = getOrderReference(order).toLowerCase();
      const databaseId = String(order._id || "").toLowerCase();
      const username = order.user?.username?.toLowerCase() || "";
      const email = order.user?.email?.toLowerCase() || "";
      const phone = String(
        order.shippingAddress?.phoneNumber || ""
      ).toLowerCase();

      const matchesSearch =
        !query ||
        orderReference.includes(query) ||
        databaseId.includes(query) ||
        username.includes(query) ||
        email.includes(query) ||
        phone.includes(query);

      const matchesStatus =
        statusFilter === "all" ||
        normalizeStatus(order.orderStatus) ===
          normalizeStatus(statusFilter);

      const matchesPayment =
        paymentFilter === "all" ||
        String(order.paymentMethod || "").toLowerCase() ===
          paymentFilter.toLowerCase();

      return matchesSearch && matchesStatus && matchesPayment;
    });
  }, [orders, search, statusFilter, paymentFilter]);

  /* ---------- Summary values ---------- */

  const pendingCount = orders.filter(
    (order) => normalizeStatus(order.orderStatus) === "pending"
  ).length;

  const preparingCount = orders.filter((order) =>
    ["confirmed", "preparing"].includes(
      normalizeStatus(order.orderStatus)
    )
  ).length;

  const shippedCount = orders.filter(
    (order) => normalizeStatus(order.orderStatus) === "shipped"
  ).length;

  const deliveredCount = orders.filter(
    (order) => normalizeStatus(order.orderStatus) === "delivered"
  ).length;

  // A count-based overview, not a revenue calculation.
  // Sales and payment-specific analytics require payment fields from the API.
  const summaryCards = [
    {
      title: "Orders loaded",
      value: orders.length,
      description: "Orders returned by your API",
      icon: ShoppingBag,
      iconStyle: "bg-[#E8EFE4] text-[#5F7355]",
    },
    {
      title: "Pending",
      value: pendingCount,
      description: "Awaiting order confirmation",
      icon: Clock3,
      iconStyle: "bg-amber-50 text-amber-700",
    },
    {
      title: "In progress",
      value: preparingCount,
      description: "Confirmed or being prepared",
      icon: Package,
      iconStyle: "bg-violet-50 text-violet-700",
    },
    {
      title: "Shipped",
      value: shippedCount,
      description: "Orders dispatched",
      icon: Truck,
      iconStyle: "bg-sky-50 text-sky-700",
    },
  ];

  /* ---------- Open / close modal ---------- */

  const handleView = (order) => {
    setSelectedOrder(order);
    setOrderStatus(order.orderStatus || "Pending");
  };

  const closeModal = () => {
    if (savingStatus) return;

    setSelectedOrder(null);
    setOrderStatus("");
  };

  /* ---------- Update order status ---------- */

  const updateOrderStatus = async () => {
    if (!selectedOrder) return;

    if (orderStatus === selectedOrder.orderStatus) {
      toast("The order already has this status.");
      return;
    }

    setSavingStatus(true);

    try {
      const response = await api.patch(
        `/auth/admin/order/${selectedOrder._id}/status`,
        {
          orderStatus,
        }
      );

      toast.success(
        response.data.message || "Order status updated successfully."
      );

      // Update the order locally immediately.
      const updatedOrder = {
        ...selectedOrder,
        orderStatus,
      };

      setOrders((previous) =>
        previous.map((order) =>
          order._id === selectedOrder._id
            ? updatedOrder
            : order
        )
      );

      setSelectedOrder(updatedOrder);

      // Refresh server data to ensure consistency.
      await fetchOrders(true);

      setSelectedOrder(null);
      setOrderStatus("");
    } catch (error) {
      toast.error(
        error?.response?.data?.message ||
          "Unable to update order status."
      );
    } finally {
      setSavingStatus(false);
    }
  };

  /* ---------- Refresh ---------- */

  const refreshOrders = async () => {
    setRefreshing(true);

    try {
      await fetchOrders(true);
    } finally {
      setRefreshing(false);
    }
  };

  /* ================= UI ================= */

  return (
    <main className="min-h-screen min-w-0 bg-[#FAF9F6] px-3 py-5 sm:px-5 sm:py-6 lg:px-8">
      <div className="mx-auto max-w-[1600px] space-y-7">

        {/* Header */}
        <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <div className="mb-3 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#718365]" />

              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#718365]">
                STORE MANAGEMENT
              </p>
            </div>

            <h1 className="font-display text-3xl font-medium tracking-tight text-[#292724] sm:text-4xl">
              Orders
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-6 text-[#817D75]">
              Follow customer purchases, manage fulfilment, and
              keep every handmade order moving.
            </p>
          </div>

          <button
            type="button"
            onClick={refreshOrders}
            disabled={refreshing || loading}
            className="inline-flex h-11 items-center justify-center gap-2 self-start rounded-md border border-[#E5E0D8] bg-white px-4 text-sm font-medium text-[#68645D] transition hover:border-[#829477] hover:text-[#5F7355] disabled:opacity-50 sm:self-auto"
          >
            <RefreshCw
              size={16}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh orders
          </button>
        </header>

        {/* Error notice */}
        {loadError && orders.length > 0 && (
          <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <p>
              Could not refresh orders. Showing previously loaded data.
            </p>
          </div>
        )}

        {/* Summary */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {summaryCards.map((card) => (
            <SummaryCard
              key={card.title}
              {...card}
              loading={loading}
            />
          ))}
        </section>

        {/* Extra delivery overview */}
        <section className="flex flex-col gap-4 rounded-md border border-[#EAE6DE] bg-white p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <h2 className="font-semibold text-[#292724]">
              Delivery overview
            </h2>

            <p className="mt-1 text-sm text-[#817D75]">
              Track orders that have reached your shipping and delivery stages.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <div className="rounded-md bg-sky-50 px-4 py-3">
              <p className="text-xs text-sky-700">Shipped</p>
              <p className="mt-1 text-xl font-semibold text-sky-900">
                {loading ? "—" : shippedCount}
              </p>
            </div>

            <div className="rounded-md bg-emerald-50 px-4 py-3">
              <p className="text-xs text-emerald-700">Delivered</p>
              <p className="mt-1 text-xl font-semibold text-emerald-900">
                {loading ? "—" : deliveredCount}
              </p>
            </div>
          </div>
        </section>

        {/* Filters */}
        <section className="space-y-4 rounded-md border border-[#EAE6DE] bg-white p-4 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row">
            <div className="relative min-w-0 flex-1">
              <Search
                size={18}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#969087]"
              />

              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search reference, customer, email or phone..."
                aria-label="Search orders"
                className="h-11 w-full rounded-md border border-[#EAE6DE] bg-[#FCFBF9] pl-10 pr-4 text-sm text-[#292724] outline-none transition placeholder:text-[#A39D94] focus:border-[#829477] focus:ring-4 focus:ring-[#5F7355]/10"
              />
            </div>

            <div className="flex min-w-0 flex-col gap-3 sm:flex-row">
              <select
                aria-label="Filter by order status"
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="h-11 min-w-0 rounded-md border border-[#EAE6DE] bg-white px-3 text-sm text-[#68645D] outline-none focus:border-[#829477] sm:min-w-[170px]"
              >
                <option value="all">All statuses</option>

                {ORDER_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by payment method"
                value={paymentFilter}
                onChange={(event) => setPaymentFilter(event.target.value)}
                className="h-11 min-w-0 rounded-md border border-[#EAE6DE] bg-white px-3 text-sm text-[#68645D] outline-none focus:border-[#829477] sm:min-w-[170px]"
              >
                <option value="all">All payments</option>

                {[
                  ...new Set(
                    orders
                      .map((order) => order.paymentMethod)
                      .filter(Boolean)
                  ),
                ].map((method) => (
                  <option key={method} value={String(method).toLowerCase()}>
                    {method}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#8D8981]">
              {loading
                ? "Loading orders..."
                : `${filteredOrders.length} order${filteredOrders.length === 1 ? "" : "s"} found`}
            </p>

            {(search ||
              statusFilter !== "all" ||
              paymentFilter !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setStatusFilter("all");
                  setPaymentFilter("all");
                }}
                className="text-xs font-semibold text-[#5F7355] hover:text-[#3F5136]"
              >
                Clear filters
              </button>
            )}
          </div>
        </section>

        {/* Orders list heading */}
        <section>
          <div className="mb-4">
            <h2 className="text-lg font-semibold text-[#292724]">
              All orders
            </h2>

            <p className="mt-1 text-sm text-[#817D75]">
              Review purchases and update order statuses.
            </p>
          </div>

          {/* Loading skeletons */}
          {loading && (
            <div className="grid grid-cols-1 gap-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="animate-pulse rounded-md border border-[#EAE6DE] bg-white p-5"
                >
                  <div className="h-4 w-32 rounded bg-[#F0EDE7]" />
                  <div className="mt-4 h-5 w-52 rounded bg-[#F0EDE7]" />
                  <div className="mt-4 h-4 w-full max-w-md rounded bg-[#F0EDE7]" />
                </div>
              ))}
            </div>
          )}

          {/* Initial error */}
          {!loading && loadError && orders.length === 0 && (
            <div className="rounded-md border border-rose-200 bg-white px-5 py-14 text-center">
              <AlertCircle size={28} className="mx-auto text-rose-500" />

              <h3 className="mt-3 font-semibold text-[#292724]">
                Couldn't load orders
              </h3>

              <p className="mt-1 text-sm text-[#817D75]">
                Check your connection and try again.
              </p>

              <button
                type="button"
                onClick={() => fetchOrders()}
                className="mt-5 rounded-md bg-[#5F7355] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#4C6043]"
              >
                Try again
              </button>
            </div>
          )}

          {/* Desktop table */}
          {!loading && filteredOrders.length > 0 && (
            <div className="hidden overflow-hidden rounded-md border border-[#EAE6DE] bg-white lg:block">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] text-left">
                  <thead>
                    <tr className="border-b border-[#F0EDE7] bg-[#FCFBF9] text-[10px] font-semibold uppercase tracking-[0.15em] text-[#8D8981]">
                      <th className="px-5 py-4">Order reference</th>
                      <th className="px-5 py-4">Customer</th>
                      <th className="px-5 py-4">Amount</th>
                      <th className="px-5 py-4">Payment</th>
                      <th className="px-5 py-4">Status</th>
                      <th className="px-5 py-4">Date</th>
                      <th className="px-5 py-4">Action</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#F0EDE7]">
                    {filteredOrders.map((order) => (
                      <tr
                        key={order._id}
                        className="transition-colors hover:bg-[#FCFBF9]"
                      >
                        <td className="px-5 py-5">
                          <p className="break-all text-sm font-semibold tracking-wide text-[#292724]">
                            {getOrderReference(order)}
                          </p>

                          <p className="mt-1 text-xs text-[#8D8981]">
                            Order reference
                          </p>
                        </td>

                        <td className="px-5 py-5">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E8EFE4] text-sm font-semibold text-[#5F7355]">
                              {(order.user?.username || "U")
                                .charAt(0)
                                .toUpperCase()}
                            </div>

                            <div className="min-w-0">
                              <p className="max-w-[170px] truncate text-sm font-medium text-[#292724]">
                                {order.user?.username || "Unknown customer"}
                              </p>

                              <p className="mt-1 text-xs text-[#8D8981]">
                                {order.items?.length || 0} item type
                                {(order.items?.length || 0) === 1 ? "" : "s"}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="whitespace-nowrap px-5 py-5 text-sm font-semibold tabular-nums text-[#292724]">
                          {formatCurrency(order.totalPrice)}
                        </td>

                        <td className="px-5 py-5">
                          <span className="text-sm capitalize text-[#68645D]">
                            {order.paymentMethod || "—"}
                          </span>
                        </td>

                        <td className="px-5 py-5">
                          <StatusBadge status={order.orderStatus} />
                        </td>

                        <td className="whitespace-nowrap px-5 py-5">
                          <div className="flex items-center gap-2 text-sm text-[#68645D]">
                            <CalendarDays
                              size={15}
                              className="text-[#969087]"
                            />
                            {formatDate(order.createdAt)}
                          </div>
                        </td>

                        <td className="px-5 py-5">
                          <button
                            type="button"
                            onClick={() => handleView(order)}
                            className="inline-flex items-center gap-2 rounded-md border border-[#E5E0D8] px-3 py-2 text-sm font-semibold text-[#45443E] transition hover:border-[#829477] hover:bg-[#E8EFE4] hover:text-[#40533A]"
                          >
                            View
                            <ArrowUpRight size={15} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="border-t border-[#F0EDE7] px-5 py-4">
                <p className="text-xs text-[#8D8981]">
                  Showing {filteredOrders.length} order
                  {filteredOrders.length === 1 ? "" : "s"}
                </p>
              </div>
            </div>
          )}

          {/* Responsive mobile / tablet cards */}
          {!loading && filteredOrders.length > 0 && (
            <div className="grid grid-cols-1 gap-4 lg:hidden">
              {filteredOrders.map((order) => {
                const address = order.shippingAddress || {};

                return (
                  <article
                    key={order._id}
                    className="min-w-0 overflow-hidden rounded-2xl border border-[#EAE6DE] bg-white"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F0EDE7] p-4 sm:p-5">
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[#8D8981]">
                          Order reference
                        </p>

                        <p className="mt-1.5 break-all text-sm font-semibold tracking-wide text-[#292724]">
                          {getOrderReference(order)}
                        </p>

                        <p className="mt-1 text-xs text-[#8D8981]">
                          Placed {formatDate(order.createdAt)}
                        </p>
                      </div>

                      <StatusBadge status={order.orderStatus} />
                    </div>

                    <div className="space-y-4 p-4 sm:p-5">
                      <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E8EFE4] text-sm font-semibold text-[#5F7355]">
                          {(order.user?.username || "U")
                            .charAt(0)
                            .toUpperCase()}
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="break-words text-sm font-semibold text-[#292724]">
                            {order.user?.username || "Unknown customer"}
                          </p>

                          <p className="mt-1 break-all text-xs text-[#817D75]">
                            {address.phoneNumber || order.user?.email || "No contact details"}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-xl bg-[#FCFBF9] p-3">
                          <p className="text-xs text-[#8D8981]">
                            Order total
                          </p>

                          <p className="mt-1 break-words text-base font-semibold tabular-nums text-[#292724]">
                            {formatCurrency(order.totalPrice)}
                          </p>
                        </div>

                        <div className="rounded-xl bg-[#FCFBF9] p-3">
                          <p className="text-xs text-[#8D8981]">
                            Payment
                          </p>

                          <p className="mt-1 break-words text-sm font-medium capitalize text-[#45443E]">
                            {order.paymentMethod || "—"}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3 border-t border-[#F0EDE7] pt-4">
                        <p className="text-xs text-[#817D75]">
                          {order.items?.length || 0} item type
                          {(order.items?.length || 0) === 1 ? "" : "s"}
                        </p>

                        <button
                          type="button"
                          onClick={() => handleView(order)}
                          className="inline-flex items-center gap-2 rounded-xl bg-[#5F7355] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#4C6043]"
                        >
                          View order
                          <ArrowUpRight size={15} />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Empty state */}
          {!loading && !loadError && filteredOrders.length === 0 && (
            <div className="rounded-2xl border border-dashed border-[#DCD8CF] bg-white px-5 py-14 text-center sm:px-6 sm:py-16">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E8EFE4] text-[#5F7355]">
                {search ||
                statusFilter !== "all" ||
                paymentFilter !== "all" ? (
                  <Search size={25} />
                ) : (
                  <ClipboardList size={25} />
                )}
              </div>

              <h3 className="mt-4 font-semibold text-[#292724]">
                {search ||
                statusFilter !== "all" ||
                paymentFilter !== "all"
                  ? "No matching orders"
                  : "No orders yet"}
              </h3>

              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#817D75]">
                {search ||
                statusFilter !== "all" ||
                paymentFilter !== "all"
                  ? "Try another search term or clear the filters."
                  : "New customer purchases will appear here."}
              </p>

              {(search ||
                statusFilter !== "all" ||
                paymentFilter !== "all") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setStatusFilter("all");
                    setPaymentFilter("all");
                  }}
                  className="mt-5 rounded-xl border border-[#E5E0D8] px-4 py-2.5 text-sm font-medium text-[#5F7355] hover:bg-[#F7F8F4]"
                >
                  Clear filters
                </button>
              )}
            </div>
          )}
        </section>

        <footer className="pb-2 text-center text-xs text-[#A09A90]">
          Made with care for Soft Knot Crochet
        </footer>
      </div>

      {/* Order details modal */}
      {selectedOrder && (
        <OrderDetailsModal
          order={selectedOrder}
          orderStatus={orderStatus}
          setOrderStatus={setOrderStatus}
          onClose={closeModal}
          onSave={updateOrderStatus}
          saving={savingStatus}
        />
      )}
    </main>
  );
};

export default Orders;
