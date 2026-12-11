import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { createPortal, preload } from "react-dom";
import { Link } from "react-router-dom";
import { useGSAP } from "@gsap/react";
import {
  FiArrowRight,
  FiChevronLeft,
  FiChevronRight,
  FiMinus,
  FiPause,
  FiPlay,
  FiPlus,
  FiShoppingBag,
} from "react-icons/fi";
import toast from "../common/storefrontToast";
import { useAuth } from "@/context/useAuth";
import api from "@/services/api";
import { heroSlides } from "./heroPhotography";
import { animateHeroScene, flyToShoppingBag } from "./heroMotion";

const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
const subscribeToMotion = (listener) => {
  motionPreference.addEventListener("change", listener);
  return () => motionPreference.removeEventListener("change", listener);
};
const prefersReducedMotion = () => motionPreference.matches;
const defaultSlideHold = 3400;
const heroPrice = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
});

function HeroVisual({ slide, outgoing }) {
  const blurId = `hero-photo-blur-${useId()}`;
  const { alt, box, photo, size, paired } = slide;

  return (
    <div
      className={`art-hero__visual${outgoing ? " art-hero__visual--outgoing" : " art-hero__visual--current"}`}
      aria-hidden={outgoing || undefined}
      data-paired={paired || undefined}
    >
      <span className="art-hero__shadow" aria-hidden="true" />
      <div className="art-hero__figure" style={{ "--photo-ratio": box[2] / box[3] }}>
        <svg className="art-hero__photo" viewBox={box.join(" ")} role="img" aria-label={alt}>
          <defs>
            <filter id={blurId} filterUnits="userSpaceOnUse"
              x={box[0] - 40} y={box[1] - 80} width={box[2] + 80} height={box[3] + 160}>
              <feGaussianBlur stdDeviation="0 0" />
            </filter>
          </defs>
          <image href={photo} width={size[0]} height={size[1]} filter={`url(#${blurId})`} />
        </svg>
      </div>
    </div>
  );
}

function useHeroProduct(slug) {
  const [catalog, setCatalog] = useState({});
  const [attempt, setAttempt] = useState(0);
  const result = slug ? catalog[slug] : null;
  const settled = Boolean(result);

  useEffect(() => {
    if (!slug || settled) return;

    const controller = new AbortController();
    api.get(`/product/${slug}`, { signal: controller.signal, timeout: 8000 })
      .then(({ data }) => {
        const product = data.product;
        if (!controller.signal.aborted) {
          setCatalog((previous) => ({
            ...previous,
            [slug]: product?._id && product.isActive !== false && Number.isFinite(product.price)
              ? { product }
              : { unavailable: true },
          }));
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setCatalog((previous) => ({
            ...previous,
            [slug]: Number(error.response?.status) === 404
              ? { unavailable: true }
              : { failed: true },
          }));
        }
      });

    return () => controller.abort();
  }, [slug, settled, attempt]);

  const retry = () => {
    setCatalog((previous) => ({ ...previous, [slug]: undefined }));
    setAttempt((previous) => previous + 1);
  };

  return { result, retry };
}

