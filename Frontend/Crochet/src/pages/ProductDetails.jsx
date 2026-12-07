import React from 'react'
import { useEffect } from 'react'
import { useLayoutEffect, useRef, useState } from 'react'
import { useLocation, useNavigationType, useParams } from 'react-router-dom'
import api from '../services/api'
import toast from 'react-hot-toast'
import { Link } from 'react-router-dom'
import { TbTruckDelivery } from "react-icons/tb";
import { CiSquarePlus } from "react-icons/ci";
import { CiSquareMinus } from "react-icons/ci";
import { FaCartPlus } from "react-icons/fa6";
import { MdOutlineShoppingBag } from "react-icons/md";
import "./featuredProductOpening.css";

function ProductOpening({ opening, gallery, fromCatalog }) {
  const layer = useRef(null);
  const [done, setDone] = useState(false);

  useLayoutEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Measure the destination after the route resets the page's scroll position.
    const frame = requestAnimationFrame(() => {
      const bounds = gallery.current?.getBoundingClientRect();
      const width = bounds?.width || Math.min(innerWidth * 0.7, 410);
      const height = bounds?.height || width * 1.25;
      const source = opening.source;
      const centerX = (innerWidth - width) / 2;
      const centerY = (innerHeight - height) / 2;
      const variables = {
        "--opening-w": `${width}px`,
        "--opening-h": `${height}px`,
        "--opening-x": `${bounds?.left ?? centerX}px`,
        "--opening-y": `${bounds?.top ?? centerY}px`,
        "--opening-middle-x": `${(innerWidth - width * 0.79) / 2}px`,
        "--opening-middle-y": `${(innerHeight - height * 0.79) / 2}px`,
        "--opening-source-x": `${source?.x ?? centerX}px`,
        "--opening-source-y": `${source?.y ?? centerY}px`,
        "--opening-source-sx": source ? source.width / width : 0.45,
        "--opening-source-sy": source ? source.height / height : 0.45,
        "--opening-radius": gallery.current ? getComputedStyle(gallery.current).borderRadius : "0.5rem",
      };
      const element = layer.current;
      Object.entries(variables).forEach(([name, value]) => element.style.setProperty(name, value));
      element.dataset.playing = "";
    });
    const timeout = window.setTimeout(() => setDone(true), fromCatalog ? 800 : 1150);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timeout);
    };
  }, [gallery, opening, fromCatalog]);

  if (done) return null;
  return (
    <div
      ref={layer}
      className="featured-product-opening"
      data-catalog={fromCatalog || undefined}
      aria-hidden="true"
      onAnimationEnd={(event) => { if (event.target === event.currentTarget) setDone(true); }}
    >
      {opening.image && (
        <div className="featured-product-opening__photo">
          <img src={opening.image} alt="" onError={(event) => { event.currentTarget.parentElement.hidden = true; }} />
        </div>
      )}
    </div>
  );
}

export default function ProductDetails() {
  const { slug } = useParams();
  const { state, key } = useLocation();
  const navigationType = useNavigationType();
  const gallery = useRef(null);
  const fromCatalog = navigationType === "PUSH" && state?.catalogOpening?.slug === slug;
  const opening = fromCatalog ? state.catalogOpening : state?.featuredOpening;

  return (
    <>
      <ProductDetailsContent slug={slug} gallery={gallery} openingImage={fromCatalog ? opening.image : null}
        fromCatalog={fromCatalog} />
      {navigationType === "PUSH" && opening?.slug === slug && (
        <ProductOpening key={key} opening={opening} gallery={gallery} fromCatalog={fromCatalog} />
      )}
    </>
  );
}

