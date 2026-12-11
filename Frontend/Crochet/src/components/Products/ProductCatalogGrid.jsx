import { memo } from "react";
import { AnimatePresence } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import ProductCatalogCard from "./ProductCatalogCard";
import { PRODUCTS_PER_PAGE } from "./useProductCatalog";

export default memo(function ProductCatalogGrid({
  products, reduced, categoryNames, titleAs, prioritizeLead = false, loading = false, error = false,
}) {
  return (
    <ul className="catalog-grid" aria-label="Products" data-pending={loading || undefined}
      inert={loading || error || !products.length} hidden={!products.length}>
      <AnimatePresence initial={false} mode="popLayout">
        {products.map((product, index) => (
          <ProductCatalogCard key={product._id} product={product} index={index} reduced={reduced}
            prioritizeCover={prioritizeLead && index === 0}
            titleAs={titleAs} categoryName={product.category?.name || categoryNames?.get(product.category)} />
        ))}
      </AnimatePresence>
    </ul>
  );
});

export function CatalogSkeleton({ count = PRODUCTS_PER_PAGE } = {}) {
  // Match the product card photo frame and text rhythm.
  return (
    <div className="catalog-grid" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <div className="catalog-skeleton" key={index}>
          <div className="catalog-card__frame" data-slot="skeleton" />
          <div className="catalog-skeleton__details">
            <div data-slot="skeleton" />
            <div data-slot="skeleton" />
            <div data-slot="skeleton" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function CatalogEmpty({ icon: Icon, title, description, action, onAction, titleAs: Title = "h4" }) {
  return (
    <div className="catalog-empty" data-slot="empty">
      <div data-slot="empty-header">
        <span className="catalog-empty__icon" data-slot="empty-icon"><Icon aria-hidden="true" /></span>
        <Title data-slot="empty-title">{title}</Title>
        <p data-slot="empty-description">{description}</p>
      </div>
      {action && (
        <div data-slot="empty-content">
          <button type="button" className="brand-button brand-button--quiet" onClick={onAction}>
            {action} <ArrowUpRight size={16} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