export default function Hero() {
  preload(heroSlides[0].photo, { as: "image", fetchPriority: "high" });
  const root = useRef(null);
  const entryLayer = useRef(null);
  const entryMark = useRef(null);
  const currentIndex = useRef(0);
  const queuedIndex = useRef(null);
  const moving = useRef(true);
  const openingCompleted = useRef(false);
  const cartPending = useRef(false);
  const queuedPurchase = useRef(null);
  const cancelFlight = useRef(null);
  const drag = useRef(null);
  const mounted = useRef(false);
  const [scene, setScene] = useState({ index: 0, previous: null });
  const [shownIndex, setShownIndex] = useState(0);
  const [ready, setReady] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [playing, setPlaying] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [inView, setInView] = useState(false);
  const [pageVisible, setPageVisible] = useState(() => !document.hidden);
  const reduceMotion = useSyncExternalStore(subscribeToMotion, prefersReducedMotion);
  const { user, loading: authLoading } = useAuth();
  const slide = heroSlides[shownIndex];
  const { result, retry } = useHeroProduct(slide.productSlug);
  const product = result?.product;
  const transitioning = scene.previous !== null;

  const selectSlide = useCallback((index) => {
    if (moving.current || cartPending.current) {
      queuedIndex.current = index;
      return;
    }

    if (index === currentIndex.current) return;
    const previous = currentIndex.current;
    currentIndex.current = index;
    moving.current = true;
    setScene({ index, previous });
  }, []);

  const step = useCallback((direction) => {
    const length = heroSlides.length;
    selectSlide((currentIndex.current + direction + length) % length);
  }, [selectSlide]);

  const runQueuedSelection = useCallback(() => {
    const next = queuedIndex.current;
    queuedIndex.current = null;
    if (next !== null) selectSlide(next);
  }, [selectSlide]);

  const submitPurchase = useCallback(async ({ productId, quantity, index }) => {
    cartPending.current = true;
    const finish = () => {
      cartPending.current = false;
      cancelFlight.current = null;
      if (mounted.current) {
        setIsAdding(false);
        runQueuedSelection();
      }
    };

    try {
      const { data } = await api.post("/cart", { productId, quantity });
      if (!data.success) throw new Error(data.message || "Couldn't add this piece to your bag.");
      if (mounted.current) toast.success(data.message || "Added to your bag!");
    } catch (error) {
      if (mounted.current) toast.error(error.response?.data?.message || error.message || "Couldn't add this piece to your bag.");
      finish();
      return;
    }

    if (mounted.current && !prefersReducedMotion() && currentIndex.current === index) {
      cancelFlight.current = flyToShoppingBag(root.current, finish);
      if (cancelFlight.current) return;
    }
    finish();
  }, [runQueuedSelection]);

  useGSAP(() => {
    if (openingCompleted.current && !transitioning) return;

    const isOpening = !openingCompleted.current;
    const showNext = () => {
      setShownIndex(scene.index);
      setQuantity(1);
    };
    const finish = () => {
      if (isOpening) window.removeEventListener("keydown", skipForKeyboard, true);
      openingCompleted.current = true;
      moving.current = false;
      if (isOpening) setReady(true);
      if (transitioning) setScene((previous) => ({ ...previous, previous: null }));
      const purchase = queuedPurchase.current;
      queuedPurchase.current = null;
      if (purchase) submitPurchase(purchase);
      else runQueuedSelection();
    };

    function skipForKeyboard(event) {
      if ((event.key === "Tab" || event.key === "Escape") && timeline.isActive()) timeline.progress(1);
    }

    if (reduceMotion) {
      if (transitioning) showNext();
      finish();
      return;
    }

    const blurFilters = root.current.querySelectorAll("feGaussianBlur");
    const timeline = animateHeroScene({
      root: root.current,
      opening: isOpening,
      entryLayer: entryLayer.current,
      entryMark: entryMark.current,
      onShowNext: showNext,
      onComplete: finish,
    });
    if (isOpening) window.addEventListener("keydown", skipForKeyboard, true);
    return () => {
      window.removeEventListener("keydown", skipForKeyboard, true);
      blurFilters.forEach((filter) => filter.setAttribute("stdDeviation", "0 0"));
    };
  }, { scope: root, dependencies: [scene.index, transitioning, reduceMotion, runQueuedSelection, submitPurchase], revertOnUpdate: true });

  useEffect(() => {
    mounted.current = true;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      threshold: 0.35,
    });
    observer.observe(root.current);
    const updateVisibility = () => setPageVisible(!document.hidden);
    document.addEventListener("visibilitychange", updateVisibility);

    return () => {
      mounted.current = false;
      observer.disconnect();
      document.removeEventListener("visibilitychange", updateVisibility);
      cancelFlight.current?.();
    };
  }, []);

  useEffect(() => {
    if (reduceMotion) {
      cancelFlight.current?.();
      setPlaying(false);
    }
  }, [reduceMotion]);

  useEffect(() => {
    if (!inView || !ready || reduceMotion || !playing || transitioning || isAdding || hovered || focused || dragging || !pageVisible) {
      return;
    }

    const configuredHold = new URLSearchParams(window.location.search).get("hold");
    const hold = configuredHold === null ? defaultSlideHold : Number(configuredHold);
    const timer = window.setTimeout(() => step(1), Number.isFinite(hold) ? Math.max(0, Math.min(60_000, hold)) : defaultSlideHold);
    return () => window.clearTimeout(timer);
  }, [inView, ready, reduceMotion, playing, transitioning, isAdding, hovered, focused, dragging, pageVisible, step, scene.index]);

  useEffect(() => {
    if (!inView || !ready) return;
    const nextPhoto = new Image();
    nextPhoto.fetchPriority = "low";
    nextPhoto.src = heroSlides[(scene.index + 1) % heroSlides.length].photo;
  }, [inView, ready, scene.index]);

  const manualStep = useCallback((direction) => {
    setPlaying(false);
    step(direction);
  }, [step]);

  const handleKeyDown = useCallback((event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      manualStep(event.key === "ArrowLeft" ? -1 : 1);
    }
  }, [manualStep]);

  useEffect(() => {
    if (!inView) return;
    const handlePageArrow = (event) => {
      if (event.target === document.body) handleKeyDown(event);
    };
    window.addEventListener("keydown", handlePageArrow);
    return () => window.removeEventListener("keydown", handlePageArrow);
  }, [inView, handleKeyDown]);

  const startDrag = (event) => {
    if (!event.isPrimary || event.button !== 0
      || event.target.closest("button, a")) return;

    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, active: false };
  };

  const moveDrag = (event) => {
    const gesture = drag.current;
    if (!gesture || gesture.id !== event.pointerId) return;

    const x = event.clientX - gesture.x;
    const y = event.clientY - gesture.y;
    if (!gesture.active) {
      if (Math.abs(x) < 9 || Math.abs(x) <= Math.abs(y)) return;
      gesture.active = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      root.current.dataset.dragging = "";
      setDragging(true);
    }

    if (!reduceMotion && !moving.current && !cartPending.current) {
      root.current.style.setProperty("--hero-drag-x", `${x * 0.35}px`);
      root.current.style.setProperty("--hero-drag-angle", `${Math.max(-10, Math.min(10, x * 0.012))}deg`);
    }
  };

  const finishDrag = (event) => {
    const gesture = drag.current;
    if (!gesture || gesture.id !== event.pointerId) return;
    if (event.type === "lostpointercapture" && event.target !== event.currentTarget) return;

    drag.current = null;
    setDragging(false);
    delete root.current.dataset.dragging;
    root.current.style.removeProperty("--hero-drag-x");
    root.current.style.removeProperty("--hero-drag-angle");
    if (event.type === "pointerup" && gesture.active) {
      const distance = event.clientX - gesture.x;
      if (Math.abs(distance) >= 60) manualStep(distance < 0 ? 1 : -1);
    }
  };

  const addToBag = () => {
    if (!product || !user || cartPending.current || queuedPurchase.current) return;
    const purchase = { productId: product._id, quantity, index: shownIndex };
    setIsAdding(true);
    if (moving.current) queuedPurchase.current = purchase;
    else submitPurchase(purchase);
  };

  return (
    <section
      ref={root}
      className="art-hero"
      style={{ "--hero-color": slide.color }}
      aria-label="Soft Knot Crochet collection"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}
      onKeyDown={handleKeyDown}
    >
      <div
        className="art-hero__board"
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onLostPointerCapture={finishDrag}
        onPointerLeave={(event) => {
          if (!drag.current?.active) finishDrag(event);
        }}
      >
        <div className="art-hero__edition" aria-hidden="true">
          <span className="art-hero__edition-dot" />
          The handmade edit
        </div>
        <div className="art-hero__artwork">
          <h1 className="art-hero__headline">
            <span className="sr-only">Soft Knot Crochet</span>
            <span className="art-hero__word art-hero__word--first" aria-hidden="true">Soft</span>
            <span className="art-hero__word art-hero__word--second" aria-hidden="true">Knot</span>
          </h1>
          {transitioning && <HeroVisual key={heroSlides[scene.previous].id} slide={heroSlides[scene.previous]} outgoing />}
          <HeroVisual key={heroSlides[scene.index].id} slide={heroSlides[scene.index]} />
        </div>
        <div className="art-hero__details" aria-live={playing && !reduceMotion ? "off" : "polite"} aria-atomic="true">
          <span className="art-hero__tag">{slide.collection}</span>
          <h2>{product ? <Link to={`/product/${product.slug}`}>{product.name}</Link> : slide.title}</h2>
          <p>{slide.caption}</p>
        </div>
      </div>

      <div className="art-hero__below">
        <p className="art-hero__description">
          Thoughtfully handmade crochet pieces to make everyday moments special.
        </p>
        <div className="art-hero__navigation">
          <div className="art-hero__controls" role="group" aria-label="Featured photo controls">
            <button className="art-hero__round" type="button" aria-label="Previous piece" onClick={() => manualStep(-1)}>
              <FiChevronLeft aria-hidden="true" />
            </button>
            <span className="art-hero__count" aria-label={`Piece ${shownIndex + 1} of ${heroSlides.length}`}>
              {String(shownIndex + 1).padStart(2, "0")} / {String(heroSlides.length).padStart(2, "0")}
            </span>
            <button className="art-hero__round" type="button" aria-label="Next piece" onClick={() => manualStep(1)}>
              <FiChevronRight aria-hidden="true" />
            </button>
            {!reduceMotion && (
              <button className="art-hero__round art-hero__pause" type="button"
                aria-label={playing ? "Pause slideshow" : "Play slideshow"}
                onClick={() => setPlaying((previous) => !previous)}>
                {playing ? <FiPause aria-hidden="true" /> : <FiPlay aria-hidden="true" />}
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="art-hero__commerce">
        <div className="art-hero__links">
          <Link className="brand-button" to="/products">Shop Products <FiArrowRight aria-hidden="true" /></Link>
          <Link className="brand-button brand-button--quiet" to="/categories">Explore Categories</Link>
        </div>

        <div className="art-hero__availability">
          {product ? (
            <span className="art-hero__price"><span className="sr-only">Price: </span>{heroPrice.format(product.price)}</span>
          ) : slide.productSlug && !result ? (
            <span role="status">Checking availability…</span>
          ) : result?.failed ? (
            <button type="button" className="art-hero__retry" onClick={retry}>Retry availability</button>
          ) : (
            <span>{result?.unavailable ? "Currently unavailable" : "From our photo collection"}</span>
          )}
        </div>

        {product && (
          <div className="art-hero__shopping">
            <div className="art-hero__quantity" role="group" aria-label="Quantity">
              <button className="art-hero__round" type="button" aria-label="Decrease quantity"
                disabled={quantity <= 1 || isAdding}
                onClick={() => setQuantity((previous) => Math.max(1, previous - 1))}>
                <FiMinus aria-hidden="true" />
              </button>
              <output aria-live="polite">{quantity}</output>
              <button className="art-hero__round" type="button" aria-label="Increase quantity"
                disabled={quantity >= 9 || isAdding}
                onClick={() => setQuantity((previous) => Math.min(9, previous + 1))}>
                <FiPlus aria-hidden="true" />
              </button>
            </div>
            {!user && !authLoading ? (
              <Link className="brand-button brand-button--bag" to="/login"><FiShoppingBag aria-hidden="true" /> Sign in to add</Link>
            ) : (
              <button className="brand-button brand-button--bag" type="button"
                disabled={isAdding || authLoading} onClick={addToBag}>
                <FiShoppingBag aria-hidden="true" /> {isAdding ? "Adding…" : "Add to bag"}
              </button>
            )}
          </div>
        )}
      </div>

      {createPortal(
        <div ref={entryLayer} className="art-hero-entry" aria-hidden="true">
          <span ref={entryMark} className="art-hero-entry__mark" />
          <div className="art-hero-entry__progress">
            <span className="art-hero-entry__caption">Made stitch by stitch</span>
            <span className="art-hero-entry__count"><span data-entry-count>0</span><small>%</small></span>
            <span className="art-hero-entry__track"><span className="art-hero-entry__stitches" /></span>
          </div>
        </div>,
        document.body,
      )}
    </section>
  );
}
