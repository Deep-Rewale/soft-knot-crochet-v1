import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { FiArrowLeft, FiArrowRight, FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { Link, useLocation, useNavigate } from "react-router-dom";
import api from "../../services/api";
import { productDrawerState, productPath } from "../Products/productDisplay";
import "./featuredProducts.css";

const money = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
});
const number = (n) => String(n).padStart(2, "0");
const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const wrap = (index, count) => ((index % count) + count) % count;
const offsetFrom = (index, position, count) => wrap(index - position + count / 2, count) - count / 2;
const shades = ["sage", "gold", "green", "sand"];
const easeSlide = (p) => p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2;

function ProductPhoto({ images, preferred, alt = "", eager }) {
  const [failed, setFailed] = useState([]);
  const url = preferred && !failed.includes(preferred) ? preferred : images.find((image) => !failed.includes(image));
  return url ? (
    <img
      key={url}
      src={url}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      draggable={false}
      onError={() => setFailed((previous) => [...previous, url])}
    />
  ) : <span className="product-lineup__missing">Photo unavailable</span>;
}

const photoUrls = (product) => product.images?.map(({ url }) => url).filter(Boolean) || [];

function panelFrame(rect, stage, borderRadius) {
  return {
    left: `${rect.left - stage.left}px`,
    top: `${rect.top - stage.top}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
    borderRadius,
  };
}

function photoTransform(from, to) {
  const x = from.left + (from.width - to.width) / 2 - to.left;
  const y = from.top + (from.height - to.height) / 2 - to.top;
  return `translate(${x}px, ${y}px) scale(${from.width / to.width}, ${from.height / to.height})`;
}

function ProductLineup({ products }) {
  const count = products.length;
  const [active, setActive] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [photoIndex, setPhotoIndex] = useState(0);
  const location = useLocation();
  const navigate = useNavigate();
  const root = useRef(null);
  const stage = useRef(null);
  const track = useRef(null);
  const panel = useRef(null);
  const pill = useRef(null);
  const price = useRef(null);
  const title = useRef(null);
  const detailPhoto = useRef(null);
  const back = useRef(null);
  const opener = useRef(null);
  const position = useRef({ value: 0 });
  const target = useRef(0);
  const timeline = useRef(null);
  const queued = useRef(null);
  const gesture = useRef(null);
  const dragged = useRef(false);
  const wheelAt = useRef(-Infinity);
  const morph = useRef([]);
  const beforeOpen = useRef(null);
  const closing = useRef(false);
  const closeTimer = useRef(0);
  const product = products[active];
  const images = photoUrls(product);

  const paint = useCallback(() => {
    const row = track.current;
    if (!row) return;
    const width = row.clientWidth;
    const base = row.children[0].offsetWidth;
    const gap = Math.min(46, width * 0.055);
    const stride = base * 0.77 + gap;
    const first = (base + base * 0.77) / 2 + gap;
    [...row.children].forEach((card, index) => {
      const offset = offsetFrom(index, position.current.value, count);
      const distance = Math.abs(offset);
      const amount = Math.min(1, distance);
      const x = Math.sign(offset) * (distance <= 1 ? first * distance : first + (distance - 1) * stride);
      const edge = distance >= 1.65 ? Math.max(0, 1 - (distance - 1.65) / 0.65) : 1;
      card.style.transform = `translate3d(calc(-50% + ${x}px), calc(-50% - ${amount * 9}px), 0) scale(${1 - 0.23 * amount})`;
      card.style.opacity = edge * (1 - 0.23 * amount);
      card.style.zIndex = String(10 - Math.min(9, Math.round(distance * 4)));
      card.style.visibility = Math.abs(x) <= width / 2 + base / 2 && edge > 0 ? "visible" : "hidden";
    });
  }, [count]);

  useLayoutEffect(() => {
    paint();
    const observer = new ResizeObserver(paint);
    observer.observe(track.current);
    const intro = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      root.current.dataset.entered = "";
      intro.disconnect();
    }, { threshold: 0.15 });
    intro.observe(root.current);
    return () => {
      observer.disconnect();
      intro.disconnect();
      if (timeline.current) {
        cancelAnimationFrame(timeline.current.frame);
        timeline.current.animations.forEach((animation) => animation.cancel());
        timeline.current = null;
      }
      morph.current.forEach((animation) => animation.cancel());
    };
  }, [paint]);

  function select(next, fromDrag = false) {
    if (expanded || count < 2) return;
    if (timeline.current) {
      queued.current = next;
      return;
    }
    const index = wrap(next, count);
    if (Math.abs(next - position.current.value) < 0.001 && !fromDrag) return;
    target.current = next;
    if (reduceMotion()) {
      position.current.value = next;
      setActive(index);
      paint();
      return;
    }
    const start = position.current.value;
    const delay = fromDrag ? 120 : 300;
    const moveTime = fromDrag ? 650 : 1000;
    const duration = delay + moveTime + 300;
    const labelFrames = [
      { opacity: fromDrag ? 0 : 1 },
      { opacity: 0, offset: delay / duration },
      { opacity: 0, offset: (delay + moveTime) / duration },
      { opacity: 1 },
    ];
    const titleNode = title.current;
    const started = performance.now();
    let changed = false;
    const sequence = {
      frame: 0,
      animations: [
        pill.current.animate(labelFrames, duration),
        price.current.animate(labelFrames, duration),
        titleNode.animate([
          { transform: "translateY(0)", opacity: 1 },
          { transform: "translateY(-105%)", opacity: 0, offset: delay / (delay + 520) },
          { transform: "translateY(105%)", opacity: 0, offset: (delay + 1) / (delay + 520), easing: "cubic-bezier(.16, 1, .3, 1)" },
          { transform: "translateY(0)", opacity: 1 },
        ], delay + 520),
      ],
    };
    function tick(now) {
      const elapsed = now - started;
      if (elapsed >= delay && !changed) {
        changed = true;
        setActive(index);
      }
      const progress = Math.max(0, Math.min(1, (elapsed - delay) / moveTime));
      const eased = fromDrag ? 1 - (1 - progress) ** 3 : easeSlide(progress);
      position.current.value = start + (next - start) * eased;
      paint();
      if (elapsed >= duration) {
        timeline.current = null;
        const pending = queued.current;
        queued.current = null;
        if (pending !== null) select(pending);
      } else {
        sequence.frame = requestAnimationFrame(tick);
      }
    }
    timeline.current = sequence;
    sequence.frame = requestAnimationFrame(tick);
  }

  function choose(index, trigger) {
    if (index === active) {
      expand(trigger);
    } else {
      select(target.current + offsetFrom(index, target.current, count));
    }
  }

  function pointerDown(event) {
    if (!event.isPrimary || event.button !== 0) return;
    dragged.current = false;
    if (expanded || timeline.current || count < 2) return;
    gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY, start: target.current };
  }

  function pointerMove(event) {
    const input = gesture.current;
    if (input?.id !== event.pointerId) return;
    const dx = event.clientX - input.x;
    const dy = event.clientY - input.y;
    if (!dragged.current && Math.abs(dx) < Math.max(8, Math.abs(dy) * 1.15)) return;
    if (!dragged.current) {
      dragged.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      root.current.dataset.dragging = "";
    }
    const width = track.current.children[0].offsetWidth;
    position.current.value = input.start - Math.max(-1, Math.min(1, dx / (width * 1.1)));
    paint();
  }

  function pointerEnd(event) {
    const input = gesture.current;
    if (input?.id !== event.pointerId) return;
    if (event.type === "lostpointercapture" && event.target !== event.currentTarget) return;
    gesture.current = null;
    delete root.current.dataset.dragging;
    if (!dragged.current) return;
    const dx = event.clientX - input.x;
    const direction = event.type === "pointerup" && Math.abs(dx) > 30 ? -Math.sign(dx) : 0;
    select(input.start + direction, true);
  }

  function expand(trigger) {
    if (expanded) return;
    if (timeline.current) {
      cancelAnimationFrame(timeline.current.frame);
      timeline.current.animations.forEach((animation) => animation.cancel());
      timeline.current = null;
      queued.current = null;
      target.current += offsetFrom(active, target.current, count);
      position.current.value = target.current;
      paint();
    }
    opener.current = trigger;
    beforeOpen.current = {
      stage: stage.current.getBoundingClientRect(),
      panel: pill.current.getBoundingClientRect(),
      radius: getComputedStyle(pill.current).borderRadius,
      photo: track.current.children[active].getBoundingClientRect(),
    };
    const displayed = track.current.children[active].querySelector("img")?.getAttribute("src");
    setPhotoIndex(Math.max(0, images.indexOf(displayed)));
    setExpanded(true);
  }

  useLayoutEffect(() => {
    if (!expanded) {
      const trigger = opener.current;
      opener.current = null;
      if (!trigger?.isConnected) return;
      const bounds = trigger.getBoundingClientRect();
      if (bounds.top < 90 || bounds.bottom > innerHeight) {
        stage.current.scrollIntoView({ block: "start", behavior: "instant" });
      }
      trigger.focus({ preventScroll: true });
      return;
    }
    const surface = panel.current;
    const photo = detailPhoto.current;
    const radius = getComputedStyle(surface).borderRadius;
    stage.current.scrollIntoView({ block: "start", behavior: "instant" });
    const anchor = requestAnimationFrame(() => {
      const top = stage.current.getBoundingClientRect().top;
      if (top < 80 || top > 120) stage.current.scrollIntoView({ block: "start", behavior: "instant" });
    });
    back.current.focus({ preventScroll: true });
    if (!reduceMotion()) {
      const start = beforeOpen.current;
      const currentBox = stage.current.getBoundingClientRect();
      const shift = currentBox.top - start.stage.top;
      const destination = surface.getBoundingClientRect();
      const end = panelFrame(destination, currentBox, radius);
      const overshoot = matchMedia("(max-width: 819px)").matches
        ? { height: `${destination.height * 1.04}px` }
        : { width: `${destination.width * 1.065}px` };
      morph.current = [
        surface.animate([
          { ...panelFrame(start.panel, start.stage, start.radius), opacity: 0, easing: "cubic-bezier(.45, 0, .25, 1)" },
          { ...end, ...overshoot, offset: 0.58, easing: "cubic-bezier(.16, 1, .3, 1)" },
          end,
        ], { duration: 920 }),
        photo.animate([
          { transform: photoTransform({ ...start.photo.toJSON(), top: start.photo.top + shift }, photo.getBoundingClientRect()) },
          { transform: "none" },
        ], { duration: 650, easing: "cubic-bezier(.65, 0, .35, 1)" }),
      ];
    }
    return () => {
      cancelAnimationFrame(anchor);
      window.clearTimeout(closeTimer.current);
      morph.current.forEach((animation) => animation.cancel());
    };
  }, [expanded]);

  function collapse() {
    if (!expanded || closing.current) return;
    const finish = () => {
      window.clearTimeout(closeTimer.current);
      closing.current = false;
      delete root.current.dataset.closing;
      setExpanded(false);
    };
    if (reduceMotion()) {
      finish();
      return;
    }
    closing.current = true;
    root.current.dataset.closing = "";
    const box = stage.current.getBoundingClientRect();
    const surface = panel.current;
    const photo = detailPhoto.current;
    const { borderRadius, opacity } = getComputedStyle(surface);
    const start = panelFrame(surface.getBoundingClientRect(), box, borderRadius);
    const transform = getComputedStyle(photo).transform;
    morph.current.forEach((animation) => animation.cancel());
    const end = panelFrame(pill.current.getBoundingClientRect(), box, getComputedStyle(pill.current).borderRadius);
    const compactPhoto = track.current.children[active].getBoundingClientRect();
    const options = { duration: 850, easing: "cubic-bezier(.16, 1, .3, 1)", fill: "both" };
    morph.current = [
      surface.animate([{ ...start, opacity }, { ...end, opacity: 0 }], options),
      photo.animate([{ transform }, { transform: photoTransform(compactPhoto, photo.getBoundingClientRect()) }], options),
    ];
    closeTimer.current = window.setTimeout(finish, 950);
    morph.current[0].finished.then(() => { if (closing.current) finish(); }, () => {});
  }

  function openProduct(event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey
      || event.shiftKey) return;
    const frame = expanded ? detailPhoto.current : track.current?.children[active];
    event.preventDefault();
    event.currentTarget.focus({ preventScroll: true });
    navigate(productPath(product), { state: productDrawerState(product, frame?.querySelector("img"), location) });
  }

  const viewProduct = (className) => (
    <Link to={productPath(product)} className={className} onClick={openProduct}>
      View product <FiArrowRight aria-hidden="true" />
    </Link>
  );
  const titleBreak = product.name.lastIndexOf(" ");

  return (
    <div
      ref={root}
      className="product-lineup"
      data-tone={shades[active % shades.length]}
      data-open={expanded || undefined}
      onKeyDown={(event) => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        if (event.key === "Escape" && expanded) {
          event.preventDefault();
          collapse();
        } else if (!expanded && count > 1 && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
          event.preventDefault();
          select(target.current + (event.key === "ArrowLeft" ? -1 : 1));
        }
      }}
    >
      <div ref={stage} className="product-lineup__stage">
        <div ref={panel} className="product-lineup__panel" aria-hidden="true" />
        <div
          className="product-lineup__canvas"
          inert={expanded}
          onPointerDown={pointerDown}
          onPointerMove={pointerMove}
          onPointerUp={pointerEnd}
          onPointerCancel={pointerEnd}
          onLostPointerCapture={pointerEnd}
          onClickCapture={(event) => {
            if (dragged.current && event.detail > 0) {
              event.preventDefault();
              event.stopPropagation();
            }
          }}
          onWheel={(event) => {
            const delta = event.shiftKey ? event.deltaX || event.deltaY : event.deltaX;
            if (Math.abs(delta) < 12) return;
            const now = performance.now();
            if (now - wheelAt.current > 220) select(target.current + Math.sign(delta));
            wheelAt.current = now;
          }}
        >
          <div ref={pill} className="product-lineup__pill" aria-hidden="true">
            <span className="product-lineup__edition">Piece {number(active + 1)}</span>
          </div>
          <div
            className="product-lineup__track"
            ref={track}
            aria-label="Featured crochet lineup"
          >
            {products.map((item, index) => (
              <div key={item.slug} className="product-lineup__slot" data-active={active === index || undefined}>
                <button
                  className="product-lineup__photo"
                  type="button"
                  aria-label={active === index ? `Take a closer look at ${item.name}` : `Select ${item.name}`}
                  tabIndex={active === index ? 0 : -1}
                  onClick={(event) => choose(index, event.currentTarget)}
                >
                  <ProductPhoto images={photoUrls(item)} />
                </button>
              </div>
            ))}
          </div>
          <button
            ref={price}
            className="product-lineup__price-control"
            type="button"
            onClick={(event) => expand(event.currentTarget)}
            aria-label={`Open details for ${product.name}, ${money.format(product.price)}`}
          >
            {money.format(product.price)}
          </button>
        </div>
        {expanded && (
          <article className="product-lineup__detail" aria-labelledby="lineup-product-title">
            <div className="product-lineup__feature">
              <span className="product-lineup__feature-number" aria-hidden="true">{number(active + 1)}</span>
              <div ref={detailPhoto} className="product-lineup__photo product-lineup__detail-photo">
                <ProductPhoto images={images} preferred={images[photoIndex]} alt={product.name} eager />
              </div>
            </div>
            <div className="product-lineup__info">
              <button ref={back} type="button" className="product-lineup__back" onClick={collapse}>
                <FiArrowLeft aria-hidden="true" /> Back to the lineup
              </button>
              <div className="product-lineup__copy">
                <p className="featured-lineup__label">A closer look · {number(active + 1)}</p>
                <h3 id="lineup-product-title">{product.name}</h3>
                <p className="product-lineup__price">{money.format(product.price)}</p>
                {product.description && <p className="product-lineup__description">{product.description}</p>}
                {Number.isFinite(product.estimatedDeliveryDays) && (
                  <p className="product-lineup__delivery">Estimated delivery: {product.estimatedDeliveryDays} {product.estimatedDeliveryDays === 1 ? "day" : "days"}</p>
                )}
              </div>
              {images.length > 1 && (
                <div className="product-lineup__photos" role="group" aria-label="Product photos">
                  {images.map((image, index) => (
                    <button key={`${image}-${index}`} type="button" aria-label={`View photo ${index + 1}`} aria-pressed={index === photoIndex} onClick={() => setPhotoIndex(index)}>
                      <ProductPhoto images={[image]} />
                    </button>
                  ))}
                </div>
              )}
              {viewProduct("brand-button")}
            </div>
          </article>
        )}
      </div>
      <div className="product-lineup__footer" hidden={expanded}>
        <div className="product-lineup__caption">
          <p className="featured-lineup__label">The featured edit</p>
          <div className="product-lineup__title-mask">
            <h3 ref={title} aria-live="polite">
              {titleBreak > 0 ? <>{product.name.slice(0, titleBreak)}{" "}<em>{product.name.slice(titleBreak + 1)}</em></> : product.name}
            </h3>
          </div>
          {viewProduct("product-lineup__link")}
        </div>
        {count > 1 && (
          <div className="product-lineup__controls" role="group" aria-label="Browse featured products">
            <span aria-label={`${active + 1} of ${count}`}>{number(active + 1)} <span>/ {number(count)}</span></span>
            <button type="button" aria-label="Previous product" onClick={() => select(target.current - 1)}><FiChevronLeft aria-hidden="true" /></button>
            <button type="button" aria-label="Next product" onClick={() => select(target.current + 1)}><FiChevronRight aria-hidden="true" /></button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function FeaturedProducts() {
  const [result, setResult] = useState({ products: [], status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let pending;
    let lastLoaded = -Infinity;

    async function load() {
      if (pending) return;
      const request = new AbortController();
      pending = request;
      try {
        const { data } = await api.get("/products/featured", { signal: request.signal, timeout: 10000 });
        if (!request.signal.aborted) {
          const products = data.product || [];
          if (!Array.isArray(products)) throw new Error("Invalid featured products response");
          lastLoaded = performance.now();
          setResult({ products, status: "ready" });
        }
      } catch (error) {
        if (request.signal.aborted) return;
        const { status, data } = error.response || {};
        if (status === 404 && data?.message === "No featured products are available right now.") {
          setResult({ products: [], status: "ready" });
        } else {
          setResult((previous) => previous.products.length ? previous : { products: [], status: "error" });
        }
      } finally {
        pending = null;
      }
    }

    const refresh = () => {
      // Visibility and focus can fire together on tab activation.
      if (document.visibilityState === "visible" && performance.now() - lastLoaded > 1000) load();
    };
    load();
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    const interval = window.setInterval(refresh, 60000);
    return () => {
      pending?.abort();
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
      window.clearInterval(interval);
    };
  }, [attempt]);

  return (
    <section className="featured-lineup" id="featured-products" aria-labelledby="featured-products-heading">
      <header className="featured-lineup__header">
        <div>
          <p className="featured-lineup__label">Soft Knot Crochet</p>
          <h2 id="featured-products-heading">Featured pieces<span>.</span></h2>
        </div>
        <Link to="/products" className="featured-lineup__all">Shop all pieces <FiArrowRight aria-hidden="true" /></Link>
      </header>
      {result.products.length > 0 ? (
        <ProductLineup products={result.products} key={JSON.stringify(result.products.map(({ slug }) => slug))} />
      ) : (
        <div className="featured-lineup__state" aria-busy={result.status === "loading"}>
          {result.status === "loading" && <p role="status">Loading featured products…</p>}
          {result.status === "error" && (
            <>
              <p role="alert">Our handmade pieces couldn’t load.</p>
              <button className="brand-button" type="button" onClick={() => {
                setResult({ products: [], status: "loading" });
                setAttempt((value) => value + 1);
              }}>Try again</button>
            </>
          )}
          {result.status === "ready" && <p role="status">Our featured collection will be here soon.</p>}
        </div>
      )}
    </section>
  );
}
