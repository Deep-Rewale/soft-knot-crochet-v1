import React, { useCallback,useEffect, useState } from 'react'
import api from '../services/api'
import toast from 'react-hot-toast'
import {Link, useNavigate } from 'react-router-dom'
import { IoIosArrowBack } from "react-icons/io";
import { CiSquarePlus } from "react-icons/ci";
import { CiSquareMinus } from "react-icons/ci";
import { RiDeleteBin6Line } from "react-icons/ri";
import { IoBagRemoveOutline } from "react-icons/io5";
import { BsLightningChargeFill } from "react-icons/bs";
import { FaHandHoldingHeart } from "react-icons/fa";
import { MdOutlineShoppingBag } from "react-icons/md";


export const Cart = () => {


  const navigate = useNavigate();

  const [cartItems, setCartItems] = useState([]);
  const [totalPrice, setTotalPrice] = useState(0);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cartError, setCartError] = useState(false);
  const [busyProduct, setBusyProduct] = useState(null);
  const [clearingCart, setClearingCart] = useState(false);

  const fetchedCart = useCallback(async () => {
    const response = await api.get("/cart");
    const cart = response.data.cart;

    setCartItems(cart.items || []);
    setTotalPrice(cart.totalPrice || 0);
    setCartError(false);

    return cart.items || [];
  }, []);

  // Fetch cart
  useEffect(() => {
    let cancelled = false;

    async function loadCart() {
      try {
        const response = await api.get("/cart");

        if (cancelled) return;

        const cart = response.data.cart;
        setCartItems(cart.items || []);
        setTotalPrice(cart.totalPrice || 0);
      } catch (error) {
        console.error("Cart loading error:", error);

        if (!cancelled) {
          setCartError(true);
          toast.error(
            error?.response?.data?.message || "Couldn't load your cart."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadCart();

    return () => {
      cancelled = true;
    };
  }, []);

  // Fetch recommendations
  useEffect(() => {
    let cancelled = false;

    async function fetchRecommendations() {
      try {
        const response = await api.get("/products");
        const allProducts = response.data.allProducts || [];

        if (!cancelled) {
          setRecommendations(allProducts.slice(0, 8));
        }
      } catch (error) {
        console.error("Recommendation loading error:", error);
      }
    }

    fetchRecommendations();

    return () => {
      cancelled = true;
    };
  }, []);

  // Keep recommendations updated to exclude cart items
  const cartProductIds = new Set(
    cartItems.map((item) => item.product?._id).filter(Boolean)
  );

  const suggestedProducts = recommendations
    .filter((product) => !cartProductIds.has(product._id))
    .slice(0, 4);

  const formatPrice = (price) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(price || 0);

  // Update quantity
  const updateQuantity = async (productId, quantity) => {
    if (quantity < 1 || busyProduct) return;

    try {
      setBusyProduct(productId);

      await api.post(`/cart/item/${productId}`, { quantity });
      await fetchedCart();

      toast.success("Quantity updated");
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Couldn't update quantity."
      );
    } finally {
      setBusyProduct(null);
    }
  };

  // Remove individual item
  const removeItem = async (productId) => {
    if (busyProduct) return;

    try {
      setBusyProduct(productId);

      const response = await api.delete(`/cart/item/${productId}`);
      await fetchedCart();

      toast.success(response.data.message || "Item removed from cart");
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Couldn't remove this item."
      );
    } finally {
      setBusyProduct(null);
    }
  };

  // Clear entire cart
  const removeFullCart = async () => {
    if (clearingCart || busyProduct || cartItems.length === 0) return;

    const confirmed = window.confirm(
      "Are you sure you want to remove everything from your cart?"
    );

    if (!confirmed) return;

    try {
      setClearingCart(true);

      const response = await api.delete("/cart/remove");
      await fetchedCart();

      toast.success(response.data.message || "Cart cleared");
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Couldn't clear your cart."
      );
    } finally {
      setClearingCart(false);
    }
  };

  const itemCount = cartItems.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  return (
    <main className="min-h-screen bg-cream py-10 sm:py-14 lg:py-16">
      <div className="site-container">
        {/* Page heading */}
        <div className="mb-9 sm:mb-12">
          <p className="eyebrow mb-3">A LITTLE LOVE, IN YOUR BAG</p>

          <h1 className="font-display text-4xl text-charcoal sm:text-5xl lg:text-6xl">
            Your little <span className="italic text-sage">treasures.</span>
          </h1>

          <p className="mt-3 text-sm text-charcoal/60 sm:text-base">
            Handmade happiness, gathered just for you.
          </p>
        </div>

        {/* Loading skeleton */}
        {loading && (
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-12">
            <div className="space-y-5">
              {Array.from({ length: 3 }).map((_, index) => (
                <div
                  key={index}
                  className="flex animate-pulse gap-4 border-b border-border pb-5"
                >
                  <div className="h-28 w-24 shrink-0 rounded-xl bg-beige sm:h-32 sm:w-28" />
                  <div className="flex-1 space-y-3 pt-2">
                    <div className="h-4 w-3/4 rounded bg-beige" />
                    <div className="h-4 w-1/3 rounded bg-beige" />
                    <div className="h-9 w-28 rounded-lg bg-beige" />
                  </div>
                </div>
              ))}
            </div>

            <div className="h-64 animate-pulse rounded-2xl bg-beige/70" />
          </div>
        )}

        {/* Cart error */}
        {!loading && cartError && (
          <div className="rounded-2xl border border-border bg-white/60 px-5 py-14 text-center">
            <p className="font-display text-2xl text-charcoal">
              Your bag couldn't be opened.
            </p>
            <button
              type="button"
              onClick={async () => {
                setLoading(true);
                try {
                  await fetchedCart();
                } catch {
                  setCartError(true);
                  toast.error("Please try again.");
                } finally {
                  setLoading(false);
                }
              }}
              className="mt-5 rounded-full bg-sage px-6 py-3 text-sm font-semibold text-white hover:bg-charcoal"
            >
              Try again
            </button>
          </div>
        )}

        {/* Empty cart */}
        {!loading && !cartError && cartItems.length === 0 && (
          <div className="rounded-md border border-border bg-white/50 px-5 py-16 text-center sm:py-20">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-sage-light text-3xl text-sage">
              <FaHandHoldingHeart />
            </div>

            <p className="eyebrow mt-6">NOTHING HERE JUST YET</p>

            <h2 className="mt-3 font-display text-3xl text-charcoal sm:text-4xl">
              Your basket is waiting for a little love.
            </h2>

            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-charcoal/60">
              Discover thoughtful, handmade pieces and find something
              special to call your own.
            </p>

            <Link
              to="/products"
              className="mt-7 inline-flex gap-2 rounded-md bg-sage px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-charcoal"
            >
              Explore the collection <MdOutlineShoppingBag  size={20}/>
            </Link>
          </div>
        )}

        {/* Cart content */}
        {!loading && !cartError && cartItems.length > 0 && (
          <>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-charcoal/60">
                {itemCount} {itemCount === 1 ? "item" : "items"} in your bag
              </p>

              <button
                type="button"
                onClick={removeFullCart}
                disabled={clearingCart || Boolean(busyProduct)}
                className="btn-secondary flex items-center gap-2 text-md text-charcoal/55  transition hover:text-red-600 disabled:opacity-40"
              >
                {clearingCart ? "Clearing..." : "Clear bag"} <IoBagRemoveOutline size={18} />
              </button>
            </div>

            <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-12">
              {/* Cart items */}
              <section className="min-w-0">
                <div className="border-t border-border">
                  {cartItems.map((item) => {
                    const product = item.product;

                    if (!product) return null;

                    const isBusy = busyProduct === product._id;

                    return (
                      <article
                        key={product._id}
                        className={`flex gap-4 border-b border-border py-5 transition-opacity sm:gap-6 sm:py-6 ${
                          isBusy ? "opacity-60" : ""
                        }`}
                      >
                        <Link
                          to={`/product/${product.slug}`}
                          className="h-28 w-24 shrink-0 overflow-hidden rounded-xl bg-sage-light sm:h-36 sm:w-32"
                        >
                          {product.images?.[0]?.url && (
                            <img
                              src={product.images[0].url}
                              alt={product.name}
                              loading="lazy"
                              className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                            />
                          )}
                        </Link>

                        <div className="flex min-w-0 flex-1 flex-col">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <Link
                                to={`/product/${product.slug}`}
                                className="font-display text-lg leading-snug text-charcoal transition hover:text-sage sm:text-xl"
                              >
                                {product.name}
                              </Link>

                              <p className="mt-2 text-sm font-semibold text-charcoal">
                                {formatPrice(product.price)}
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() => removeItem(product._id)}
                              disabled={Boolean(busyProduct)}
                              aria-label={`Remove ${product.name}`}
                              className="shrink-0 p-1 text-charcoal/40 transition hover:text-red-600 disabled:opacity-40"
                            >
                             <RiDeleteBin6Line size={20} />
                            </button>
                          </div>

                          <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4">
                            <div className="inline-flex  items-center rounded-md border border-border bg-white">
                              <button
                                type="button"
                                disabled={item.quantity <= 1 || Boolean(busyProduct)}
                                onClick={() =>
                                  updateQuantity(product._id, item.quantity - 1)
                                }
                                aria-label="Decrease quantity"
                                className="flex justify-center items-center h-9 w-9 text-lg text-charcoal transition hover:text-sage disabled:opacity-30"
                              >
                                <CiSquareMinus size={25} />
                              </button>

                              <span className="min-w-8 text-center text-sm">
                                {item.quantity}
                              </span>

                              <button
                                type="button"
                                disabled={Boolean(busyProduct)}
                                onClick={() =>
                                  updateQuantity(product._id, item.quantity + 1)
                                }
                                aria-label="Increase quantity"
                                className="flex justify-center items-center h-9 w-9 text-lg text-charcoal transition hover:text-sage disabled:opacity-30"
                              >
                                <CiSquarePlus size={25} />
                              </button>
                            </div>

                            <p className="text-sm font-semibold text-charcoal">
                              {formatPrice(product.price * item.quantity)}
                            </p>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>

                <Link
                  to="/products"
                  className="mt-6 btn-secondary inline-flex items-center gap-2 text-sm font-semibold text-charcoal transition hover:text-sage"
                >
                  <span aria-hidden="true"><IoIosArrowBack size={20} /></span> Continue shopping
                </Link>
              </section>

              {/* Order summary */}
              <aside className="rounded-md border border-border bg-white/70 p-5 sm:p-6 lg:sticky lg:top-24">
                <h2 className="font-display text-2xl text-charcoal">
                  Order summary
                </h2>

                <div className="mt-6 space-y-4 border-b border-border pb-5">
                  <div className="flex items-center justify-between gap-4 text-sm text-charcoal/65">
                    <span>Items ({itemCount})</span>
                    <span>{formatPrice(totalPrice)}</span>
                  </div>

                  <div className="flex items-center justify-between gap-4 text-sm text-charcoal/65">
                    <span>Shipping</span>
                    <span className="text-xs">Calculated at checkout</span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 py-5">
                  <span className="font-semibold text-charcoal">Subtotal</span>
                  <span className="text-xl font-semibold text-charcoal">
                    {formatPrice(totalPrice)}
                  </span>
                </div>

                <p className="mb-5 text-xs leading-5 text-charcoal/50">
                  Final shipping charges and the payable total will be shown
                  at checkout.
                </p>

                <button
                  type="button"
                  onClick={() => navigate("/checkout")}
                  disabled={Boolean(busyProduct) || clearingCart}
                  className="flex  min-h-12 w-full items-center justify-center gap-2 rounded-md bg-sage px-5 py-3.5 text-sm font-semibold text-white transition duration-300 hover:bg-charcoal disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Proceed to checkout <span aria-hidden="true">< BsLightningChargeFill size={18} /></span>
                </button>

                <div className="mt-5 flex items-center justify-center gap-2 text-xs text-charcoal/55">
                  <span className="text-sage">♡</span>
                  Handmade with love, always.
                </div>
              </aside>
            </div>
          </>
        )}

        {/* Recommendations */}
        {!loading && !cartError && suggestedProducts.length > 0 && (
          <section className="mt-20 border-t border-border pt-12 sm:mt-28 sm:pt-16">
            <p className="eyebrow mb-3">A LITTLE MORE TO LOVE</p>

            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-3xl text-charcoal sm:text-4xl">
                  You might <span className="italic text-sage">love these.</span>
                </h2>

                <p className="mt-3 text-sm text-charcoal/60">
                  A few more handmade favourites for you.
                </p>
              </div>

              <Link
                to="/products"
                className="hidden border-b border-sage/40 pb-1 text-md font-semibold text-charcoal transition hover:text-sage sm:block"
              >
                <div className='flex items-center gap-3'>Shop all pieces <MdOutlineShoppingBag size={20}/></div>
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-4">
              {suggestedProducts.map((product) => (
                <Link
                  key={product._id}
                  to={`/product/${product.slug}`}
                  className="group min-w-0"
                >
                  <div className="relative aspect-[4/5] overflow-hidden rounded-md bg-sage-light">
                    {product.images?.[0]?.url ? (
                      <img
                        src={product.images[0].url}
                        alt={product.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center font-display text-sage">
                        Made with love
                      </div>
                    )}
                     <span className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-cream text-charcoal shadow-sm transition-all duration-300 sm:translate-y-2 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100">
                                                                    <MdOutlineShoppingBag />
                                                                  </span>  
                  </div>

                  <div className="flex items-start justify-between gap-2 pt-3">
                    <p className="min-w-0 text-sm font-semibold text-charcoal transition group-hover:text-sage">
                      {product.name}
                    </p>

                    <p className="shrink-0 text-sm font-semibold text-charcoal">
                      {formatPrice(product.price)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>

            <Link
              to="/products"
              className="mt-7 inline-flex border-b border-sage/40 pb-1 text-sm font-semibold text-charcoal sm:hidden"
            >
              <div className='flex items-center gap-3'>Shop all pieces <MdOutlineShoppingBag size={20}/></div>
            </Link>
          </section>
        )}
      </div>
    </main>
  );
}