const ProductDetailsContent = ({ slug, gallery, openingImage, fromCatalog }) => {
 
 const [product, setProduct] =  useState(null) // using to store the product details
 const [quantity, setQuantity] = useState(1)  // using for the quantitiy for the products
  const [relatedProducts, setRelatedProducts] = useState([]);
 const [selectedImage, setSelectedImage] = useState(0);
 const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [addingToCart, setAddingToCart] = useState(false);
 
 
   // Fetch product details
  useEffect(() => {
    let cancelled = false;

    async function fetchProduct() {
      setLoading(true);
      setError("");
      setProduct(null);
      setRelatedProducts([]);
      setSelectedImage(0);
      setQuantity(1);

      try {
        const response = await api.get(`/product/${slug}`);
        const currentProduct = response.data.product;

        if (!cancelled) {
          setProduct(currentProduct);
          if (openingImage) {
            const index = currentProduct.images?.findIndex((image) => image.url === openingImage) ?? -1;
            if (index > 0) setSelectedImage(index);
          }
        }

        // Fetch recommendations
        try {
          const productsResponse = await api.get("/products");
          const allProducts = productsResponse.data.allProducts || [];

          const recommendations = allProducts
            .filter((item) => {
              const sameCategory =
                String(item.category?._id || item.category) ===
                String(
                  currentProduct.category?._id || currentProduct.category
                );

              return (
                item._id !== currentProduct._id &&
                sameCategory
              );
            })
            .slice(0, 4);

          // If there aren't enough products in this category,
          // fill the remaining slots with other products.
          if (recommendations.length < 4) {
            const otherProducts = allProducts.filter(
              (item) =>
                item._id !== currentProduct._id &&
                !recommendations.some(
                  (recommended) => recommended._id === item._id
                )
            );

            recommendations.push(
              ...otherProducts.slice(0, 4 - recommendations.length)
            );
          }

          if (!cancelled) {
            setRelatedProducts(recommendations);
          }
        } catch (recommendationError) {
          console.error(
            "Could not load recommendations:",
            recommendationError
          );
        }
      } catch (err) {
        console.error("Could not load product:", err);

        if (!cancelled) {
          setError(
            err.response?.data?.message ||
              "We couldn't find this product. Please try again."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchProduct();

    return () => {
      cancelled = true;
    };
  }, [slug, openingImage]);

  // Add product to cart
  const addToCartHandler = async () => {
    if (!product || addingToCart) return;

    try {
      setAddingToCart(true);

      const response = await api.post("/cart", {
        productId: product._id,
        quantity,
      });

      toast.success(response.data.message || "Added to your cart!");
    } catch (error) {
      toast.error(
        error?.response?.data?.message ||
          "Couldn't add this item to your cart."
      );
    } finally {
      setAddingToCart(false);
    }
  };

  const formatPrice = (price) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(price);

  // Loading skeleton
  if (loading) {
    return (
      <main className={`min-h-screen bg-cream ${fromCatalog ? "py-8 sm:py-12 lg:py-16" : "py-12 sm:py-16"}`}>
        <div className="site-container motion-safe:animate-pulse">
          {fromCatalog ? (
            <div className="mb-8 flex h-4 items-center sm:mb-10 sm:h-5">
              <div className="h-3 w-40 rounded bg-beige" />
            </div>
          ) : <div className="mb-8 h-3 w-40 rounded bg-beige" />}

          <div className={`grid lg:grid-cols-2 lg:gap-16 ${fromCatalog ? "items-start gap-9" : "gap-10"}`}>
            <div ref={gallery} className={`aspect-[4/5] bg-beige/70 ${fromCatalog ? "rounded-md" : "rounded-2xl"}`} />

            <div className="flex flex-col gap-5 py-4">
              <div className="h-3 w-28 rounded bg-beige" />
              <div className="h-10 w-4/5 rounded bg-beige" />
              <div className="h-7 w-1/4 rounded bg-beige" />
              <div className="mt-4 h-4 w-full rounded bg-beige" />
              <div className="h-4 w-5/6 rounded bg-beige" />
              <div className="h-12 w-40 rounded-xl bg-beige" />
              <div className="mt-6 h-14 w-full rounded-xl bg-beige" />
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (error || !product) {
    return (
      <main className="flex min-h-[60vh] flex-col items-center justify-center bg-cream px-5 text-center">
        <p className="font-display text-3xl text-charcoal">
          A little treasure is missing.
        </p>

        <p className="mt-3 text-sm text-charcoal/60">
          {error || "This product could not be found."}
        </p>

        <Link
          to="/products"
          className="mt-6 rounded-full bg-sage px-6 py-3 text-sm font-semibold text-white transition hover:bg-charcoal"
        >
          Explore all products
        </Link>
      </main>
    );
  }

  const images = product.images || [];
  const activeImage = images[selectedImage];
  const categoryName =
    typeof product.category === "object"
      ? product.category?.name
      : "";

  return (
  <main className="min-h-screen bg-cream py-8 sm:py-12 lg:py-16">
      <div className="site-container">
        {/* Breadcrumbs */}
        <nav
          aria-label="Breadcrumb"
          className="mb-8 flex flex-wrap items-center gap-2 text-xs text-charcoal/50 sm:mb-10 sm:text-sm"
        >
          <Link to="/" className="transition hover:text-sage">
            Home
          </Link>

          <span>/</span>

          <Link to="/products" className="transition hover:text-sage">
            Shop
          </Link>

          {categoryName && (
            <>
              <span>/</span>
              <span>{categoryName}</span>
            </>
          )}

          <span>/</span>
          <span className="max-w-40 truncate text-charcoal">
            {product.name}
          </span>
        </nav>

        {/* Main product area */}
        <section className="grid items-start gap-9 lg:grid-cols-2 lg:gap-16">
          {/* Product gallery */}
          <div className="min-w-0">
            <div ref={gallery} className="relative aspect-[4/5] overflow-hidden rounded-md bg-sage-light sm:rounded-md">
              {activeImage?.url ? (
                <img
                  key={activeImage.url}
                  src={activeImage.url}
                  alt={activeImage.name || product.name}
                  className="h-full w-full object-cover motion-safe:animate-[imageReveal_0.35s_ease_both]"
                />
              ) : (
                <div className="flex h-full items-center justify-center font-display text-2xl text-sage">
                  Made with love
                </div>
              )}

              <span className="absolute left-4 top-4 rounded-full bg-cream/95 px-3 py-2 text-[10px] font-bold uppercase tracking-[0.14em] text-sage sm:left-5 sm:top-5">
                Handmade with love
              </span>

              {images.length > 1 && (
                <span className="absolute bottom-4 right-4 rounded-full bg-charcoal/70 px-3 py-1.5 text-xs text-white">
                  {selectedImage + 1} / {images.length}
                </span>
              )}
            </div>

            {/* Clickable image thumbnails */}
            {images.length > 1 && (
              <div
                className="mt-4 grid grid-cols-4 gap-3 sm:gap-4"
                aria-label="Product images"
              >
                {images.slice(0, 4).map((image, index) => (
                  <button
                    key={image._id || image.url || index}
                    type="button"
                    onClick={() => setSelectedImage(index)}
                    aria-label={`View product image ${index + 1}`}
                    aria-pressed={selectedImage === index}
                    className={`relative aspect-square overflow-hidden rounded-md bg-sage-light transition-all duration-200 ${
                      selectedImage === index
                        ? "ring-2 ring-sage ring-offset-2 ring-offset-cream"
                        : "opacity-70 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={image.url}
                      alt={image.name || `${product.name} view ${index + 1}`}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product information */}
          <div className="flex min-w-0 flex-col pt-1 lg:sticky lg:top-24 lg:py-3">
            <p className="eyebrow mb-4">
              {categoryName || "THOUGHTFULLY HANDMADE"}
            </p>

            <h1 className="font-display text-3xl leading-tight text-charcoal sm:text-4xl lg:text-5xl">
              {product.name}
            </h1>

            <p className="mt-5 text-2xl font-semibold text-charcoal">
              {formatPrice(product.price)}
            </p>

            <div className="my-6 h-px bg-border" />

            <p className="text-sm leading-7 text-charcoal/65 sm:text-base">
              {product.description}
            </p>

            {/* Delivery estimate */}
            {product.estimatedDeliveryDays && (
              <div className="mt-7 flex items-start gap-3 rounded-md border border-border bg-white/60 p-4">
              <TbTruckDelivery size={19}/>

                <div>
                  <p className="text-sm font-semibold text-charcoal">
                    Made and delivered with care
                  </p>
                  <p className="mt-1 text-xs text-charcoal/60">
                    Estimated delivery in {product.estimatedDeliveryDays} days
                  </p>
                </div>
              </div>
            )}

            {/* Quantity selector */}
            <div className="mt-8">
              <p className="mb-3 text-sm font-semibold text-charcoal">
                Quantity
              </p>

              <div className="inline-flex items-center rounded-md border border-border bg-white">
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((current) => Math.max(1, current - 1))
                  }
                  disabled={quantity <= 1 || addingToCart}
                  aria-label="Decrease quantity"
                  className="flex h-12 w-12 items-center justify-center text-xl text-charcoal transition hover:text-sage disabled:opacity-30"
                >
                 <CiSquareMinus  size={25}/>
                </button>

                <span
                  className="min-w-10 text-center text-sm font-semibold text-charcoal"
                  aria-live="polite"
                >
                  {quantity}
                </span>

                <button
                  type="button"
                  onClick={() =>
                    setQuantity((current) => current + 1)
                  }
                  disabled={addingToCart}
                  aria-label="Increase quantity"
                  className="flex h-12 w-12 items-center justify-center text-xl text-charcoal transition hover:text-sage disabled:opacity-30"
                >
                 <CiSquarePlus size={25} />
                </button>
              </div>
            </div>

            {/* Add to cart */}
            <button
              type="button"
              onClick={addToCartHandler}
              disabled={addingToCart}
              className="mt-6 flex min-h-14 w-full items-center justify-center gap-3 rounded-md bg-sage px-6 py-4 text-md font-semibold text-white transition-all duration-300 hover:bg-charcoal disabled:cursor-not-allowed disabled:opacity-60 "
            >
              {addingToCart ? "Adding to your cart..." : "Add to cart"}
              {!addingToCart && <span aria-hidden="true"><FaCartPlus size={18} /></span>}
            </button>

            <p className="mt-4 text-center text-xs text-charcoal/50">
              A little handmade happiness, just for you.
            </p>

            <div className="mt-8 border-t border-border pt-6">
              <div className="flex items-center gap-3 text-sm text-charcoal/65">
                <span className="text-lg text-sage">♡</span>
                Thoughtfully handmade, one piece at a time
              </div>
            </div>
          </div>
        </section>

        {/* Recommendations */}
        {relatedProducts.length > 0 && (
          <section className="mt-20 border-t border-border pt-14 sm:mt-28 sm:pt-20">
            <div className="mb-8 flex items-end justify-between gap-4 sm:mb-10">
              <div>
                <p className="eyebrow mb-3">A LITTLE MORE TO LOVE</p>

                <h2 className="font-display text-3xl text-charcoal sm:text-4xl lg:text-5xl">
                  You might <span className="italic text-sage">love these.</span>
                </h2>

                <p className="mt-3 text-sm text-charcoal/60">
                  A few more handmade favourites picked for you.
                </p>
              </div>

              <Link
                to="/products"
                className="hidden  shrink-0 border-b border-sage/40 pb-1 text-md font-semibold text-charcoal transition hover:text-sage sm:block"
              >
                <div className='flex items-center gap-3'>Shop all pieces <MdOutlineShoppingBag size={20}/></div>
              </Link>
            </div>

            <div className=" grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-4">
              {relatedProducts.map((item) => (
                <Link
                  key={item._id}
                  to={`/product/${item.slug}`}
                  className="group min-w-0"
                >
                  <div className="aspect-[4/5] relative overflow-hidden rounded-md bg-sage-light">
                    {item.images?.[0]?.url ? (
                      <img
                        src={item.images[0].url}
                        alt={item.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center font-display text-sage">
                        Made with love
                      </div>
                     
                      
                    )}
                      <span className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-cream text-charcoal shadow-sm transition-all duration-300 sm:translate-y-2 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100">
                                                <MdOutlineShoppingBag />
                                              </span>  
                  </div>

                  <div className="flex items-start justify-between gap-2 pt-3.5">
                    <p className="min-w-0 text-sm font-semibold text-charcoal transition-colors group-hover:text-sage">
                      {item.name}
                    </p>

                    <p className="shrink-0 text-sm font-semibold text-charcoal">
                      {formatPrice(item.price)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>

            <Link
              to="/products"
              className="mt-8 inline-flex border-b border-sage/40 pb-1 text-sm font-semibold text-charcoal sm:hidden"
            >
               <div className='flex items-center gap-3'>Shop all pieces <MdOutlineShoppingBag size={20}/></div>
            </Link>
          </section>
        )}
      </div>

      <style>{`
        @keyframes imageReveal {
          from {
            opacity: 0.65;
            transform: scale(1.015);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }
      `}</style>
    </main>
  )
}

