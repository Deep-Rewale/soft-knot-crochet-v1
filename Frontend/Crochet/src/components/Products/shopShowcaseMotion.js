import "./productBagFlight.css";

const tau = Math.PI * 2;
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
const wrap = (n, length) => ((n % length) + length) % length;
const shortestAngle = (angle) => wrap(angle + Math.PI, tau) - Math.PI;

export function connectShowcase(board, { onFront, onClosed, onMotionPreference }) {
  const cards = [...board.querySelectorAll(".kids-showcase__piece")];
  const shadow = board.querySelector(".kids-showcase__shadow");
  const root = board.closest(".kids-showcase");
  const count = cards.length;
  const slot = tau / count;
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  let angle = 0;
  let geometry;
  let enteredAt = null;
  let blend = 0;
  let selected = null;
  let front = 0;
  let highlighted = null;
  let dragging = null;
  let skipClick = false;
  let frame = 0;
  let priorTime = 0;
  let fling = 0;
  let autoWeight = 1;
  let playing = !media.matches;
  let visible = false;
  let motion = null;
  let disposed = false;

  function measure() {
    const width = board.clientWidth;
    const height = board.clientHeight;
    const portrait = getComputedStyle(board).getPropertyValue("--showcase-portrait").trim() === "1";
    const cardWidth = cards[0].offsetWidth;
    const cardHeight = cards[0].offsetHeight;
    const detailX = width * (portrait ? 0.5 : 0.326);
    const detailY = height * (portrait ? 0.49 : 0.5);
    const detailScale = portrait ? 1.06 : 1.12;
    geometry = {
      x: width * 0.5, y: height * (portrait ? 0.435 : 0.45),
      radius: width * (portrait ? 0.56 : 411 / 1440),
      drop: height * (portrait ? 0.16 : 0.17),
      detailX, detailY, detailScale,
      rise: Math.min(36, height * 0.06),
    };
    board.style.setProperty("--close-x", `${clamp(detailX + cardWidth * detailScale * 0.46, 27, width - 27)}px`);
    board.style.setProperty("--close-y", `${Math.max(27, detailY - cardHeight * detailScale * 0.46)}px`);
    paint(performance.now());
  }

  function paint(now) {
    const g = geometry;
    if (!g) return;
    const entered = media.matches ? 1 : enteredAt === null ? 0 : clamp((now - enteredAt - 300) / 1600, 0, 1);
    const chosenX = selected === null ? g.x : g.x + g.radius * Math.sin(angle + selected * slot);
    for (const [index, card] of cards.entries()) {
      const theta = angle + index * slot;
      const sine = Math.sin(theta);
      const cosine = Math.cos(theta);
      const depth = (1 + cosine) / 2;
      const arrival = 1 - (1 - clamp((entered * 1600 - (1 - cosine) * 260) / 1000, 0, 1)) ** 3;
      let x = g.x + g.radius * sine;
      let y = g.y + (1 - depth) * g.drop + (1 - arrival) * g.rise;
      let scale = 0.97 * (0.72 + 0.28 * depth) * (0.95 + 0.05 * arrival);
      let rotation = 9 * sine;
      let opacity = arrival;
      let z = Math.round(depth * 100) + 1;
      if (index === selected) {
        x = mix(x, g.detailX, blend);
        y = mix(y, g.detailY, blend);
        scale = mix(scale, g.detailScale, blend);
        rotation *= 1 - blend;
        z = 120;
      } else if (selected !== null) {
        x += (x < chosenX ? -1 : 1) * g.radius * 0.58 * blend;
        scale *= 1 - 0.45 * blend;
        opacity *= Math.max(0, 1 - 1.4 * blend);
      }
      card.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${rotation}deg) scale(${scale})`;
      card.style.opacity = opacity;
      card.style.zIndex = z;
    }
    shadow.style.transform = `translate(${(g.detailX - g.x) * 0.82 * blend}px, ${(g.detailY - g.y) * blend}px) scaleX(${1 - 0.45 * blend})`;
    root.style.setProperty("--showcase-blend", blend);
    const next = wrap(Math.round(-angle / slot), count);
    if (next !== front) {
      front = next;
      onFront(next);
    }
  }

  function animate(now) {
    frame = 0;
    const dt = priorTime ? clamp((now - priorTime) / 1000, 0, 0.05) : 0;
    priorTime = now;

    if (motion) {
      const progress = media.matches ? 1 : clamp((now - motion.start) / motion.duration, 0, 1);
      if (motion.type === "turn") angle = mix(motion.from, motion.to, ease(progress));
      else blend = mix(motion.from, motion.to, ease(progress));
      if (progress === 1) {
        const finish = motion.finish;
        motion = null;
        finish?.();
      }
    } else if (selected === null && !dragging && visible && !media.matches) {
      angle += fling * dt * 60;
      fling *= 0.92 ** (dt * 60);
      if (Math.abs(fling) < 0.0005) fling = 0;
      autoWeight = Math.min(1, autoWeight + 0.8 * dt);
      if (playing && highlighted === null && count > 1) angle += slot / 4.2 * dt * autoWeight;
    }
    paint(now);
    const entering = enteredAt !== null && now < enteredAt + 1900;
    const turning = selected === null && !dragging && count > 1 && (fling || (playing && highlighted === null));
    if (visible && !document.hidden && (motion || (!media.matches && (entering || turning)))) schedule();
    else priorTime = 0;
  }

  function schedule() {
    if (!disposed && !frame && !document.hidden) frame = requestAnimationFrame(animate);
  }

  function changeMotion(type, from, to, duration, finish) {
    motion = { type, from, to, duration, start: performance.now(), finish };
    if (media.matches) {
      cancelAnimationFrame(frame);
      animate(performance.now());
    }
    else schedule();
  }

  function start(event) {
    if (event.isPrimary === false || event.button !== 0 || selected !== null || count < 2) return;
    dragging = {
      id: event.pointerId, x: event.clientX, y: event.clientY, lastX: event.clientX,
      time: event.timeStamp, velocity: 0, active: false,
    };
    skipClick = false;
  }

  function move(event) {
    const input = dragging;
    if (event.pointerId !== input?.id) return;
    const dx = event.clientX - input.x;
    const dy = event.clientY - input.y;
    if (!input.active) {
      if (Math.abs(dy) > 9 && Math.abs(dy) > Math.abs(dx)) {
        dragging = null;
        schedule();
        return;
      }
      if (Math.abs(dx) < 6 || Math.abs(dx) <= Math.abs(dy)) return;
      input.active = true;
      motion = null;
      fling = 0;
      skipClick = true;
      board.setPointerCapture(event.pointerId);
      board.dataset.dragging = "";
    }
    const step = (event.clientX - input.lastX) / geometry.radius;
    input.velocity = 0.6 * input.velocity + 0.4 * step * 16.7 / Math.max(8, event.timeStamp - input.time);
    input.lastX = event.clientX;
    input.time = event.timeStamp;
    angle += step;
    schedule();
  }

  function end(event) {
    const input = dragging;
    if (event.pointerId !== input?.id) return;
    if (event.type === "lostpointercapture" && event.target !== board) return;
    dragging = null;
    if (input.active) {
      delete board.dataset.dragging;
      autoWeight = 0;
      fling = event.type === "pointerup" && event.timeStamp - input.time < 90
        ? clamp(input.velocity, -0.12, 0.12) : 0;
    }
    schedule();
  }

  function blockSwipeClick(event) {
    if (skipClick && event.detail !== 0) {
      skipClick = false;
      event.preventDefault();
      event.stopPropagation();
    }
  }

  function onPreference() {
    playing = !media.matches;
    onMotionPreference(media.matches);
    if (media.matches) {
      fling = 0;
      cancelAnimationFrame(frame);
      animate(performance.now());
    } else schedule();
  }

  function onVisibility() {
    priorTime = 0;
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else schedule();
  }

  const resize = new ResizeObserver(measure);
  resize.observe(board);
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) schedule();
  });
  intersection.observe(board);
  board.addEventListener("pointerdown", start);
  board.addEventListener("lostpointercapture", end);
  board.addEventListener("click", blockSwipeClick, true);
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", end);
  window.addEventListener("pointercancel", end);
  document.addEventListener("visibilitychange", onVisibility);
  media.addEventListener("change", onPreference);
  measure();

  function begin() {
    if (enteredAt !== null || disposed) return;
    window.clearTimeout(failsafe);
    enteredAt = performance.now();
    root.dataset.ready = "";
    schedule();
  }
  const failsafe = window.setTimeout(begin, 2500);
  Promise.allSettled(cards.map((card) => card.querySelector("img").decode())).then(begin);

  return {
    open(index) {
      selected = index;
      fling = 0;
      changeMotion("detail", blend, 1, 560);
    },
    close() {
      changeMotion("detail", blend, 0, 560, () => {
        const previous = selected;
        selected = null;
        onClosed(previous);
      });
    },
    turn(index) {
      if (selected !== null) return;
      fling = 0;
      changeMotion("turn", angle, angle + shortestAngle(-index * slot - angle), 480);
    },
    focus(index) {
      highlighted = index;
      schedule();
    },
    play(enabled) {
      playing = enabled;
      schedule();
    },
    destroy() {
      disposed = true;
      delete root.dataset.ready;
      window.clearTimeout(failsafe);
      cancelAnimationFrame(frame);
      resize.disconnect();
      intersection.disconnect();
      board.removeEventListener("pointerdown", start);
      board.removeEventListener("lostpointercapture", end);
      board.removeEventListener("click", blockSwipeClick, true);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      document.removeEventListener("visibilitychange", onVisibility);
      media.removeEventListener("change", onPreference);
      if (dragging && board.hasPointerCapture(dragging.id)) board.releasePointerCapture(dragging.id);
      delete board.dataset.dragging;
    },
  };
}

export function flyShowcasePhoto(source, bag, onArrive) {
  if (!source || !bag || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    onArrive();
    return null;
  }
  const start = source.getBoundingClientRect();
  const end = bag.getBoundingClientRect();
  if (!start.width || !end.width || start.bottom < 0 || start.top > innerHeight || end.bottom < 0) {
    onArrive();
    return null;
  }
  const copy = source.cloneNode(true);
  copy.className = "kids-showcase-flight";
  copy.setAttribute("aria-hidden", "true");
  Object.assign(copy.style, {
    left: `${start.left}px`, top: `${start.top}px`, width: `${start.width}px`, height: `${start.height}px`,
  });
  document.body.append(copy);

  const x = end.left + (end.width - start.width) / 2 - start.left;
  const y = end.top + (end.height - start.height) / 2 - start.top;
  const controlY = Math.max(0, Math.min(start.top, end.top) - 0.12 * start.height) - start.top;
  const finalScale = Math.max(0.04, end.width * 0.9 / start.width);
  const flight = copy.animate(Array.from({ length: 25 }, (_, i) => {
    const t = i / 24;
    const dx = 2 * (1 - t) * t * x * 0.62 + t * t * x;
    const dy = 2 * (1 - t) * t * controlY + t * t * y;
    const scale = t < 0.12 ? 1 + 0.06 * Math.sin(t / 0.12 * Math.PI / 2) : mix(1.06, finalScale, ((t - 0.12) / 0.88) ** 0.55);
    return { transform: `translate3d(${dx}px, ${dy}px, 0) rotate(${-14 * Math.sin(Math.PI * t)}deg) scale(${scale})`, opacity: 1 - Math.max(0, (t - 0.9) * 6) };
  }), { duration: 950, easing: "cubic-bezier(.45,0,.25,1)" });
  let bounce;
  flight.onfinish = () => {
    copy.remove();
    onArrive();
    bounce = bag.animate([
      { transform: "none" }, { transform: "scale(1.28) rotate(-8deg)" },
      { transform: "scale(.94) rotate(4deg)" }, { transform: "none" },
    ], { duration: 520, easing: "ease-out" });
  };
  return () => {
    flight.cancel();
    bounce?.cancel();
    copy.remove();
  };
}
