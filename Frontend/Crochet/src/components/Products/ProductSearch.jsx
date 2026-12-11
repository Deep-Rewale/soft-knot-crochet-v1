import { useEffect, useId, useRef, useState } from "react";
import { FiArrowRight, FiSearch, FiX } from "react-icons/fi";
import { useLocation, useNavigate } from "react-router-dom";
import { LayoutGroup, motion } from "motion/react";
import ProductOpeningLink from "./ProductOpeningLink";
import { productDrawerState, productPath, productPrice } from "./productDisplay";
import "./productSearch.css";

const suggestionLimit = 6;
const skeletonRows = [0, 1, 2, 3];
const highlightSpring = { type: "spring", stiffness: 400, damping: 33, mass: 0.65 };

// SmoothUI Favicon Search: mark the matching substring without interpreting
// the product name or the user query as markup.
function highlightMatch(text, query) {
  const index = text.toLowerCase().indexOf(query.toLowerCase());
  if (!query || index === -1) return text;
  return <>{text.slice(0, index)}<mark>{text.slice(index, index + query.length)}</mark>{text.slice(index + query.length)}</>;
}

function SearchThumbnail({ url, name }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className="product-search__thumb" aria-hidden="true">
      {url && !failed
        ? <img src={url} alt="" decoding="async" onError={() => setFailed(true)} />
        : name.charAt(0)}
    </span>
  );
}

export default function ProductSearch({ value, onChange, search, onViewResults, focusKey, reduced }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const root = useRef(null);
  const input = useRef(null);
  const list = useRef(null);
  const listId = useId();
  const location = useLocation();
  const navigate = useNavigate();
  const { query, result, retry } = search;
  const products = result.products.slice(0, suggestionLimit);
  const expanded = open && Boolean(query);
  const hasOptions = products.length > 0;
  const activeId = expanded && hasOptions && active >= 0 && active <= products.length ? `${listId}-${active}` : undefined;

  useEffect(() => {
    if (focusKey) input.current.focus();
  }, [focusKey]);

  useEffect(() => {
    if (!expanded) return;
    function outside(event) {
      if (!root.current?.contains(event.target)) {
        setOpen(false);
        setActive(-1);
      }
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [expanded]);

  useEffect(() => {
    if (!activeId) return;
    const options = list.current;
    const row = options?.children[active];
    if (!row) return;
    const bounds = options.getBoundingClientRect();
    const option = row.getBoundingClientRect();
    const footerHeight = active === products.length ? 0 : options.lastElementChild.offsetHeight;
    if (option.top < bounds.top) options.scrollTop -= bounds.top - option.top;
    if (option.bottom > bounds.bottom - footerHeight) {
      options.scrollTop += option.bottom - bounds.bottom + footerHeight;
    }
  }, [activeId, active, products.length]);

  function close() {
    setOpen(false);
    setActive(-1);
  }

  function submit() {
    close();
    onViewResults();
  }

  function rowHighlight(index) {
    return index === active && (
      <motion.span className="product-search__highlight" aria-hidden="true"
        layoutId={reduced ? undefined : "active-suggestion"}
        transition={reduced ? { duration: 0 } : highlightSpring} />
    );
  }

  function onKeyDown(event) {
    if (event.nativeEvent.isComposing || !query) return;
    if (event.key === "Escape" && expanded) {
      event.preventDefault();
      close();
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      if (!hasOptions) return;
      const count = products.length + 1;
      const direction = event.key === "ArrowDown" ? 1 : -1;
      setActive((previous) => previous < 0
        ? (direction === 1 ? 0 : count - 1)
        : (previous + direction + count) % count);
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      if (expanded && active >= 0 && products[active]) {
        const product = products[active];
        const photo = document.getElementById(activeId)?.querySelector("img");
        close();
        navigate(productPath(product), { state: productDrawerState(product, photo, location) });
      } else submit();
    }
  }

  return (
    <form ref={root} className="product-search" role="search" onSubmit={(event) => {
      event.preventDefault();
      submit();
    }} onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) close();
    }}>
      <div className="product-search__field">
        <input ref={input} type="search" role="combobox" aria-label="Search products"
          aria-autocomplete="list" aria-haspopup="listbox" aria-expanded={expanded} aria-controls={listId}
          aria-activedescendant={activeId} autoComplete="off" value={value}
          placeholder="Search the collection…"
          onFocus={() => setOpen(true)} onClick={() => setOpen(true)} onKeyDown={onKeyDown}
          onChange={(event) => {
            onChange(event.target.value);
            setActive(-1);
            setOpen(true);
          }} />
        {value && (
          <button type="button" aria-label="Clear search" className="product-search__clear" onClick={() => {
            onChange("");
            close();
            input.current.focus();
          }}><FiX aria-hidden="true" /></button>
        )}
        <button type="submit" className="product-search__submit" aria-label="Show search results">
          <FiSearch aria-hidden="true" />
        </button>
      </div>
      <div className="product-search__popup" data-open={expanded || undefined} inert={!expanded}>
        <div className="product-search__caption" aria-hidden="true">Product matches</div>
        <LayoutGroup id={listId}>
          <ul ref={list} id={listId} className="product-search__options" role="listbox" aria-label="Matching products">
            {expanded && products.map((product, index) => (
              <li key={product._id} role="presentation" style={{ "--row-delay": `${index * 25}ms` }}>
                <ProductOpeningLink product={product} id={`${listId}-${index}`} role="option" tabIndex={-1}
                  aria-selected={index === active} onPointerMove={(event) => {
                    if (event.pointerType === "mouse") setActive(index);
                  }} onMouseDown={(event) => {
                    if (event.button === 0) event.preventDefault();
                  }}>
                  {rowHighlight(index)}
                  <SearchThumbnail url={product.images?.[0]?.url} name={product.name} />
                  <span className="product-search__name">{highlightMatch(product.name, query)}</span>
                  <span className="product-search__price">{productPrice.format(product.price)}</span>
                </ProductOpeningLink>
              </li>
            ))}
            {expanded && hasOptions && (
              <li role="presentation">
                <button type="button" id={`${listId}-${products.length}`} role="option" tabIndex={-1}
                  aria-selected={products.length === active} className="product-search__all"
                  onPointerMove={(event) => {
                    if (event.pointerType === "mouse") setActive(products.length);
                  }} onMouseDown={(event) => event.preventDefault()} onClick={submit}>
                  {rowHighlight(products.length)}
                  <span>View all results</span><FiArrowRight aria-hidden="true" />
                </button>
              </li>
            )}
          </ul>
        </LayoutGroup>
        {expanded && result.status === "loading" && (
          <div className="product-search__skeleton" aria-hidden="true">
            {skeletonRows.map((row) => (
              <div className="product-search__skeleton-row" key={row}>
                <i /><span><i /><i /></span><i />
              </div>
            ))}
          </div>
        )}
        {expanded && (
          <div className={hasOptions || result.status === "loading" ? "sr-only" : "product-search__status"} role="status">
            {result.status === "loading" && "Finding matching pieces…"}
            {result.status === "ready" && (hasOptions ? `${result.products.length} matching products.` : "No matching products. Try another keyword.")}
            {result.status === "error" && "Search couldn't connect. Please try again."}
          </div>
        )}
        {expanded && result.status === "error" && (
          <button type="button" className="product-search__retry" onClick={() => {
            input.current.focus();
            retry();
          }}>Retry search</button>
        )}
      </div>
    </form>
  );
}
