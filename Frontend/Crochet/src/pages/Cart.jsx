import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AlertDialog } from "@base-ui/react/alert-dialog";
import { AlertCircle, ArrowLeft, ArrowRight, ArrowUpRight, LoaderCircle, LogIn, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { AnimatePresence, motion, useIsPresent, useReducedMotion } from "motion/react";
import { Link, useNavigate } from "react-router-dom";
import CartNumber from "../components/Cart/CartNumber";
import useShoppingBag from "../components/Cart/useShoppingBag";
import ProductCatalogGrid from "../components/Products/ProductCatalogGrid";
import ProductOpeningLink from "../components/Products/ProductOpeningLink";
import CheckoutAction from "../components/common/CheckoutAction";
import { productPrice } from "../components/Products/productDisplay";
import { useAuth } from "../context/useAuth";
import api from "../services/api";
import "../components/Products/productCatalog.css";
import "./cart.css";

const emptyItems = [];
const cartLogin = { returnToCart: true };
const rowEase = [0.22, 1, 0.36, 1];

function CartRow({ ref, item, index, reduced, locked, pending, onQuantity, onRemove }) {
  const present = useIsPresent();
  const { product, quantity, priceAtAddition } = item;
  const name = product?.name ?? "Item unavailable";
  const photo = product?.images?.[0]?.url;
  const [failedPhoto, setFailedPhoto] = useState(null);
  const image = photo && failedPhoto !== photo
    ? <img src={photo} alt="" loading={index < 2 ? "eager" : "lazy"} decoding="async" onError={() => setFailedPhoto(photo)} />
    : <ShoppingBag aria-hidden="true" />;

  return (
    <motion.li ref={ref} className="cart-row" inert={!present} layout={reduced ? false : "position"}
      initial={reduced ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduced ? { transition: { duration: 0 } } : { opacity: 0, x: -10, transition: { duration: 0.19 } }}
      transition={{ duration: reduced ? 0 : 0.27, ease: rowEase }}
      aria-busy={Boolean(pending) || undefined}>
      {product?.slug ? (
        <ProductOpeningLink product={product} className="cart-row__photo" tabIndex={-1} aria-label={`View ${name}`}>
          {image}
        </ProductOpeningLink>
      ) : <span className="cart-row__photo">{image}</span>}
      <div className="cart-row__details">
        <h3>
          {product?.slug ? <ProductOpeningLink product={product}>{name}</ProductOpeningLink> : name}
        </h3>
        <p>{productPrice.format(priceAtAddition)} each</p>
      </div>
      {product?._id && (
        <button type="button" className="cart-icon cart-row__remove" aria-label={`Remove ${name}`}
          aria-disabled={locked} onClick={onRemove}>
          {pending === "remove" ? <LoaderCircle className="cart-spinner" aria-hidden="true" /> : <Trash2 aria-hidden="true" />}
        </button>
      )}
      <div className="cart-row__controls">
        <div className="cart-quantity" role="group" aria-label={`Quantity for ${name}`}>
          {product?._id && (
            <button type="button" className="cart-icon cart-quantity__step" aria-label={`Decrease quantity for ${name}`}
              aria-disabled={locked || quantity <= 1} onClick={() => onQuantity(quantity - 1)}>
              <Minus aria-hidden="true" />
            </button>
          )}
          <span className="cart-quantity__value">
            {pending === "quantity" && <LoaderCircle className="cart-spinner" aria-hidden="true" />}
            <CartNumber text={String(quantity)} value={quantity} reduced={reduced} />
          </span>
          {product?._id && (
            <button type="button" className="cart-icon cart-quantity__step cart-quantity__step--increase" aria-label={`Increase quantity for ${name}`}
              aria-disabled={locked} onClick={() => onQuantity(quantity + 1)}>
              <Plus aria-hidden="true" />
            </button>
          )}
        </div>
        <p className="cart-row__total">{productPrice.format(priceAtAddition * quantity)}</p>
      </div>
    </motion.li>
  );
}

function OrderSummary({ count, total, reduced, locked }) {
  const navigate = useNavigate();
  return (
    <aside className="cart-summary" aria-labelledby="cart-summary-heading">
      <h2 id="cart-summary-heading">Order summary</h2>
      <dl className="cart-summary__totals">
        <div><dt>Items in your bag</dt><dd>{count}</dd></div>
        <div className="cart-summary__subtotal">
          <dt>Subtotal</dt>
          <dd><CartNumber text={productPrice.format(total)} value={total} reduced={reduced} /></dd>
        </div>
      </dl>
      <p>Review final charges at checkout.</p>
      <CheckoutAction className="cart-summary__checkout" disabled={locked} onClick={() => navigate("/checkout")}>
        Proceed to checkout
      </CheckoutAction>
    </aside>
  );
}

function BagSkeleton() {
  return (
    <div className="cart-layout">
      <p role="status" className="sr-only">Loading your bag.</p>
      <div className="cart-skeleton__rows" aria-hidden="true">
        {[1, 2, 3].map((row) => <div key={row}><span /><span /><span /></div>)}
      </div>
      <div className="cart-skeleton__summary" aria-hidden="true"><span /><span /><span /></div>
    </div>
  );
}

function BagState({ status, refreshing, onRetry }) {
  const guest = status === "guest";
  const error = status === "error";
  const Icon = error ? AlertCircle : guest ? LogIn : ShoppingBag;
  return (
    <section className="cart-state" aria-labelledby="cart-state-title">
      <span className="cart-state__icon"><Icon aria-hidden="true" /></span>
      <h2 id="cart-state-title">
        {error ? "We couldn’t open your bag." : guest ? "Sign in to see your bag." : "Your bag is empty."}
      </h2>
      <p>{error ? "Try loading it again in a moment." : guest
        ? "Sign in to pick up where you left off."
        : "Find something handmade to keep or give."}</p>
      <div className="cart-state__actions">
        {error && <button type="button" className="brand-button" disabled={refreshing} onClick={onRetry}>
          {refreshing ? "Loading your bag…" : "Try again"}
        </button>}
        {guest && <Link to="/login" state={cartLogin} className="brand-button">Sign in <ArrowRight size={16} aria-hidden="true" /></Link>}
        <Link to="/products" className={`brand-button${guest || error ? " cart-quiet" : ""}`}>
          {guest || error ? "Continue shopping" : "Browse products"}
          <ArrowUpRight size={17} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}

function BagRecommendations({ items, reduced }) {
  const [products, setProducts] = useState(emptyItems);

  useEffect(() => {
    const controller = new AbortController();
    api.get("/products", { signal: controller.signal, timeout: 10000 }).then(({ data }) => {
      if (!controller.signal.aborted && Array.isArray(data.allProducts)) setProducts(data.allProducts.slice(0, 8));
    }).catch(() => { /* Suggestions are optional; the bag remains usable. */ });
    return () => controller.abort();
  }, []);

  const inBag = new Set(items.map((item) => item.product?._id));
  const suggestions = products.filter((product) => !inBag.has(product._id)).slice(0, 4);
  if (!suggestions.length) return null;

  return (
    <section className="product-catalog cart-recommendations" aria-labelledby="cart-recommendations-heading">
      <header>
        <div>
          <p className="cart-eyebrow">A little more to love</p>
          <h2 id="cart-recommendations-heading">You might love these.</h2>
        </div>
        <Link className="brand-button cart-quiet" to="/products">Shop all pieces <ArrowUpRight size={16} aria-hidden="true" /></Link>
      </header>
      <ProductCatalogGrid products={suggestions} titleAs="h3" reduced={reduced} />
    </section>
  );
}

function ShoppingBagPage({ active, checkingSession }) {
  const reduced = useReducedMotion();
  const { bag, status, pending, issue, announcement, run } = useShoppingBag(active, checkingSession);
  const [confirmClear, setConfirmClear] = useState(false);
  const heading = useRef(null);
  const keepItems = useRef(null);
  const clearButton = useRef(null);
  const itemList = useRef(null);
  const nextFocus = useRef(null);
  const items = bag?.items ?? emptyItems;
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  const locked = Boolean(pending) || status !== "ready";
  const clearing = pending?.type === "clear";

  useLayoutEffect(() => {
    if (!nextFocus.current) return;
    const target = itemList.current?.querySelectorAll(".cart-row:not([inert]) .cart-row__remove")[nextFocus.current.index];
    (target ?? heading.current)?.focus();
    nextFocus.current = null;
  }, [bag]);

  function changeQuantity(item, quantity) {
    if (locked || quantity < 1) return;
    run({
      type: "quantity", productId: item.product._id, quantity,
      message: `Quantity updated for ${item.product.name}.`,
    });
  }

  function removeItem(event, item, index) {
    if (locked) return;
    const row = event.currentTarget.closest("li");
    run({
      type: "remove", productId: item.product._id, message: `${item.product.name} removed from your bag.`,
      beforeUpdate(nextBag) {
        if (row.contains(document.activeElement)) nextFocus.current = { index: Math.min(index, nextBag.items.length - 1) };
      },
    });
  }

  async function clearBag() {
    if (locked) return;
    await run({ type: "clear", message: "Your bag was cleared." });
    setConfirmClear(false);
  }

  return (
    <section className="shopping-cart" aria-labelledby="cart-heading">
      <div className="catalog-shell">
        <header className="cart-heading">
          <p className="cart-eyebrow">The Soft Knot shop</p>
          <h1 id="cart-heading" ref={heading} tabIndex={-1}>Your shopping <span>bag.</span></h1>
        </header>
        <p className="sr-only" role="status">{announcement}</p>
        {status === "loading" && <BagSkeleton />}
        {!bag && status !== "loading" && (
          <BagState status={status} refreshing={Boolean(pending)} onRetry={() => run()} />
        )}
        {bag && issue && (
          <div className="cart-notice">
            <p role="alert"><AlertCircle size={19} aria-hidden="true" /> {issue} Refresh your bag to continue.</p>
            <button className="brand-button cart-quiet" type="button" disabled={Boolean(pending)} onClick={() => run()}>
              {pending ? "Refreshing…" : "Refresh bag"}
            </button>
          </div>
        )}
        {bag && (
          <AlertDialog.Root open={confirmClear && Boolean(items.length || clearing)}
            onOpenChange={(open) => { if (!clearing) setConfirmClear(open); }}>
            <AnimatePresence mode="wait" initial={false}>
              {items.length ? (
                <motion.div key="items" className="cart-layout" exit={{ opacity: 0, transition: { duration: reduced ? 0 : 0.19 } }}>
                  <section className="cart-items" aria-labelledby="cart-items-heading">
                    <header className="cart-items__heading">
                      <h2 id="cart-items-heading">{count} {count === 1 ? "item" : "items"} in your bag</h2>
                      <AlertDialog.Trigger ref={clearButton} className="brand-button cart-quiet" disabled={locked}>
                        Clear bag <Trash2 size={16} aria-hidden="true" />
                      </AlertDialog.Trigger>
                    </header>
                    <ul className="cart-items__list" ref={itemList}>
                      <AnimatePresence mode="popLayout" propagate>
                        {items.map((item, index) => (
                          <CartRow key={item._id ?? item.product?._id} item={item} index={index} reduced={reduced}
                            locked={locked} pending={pending?.productId && pending.productId === item.product?._id ? pending.type : null}
                            onQuantity={(quantity) => changeQuantity(item, quantity)}
                            onRemove={(event) => removeItem(event, item, index)} />
                        ))}
                      </AnimatePresence>
                    </ul>
                    <Link className="brand-button cart-quiet cart-continue" to="/products">
                      <ArrowLeft size={16} aria-hidden="true" /> Continue shopping
                    </Link>
                  </section>
                  <OrderSummary count={count} total={bag.totalPrice} reduced={reduced} locked={locked} />
                </motion.div>
              ) : (
                <motion.div key="empty" initial={reduced ? false : { opacity: 0 }} animate={{ opacity: 1 }}>
                  <BagState status="empty" />
                </motion.div>
              )}
            </AnimatePresence>
            <AlertDialog.Portal>
              <AlertDialog.Backdrop className="cart-dialog-backdrop" />
              <AlertDialog.Popup className="cart-dialog" initialFocus={keepItems}
                finalFocus={() => items.length && !issue ? clearButton.current : heading.current}>
                <span className="cart-state__icon"><Trash2 aria-hidden="true" /></span>
                <AlertDialog.Title>Clear your bag?</AlertDialog.Title>
                <AlertDialog.Description>This removes every item from your bag.</AlertDialog.Description>
                <div className="cart-state__actions">
                  <AlertDialog.Close ref={keepItems} className="brand-button cart-quiet" disabled={clearing}>
                    Keep items
                  </AlertDialog.Close>
                  <button className="brand-button" type="button" onClick={clearBag} disabled={locked}>
                    {clearing ? "Clearing…" : "Clear bag"}
                  </button>
                </div>
              </AlertDialog.Popup>
            </AlertDialog.Portal>
          </AlertDialog.Root>
        )}
        {bag && <BagRecommendations items={items} reduced={reduced} />}
      </div>
    </section>
  );
}

export function Cart({ active = true }) {
  const { user, loading } = useAuth();
  const session = user?._id ?? user?.id ?? user?.email ?? (user ? "customer" : "guest");
  return <ShoppingBagPage key={session} active={active} checkingSession={loading} />;
}
