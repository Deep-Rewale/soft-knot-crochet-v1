import { useEffect, useState } from "react";
import { AlertCircle, ShoppingBag } from "lucide-react";
import { MotionConfig, useReducedMotion } from "motion/react";
import { useLocation, useParams } from "react-router-dom";
import ProductCatalogGrid, { CatalogEmpty, CatalogSkeleton } from "../components/Products/ProductCatalogGrid";
import api from "../services/api";
import { getPublicCategories } from "../services/publicCategories";
import "../components/Products/productCatalog.css";
import "./categoryOpening.css";
import "./categoryCollection.css";

function CategoryOpening({ opening }) {
  const [finished, setFinished] = useState(false);
  const { image, from } = opening;
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  const width = Math.max(1, from?.width ?? Math.min(viewportWidth * 0.54, viewportHeight * 0.38, 304));
  const height = from?.height ?? width / 0.75;
  const coverScale = Math.max(viewportWidth / width, viewportHeight / Math.max(1, height)) * 1.08;

  useEffect(() => {
    const fallback = window.setTimeout(() => setFinished(true), 1300);
    return () => window.clearTimeout(fallback);
  }, []);

  if (finished) return null;

  const start = {
    "--category-from-x": `${from?.x ?? viewportWidth / 2}px`,
    "--category-from-y": `${from?.y ?? viewportHeight / 2}px`,
    "--category-from-width": `${width}px`,
    "--category-from-height": `${height}px`,
    "--category-from-angle": `${from?.angle ?? 0}deg`,
    "--category-cover-scale": coverScale,
  };

  return (
    <div
      className="category-opening"
      aria-hidden="true"
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget) setFinished(true);
      }}
    >
      <div className="category-opening__photo" style={start}>
        {image && <img src={image} alt="" onError={(event) => { event.currentTarget.hidden = true; }} />}
      </div>
    </div>
  );
}

function CategoryCollection({ slug, opening, navigationKey }) {
  const reduced = useReducedMotion();
  const [result, setResult] = useState({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const request = new AbortController();
    const options = { signal: request.signal, timeout: 10000 };

    async function loadCollection() {
      const [metadata, listing] = await Promise.allSettled([
        getPublicCategories({ refresh: attempt > 0 }),
        api.get("/product/filter", { ...options, params: { category: slug } }),
      ]);
      if (request.signal.aborted) return;

      if (metadata.status === "rejected") {
        setResult({ status: "error" });
        return;
      }

      const category = metadata.value.find((item) => item.slug === slug && item.isActive !== false);
      if (!category) {
        setResult({ status: "missing" });
        return;
      }

      // The public filter responds with 404 for an active category with no products.
      const products = listing.reason?.response?.status === 404 ? [] : listing.value?.data?.filterProducts;
      setResult(Array.isArray(products) ? { status: "ready", category, products } : { status: "error", category });
    }

    loadCollection();
    return () => request.abort();
  }, [slug, attempt]);

  function retry() {
    setResult({ status: "loading", category: result.category });
    setAttempt((current) => current + 1);
  }

  const { status, category, products } = result;
  return (
    <MotionConfig reducedMotion={reduced ? "always" : "never"}>
      <section className="product-catalog category-collection"
        aria-labelledby={category ? "category-collection-title" : undefined}>
        {opening && <CategoryOpening key={navigationKey} opening={opening} />}
        <div className={opening ? "catalog-shell category-opening__content" : "catalog-shell"}>
          {category && (
            <header className="category-collection__header catalog-intro__heading">
              <h1 id="category-collection-title"><span>{category.name}</span></h1>
              {category.description?.trim() && <p>{category.description}</p>}
            </header>
          )}
          {status === "loading" && (
            <>
              <p role="status" className="sr-only">Loading collection…</p>
              {!category && (
                <div className="category-collection__header category-collection__placeholder" aria-hidden="true">
                  <span />
                  <span />
                </div>
              )}
              <CatalogSkeleton count={4} />
            </>
          )}
          {status === "missing" && (
            <CatalogEmpty icon={ShoppingBag} titleAs="h1" title="This collection isn’t available."
              description="Choose another collection from Categories." />
          )}
          {status === "error" && (
            <CatalogEmpty icon={AlertCircle} titleAs={category ? "h2" : "h1"}
              title="We couldn’t load this collection." description="Please try again in a moment."
              action="Try again" onAction={retry} />
          )}
          {status === "ready" && (products.length ? (
            <ProductCatalogGrid products={products} reduced={reduced} titleAs="h2" prioritizeLead />
          ) : (
            <CatalogEmpty icon={ShoppingBag} titleAs="h2" title="This collection is empty."
              description="Check back later for more handmade pieces." />
          ))}
        </div>
      </section>
    </MotionConfig>
  );
}

export default function CategoryProducts({ animateOpening }) {
  const { id: slug } = useParams();
  const { state, key } = useLocation();
  const opening = state?.categoryOpening;
  const playOpening = animateOpening && opening?.slug === slug;

  return <CategoryCollection key={slug} slug={slug} opening={playOpening ? opening : undefined} navigationKey={key} />;
}
