const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const mix = (from, to, amount) => from + (to - from) * amount;
const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const phase = (progress, start, end) => ease(clamp((progress - start) / (end - start), 0, 1));
const wrap = (value, length) => ((value % length) + length) % length;
const distance = (value, length) => wrap(value + length / 2, length) - length / 2;
const getWheelOffset = (progress, count) => Math.min(2.6, (count - 1) * 0.48) * phase(progress, 0.62, 0.94);
const cardProperties = ["x", "y", "angle", "scale", "opacity"];

function getCardPose(index, count, geometry, progress, arrival, startCenter, browseCenter) {
  const { width, height, cardWidth, cardHeight, mobile } = geometry;
  const midpoint = width / 2;
  const startSlot = index - startCenter;
  const radius = width * 1.16;
  const gap = 2 * Math.asin((1.12 * cardWidth) / (2 * radius));
  const safeHeight = (angle, scale = 1) =>
    (Math.abs(Math.cos(angle)) * cardHeight + Math.abs(Math.sin(angle)) * cardWidth) * scale / 2 + 9;
  const arc = (slot, baseline, circular = false) => {
    const angle = slot * gap;
    const x = midpoint + radius * Math.sin(angle);
    const visible = Math.abs(angle) < Math.PI / 3;
    const edge = clamp((midpoint + cardWidth * 0.32 - Math.abs(x - midpoint)) / (cardWidth * 0.43), 0, 1);
    const seam = circular ? clamp((count / 2 - Math.abs(slot)) / 0.4, 0, 1) : 1;
    const side = safeHeight(angle);

    return {
      x,
      y: clamp(baseline + radius * (1 - Math.cos(angle)), side, height - side),
      angle: (angle * 180) / Math.PI,
      scale: 1,
      opacity: visible ? edge * seam : 0,
      depth: Math.abs(slot),
    };
  };

  if (browseCenter !== null) return arc(distance(index - browseCenter, count), height * 0.47, true);

  const fan = arc(startSlot, height * 0.45);
  if (arrival < 1) {
    const stagger = (index % 5) * 0.04;
    const rise = phase(arrival, stagger, 0.77 + stagger);
    fan.y += (1 - rise) * (cardHeight * 0.5);
    fan.angle += (1 - rise) * 8;
    fan.opacity *= rise;
    return fan;
  }

  const wheel = arc(distance(startSlot - getWheelOffset(progress, count), count), height * 0.46, true);
  const pile = {
    x: midpoint + ((index % 3) - 1) * cardWidth * 0.09,
    y: height * 0.54 + (((index * 7) % 5) - 2) * cardWidth * 0.045,
    angle: (index % 2 === 0 ? -1 : 1) * (5 + (index % 7) * 2),
    scale: 0.88,
    opacity: Math.max(fan.opacity, wheel.opacity),
    depth: Math.abs(startSlot),
  };

  const spread = clamp(startSlot / Math.max(1, Math.min(2.5, startCenter)), -1.3, 1.3);
  const scatterAngle = spread * 17 + (index % 2 === 0 ? -5 : 5);
  const scatterScale = mobile ? 0.82 : 0.89;
  const scatterSide = safeHeight(scatterAngle * Math.PI / 180, scatterScale);
  const scatter = {
    x: midpoint + spread * width * 0.36,
    y: clamp(height * (0.38 + ((index * 3) % 5) * 0.08), scatterSide, height - scatterSide),
    angle: scatterAngle,
    scale: scatterScale,
    opacity: fan.opacity,
    depth: Math.abs(startSlot),
  };
  const [from, to, amount] = progress < 0.29
    ? [fan, scatter, phase(progress, 0.03, 0.24)]
    : progress < 0.48
      ? [scatter, pile, phase(progress, 0.29, 0.43)]
      : [pile, wheel, phase(progress, 0.48, 0.62)];

  return {
    x: mix(from.x, to.x, amount),
    y: mix(from.y, to.y, amount),
    angle: mix(from.angle, to.angle, amount),
    scale: mix(from.scale, to.scale, amount),
    opacity: mix(from.opacity, to.opacity, amount),
    depth: mix(from.depth, to.depth, amount),
  };
}

