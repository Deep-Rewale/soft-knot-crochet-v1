import gsap from "gsap";

const land = (t) => 0.55 * Math.sin(t * Math.PI / 2) + 0.45 * (1 - (1 - t) ** 3);
const fall = (t) => 1.6 * t ** 3 - 0.6 * t ** 4;
const entryKey = "soft-knot-hero-revealed-v2";

function entryWasSeen() {
  try {
    return sessionStorage.getItem(entryKey) === "1";
  } catch {
    return false;
  }
}

function rememberEntry() {
  try {
    sessionStorage.setItem(entryKey, "1");
  } catch {
    // The reveal still works when session storage is disabled.
  }
}

function parts(visual) {
  return {
    main: visual.querySelector(".art-hero__figure"),
    shadow: visual.querySelector(".art-hero__shadow"),
    blur: visual.querySelector("feGaussianBlur"),
  };
}

function moveFigure(timeline, figure, y, duration, ease, position, stopBlurAt = 1) {
  const svg = figure.blur?.ownerSVGElement;
  let lastY;
  let unitsPerPixel;
  timeline.to(figure.main, {
    y,
    duration,
    ease,
    onStart: () => {
      lastY = Number(gsap.getProperty(figure.main, "y"));
      unitsPerPixel = svg ? svg.viewBox.baseVal.height / Math.max(1, figure.main.offsetHeight) : 0;
    },
    onUpdate() {
      const currentY = Number(gsap.getProperty(figure.main, "y"));
      const blur = lastY === undefined || this.progress() >= stopBlurAt
        ? 0
        : Math.min(12, Math.abs(currentY - lastY) * 0.45);
      const units = blur < 0.4 ? 0 : blur * unitsPerPixel;
      figure.blur?.setAttribute("stdDeviation", `0 ${units.toFixed(2)}`);
      lastY = currentY;
    },
  }, position);
}

function dropIn(timeline, figure, position, duration) {
  moveFigure(timeline, figure, 0, duration, land, position, 0.6);
  timeline.to(figure.shadow, { opacity: 1, scaleX: 1, duration: duration * 0.9, ease: "power2.out" }, position);
}

function prepareDrop(figure, clip) {
  gsap.set(figure.main, { y: clip.top - figure.main.getBoundingClientRect().bottom - 40 });
  gsap.set(figure.shadow, { opacity: 0, scaleX: 0.55 });
}

function animateEntry(timeline, layer, mark, wordmark) {
  const markSize = mark.offsetWidth;
  if (!markSize || !wordmark?.offsetWidth || entryWasSeen()) return 0;

  const progress = layer.querySelector(".art-hero-entry__progress");
  const counter = progress.querySelector("[data-entry-count]");
  const stitches = progress.querySelector(".art-hero-entry__stitches");
  const count = { value: 0 };
  const countDuration = 0.95;
  const reveal = countDuration + 0.13;
  const handoff = reveal + 0.85;
  const zoom = { progress: 0 };
  const positionMark = () => {
    const { innerWidth: width, innerHeight: height } = window;
    const target = wordmark.getBoundingClientRect();
    const diameter = Math.max(1, target.height * 0.7);
    const final = diameter / markSize;
    const start = 1.08 * Math.hypot(width, height) / markSize;
    const travel = zoom.progress ** 2;

    gsap.set(mark, {
      x: width / 2 + (target.left + diameter / 2 - width / 2) * travel,
      y: height / 2 + (target.top + target.height / 2 - height / 2) * travel,
      scale: final * (start / final) ** (1 - zoom.progress),
    });
  };

  gsap.set(wordmark, { opacity: 0 });
  gsap.set(mark, { xPercent: -50, yPercent: -50 });
  positionMark();
  counter.textContent = "0";
  gsap.set(layer, { visibility: "visible" });
  timeline.to(count, {
    value: 100,
    duration: countDuration,
    ease: "power1.inOut",
    onUpdate: () => { counter.textContent = String(Math.round(count.value)); },
  }, 0);
  timeline.to(stitches, { clipPath: "inset(0% 0% 0% 0%)", duration: countDuration, ease: "power1.inOut" }, 0);
  timeline.to(progress, { opacity: 0, y: 5, duration: 0.16 }, reveal);
  timeline.to(zoom, { progress: 1, duration: 0.85, ease: "power1.inOut", onUpdate: positionMark }, reveal);
  timeline.to(mark, { opacity: 0, duration: 0.17 }, handoff - 0.17);
  timeline.to(wordmark, { opacity: 1, duration: 0.24, ease: "power2.out" }, handoff - 0.11);
  timeline.set(layer, { visibility: "hidden" }, handoff);
  timeline.call(rememberEntry, [], handoff);
  return handoff;
}

