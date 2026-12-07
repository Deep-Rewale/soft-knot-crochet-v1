import React, {useEffect, useState} from 'react'
import { Link } from 'react-router-dom'
import api from "../services/api"
import { FiShoppingBag } from "react-icons/fi";
import { FaExternalLinkAlt } from "react-icons/fa"


const CategoriesPage = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

   useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await api.get("/category");
        setCategories(response.data.category || []);
      } catch (err) {
        console.error("Failed to fetch categories:", err);
        setError("We couldn't load our categories. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchCategories();
  }, []);

  return (
    <section className="min-h-screen bg-cream py-14 sm:py-20">
      <div className="site-container">
        {/* Header */}
        <div className="mb-10 max-w-2xl sm:mb-14">
          <p className="eyebrow">Made with love, just for you</p>

          <h1 className="mt-3 font-display text-4xl leading-tight text-charcoal sm:text-5xl md:text-6xl">
            Explore our{" "}
            <span className="italic text-sage">collections.</span>
          </h1>

          <p className="mt-5 max-w-xl text-sm leading-7 text-charcoal/65 sm:text-base">
            From little keepsakes to thoughtful gifts, discover handmade
            crochet pieces crafted with care in every stitch.
          </p>
        </div>

        {/* Loading skeleton */}
        {loading && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="aspect-[4/5] animate-pulse rounded-2xl bg-sage-light"
              />
            ))}
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <p className="py-10 text-center text-sm text-charcoal/70">
            {error}
          </p>
        )}

        {/* Empty state */}
        {!loading && !error && categories.length === 0 && (
          <p className="py-10 text-center text-charcoal/60">
            Our collections are coming soon.
          </p>
        )}

        {/* Category cards */}
        {!loading && !error && categories.length > 0 && (
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4 lg:gap-x-6 lg:gap-y-10">
            {categories.map((category, index) => (
              <Link
                key={category._id}
                to={`/categories/${category.slug}`}
                className="group block min-w-0"
              >
                <div className="relative aspect-[4/5] overflow-hidden rounded-md bg-sage-light">
                  {category.image ? (
                    <img
                      src={category.image}
                      alt={category.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-sm text-charcoal/50">
                      Image coming soon
                    </div>
                  )}

                  {/* Gradient overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/10 opacity-80 transition-opacity duration-300 group-hover:opacity-100" />

                 

                  {/* Arrow */}
                  <span className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border border-white/70 text-lg text-white transition-all duration-300 group-hover:bg-white group-hover:text-charcoal">
                    <FiShoppingBag />
                  </span>

                  {/* Category information */}
                  <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
                    <h2 className="font-display text-xl leading-snug text-white sm:text-2xl">
                      {category.name}
                    </h2>

                    {category.description && (
                      <p className="mt-2 line-clamp-2 text-xs leading-5 text-white/85 sm:text-sm">
                        {category.description}
                      </p>
                    )}
                  </div>
                </div>

                <p className="mt-3 text-xs text-charcoal/50 transition-colors group-hover:text-sage sm:text-sm">
                  <div className='flex items-center gap-2'>Discover collection <FaExternalLinkAlt /></div>
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

export default CategoriesPage