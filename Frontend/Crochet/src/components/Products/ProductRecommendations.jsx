import { useEffect, useState } from "react";
import { FiArrowUpRight, FiShoppingBag } from "react-icons/fi";
import { Link } from "react-router-dom";
import api from "../../services/api";
import ProductOpeningLink from "./ProductOpeningLink";
import { productPrice } from "./productDisplay";

const LIMIT = 4;

export default function ProductRecommendations({ product }) {
  const [products, setProducts] = useState([]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const categoryId = product.category?._id || product.category;
    const matchesCategory = (item) => (item.category?._id || item.category) === categoryId;

    async function loadRecommendations() {
      const items = new Map();
      function collect(results) {
        for (const item of results) {
          if (item.slug && item.slug !== product.slug && !items.has(item.slug)) {
            items.set(item.slug, item);
          }
          if (items.size === LIMIT) break;
        }
      }

      if (product.category?.slug) {
        try {
          const { data } = await api.get("/product/filter", {
            signal,
            params: { category: product.category.slug },
          });
          collect(data.filterProducts ?? []);
        } catch {
          // The public listing can still supply recommendations if the category request fails.
        }
      }

      if (items.size < LIMIT && !signal.aborted) {
        try {
          const { data } = await api.get("/products", { signal });
          const listing = data.allProducts ?? [];
          collect(listing.filter(matchesCategory));
          if (items.size < LIMIT) collect(listing);
        } catch {
          // Keep any category matches that already loaded.
        }
      }

      if (!signal.aborted) setProducts([...items.values()]);
    }

    loadRecommendations();
    return () => controller.abort();
  }, [product]);

  if (!products.length) return null;

  return (
    <section className="detail-related" aria-labelledby="product-related-heading">
      <div className="detail-wrap">
        <div className="detail-related__intro">
          <div>
            <p className="detail-kicker">From the crochet collection</p>
            <h2 id="product-related-heading">A little more to love.</h2>
          </div>
          <Link to="/products" className="detail-collection-link">
            Shop all pieces <FiShoppingBag aria-hidden="true" />
          </Link>
        </div>
        <ul className="detail-related__list" role="list">
          {products.map((item) => (
            <li key={item.slug}>
              <ProductOpeningLink product={item} replace className="detail-related__link">
                <div className="detail-related__photo">
                  {item.images?.[0]?.url ? (
                    <>
                      <img className="detail-related__image" src={item.images[0].url} alt="" loading="lazy" decoding="async" />
                      <img className="detail-photo-backdrop" src={item.images[0].url} alt="" aria-hidden="true"
                        loading="lazy" decoding="async" draggable={false} />
                    </>
                  ) : <span>Photo unavailable</span>}
                </div>
                <div className="detail-related__caption">
                  <div>
                    <h3>{item.name}</h3>
                    <p>{productPrice.format(item.price)}</p>
                  </div>
                  <FiArrowUpRight aria-hidden="true" />
                </div>
              </ProductOpeningLink>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
