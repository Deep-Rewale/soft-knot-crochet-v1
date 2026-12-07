import { useEffect, useId, useRef, useState } from "react";
import { Drawer } from "@base-ui/react/drawer";
import { LayoutGroup, motion } from "motion/react";
import { Check, ChevronDown, SlidersHorizontal, X } from "lucide-react";

const allProducts = { _id: "all-products", slug: "", name: "All products" };
const desktopFilters = "(min-width: 48rem)";

export default function ProductCatalogFilters({ categories, value, selectedLabel, onChange, onRetry, reduced }) {
  const id = useId();
  const activeDesktopFilter = useRef(null);
  const [open, setOpen] = useState(false);
  const items = [allProducts, ...categories.items];
  const failed = categories.status === "error";

  useEffect(() => {
    if (!open) return;
    const media = window.matchMedia(desktopFilters);
    const closeOnDesktop = ({ matches }) => {
      if (matches) setOpen(false);
    };
    media.addEventListener("change", closeOnDesktop);
    return () => media.removeEventListener("change", closeOnDesktop);
  }, [open]);

  return (
    <div className="catalog-filters">
      <div className="catalog-filters__desktop">
        <p className="catalog-eyebrow" id={id}>Browse by category</p>
        <div className="catalog-filters__rail" role="group" aria-labelledby={id}>
          {/* Motion Primitives' shared layout highlight, driven by the catalog selection. */}
          <LayoutGroup id={id}>
            {items.map((item) => (
              <button type="button" className="catalog-filter" key={item._id}
                ref={value === item.slug ? activeDesktopFilter : undefined}
                aria-pressed={value === item.slug} onClick={() => onChange(item.slug)}>
                {value === item.slug && (
                  <motion.span className="catalog-filter__indicator" aria-hidden="true"
                    layoutId={reduced ? undefined : "selected-category"}
                    transition={{ ease: "easeInOut", duration: reduced ? 0 : 0.22 }} />
                )}
                <span>{item.name}</span>
              </button>
            ))}
          </LayoutGroup>
          {failed && <button type="button" className="catalog-text-button" onClick={onRetry}>Retry categories</button>}
        </div>
      </div>
      <div className="catalog-filters__mobile">
        <Drawer.Root open={open} onOpenChange={setOpen} swipeDirection="down">
          <Drawer.Trigger className="catalog-drawer__trigger">
            <SlidersHorizontal size={17} aria-hidden="true" />
            <span>Categories</span>
            <span className="catalog-drawer__selected">{selectedLabel}</span>
            <ChevronDown size={16} aria-hidden="true" />
          </Drawer.Trigger>
          <Drawer.Portal>
            <Drawer.Backdrop className="catalog-drawer__backdrop" />
            <Drawer.Viewport className="catalog-drawer__viewport">
              <Drawer.Popup className="catalog-drawer"
                finalFocus={() => window.matchMedia(desktopFilters).matches ? activeDesktopFilter.current : true}>
                <div className="catalog-drawer__handle" aria-hidden="true" />
                <header className="catalog-drawer__header">
                  <div>
                    <Drawer.Title className="catalog-drawer__title">Browse categories</Drawer.Title>
                    <Drawer.Description>Choose a category to see its pieces.</Drawer.Description>
                  </div>
                  <Drawer.Close type="button" className="catalog-drawer__close" aria-label="Close categories">
                    <X size={20} aria-hidden="true" />
                  </Drawer.Close>
                </header>
                <div className="catalog-drawer__list">
                  {items.map((item) => (
                    <Drawer.Close key={item._id} type="button" className="catalog-drawer__option"
                      aria-pressed={item.slug === value} onClick={() => onChange(item.slug)}>
                      {item.name}
                      {item.slug === value && <Check size={18} aria-hidden="true" />}
                    </Drawer.Close>
                  ))}
                  {categories.status === "loading" && <p role="status">Loading categories…</p>}
                  {failed && <button type="button" className="catalog-text-button" onClick={onRetry}>Retry categories</button>}
                </div>
              </Drawer.Popup>
            </Drawer.Viewport>
          </Drawer.Portal>
        </Drawer.Root>
      </div>
    </div>
  );
}
