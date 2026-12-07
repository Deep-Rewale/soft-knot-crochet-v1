import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigationType, useParams } from "react-router-dom";
import api from "../services/api";
import { IoChevronBack } from "react-icons/io5";
import "./categoryOpening.css";

function CategoryOpening({ opening }) {
  const [finished, setFinished] = useState(false);
  const { image, from } = opening;
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  const width = Math.max(1, from?.width ?? Math.min(viewportWidth * 0.54, viewportHeight * 0.38, 304));
  const coverScale = Math.max(viewportWidth, viewportHeight * 0.75) * 1.08 / width;

  useEffect(() => {
    const fallback = window.setTimeout(() => setFinished(true), 1300);
    return () => window.clearTimeout(fallback);
  }, []);

  if (finished) return null;

  const start = {
    "--category-from-x": `${from?.x ?? viewportWidth / 2}px`,
    "--category-from-y": `${from?.y ?? viewportHeight / 2}px`,
    "--category-from-width": `${width}px`,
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

const CategoryProducts = () => {
const { id } = useParams();
  const location = useLocation();
  const navigationType = useNavigationType();
  const opening = location.state?.categoryOpening;
  const fromShowcase = navigationType === "PUSH" && opening?.slug === id;

  const [category, setCategory] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await api.get(
          `/product/filter?category=${encodeURIComponent(id)}`
        );

        setCategory(response.data.category);
        setProducts(response.data.filterProducts || []);
      } catch (err) {
        console.error("Failed to fetch category products:", err);
        setError(
          err.response?.data?.message ||
            "Unable to load products. Please try again."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, [id]);


  return (
      <main className="min-h-screen bg-cream py-12 sm:py-16">
       {fromShowcase && <CategoryOpening key={location.key} opening={opening} />}
       <div className={fromShowcase ? "site-container category-opening__content" : "site-container"} key={fromShowcase ? location.key : undefined}>
        <Link
          to="/categories"
          className="text-sm text-charcoal/60 transition-colors btn-secondary hover:text-sage"
        >
         <div className="flex items-center gap-2"> <IoChevronBack /> All Categories</div>
        </Link>

        {loading ? (
         <div className="grid grid-cols-4 mt-8 gap-x-5 gap-y-8">
  {Array.from({ length: 2 }).map((_, index) => (
    <div key={index} className="animate-pulse">
      <div className="aspect-[3/4] w-full rounded-md bg-[#EAE7E0]" />

      <div className="mt-4 h-4 w-3/4 rounded bg-[#EAE7E0]" />

      <div className="mt-2 h-3 w-1/4 rounded bg-[#EAE7E0]" />
    </div>
  ))}
</div>
        ) : error ? (
          <p className="py-20 text-center text-charcoal/70">
            {error}
          </p>
        ) : (
          <>
            <header className="mb-10 mt-8">
              <p className="eyebrow">Made with love</p>

              <h1 className="mt-3 font-display text-4xl text-charcoal sm:text-5xl">
                {category?.name || "Our Collection"}
              </h1>

              {category?.description && (
                <p className="mt-4 max-w-xl text-sm leading-7 text-charcoal/65 sm:text-base">
                  {category.description}
                </p>
              )}

              <p className="mt-4 text-sm text-charcoal/55">
                {products.length}{" "}
                {products.length === 1 ? "product" : "products"}
              </p>
            </header>

            {products.length === 0 ? (
              <div className="py-16 text-center">
                <h2 className="font-display text-2xl text-charcoal">
                  Something lovely is coming soon.
                </h2>
                <p className="mt-3 text-sm text-charcoal/60">
                  There are no products in this collection just yet.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">
                {products.map((product) => (
                  <Link
                    key={product._id}
                    to={`/product/${product.slug}`}
                    className="group min-w-0"
                  >
                    <div className="aspect-[4/5] overflow-hidden rounded-md bg-sage-light">
                      <img
                        src={product.images?.[0]?.url}
                        alt={product.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>

                    <h2 className="mt-3 text-sm font-medium text-charcoal transition-colors group-hover:text-sage sm:text-base">
                      {product.name}
                    </h2>

                    <p className="mt-1 text-sm text-charcoal/70">
                      ₹{product.price}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </main>
  )
}

export default CategoryProducts
