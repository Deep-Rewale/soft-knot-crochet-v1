import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { FiArrowUpRight } from "react-icons/fi";
import { Link, useNavigate } from "react-router-dom";
import { getPublicCategories } from "../services/publicCategories";
import "./categoriesPage.css";

function CategoryPanel({ category, priority }) {
  const id = useId();
  const navigate = useNavigate();
  const [imageFailed, setImageFailed] = useState(false);
  const description = category.description?.trim();
  const path = `/categories/${encodeURIComponent(category.slug)}`;

  function openCollection(event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.altKey || event.ctrlKey
      || event.shiftKey || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    const photo = event.currentTarget.querySelector(".category-panel__image");
    event.preventDefault();
    navigate(path, {
      state: {
        categoryOpening: {
          slug: category.slug,
          image: photo?.getAttribute("src"),
          from: { x: left + width / 2, y: top + height / 2, width, height },
        },
      },
    });
  }

  return (
    <Link className="category-panel" to={path} onClick={openCollection}
      aria-labelledby={`${id}-shop`} aria-describedby={description ? `${id}-description` : undefined}>
      {category.image && !imageFailed ? (
        <img className="category-panel__image" src={category.image} alt=""
          loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : undefined}
          decoding="async" onError={() => setImageFailed(true)} />
      ) : <span className="category-panel__image-note">Photo unavailable</span>}
      <span className="category-panel__veil" aria-hidden="true" />
      <h2 className="category-panel__title">{category.name}</h2>
      <div className="category-panel__footer">
        {description && <p id={`${id}-description`}>{description}</p>}
        <span className="category-panel__shop" id={`${id}-shop`}>
          <span>shop {category.name}</span>
          <FiArrowUpRight aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}

function CategoryGrid({ categories }) {
  const grid = useRef(null);

  useLayoutEffect(() => {
    if (!window.IntersectionObserver || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const element = grid.current;
    const panels = [...element.children];
    element.dataset.reveal = "";
    // Observe the panels so even a long, single-column grid can clear the threshold.
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting || entry.intersectionRatio < 0.1) continue;
        element.dataset.visible = "";
        entry.target.dataset.visible = "";
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.1, rootMargin: "0px 0px 100px" });
    panels.forEach((panel) => observer.observe(panel));

    return () => {
      observer.disconnect();
      delete element.dataset.reveal;
    };
  }, []);

  return (
    <div className="categories-page__grid" ref={grid}>
      {categories.map((category, index) => (
        <CategoryPanel key={category._id ?? category.slug} category={category} priority={index === 0} />
      ))}
    </div>
  );
}

export default function CategoriesPage() {
  const [result, setResult] = useState({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const request = new AbortController();

    async function loadCategories() {
      try {
        const items = await getPublicCategories({ refresh: attempt > 0 });
        if (!request.signal.aborted) {
          setResult({ status: "ready", categories: items.filter((category) => category.isActive !== false) });
        }
      } catch {
        if (!request.signal.aborted) setResult({ status: "error" });
      }
    }

    loadCategories();
    return () => request.abort();
  }, [attempt]);

  function retry() {
    setResult({ status: "loading" });
    setAttempt((current) => current + 1);
  }

  return (
    <section className="categories-page" aria-labelledby="categories-heading">
      <h1 className="sr-only" id="categories-heading">Explore our collections</h1>
      {result.status === "loading" && (
        <div className="categories-page__loading" role="status">
          <p className="sr-only">Loading collections…</p>
          <span className="categories-page__placeholder" aria-hidden="true" />
          <span className="categories-page__placeholder" aria-hidden="true" />
          <span className="categories-page__placeholder" aria-hidden="true" />
        </div>
      )}
      {result.status === "error" && (
        <div className="categories-page__notice">
          <h2 role="status">We couldn’t load our collections.</h2>
          <p>Please try again.</p>
          <button className="brand-button" type="button" onClick={retry}>Try again</button>
        </div>
      )}
      {result.status === "ready" && (
        result.categories.length ? <CategoryGrid categories={result.categories} /> : (
          <div className="categories-page__notice" role="status">
            <h2>Our collections are coming soon.</h2>
            <p>Come back to see what’s new in the crochet collection.</p>
          </div>
        )
      )}
    </section>
  );
}
