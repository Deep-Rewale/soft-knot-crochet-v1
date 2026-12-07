
import React, { useCallback, useEffect, useState } from "react";
import {
  IndianRupee,
  ShoppingBag,
  Package,
  Users,
  Clock3,
  CheckCircle2,
  Truck,
  ClipboardList,
  RefreshCw,
  ArrowUpRight,
  ArrowRight,
  CalendarDays,
  AlertTriangle,
} from "lucide-react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../services/api";

const formatCurrency = (amount = 0) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

const formatDate = (date) => {
  if (!date) return "—";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

// Customer-friendly reference format.
// Prefer a stored reference when the backend provides one.
const getOrderReference = (order) => {
  const savedReference = order?.orderNumber || order?.orderReference;

  if (savedReference) {
    const reference = String(savedReference).toUpperCase();

    return reference.startsWith("SKC-")
      ? reference
      : `SKC-${reference}`;
  }

  // Fallback for existing orders that do not have a stored reference.
  return `SKC-${String(order?._id || "")
    .slice(-8)
    .toUpperCase()}`;
};

const statusStyles = {
  pending: "bg-amber-50 text-amber-800 ring-amber-200",
  preparing: "bg-violet-50 text-violet-800 ring-violet-200",
  processing: "bg-violet-50 text-violet-800 ring-violet-200",
  shipped: "bg-sky-50 text-sky-800 ring-sky-200",
  delivered: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  cancelled: "bg-rose-50 text-rose-800 ring-rose-200",
};

const getStatusStyle = (status = "") => {
  const normalized = status.toLowerCase().replace(/[\s_-]/g, "");

  return (
    statusStyles[normalized] ||
    "bg-stone-100 text-stone-600 ring-stone-200"
  );
};

const StatCard = ({
  title,
  value,
  description,
  icon: Icon,
  iconStyle,
  loading,
}) => (
  <article className="group rounded-md border border-[#EAE6DE] bg-white p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#D5DDCE] hover:shadow-lg hover:shadow-[#292724]/[0.04] sm:p-6">
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-sm font-medium text-[#79766F]">{title}</p>

        {loading ? (
          <div className="mt-3 h-9 w-28 animate-pulse rounded-lg bg-[#F0EDE7]" />
        ) : (
          <p className="mt-3 break-words text-2xl font-semibold tracking-tight text-[#292724] sm:text-[30px]">
            {value}
          </p>
        )}
      </div>

      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconStyle}`}
      >
        <Icon size={21} strokeWidth={1.7} />
      </div>
    </div>

    <p className="mt-4 text-xs leading-5 text-[#8D8981]">
      {description}
    </p>
  </article>
);

const Dashboard = () => {
  const [dashBoard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);

  const fetchDashboard = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError(false);

    try {
      const response = await api.get("/auth/admin/dashboard");
      setDashboard(response.data);
    } catch (err) {
      setError(true);

      toast.error(
        err?.response?.data?.message ||
          "Unable to load dashboard data"
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const recentOrders = Array.isArray(dashBoard?.recentOrders)
    ? dashBoard.recentOrders
    : [];

  const metricsLoading = loading || (!dashBoard && error);

  const orderStatuses = [
    {
      label: "Pending",
      value: dashBoard?.pendingOrders ?? 0,
      icon: Clock3,
      iconStyle: "bg-amber-50 text-amber-700",
      dot: "bg-amber-500",
    },
    {
      label: "Preparing",
      value: dashBoard?.PreparingOrders ?? 0,
      icon: Package,
      iconStyle: "bg-violet-50 text-violet-700",
      dot: "bg-violet-500",
    },
    {
      label: "Shipped",
      value: dashBoard?.shippedOrders ?? 0,
      icon: Truck,
      iconStyle: "bg-sky-50 text-sky-700",
      dot: "bg-sky-500",
    },
    {
      label: "Delivered",
      value: dashBoard?.deliveredOrdersCount ?? 0,
      icon: CheckCircle2,
      iconStyle: "bg-emerald-50 text-emerald-700",
      dot: "bg-emerald-500",
    },
  ];

  return (
    <main className="min-h-screen bg-[#FAF9F6] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1600px] space-y-7">

        {/* Header */}
        <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <div className="mb-3 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#718365]" />
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#718365]">
                SOFT KNOT CROCHET
              </p>
            </div>

            <h1 className="font-display text-3xl font-medium tracking-tight text-[#292724] sm:text-4xl">
              Your store, at a glance.
            </h1>

            <p className="mt-2 text-sm text-[#817D75]">
              Manage your orders and keep your store running smoothly.
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchDashboard(true)}
            disabled={loading || refreshing}
            className="inline-flex items-center justify-center gap-2 self-start rounded-md border border-[#E5E0D8] bg-white px-4 py-3 text-sm font-medium text-[#45443E] transition hover:border-[#5F7355] hover:text-[#5F7355] disabled:cursor-not-allowed disabled:opacity-60 sm:self-auto"
          >
            <RefreshCw
              size={16}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh data
          </button>
        </header>

        {/* Error state */}
        {error && !dashBoard && (
          <section className="flex flex-col items-start gap-4 rounded-2xl border border-rose-200 bg-white p-6 sm:flex-row sm:items-center">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <AlertTriangle size={21} />
            </div>

            <div className="flex-1">
              <h2 className="font-semibold text-[#292724]">
                Couldn't load your dashboard
              </h2>
              <p className="mt-1 text-sm text-[#817D75]">
                Check your connection and try again.
              </p>
            </div>

            <button
              type="button"
              onClick={() => fetchDashboard()}
              className="rounded-xl bg-[#5F7355] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#4C6043]"
            >
              Try again
            </button>
          </section>
        )}

        {/* Store metrics */}
        <section>
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#292724]">
                Store overview
              </h2>
              <p className="mt-1 text-xs text-[#8D8981]">
                All-time figures
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Total sales"
              value={formatCurrency(dashBoard?.totalSales)}
              description="Sales recorded by your store"
              icon={IndianRupee}
              iconStyle="bg-[#E8EFE4] text-[#5F7355]"
              loading={metricsLoading}
            />

            <StatCard
              title="Total orders"
              value={dashBoard?.totalOrders ?? "—"}
              description="Orders placed by customers"
              icon={ShoppingBag}
              iconStyle="bg-[#F3EBDD] text-[#99764A]"
              loading={metricsLoading}
            />

            <StatCard
              title="Total products"
              value={dashBoard?.totalProducts ?? "—"}
              description="Products in your catalogue"
              icon={Package}
              iconStyle="bg-[#EAF0F8] text-[#55769D]"
              loading={metricsLoading}
            />

            <StatCard
              title="Total customers"
              value={dashBoard?.totalUsers ?? "—"}
              description="Registered customer accounts"
              icon={Users}
              iconStyle="bg-[#F2EAF5] text-[#8B679A]"
              loading={metricsLoading}
            />
          </div>
        </section>

        {/* Order fulfilment */}
        <section className="overflow-hidden rounded-2xl border border-[#EAE6DE] bg-white">
          <div className="flex flex-col justify-between gap-3 border-b border-[#F0EDE7] px-5 py-5 sm:flex-row sm:items-center sm:px-6">
            <div>
              <h2 className="text-lg font-semibold text-[#292724]">
                Order fulfilment
              </h2>
              <p className="mt-1 text-sm text-[#817D75]">
                Follow each order from preparation to delivery.
              </p>
            </div>

            <Link
              to="/admin/orders"
              className="inline-flex items-center gap-2 self-start text-sm btn-secondary font-semibold text-[#5F7355] transition hover:text-[#3F5136] sm:self-auto"
            >
              Manage orders
              <ArrowRight size={16} />
            </Link>
          </div>

          <div className="grid grid-cols-2 divide-x divide-y divide-[#F0EDE7] lg:grid-cols-4 lg:divide-y-0">
            {orderStatuses.map((status) => {
              const Icon = status.icon;

              return (
                <div
                  key={status.label}
                  className="p-5 transition hover:bg-[#FCFBF9] sm:p-6"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm text-[#79766F]">
                      {status.label}
                    </span>

                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${status.iconStyle}`}
                    >
                      <Icon size={18} strokeWidth={1.8} />
                    </div>
                  </div>

                  <p className="mt-4 text-3xl font-semibold tracking-tight text-[#292724]">
                    {metricsLoading ? "—" : status.value}
                  </p>

                  <div className="mt-3 flex items-center gap-2">
                    <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
                    <span className="text-xs text-[#8D8981]">
                      {status.label} orders
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Fulfilment reminder */}
        {!metricsLoading && dashBoard && (
          <section
            className={`flex flex-col gap-4 rounded-md border p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6 ${
              Number(dashBoard.pendingOrders) > 0
                ? "border-[#E8DCC4] bg-[#F8F2E8]"
                : "border-[#DCE5D7] bg-[#F0F4ED]"
            }`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  Number(dashBoard.pendingOrders) > 0
                    ? "bg-white text-[#99764A]"
                    : "bg-white text-[#5F7355]"
                }`}
              >
                {Number(dashBoard.pendingOrders) > 0 ? (
                  <Clock3 size={19} />
                ) : (
                  <CheckCircle2 size={19} />
                )}
              </div>

              <div>
                <h3 className="font-semibold text-[#292724]">
                  {Number(dashBoard.pendingOrders) > 0
                    ? `${dashBoard.pendingOrders} order${Number(dashBoard.pendingOrders) === 1 ? "" : "s"} waiting for attention`
                    : "You're all caught up"}
                </h3>

                <p className="mt-1 text-sm leading-5 text-[#79766F]">
                  {Number(dashBoard.pendingOrders) > 0
                    ? "Review pending orders so your customers know their handmade items are being taken care of."
                    : "Check your latest orders and keep your product catalogue up to date."}
                </p>
              </div>
            </div>

            <Link
              to="/admin/orders"
              className="inline-flex shrink-0 items-center gap-2 self-start text-sm font-semibold text-[#5F7355] transition hover:text-[#3F5136] btn-secondary sm:self-auto"
            >
              Review orders
              <ArrowRight size={16} />
            </Link>
          </section>
        )}

        {/* Recent orders */}
        <section className="overflow-hidden rounded-md border border-[#EAE6DE] bg-white">
          <div className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center sm:px-6 sm:py-6">
            <div>
              <h2 className="text-lg font-semibold text-[#292724]">
                Recent orders
              </h2>

              <p className="mt-1 text-sm text-[#817D75]">
                A quick look at your latest customer purchases.
              </p>
            </div>

            <Link
              to="/admin/orders"
              className="inline-flex items-center justify-center gap-2 self-start rounded-md bg-[#5F7355] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#4C6043] sm:self-auto"
            >
              View all orders
              <ArrowUpRight size={16} />
            </Link>
          </div>

          {error && dashBoard && (
            <div className="mx-5 mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 sm:mx-6">
              Refresh failed. Showing the last successfully loaded data.
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <thead>
                <tr className="border-y border-[#F0EDE7] bg-[#FCFBF9] text-[10px] font-semibold uppercase tracking-[0.15em] text-[#8D8981]">
                  <th className="px-6 py-4">Order reference</th>
                  <th className="px-6 py-4">Customer</th>
                  <th className="px-6 py-4">Total</th>
                  <th className="px-6 py-4">Payment</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4"> </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#F0EDE7]">
                {loading ? (
                  Array.from({ length: 4 }).map((_, index) => (
                    <tr key={index}>
                      {Array.from({ length: 6 }).map((__, cell) => (
                        <td key={cell} className="px-6 py-5">
                          <div className="h-4 w-24 animate-pulse rounded bg-[#F0EDE7]" />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : recentOrders.length > 0 ? (
                  recentOrders.map((order) => (
                    <tr
                      key={order._id}
                      className="transition-colors hover:bg-[#FCFBF9]"
                    >
                      {/* Order reference like the screenshot */}
                      <td className="px-6 py-5">
                        <p className="text-[10px] font-medium uppercase tracking-[0.15em] text-[#8D8981]">
                          Order reference
                        </p>

                        <p className="mt-1.5 font-medium tracking-[0.04em] text-[#292724]">
                          {getOrderReference(order)}
                        </p>

                        <p className="mt-1 text-xs text-[#8D8981]">
                          Placed on {formatDate(order.createdAt)}
                        </p>
                      </td>

                      {/* Customer */}
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E8EFE4] text-sm font-semibold text-[#5F7355]">
                            {(order.user?.username || "U")
                              .charAt(0)
                              .toUpperCase()}
                          </div>

                          <div>
                            <p className="font-medium text-[#292724]">
                              {order.user?.username || "Unknown user"}
                            </p>
                            <p className="mt-1 text-xs text-[#8D8981]">
                              Customer
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Total */}
                      <td className="whitespace-nowrap px-6 py-5 font-semibold tabular-nums text-[#292724]">
                        {formatCurrency(order.totalPrice)}
                      </td>

                      {/* Payment */}
                      <td className="px-6 py-5">
                        <span className="inline-flex  border border-[#EAE6DE] bg-white px-2.5 py-1.5 text-xs font-medium capitalize text-[#68645D]">
                          {order.paymentMethod || "—"}
                        </span>
                      </td>

                      {/* Order status */}
                      <td className="px-6 py-5">
                        <span
                          className={`inline-flex whitespace-nowrap  px-3 py-1.5 text-xs font-medium capitalize ring-1 ring-inset ${getStatusStyle(order.orderStatus)}`}
                        >
                          {order.orderStatus || "Unknown"}
                        </span>
                      </td>

                      {/* Action */}
                      <td className="px-6 py-5">
                        <Link
                          to="/admin/orders"
                          aria-label={`View orders, reference ${getOrderReference(order)}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#EAE6DE] text-[#79766F] transition hover:border-[#D5DDCE] hover:bg-[#E8EFE4] hover:text-[#5F7355]"
                        >
                          <ArrowUpRight size={17} />
                        </Link>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="px-6 py-16 text-center">
                      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E8EFE4] text-[#5F7355]">
                        {error ? (
                          <AlertTriangle size={25} />
                        ) : (
                          <ClipboardList size={25} />
                        )}
                      </div>

                      <h3 className="mt-4 font-semibold text-[#292724]">
                        {error
                          ? "Orders couldn't be loaded"
                          : "No orders yet"}
                      </h3>

                      <p className="mt-1 text-sm text-[#817D75]">
                        {error
                          ? "Refresh the dashboard to try again."
                          : "New customer orders will appear here."}
                      </p>

                      {error && (
                        <button
                          type="button"
                          onClick={() => fetchDashboard()}
                          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#5F7355] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#4C6043]"
                        >
                          <RefreshCw size={15} />
                          Try again
                        </button>
                      )}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {!loading && recentOrders.length > 0 && (
            <div className="flex items-center justify-between gap-3 border-t border-[#F0EDE7] px-6 py-4">
              <p className="text-xs text-[#8D8981]">
                Showing the latest {recentOrders.length} orders
              </p>

              <Link
                to="/admin/orders"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#5F7355] hover:text-[#3F5136]"
              >
                All orders
                <ArrowRight size={14} />
              </Link>
            </div>
          )}
        </section>

        <footer className="pb-2 text-center text-xs text-[#A09A90]">
          Made with care for Soft Knot Crochet
        </footer>
      </div>
    </main>
  );
};

export default Dashboard;
