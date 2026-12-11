import { useState } from "react";
import { motion, useIsPresent } from "motion/react";
import { ArrowUpRight, Images } from "lucide-react";
import ProductOpeningLink from "./ProductOpeningLink";
import { productPrice } from "./productDisplay";

const ease = [0.22, 1, 0.36, 1];

export default function ProductCatalogCard({ product, categoryName, index, prioritizeCover, reduced, ref, titleAs: Title = "h4" }) {
  const isPresent = useIsPresent();
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [previewing, setPreviewing] = useState(false);
  const [photoStatus, setPhotoStatus] = useState({});
  const photos = [...new Set((product.images ?? []).map((image) => image?.url).filter(Boolean))]
    .filter((url) => photoStatus[url] !== "error");
  const [cover, alternate] = photos;
  const selected = photos.includes(selectedPhoto) ? selectedPhoto : cover;
  const next = photos[(photos.indexOf(selected) + 1) % photos.length];
  const target = previewing && selected === cover ? alternate : selected;
  const active = photoStatus[target] === "ready" ? target : cover;
  const activeIndex = photos.indexOf(active) + 1;
  const nextIndex = photos.indexOf(next) + 1;

  function requestPhoto(url) {
    if (!url || photoStatus[url]) return;
    setPhotoStatus((previous) => ({ ...previous, [url]: previous[url] || "loading" }));
  }

  function updatePhoto(url, status) {
    setPhotoStatus((previous) => ({ ...previous, [url]: status }));
  }

  function previewPhoto(event) {
    if (!alternate || selected !== cover || event.pointerType !== "mouse"
      || !window.matchMedia("(any-hover: hover)").matches) return;
    requestPhoto(alternate);
    setPreviewing(true);
  }

  function showNextPhoto() {
    requestPhoto(next);
    setSelectedPhoto(next);
    setPreviewing(false);
  }

  return (
    <motion.li ref={ref} className="catalog-card" layout={reduced ? false : "position"}
      inert={!isPresent}
      initial={reduced ? false : { opacity: 0, y: 9 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduced ? { transition: { duration: 0 } } : { opacity: 0, transition: { duration: 0.14 } }}
      transition={reduced ? { duration: 0 } : {
        opacity: { duration: 0.24, delay: Math.min(index, 5) * 0.022 },
        y: { duration: 0.28, ease },
        layout: { duration: 0.28, ease },
      }}>
      <article>
        <ProductOpeningLink product={product} photoSelector="img[data-active]" className="catalog-card__link"
          aria-label={`${product.name}, ${productPrice.format(product.price)}`}
          onPointerEnter={previewPhoto} onPointerLeave={() => setPreviewing(false)}>
          <div className="catalog-card__frame">
            {photos.map((url, photoIndex) => (photoIndex === 0 || photoStatus[url]) && (
              <img key={url} src={url} alt={`${product.name}, photo ${photoIndex + 1}`}
                aria-hidden={active !== url} data-active={active === url || undefined}
                data-alternate={photoIndex > 0 || undefined}
                loading={photoIndex === 0 && !prioritizeCover ? "lazy" : "eager"}
                fetchPriority={photoIndex === 0 && prioritizeCover ? "high" : undefined} decoding="async"
                onLoad={() => updatePhoto(url, "ready")} onError={() => updatePhoto(url, "error")} />
            ))}
            {!cover && <span className="catalog-card__fallback">Photo unavailable</span>}
          </div>
          <div className="catalog-card__body">
            <div className="catalog-card__details">
              {categoryName && <p className="catalog-card__category">{categoryName}</p>}
              <Title className="catalog-card__title">{product.name}</Title>
              <p className="catalog-card__price">{productPrice.format(product.price)}</p>
            </div>
            <span className="catalog-card__arrow" aria-hidden="true"><ArrowUpRight size={17} /></span>
          </div>
        </ProductOpeningLink>
        {alternate && (
          <button type="button" className="catalog-card__photos" onClick={showNextPhoto}
            aria-label={`Show photo ${nextIndex} of ${photos.length} for ${product.name}`}>
            <Images size={15} aria-hidden="true" />
            <span aria-hidden="true">{activeIndex}/{photos.length}</span>
          </button>
        )}
        {selectedPhoto && <p className="sr-only" role="status">
          {active === selected ? `Photo ${activeIndex} of ${photos.length}.` : "Loading photo."}
        </p>}
      </article>
    </motion.li>
  );
}
