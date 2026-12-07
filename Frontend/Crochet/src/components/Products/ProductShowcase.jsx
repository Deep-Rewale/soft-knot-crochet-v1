import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { FiArrowDown, FiArrowUpRight, FiChevronLeft, FiChevronRight, FiPause, FiPlay, FiX } from "react-icons/fi";
import { useAuth } from "../../context/useAuth";
import api from "../../services/api";
import { productPath, productPrice } from "./productDisplay";
import { connectShowcase, flyShowcasePhoto } from "./shopShowcaseMotion";
import "./productShowcase.css";

const pieceLimit = 6;
const motionQuery = "(prefers-reduced-motion: reduce)";
const number = (index) => String(index + 1).padStart(2, "0");
const countItems = (cart) => (cart?.items ?? []).reduce((total, item) => total + item.quantity, 0);
const visibleBag = () => [...document.querySelectorAll("[data-cart-target]")].find((link) => link.offsetWidth);

function useShowcaseBag(user) {
  const [bag, setBag] = useState(null);
  const [count, setCount] = useState(null);
  const [purchase, setPurchase] = useState(null);
  const pending = useRef(false);
  const readCart = useRef(null);
  const flight = useRef(null);
  const feedback = useRef(0);
  const mounted = useRef(false);
  const countId = useId();
  const userId = user?._id ?? user?.id;
  const hasCount = Boolean(user && count > 0);

  useEffect(() => {
    mounted.current = true;
    const resize = () => setBag(visibleBag() ?? null);
    resize();
    window.addEventListener("resize", resize);
    return () => {
      mounted.current = false;
      window.removeEventListener("resize", resize);
      flight.current?.();
      window.clearTimeout(feedback.current);
    };
  }, []);

  useEffect(() => {
    setCount(null);
    if (!userId) return;
    const request = new AbortController();
    readCart.current = request;
    api.get("/cart", { signal: request.signal, timeout: 10000 }).then(({ data }) => {
      if (!request.signal.aborted) setCount(countItems(data.cart));
    }, (error) => {
      if (!request.signal.aborted && error.response?.status === 404) setCount(0);
    });
    return () => request.abort();
  }, [userId]);

  useEffect(() => {
    if (!bag || !hasCount) return;
    const previous = bag.getAttribute("aria-describedby");
    bag.setAttribute("aria-describedby", previous ? `${previous} ${countId}` : countId);
    return () => {
      if (previous) bag.setAttribute("aria-describedby", previous);
      else bag.removeAttribute("aria-describedby");
    };
  }, [bag, hasCount, countId]);

  async function add(product, photo) {
    if (!user || pending.current) return;
    pending.current = true;
    setPurchase({ productId: product._id, status: "pending" });
    window.clearTimeout(feedback.current);
    flight.current?.();
    flight.current = null;
    try {
      const { data } = await api.post("/cart", { productId: product._id, quantity: 1 });
      if (!data.success) throw new Error(data.message);
      if (!mounted.current) return;
      readCart.current?.abort();
      const arrival = () => {
        setCount(countItems(data.cart ?? data.createCart));
        setPurchase({ productId: product._id, status: "added" });
        pending.current = false;
        feedback.current = window.setTimeout(() => setPurchase(null), 1800);
      };
      flight.current = flyShowcasePhoto(photo, visibleBag(), arrival);
    } catch (error) {
      pending.current = false;
      if (mounted.current) {
        setPurchase({
          productId: product._id, status: "error",
          message: error.response?.data?.message || "Couldn't add this piece to your bag. Try again.",
        });
      }
    }
  }

  const badge = bag && hasCount && createPortal(
    <span key={count} className="kids-showcase__bag-count">
      <span aria-hidden="true">{count}</span>
      <span className="sr-only" id={countId}>{count} {count === 1 ? "item" : "items"}</span>
    </span>,
    bag,
  );
  return { add, purchase, badge };
}

function ShowcasePiece({ product, index, selected, previewOpen, tabIndex, photo, onOpen, onHover, onFocus, onBlur }) {
  const visual = useRef(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!photo?.changed || matchMedia(motionQuery).matches) return;
    const bump = visual.current.animate([
      { transform: "none" }, { transform: "scale(1.035)" }, { transform: "none" },
    ], { delay: 350, duration: 420, easing: "ease-in-out" });
    return () => bump.cancel();
  }, [photo]);

  return (
    <button type="button" className="kids-showcase__piece" aria-label={`View ${product.name}, ${productPrice.format(product.price)}`}
      tabIndex={tabIndex} inert={previewOpen} data-piece={index} data-selected={selected || undefined}
      onClick={() => onOpen(index)} onPointerEnter={(event) => {
        if (event.pointerType === "mouse") onHover(index);
      }} onPointerLeave={() => onHover(null)} onFocus={onFocus} onBlur={onBlur}>
      <span className="kids-showcase__photo" ref={visual}>
        <img src={product.images[0].url} alt="" draggable={false} decoding="async"
          fetchPriority={index === 0 ? "high" : "auto"} hidden={failed} onError={() => setFailed(true)} />
        {failed && <span className="kids-showcase__photo-fallback">Photo unavailable</span>}
        {photo?.changed && (
          <>
            {photo.previous > 0 && <img className="kids-showcase__photo-layer" alt="" draggable={false}
              src={product.images[photo.previous].url} />}
            <img key={photo.index} className="kids-showcase__photo-layer kids-showcase__photo-layer--arriving"
              alt="" draggable={false} src={product.images[photo.index].url} />
          </>
        )}
      </span>
    </button>
  );
}

