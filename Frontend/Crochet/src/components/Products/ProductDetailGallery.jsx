import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useIsPresent, useReducedMotion } from "motion/react";
import { FiArrowLeft, FiArrowRight } from "react-icons/fi";

const photoSlide = {
  enter: (direction) => ({ x: `${direction * 100}%` }),
  shown: { x: "0%" },
  exit: (direction) => ({ x: `${direction * -100}%` }),
};

function PhotoSlide({ children, direction, backdrop }) {
  const present = useIsPresent();
  const reduced = useReducedMotion();

  return (
    <motion.div className="detail-stage__slide" data-current={present || undefined}
      aria-hidden={!present || undefined} custom={direction} variants={photoSlide}
      initial={reduced ? false : "enter"} animate="shown" exit={reduced ? undefined : "exit"}
      transition={{ duration: reduced ? 0 : 0.34, ease: [0.25, 0.8, 0.25, 1] }}>
      {children}
      {backdrop && <img className="detail-photo-backdrop" src={backdrop} alt="" aria-hidden="true" draggable={false} />}
    </motion.div>
  );
}

export default function ProductDetailGallery({ product, gallery, openingImage }) {
  const photos = product.images ?? [];
  const [{ index, direction }, setSelection] = useState(() => ({
    index: Math.max(0, photos.findIndex((photo) => photo.url === openingImage)),
    direction: 0,
  }));
  const [failedPhotos, setFailedPhotos] = useState({});
  const thumbStrip = useRef(null);
  const gesture = useRef(null);
  const active = photos[index];
  const multiple = photos.length > 1;

  useEffect(() => {
    const strip = thumbStrip.current;
    const selected = strip?.querySelector('[aria-pressed="true"]');
    if (!selected) return;

    const start = selected.offsetLeft;
    const end = start + selected.offsetWidth;
    if (start < strip.scrollLeft) strip.scrollLeft = start;
    else if (end > strip.scrollLeft + strip.clientWidth) strip.scrollLeft = end - strip.clientWidth;
  }, [index]);

  function step(amount) {
    setSelection((current) => ({
      index: (current.index + amount + photos.length) % photos.length,
      direction: amount,
    }));
  }

  function selectPhoto(next) {
    setSelection((current) => next === current.index ? current : {
      index: next,
      direction: Math.sign(next - current.index),
    });
  }

  function handleKeys(event) {
    if (!multiple || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      step(event.key === "ArrowRight" ? 1 : -1);
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      selectPhoto(event.key === "Home" ? 0 : photos.length - 1);
    }
  }

  function startSwipe(event) {
    if (multiple && event.isPrimary && event.pointerType === "touch") {
      gesture.current = { x: event.clientX, y: event.clientY };
    }
  }

  function endSwipe(event) {
    const start = gesture.current;
    gesture.current = null;
    if (!start || !event.isPrimary) return;

    const x = event.clientX - start.x;
    const y = event.clientY - start.y;
    if (Math.abs(x) >= 38 && Math.abs(x) > Math.abs(y) * 1.25) step(x < 0 ? 1 : -1);
  }

  function markFailed(url) {
    setFailedPhotos((previous) => ({ ...previous, [url]: true }));
  }

  const photoUrl = active?.url && !failedPhotos[active.url] ? active.url : null;
  const photo = photoUrl ? (
    <img className="detail-stage__photo" key={photoUrl} src={photoUrl}
      alt={`${product.name}${multiple ? `, photo ${index + 1}` : ""}`}
      fetchPriority="high" draggable={false} onError={() => markFailed(photoUrl)} />
  ) : <p className="detail-stage__empty">Photo unavailable</p>;

  return (
    <section className="detail-gallery" aria-label={`Photos of ${product.name}`} onKeyDown={handleKeys}>
      <div className="detail-stage" onPointerDown={startSwipe} onPointerUp={endSwipe}
        onPointerCancel={() => { gesture.current = null; }}>
        <div className="detail-stage__media" ref={gallery}>
          <AnimatePresence initial={false} custom={direction}>
            <PhotoSlide key={index} direction={direction} backdrop={photoUrl}>{photo}</PhotoSlide>
          </AnimatePresence>
        </div>
      </div>
      {multiple && (
        <div className="detail-gallery__controls">
          <p className="detail-gallery__count" aria-live="polite" aria-atomic="true">
            <span className="sr-only">Photo {index + 1} of {photos.length}</span>
            <span aria-hidden="true"><strong>{String(index + 1).padStart(2, "0")}</strong> / {String(photos.length).padStart(2, "0")}</span>
          </p>
          <div className="detail-thumbs" ref={thumbStrip} aria-label="Product photo thumbnails" role="group">
            {photos.map((photo, photoIndex) => (
              <button className="detail-thumb" key={photo._id || photoIndex} type="button"
                aria-label={`View product image ${photoIndex + 1}`} aria-pressed={photoIndex === index}
                onClick={() => selectPhoto(photoIndex)}>
                {photo.url && !failedPhotos[photo.url] ? (
                  <img src={photo.url} alt="" loading="lazy" draggable={false} onError={() => markFailed(photo.url)} />
                ) : <span aria-hidden="true">{photoIndex + 1}</span>}
              </button>
            ))}
          </div>
          <div className="detail-gallery__arrows">
            <button type="button" className="detail-icon-button" aria-label="Previous product photo" onClick={() => step(-1)}>
              <FiArrowLeft aria-hidden="true" />
            </button>
            <button type="button" className="detail-icon-button" aria-label="Next product photo" onClick={() => step(1)}>
              <FiArrowRight aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