export function animateHeroScene({ root, opening, entryLayer, entryMark, onShowNext, onComplete }) {
  const current = parts(root.querySelector(".art-hero__visual--current"));
  const details = root.querySelector(".art-hero__details");
  const artwork = root.querySelector(".art-hero__artwork");
  const compact = getComputedStyle(artwork).position === "relative";
  const clip = getComputedStyle(artwork).overflow === "clip" ? artwork : root;
  const bounds = clip.getBoundingClientRect();
  const timeline = gsap.timeline({ onComplete });
  prepareDrop(current, { top: compact ? bounds.top : 0 });

  if (opening) {
    const first = root.querySelector(".art-hero__word--first");
    const second = root.querySelector(".art-hero__word--second");
    const description = root.querySelector(".art-hero__description");
    const chrome = root.querySelectorAll(".art-hero__edition, .art-hero__details, .art-hero__navigation, .art-hero__commerce");
    const wordmark = document.querySelector("[data-hero-wordmark]");
    const nav = wordmark?.parentElement.querySelector(".storefront-nav__links");
    const start = animateEntry(timeline, entryLayer, entryMark, wordmark);
    const left = first.getBoundingClientRect();
    const right = second.getBoundingClientRect();
    timeline.from(chrome, { opacity: 0, y: 16, duration: 0.8, ease: "power2.out" }, start)
      .from(first, { x: (compact ? bounds.left : 0) - left.right - 40, opacity: 0, duration: 0.95, ease: "power3.out" }, start + 0.15)
      .from(second, { x: (compact ? bounds.right : window.innerWidth) - right.left + 40, opacity: 0, duration: 0.95, ease: "power3.out" }, start + 0.65)
      .from(description, { opacity: 0, y: 10, duration: 0.9, ease: "power2.out" }, start + 1.15);
    if (nav) timeline.from(nav, { opacity: 0, y: 12, duration: 0.65, ease: "power2.out" }, start);
    dropIn(timeline, current, start + 0.65, 1);
  } else {
    const outgoing = parts(root.querySelector(".art-hero__visual--outgoing"));
    moveFigure(timeline, outgoing, () => clip.getBoundingClientRect().bottom - outgoing.main.getBoundingClientRect().top + 40,
      0.7, fall, 0.26);
    timeline.to(outgoing.shadow, { opacity: 0, scaleX: 0.55, duration: 0.49 }, 0.26)
      .to(details, { opacity: 0, y: -10, duration: 0.32, ease: "power1.in" }, 0.3)
      .call(onShowNext, [], 0.62)
      .set(details, { y: 12 }, 0.62)
      .to(details, { opacity: 1, y: 0, duration: 0.65, ease: "power2.out" }, 0.64);
    dropIn(timeline, current, 0.82, 0.95);
  }

  return timeline;
}

export function flyToShoppingBag(root, onComplete) {
  const icon = [...document.querySelectorAll("[data-cart-target]")]
    .find((target) => target.getClientRects().length && target.getBoundingClientRect().width);
  const figure = parts(root.querySelector(".art-hero__visual--current"));
  const source = figure.main.getBoundingClientRect();
  if (!icon || !source.width || !source.height || source.bottom <= 0 || source.top >= window.innerHeight) return null;

  const target = icon.getBoundingClientRect();
  const dx = target.left + target.width / 2 - source.left - source.width / 2;
  const dy = target.top + target.height / 2 - source.top - source.height / 2;
  const controlX = dx * 0.35;
  const controlY = Math.min(0, dy) - source.height * 0.35;
  const endScale = Math.max(0.05, target.width * 0.55 / source.width);
  const flyer = document.createElement("div");
  const image = figure.main.querySelector(".art-hero__photo").cloneNode(true);
  image.querySelector("filter")?.remove();
  image.querySelector("image").removeAttribute("filter");
  // The source already has a responsive height cap; size the copy from its measured rectangle.
  flyer.className = "art-hero-flyer";
  flyer.setAttribute("aria-hidden", "true");
  Object.assign(flyer.style, {
    top: `${source.top}px`,
    left: `${source.left}px`,
    width: `${source.width}px`,
    height: `${source.height}px`,
  });
  flyer.append(image);
  document.body.append(flyer);

  let context;
  const finish = () => {
    context.revert();
    figure.blur?.setAttribute("stdDeviation", "0 0");
    flyer.remove();
    onComplete();
  };

  context = gsap.context(() => {
    const flight = { progress: 0 };
    const timeline = gsap.timeline({ onComplete: finish });
    gsap.set(figure.main, { visibility: "hidden" });
    timeline.to(figure.shadow, { opacity: 0, scaleX: 0.55, duration: 0.3 }, 0)
      .to(flight, {
        progress: 1,
        duration: 1.2,
        ease: "power2.inOut",
        onUpdate() {
          const t = flight.progress;
          const raw = this.progress();
          gsap.set(flyer, {
            x: 2 * (1 - t) * t * controlX + t * t * dx,
            y: 2 * (1 - t) * t * controlY + t * t * dy,
            scale: endScale + (1 - endScale) * (1 - raw) ** 3,
            rotation: -16 * t,
            opacity: Math.min(1, (1 - raw) / 0.1),
          });
        },
      }, 0)
      .set(flyer, { visibility: "hidden" }, 1.2)
      .to(icon, { keyframes: [{ scale: 1.22, duration: 0.24 }, { scale: 1, duration: 0.46 }], ease: "power3.out" }, 1.2)
      .set(figure.main, {
        visibility: "visible",
        y: () => -figure.main.getBoundingClientRect().bottom - 40,
      }, 1.45);
    dropIn(timeline, figure, 1.45, 0.95);
  }, root);

  return finish;
}