export function attachCategoryMotion(section, stage, gallery, onActiveChange, onManualBrowse) {
  const items = [...gallery.children];
  const count = items.length;
  const navbar = document.querySelector(".storefront-nav--hero");
  let geometry;
  let positions = [];
  const links = items.map((item) => item.firstElementChild);
  let frame = 0;
  let previousTime = 0;
  let activeIndex = -1;
  let scrollCenter = 0;
  let browseCenter = null;
  let pointer = null;
  let ignoreClick = false;

  function render(time) {
    frame = 0;
    const dt = Math.min(50, time - (previousTime || time) || 16.67);
    previousTime = time;
    const scrolled = geometry.header - section.getBoundingClientRect().top;
    const progress = clamp(scrolled / geometry.travel, 0, 1);
    const arrival = clamp(1 + scrolled / geometry.entryDistance, 0, 1);
    const startCenter = Math.min(2, (count - 1) / 2);
    scrollCenter = startCenter + getWheelOffset(progress, count);
    const selected = wrap(Math.round(browseCenter ?? scrollCenter), count);

    if (selected !== activeIndex) {
      activeIndex = selected;
      onActiveChange(selected);
    }

    let settled = true;
    items.forEach((item, index) => {
      const target = getCardPose(index, count, geometry, progress, arrival, startCenter, browseCenter);
      const previous = positions[index];
      let pose = target;

      if (previous && (previous.opacity > 0.01 || target.opacity > 0.01)) {
        const inertia = 1 - (1 - (0.085 + (index % 4) * 0.01)) ** (dt / 16.67);
        // A card crossing the circular seam fades back in at the other edge.
        const wrapped = Math.abs(previous.x - target.x) > geometry.width * 0.62
          && Math.sign(previous.angle) !== Math.sign(target.angle)
          && Math.abs(previous.angle - target.angle) > 35;
        pose = { ...target };
        if (wrapped) {
          pose.opacity = 0;
          settled = false;
        } else {
          for (const property of cardProperties) {
            const tolerance = property === "scale" || property === "opacity" ? 0.002 : 0.25;
            if (Math.abs(previous[property] - target[property]) > tolerance) {
              pose[property] = mix(previous[property], target[property], inertia);
              settled = false;
            }
          }
        }
      }

      positions[index] = pose;
      if (!previous || pose.depth !== previous.depth || cardProperties.some((key) => pose[key] !== previous[key])) {
        item.style.transform = `translate3d(${pose.x}px, ${pose.y}px, 0) translate(-50%, -50%) rotate(${pose.angle}deg) scale(${pose.scale})`;
        item.style.opacity = pose.opacity;
        item.style.visibility = pose.opacity > 0.06 ? "visible" : "hidden";
        item.style.setProperty("--coastal-card-depth", Math.max(1, 20 - Math.round(pose.depth * 2)));
      }

      // Tab starts at the current card. Arrows can reach every category, including offscreen ones.
      const tabIndex = index === selected ? 0 : -1;
      if (links[index].tabIndex !== tabIndex) links[index].tabIndex = tabIndex;
    });

    if (!settled) schedule();
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(render);
  }

  function measure() {
    const header = navbar?.offsetHeight ?? 0;
    section.style.setProperty("--coastal-header", `${header}px`);
    const width = gallery.clientWidth;
    const height = gallery.clientHeight;
    const mobile = width < 650;
    const cardWidth = Math.min(width * (mobile ? 0.41 : 0.195), Math.max(64, (height - 54) / 1.48), 218);
    gallery.style.setProperty("--coastal-card-width", `${cardWidth}px`);
    geometry = {
      width,
      height,
      cardWidth,
      cardHeight: items[0].offsetHeight,
      mobile,
      header,
      travel: Math.max(1, section.offsetHeight - stage.offsetHeight),
      entryDistance: stage.offsetHeight * 0.54,
    };
    positions = [];
    if (frame) cancelAnimationFrame(frame);
    render(performance.now());
  }

  function step(direction) {
    const next = Math.round(browseCenter ?? scrollCenter) + direction;
    onManualBrowse(true);
    if (gallery.contains(document.activeElement) && !pointer?.dragging) {
      focus(wrap(next, count));
      links[activeIndex].focus({ preventScroll: true });
      return;
    }
    browseCenter = next;
    schedule();
  }

  function focus(index) {
    if (index === activeIndex) return;
    browseCenter = index;
    positions = [];
    if (frame) cancelAnimationFrame(frame);
    render(performance.now());
  }

  function onPointerDown(event) {
    if (!event.isPrimary || event.button !== 0) return;
    ignoreClick = false;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, dragging: false };
  }

  function onPointerMove(event) {
    if (event.pointerId !== pointer?.id || pointer.dragging) return;
    const horizontal = Math.abs(event.clientX - pointer.x);
    const vertical = Math.abs(event.clientY - pointer.y);
    if (horizontal < 12 || horizontal < vertical * 1.2) return;
    pointer.dragging = true;
    ignoreClick = true;
    gallery.setPointerCapture(event.pointerId);
    gallery.dataset.dragging = "";
  }

  function onPointerEnd(event) {
    if (event.pointerId !== pointer?.id) return;
    // Touch initially captures on the card; moving capture to the gallery
    // emits a bubbling lostpointercapture on the old target.
    if (event.type === "lostpointercapture" && event.target !== gallery) return;
    const movement = event.clientX - pointer.x;
    if (event.type === "pointerup" && pointer.dragging && Math.abs(movement) > 35) {
      step(movement < 0 ? 1 : -1);
    }
    delete gallery.dataset.dragging;
    pointer = null;
  }

  function onClick(event) {
    if (!ignoreClick || event.detail === 0) return;
    event.preventDefault();
    event.stopPropagation();
    ignoreClick = false;
  }

  function onScroll() {
    if (browseCenter !== null && !gallery.contains(document.activeElement)) {
      const top = section.getBoundingClientRect().top;
      if (top > geometry.header + 12 || top < geometry.header - geometry.travel - 12) {
        browseCenter = null;
        onManualBrowse(false);
      }
    }
    schedule();
  }

  const cancelDrag = (event) => event.preventDefault();
  const observer = new ResizeObserver(measure);
  observer.observe(gallery);
  if (navbar) observer.observe(navbar);
  section.dataset.motion = "";
  measure();
  window.addEventListener("scroll", onScroll, { passive: true });
  gallery.addEventListener("pointerdown", onPointerDown);
  gallery.addEventListener("pointermove", onPointerMove);
  gallery.addEventListener("pointerup", onPointerEnd);
  gallery.addEventListener("pointercancel", onPointerEnd);
  gallery.addEventListener("lostpointercapture", onPointerEnd);
  gallery.addEventListener("click", onClick, true);
  gallery.addEventListener("dragstart", cancelDrag);

  return {
    step,
    focus,
    destroy() {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      gallery.removeEventListener("pointerdown", onPointerDown);
      gallery.removeEventListener("pointermove", onPointerMove);
      gallery.removeEventListener("pointerup", onPointerEnd);
      gallery.removeEventListener("pointercancel", onPointerEnd);
      gallery.removeEventListener("lostpointercapture", onPointerEnd);
      gallery.removeEventListener("click", onClick, true);
      gallery.removeEventListener("dragstart", cancelDrag);
      if (pointer && gallery.hasPointerCapture(pointer.id)) gallery.releasePointerCapture(pointer.id);
      pointer = null;
      delete section.dataset.motion;
      delete gallery.dataset.dragging;
      section.style.removeProperty("--coastal-header");
      gallery.style.removeProperty("--coastal-card-width");
      items.forEach((item) => item.removeAttribute("style"));
      links.forEach((link) => link.removeAttribute("tabindex"));
    },
  };
}
