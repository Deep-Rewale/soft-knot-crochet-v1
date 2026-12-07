import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { FiArrowRight, FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { Link, useNavigate } from "react-router-dom";
import api from "../../services/api";
import { attachCategoryMotion } from "./categoryMotion";
import "./categories.css";

function CategoryPhoto({ image }) {
  const [failed, setFailed] = useState(false);

  return image && !failed ? (
    <img src={image} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} />
  ) : (
    <span className="coastal-categories__placeholder">Image coming soon</span>
  );
}

const categoryPath = (category) => `/categories/${encodeURIComponent(category.slug)}`;

export default function Categories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [manualBrowse, setManualBrowse] = useState(false);
  const section = useRef(null);
  const stage = useRef(null);
  const gallery = useRef(null);
  const motion = useRef(null);
  const navigate = useNavigate();
  const active = categories[activeIndex];

  useEffect(() => {
    const request = new AbortController();

    async function fetchCategories() {
      try {
        const { data } = await api.get("/category", { signal: request.signal, timeout: 10000 });
        if (!Array.isArray(data.category)) throw new Error("Invalid category response");
        if (!request.signal.aborted) setCategories(data.category);
      } catch {
        if (!request.signal.aborted) setError("Unable to load categories.");
      } finally {
        if (!request.signal.aborted) setLoading(false);
      }
    }

    fetchCategories();
    return () => request.abort();
  }, [attempt]);

  useLayoutEffect(() => {
    if (categories.length < 2) return;

    const media = window.matchMedia(
      "(prefers-reduced-motion: no-preference) and (min-height: 500px)",
    );
    const configure = () => {
      motion.current?.destroy();
      setManualBrowse(false);
      motion.current = media.matches
        ? attachCategoryMotion(section.current, stage.current, gallery.current, setActiveIndex, setManualBrowse)
        : null;
    };

    configure();
    media.addEventListener("change", configure);
    return () => {
      media.removeEventListener("change", configure);
      motion.current?.destroy();
      motion.current = null;
    };
  }, [categories]);

  function handleBrowseKeys(event) {
    if (!motion.current || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      motion.current.step(event.key === "ArrowLeft" ? -1 : 1);
    }
  }

  function openCategory(event, category, index) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.altKey
      || event.ctrlKey || event.shiftKey || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const photo = gallery.current.children[index]?.querySelector(".coastal-category__photo");
    const bounds = photo?.getBoundingClientRect();
    const galleryBounds = gallery.current.getBoundingClientRect();
    let from;
    if (bounds?.width && bounds.bottom > Math.max(0, galleryBounds.top)
      && bounds.top < Math.min(window.innerHeight, galleryBounds.bottom)
      && bounds.right > galleryBounds.left && bounds.left < galleryBounds.right
      && getComputedStyle(photo).visibility === "visible") {
      const transform = getComputedStyle(photo.closest(".coastal-categories__item")).transform;
      const matrix = transform === "none" ? null : new DOMMatrixReadOnly(transform);
      from = {
        x: bounds.left + bounds.width / 2,
        y: bounds.top + bounds.height / 2,
        width: photo.offsetWidth * (matrix ? Math.hypot(matrix.a, matrix.b) : 1),
        angle: matrix ? Math.atan2(matrix.b, matrix.a) * 180 / Math.PI : 0,
      };
    }

    event.preventDefault();
    navigate(categoryPath(category), {
      state: { categoryOpening: { slug: category.slug, image: category.image, from } },
    });
  }

  return (
    <section ref={section} className="coastal-categories" aria-labelledby="homepage-collections">
      <div ref={stage} className="coastal-categories__stage">
        <header className="coastal-categories__heading">
          <p className="coastal-categories__eyebrow">Shop by category</p>
          <h2 id="homepage-collections">Find your <span>little something.</span></h2>
          <p className="coastal-categories__intro">Thoughtfully handmade pieces, each with its own little story.</p>
          <Link className="brand-button coastal-categories__all" to="/categories">
            View all categories <span className="coastal-categories__arrow" aria-hidden="true"><FiArrowRight /></span>
          </Link>
        </header>

        {categories.length > 0 ? (
          <>
            <ul ref={gallery} className="coastal-categories__gallery" aria-label="Crochet categories" onKeyDown={handleBrowseKeys}>
              {categories.map((category, index) => (
                <li className="coastal-categories__item" key={category._id ?? category.slug}>
                  <Link
                    className="coastal-category"
                    to={categoryPath(category)}
                    onClick={(event) => openCategory(event, category, index)}
                    onFocus={(event) => {
                      if (event.currentTarget.matches(":focus-visible")) motion.current?.focus(index);
                    }}
                  >
                    <span className="coastal-category__photo">
                      <CategoryPhoto key={category.image} image={category.image} />
                    </span>
                    <span className="coastal-category__caption">
                      <span>{category.name}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>

            {active && categories.length > 1 && (
              <div className="coastal-categories__browse" role="group" aria-label="Category showcase controls" onKeyDown={handleBrowseKeys}>
                <button type="button" aria-label="Previous category" onClick={() => motion.current?.step(-1)}>
                  <FiChevronLeft aria-hidden="true" />
                </button>
                <div className="coastal-categories__selection">
                  <span>{String(activeIndex + 1).padStart(2, "0")} / {String(categories.length).padStart(2, "0")}</span>
                  <Link
                    to={categoryPath(active)}
                    aria-live={manualBrowse ? "polite" : "off"}
                    onClick={(event) => openCategory(event, active, activeIndex)}
                  >
                    {active.name}
                  </Link>
                </div>
                <button type="button" aria-label="Next category" onClick={() => motion.current?.step(1)}>
                  <FiChevronRight aria-hidden="true" />
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="coastal-categories__state">
            {loading && <span className="coastal-categories__skeleton" aria-hidden="true" />}
            <p role={error ? "alert" : "status"}>{loading ? "Loading categories…" : error || "Our categories are coming soon."}</p>
            {error && (
              <button className="brand-button" type="button" onClick={() => {
                setError("");
                setLoading(true);
                setAttempt((previous) => previous + 1);
              }}>Try categories again</button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
