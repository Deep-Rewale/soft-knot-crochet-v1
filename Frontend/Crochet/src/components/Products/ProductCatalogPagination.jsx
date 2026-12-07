import { useId } from "react";
import { AnimatePresence, LayoutGroup, motion, useIsPresent } from "motion/react";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";

const spring = { type: "spring", stiffness: 360, damping: 32, mass: 0.6 };

// beUI paginationRange, with one boundary, one sibling and a fixed-width window.
function paginationRange(page, total) {
  const range = (start, end) => Array.from({ length: end - start + 1 }, (_, index) => start + index);
  if (total <= 7) return range(1, total);
  if (page <= 4) return [...range(1, 5), "forward", total];
  if (page >= total - 3) return [1, "back", ...range(total - 4, total)];
  return [1, "back", page - 1, page, page + 1, "forward", total];
}

function PageSlot({ item, page, totalPages, onPageChange, reduced, ref }) {
  const isPresent = useIsPresent();
  const isPage = typeof item === "number";
  const current = isPage && item === page;
  const back = item === "back";
  const target = isPage ? item : Math.min(totalPages, Math.max(1, page + (back ? -5 : 5)));
  const label = isPage ? `Page ${item}` : `${back ? "Back" : "Forward"} ${Math.abs(target - page)} pages`;
  const Chevrons = back ? ChevronsLeft : ChevronsRight;

  return (
    <motion.li ref={ref} inert={!isPresent} layout={reduced ? false : "position"}
      initial={reduced ? false : { opacity: 0, scale: 0.88 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0 }}
      transition={reduced ? { duration: 0 } : { layout: spring, opacity: { duration: 0.15 }, scale: spring }}>
      <button type="button" className="catalog-pager__button" aria-label={label}
        aria-current={current ? "page" : undefined} onClick={() => onPageChange(target)}>
        {current && <motion.span className="catalog-pager__pill" aria-hidden="true"
          layoutId={reduced ? undefined : "pagination-current"} transition={reduced ? { duration: 0 } : spring} />}
        {isPage ? <span className="catalog-pager__number">{item}</span> : (
          <span className="catalog-pager__jump" aria-hidden="true">
            <span>…</span><Chevrons size={17} />
          </span>
        )}
      </button>
    </motion.li>
  );
}

export default function ProductCatalogPagination({ page, totalPages, onPageChange, reduced }) {
  const id = useId();
  function go(target) {
    if (target !== page) onPageChange(target);
  }

  return (
    <nav className="catalog-pager" aria-label="Product pagination">
      <LayoutGroup id={id}>
        <ul className="catalog-pager__list">
          <li>
            <button type="button" className="catalog-pager__button catalog-pager__direction"
              aria-label="Previous page" disabled={page === 1} onClick={() => go(page - 1)}>
              <ChevronLeft size={17} aria-hidden="true" /><span>Previous</span>
            </button>
          </li>
          <AnimatePresence mode="popLayout" initial={false}>
            {paginationRange(page, totalPages).map((item) => (
              <PageSlot key={item} item={item} page={page} totalPages={totalPages} onPageChange={go} reduced={reduced} />
            ))}
          </AnimatePresence>
          <li>
            <button type="button" className="catalog-pager__button catalog-pager__direction"
              aria-label="Next page" disabled={page === totalPages} onClick={() => go(page + 1)}>
              <span>Next</span><ChevronRight size={17} aria-hidden="true" />
            </button>
          </li>
        </ul>
      </LayoutGroup>
      <p className="catalog-pager__caption">Page {page} of {totalPages}</p>
    </nav>
  );
}
