import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useLocation } from "react-router-dom";
import { MotionConfig } from "motion/react";
import { AlertCircle, Search, ShoppingBag, X } from "lucide-react";
import ProductSearch from "../components/Products/ProductSearch";
import ProductCatalogGrid, { CatalogEmpty, CatalogSkeleton } from "../components/Products/ProductCatalogGrid";
import ProductCatalogFilters from "../components/Products/ProductCatalogFilters";
import ProductCatalogPagination from "../components/Products/ProductCatalogPagination";
import { useProductSearch } from "../components/Products/useProductSearch";
import { useProductCatalog } from "../components/Products/useProductCatalog";
import "../components/Products/productCatalog.css";

const reduceMotion = "(prefers-reduced-motion: reduce)";
function watchMotionPreference(listener) {
  const query = window.matchMedia(reduceMotion);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}

function CatalogResults({ catalog, resultsRef, query, categoryName, categoryNames, onClear, onPage, reduced }) {
  const { current, retry, products, total, totalPages, displayPage, start, category } = catalog;
  const [lastReady, setLastReady] = useState([]);
  const loading = current.status === "loading";
  const error = current.status === "error";
  const refining = Boolean(category || query);
  const hasClear = Boolean(query || category);

  useEffect(() => {
    if (current.status === "ready") setLastReady(products);
    if (current.status === "error") setLastReady([]);
  }, [current.status, products]);

  // Leave existing cards in place while a request is pending so surviving
  // products can move to their new positions without remounting.
  const visible = loading ? lastReady : error ? [] : products;
  const status = loading ? "Finding your pieces…"
    : error ? "The collection couldn't load"
      : total === 0 ? "0 pieces"
        : `Showing ${start + 1}–${start + products.length} of ${total} ${total === 1 ? "piece" : "pieces"}`;
  const title = category ? categoryName : query ? "Search results" : "All products";

  return (
    <section ref={resultsRef} id="product-results" tabIndex={-1} aria-labelledby="catalog-results-title">
      <header className="catalog-results__header">
        <div className="catalog-results__heading">
          <h3 id="catalog-results-title">{title}</h3>
          {query && <p>For “{query}”</p>}
        </div>
        <div className="catalog-results__summary">
          <p role="status">{status}</p>
          {hasClear && (
            <button type="button" className="catalog-results__clear" onClick={onClear}>
              <X size={14} aria-hidden="true" /> Clear filters
            </button>
          )}
        </div>
      </header>

      <div aria-busy={loading}>
        {loading && !visible.length && <CatalogSkeleton />}
        <ProductCatalogGrid products={visible} reduced={reduced} categoryNames={categoryNames} prioritizeLead
          loading={loading} error={error} />
        {error && (
          <CatalogEmpty icon={AlertCircle} title={current.message || "We couldn't search the collection."}
            description="Please try again in a moment." action="Try again" onAction={retry} />
        )}
        {!loading && !error && !products.length && (
          <CatalogEmpty icon={refining ? Search : ShoppingBag}
            title={refining ? "No matching pieces." : "The collection is empty."}
            description={refining ? "Try a different search or browse all products." : "Check back later for more handmade pieces."}
            action={refining ? "View all products" : undefined} onAction={onClear} />
        )}
      </div>

      {totalPages > 1 && (
        <ProductCatalogPagination page={displayPage} totalPages={totalPages} onPageChange={onPage} reduced={reduced} />
      )}
    </section>
  );
}

export default function Products() {
  const { state, key } = useLocation();
  const results = useRef(null);
  const [search, setSearch] = useState("");
  const reduced = useSyncExternalStore(watchMotionPreference, () => window.matchMedia(reduceMotion).matches);
  const liveSearch = useProductSearch(search);
  const catalog = useProductCatalog(liveSearch);
  const { category, categories, changeCategory, goToPage, retryCategories } = catalog;
  const categoryName = categories.items.find((item) => item.slug === category)?.name || "All products";
  const categoryNames = useMemo(() => new Map(categories.items.map((item) => [item._id, item.name])), [categories.items]);

  function changeSearch(value) {
    setSearch(value);
    if (value.trim() !== liveSearch.query) goToPage(1);
  }

  function showResults(page) {
    goToPage(page);
    results.current?.focus({ preventScroll: true });
    results.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }

  function clearFilters() {
    setSearch("");
    changeCategory("");
    goToPage(1);
    results.current?.focus({ preventScroll: true });
  }

  return (
    <MotionConfig reducedMotion={reduced ? "always" : "never"}>
      <section id="products-catalog" className="product-catalog" aria-labelledby="products-catalog-title">
        <div className="catalog-shell">
          <header className="catalog-intro">
            <div className="catalog-intro__heading">
              <p className="catalog-eyebrow">The Soft Knot shop</p>
              <h1 id="products-catalog-title">Explore the <span>crochet collection.</span></h1>
            </div>
            <div className="catalog-intro__browse">
              <p>Find a little something for someone you love, or a handmade piece to keep for yourself.</p>
              <ProductSearch value={search} onChange={changeSearch} search={liveSearch} reduced={reduced}
                focusKey={state?.focusProductSearch ? key : null}
                onViewResults={() => {
                  if (liveSearch.query) changeCategory("");
                  showResults(1);
                }} />
            </div>
          </header>

          <ProductCatalogFilters categories={categories} value={category} selectedLabel={categoryName}
            onChange={changeCategory} onRetry={retryCategories} reduced={reduced} />
          <CatalogResults catalog={catalog} resultsRef={results} query={liveSearch.query}
            categoryName={categoryName} categoryNames={categoryNames} onClear={clearFilters}
            onPage={showResults} reduced={reduced} />
        </div>
      </section>
    </MotionConfig>
  );
}