function ShowcaseIndex({ index, category, detail, reduced }) {
  const digits = useRef(null);
  const initial = useRef(number(index));
  useLayoutEffect(() => {
    const value = number(index);
    const label = digits.current;
    if (label.textContent === value) return;
    if (reduced) {
      label.textContent = value;
      return;
    }
    const options = { duration: 700, easing: "cubic-bezier(.65,0,.35,1)" };
    const leaving = label.animate([{ transform: "none" }, { transform: "translateY(-110%)" }], options);
    let arriving;
    const swap = window.setTimeout(() => {
      leaving.cancel();
      label.textContent = value;
      arriving = label.animate([{ transform: "translateY(110%)" }, { transform: "none" }], options);
    }, 300);
    return () => {
      window.clearTimeout(swap);
      leaving.cancel();
      arriving?.cancel();
    };
  }, [index, reduced]);

  return (
    <div className="kids-showcase__index" aria-hidden="true">
      <span><b ref={digits}>{initial.current}</b></span>
      <span key={Boolean(detail)}>{detail || category}<br />{detail ? "Product preview" : "Collection"}</span>
    </div>
  );
}

export default function ProductShowcase({ products, loading, error, onRetry }) {
  const pieces = useMemo(() => products.filter((product) => product.images?.[0]?.url).slice(0, pieceLimit), [products]);
  const { user, loading: authLoading } = useAuth();
  const { add, purchase, badge } = useShowcaseBag(user);
  const board = useRef(null);
  const controller = useRef(null);
  const closeButton = useRef(null);
  const restoreFocus = useRef(null);
  const [front, setFront] = useState(0);
  const [hover, setHover] = useState(null);
  const [view, setView] = useState(null);
  const [reduced, setReduced] = useState(() => matchMedia(motionQuery).matches);
  const [playing, setPlaying] = useState(() => !matchMedia(motionQuery).matches);
  const [photo, setPhoto] = useState(null);
  const photoRequest = useRef(0);
  const active = pieces[view?.index];
  const indexed = view?.index ?? hover ?? front;
  const currentPurchase = purchase?.productId === active?._id ? purchase : null;

  useLayoutEffect(() => {
    if (!pieces.length) return;
    controller.current = connectShowcase(board.current, {
      onFront: setFront,
      onClosed: (index) => {
        restoreFocus.current = index;
        setView(null);
        setHover(null);
        setPhoto(null);
      },
      onMotionPreference: (value) => {
        setReduced(value);
        setPlaying(!value);
      },
    });
    return () => {
      photoRequest.current += 1;
      controller.current.destroy();
      controller.current = null;
    };
  }, [pieces]);

  useLayoutEffect(() => {
    if (view && !view.closing) closeButton.current.focus({ preventScroll: true });
    if (!view && restoreFocus.current !== null) {
      board.current?.querySelector(`[data-piece="${restoreFocus.current}"]`)?.focus({ preventScroll: true });
      restoreFocus.current = null;
    }
  }, [view]);

  function open(index) {
    if (view) return;
    setView({ index, closing: false });
    setPhoto(null);
    controller.current.open(index);
  }

  function close() {
    if (!view || view.closing) return;
    photoRequest.current += 1;
    setView({ ...view, closing: true });
    controller.current.close();
  }

  async function choosePhoto(index) {
    const generation = ++photoRequest.current;
    if (index === (photo?.index ?? 0)) return;
    const original = new Image();
    original.src = active.images[index].url;
    try {
      await original.decode();
      if (photoRequest.current === generation) {
        setPhoto({ index, previous: photo?.index ?? 0, changed: true });
      }
    } catch {
      // Keep the current photo when an alternate cannot load.
    }
  }

  function turn(index) {
    setHover(null);
    controller.current.turn((index + pieces.length) % pieces.length);
  }

  function onKeys(event) {
    if (event.key === "Escape" && view) {
      event.preventDefault();
      close();
    } else if (!view && (event.key === "ArrowLeft" || event.key === "ArrowRight") && event.target.matches("[data-piece]")) {
      event.preventDefault();
      const index = (front + (event.key === "ArrowRight" ? 1 : -1) + pieces.length) % pieces.length;
      turn(index);
      board.current.querySelector(`[data-piece="${index}"]`).focus({ preventScroll: true });
    }
  }

  return (
    <section className="kids-showcase" aria-labelledby="showcase-title" onKeyDown={onKeys}
      data-view={view ? (view.closing ? "closing" : "detail") : undefined} data-empty={!pieces.length || undefined}>
      <header className="kids-showcase__chrome">
        <p className="kids-showcase__edition">The handmade edit</p>
        <h1 id="showcase-title">Little things.<br />Made with love.</h1>
        <p className="kids-showcase__material">Soft Knot Crochet<br />Handmade pieces</p>
      </header>
      <div className="kids-showcase__scene">
        <div className="kids-showcase__board" ref={board}>
          <div className="kids-showcase__ghost" aria-hidden="true">Little</div>
          <div className="kids-showcase__shadow" aria-hidden="true" />
          {pieces.map((product, index) => (
            <ShowcasePiece key={product._id} product={product} index={index} selected={view?.index === index}
              previewOpen={Boolean(view)} tabIndex={view || front !== index ? -1 : 0} photo={view?.index === index ? photo : null}
              onOpen={open} onHover={setHover} onFocus={(event) => {
                if (event.currentTarget.matches(":focus-visible")) {
                  controller.current?.focus(index);
                  setHover(index);
                }
              }} onBlur={() => {
                controller.current?.focus(null);
                setHover(null);
              }} />
          ))}
          {!pieces.length && (
            <div className="kids-showcase__state" role="status">
              {loading ? "Gathering handmade pieces…" : error || "The handmade edit is coming soon."}
              {error && <button type="button" onClick={onRetry}>Try again</button>}
            </div>
          )}
          {view && (
            <button type="button" ref={closeButton} className="kids-showcase__close"
              aria-label="Close product preview" onClick={close}><FiX aria-hidden="true" /></button>
          )}
        </div>
        <p className="kids-showcase__side" aria-hidden="true">Handmade for everyday joy</p>
        {active && (
          <div className="kids-showcase__detail" aria-labelledby="showcase-product-title">
            <p className="kids-showcase__category">{active.category?.name || "Handmade piece"}</p>
            <h2 id="showcase-product-title">{active.name}</h2>
            <p className="kids-showcase__description">{active.description}</p>
            {active.images.length > 1 && (
              <div className="kids-showcase__photos" role="group" aria-label="Product photos">
                {active.images.map((image, index) => (
                  <button key={`${image.url}-${index}`} type="button" aria-label={`Photo ${index + 1}`}
                    aria-pressed={index === (photo?.index ?? 0)} onClick={() => choosePhoto(index)}>
                    <img src={image.url} alt="" decoding="async" draggable={false} />
                  </button>
                ))}
              </div>
            )}
            <div className="kids-showcase__shopping">
              <span>{productPrice.format(active.price)}</span>
              {user || authLoading ? (
                <button type="button" disabled={authLoading || purchase?.status === "pending"}
                  onClick={() => {
                    const images = board.current.querySelectorAll("[data-selected] img:not([hidden])");
                    add(active, images[images.length - 1]);
                  }}>{currentPurchase?.status === "pending" ? "Adding…" : currentPurchase?.status === "added" ? "Added to bag ✓" : "Add to bag"}
                </button>
              ) : <Link to="/login">Sign in to add</Link>}
              <Link to={productPath(active)}>View product <FiArrowUpRight aria-hidden="true" /></Link>
            </div>
            <p className="kids-showcase__feedback" role="status">
              {currentPurchase?.status === "added" ? "Added to your shopping bag." : currentPurchase?.message}
            </p>
          </div>
        )}
      </div>
      <div className="kids-showcase__footer">
        {pieces.length > 0 && <ShowcaseIndex index={indexed} reduced={reduced}
          detail={view ? (active?.images.length > 1 ? "Explore photos" : "A closer look") : null}
          category={pieces[indexed]?.category?.name || "Handmade"} />}
        {pieces.length > 1 && (
          <div className="kids-showcase__controls" aria-label="Showcase controls" role="group" inert={Boolean(view)}>
            <button type="button" aria-label="Previous piece" onClick={() => turn(front - 1)}><FiChevronLeft aria-hidden="true" /></button>
            <div className="kids-showcase__dots">
              {pieces.map((product, index) => (
                <button key={product._id} type="button" aria-label={`Show ${product.name}`} aria-current={front === index ? "true" : undefined}
                  onClick={() => turn(index)}><span /></button>
              ))}
            </div>
            <button type="button" aria-label="Next piece" onClick={() => turn(front + 1)}><FiChevronRight aria-hidden="true" /></button>
            {!reduced && <button type="button" aria-label={playing ? "Pause rotation" : "Play rotation"} onClick={() => {
              controller.current.play(!playing);
              setPlaying(!playing);
            }}>{playing ? <FiPause aria-hidden="true" /> : <FiPlay aria-hidden="true" />}</button>}
          </div>
        )}
        <a href="#products-catalog" className="kids-showcase__scroll"><FiArrowDown aria-hidden="true" /> <span>Scroll to explore</span></a>
      </div>
      {badge}
    </section>
  );
}
