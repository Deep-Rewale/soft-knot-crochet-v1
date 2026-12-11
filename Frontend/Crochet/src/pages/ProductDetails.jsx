import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Check, LoaderCircle, Truck } from "lucide-react";
import { FiMinus, FiPlus, FiShoppingBag } from "react-icons/fi";
import { Link, useLocation, useParams } from "react-router-dom";
import toast from "../components/common/storefrontToast";
import ProductDetailGallery from "../components/Products/ProductDetailGallery";
import ProductRecommendations from "../components/Products/ProductRecommendations";
import { productPrice } from "../components/Products/productDisplay";
import { flyShowcasePhoto } from "../components/Products/shopShowcaseMotion";
import { useAuth } from "../context/useAuth";
import api from "../services/api";
import "./productDetails.css";

function DetailSkeleton({ gallery }) {
  return (
    <div className="detail-layout detail-skeleton" aria-busy="true">
      <p className="sr-only" role="status">Loading product details.</p>
      <div className="detail-intro" aria-hidden="true">
        <span className="detail-skeleton__label" />
        <span className="detail-skeleton__title" />
        <span className="detail-skeleton__price" />
      </div>
      <div className="detail-gallery" aria-hidden="true">
        <div className="detail-stage">
          <div className="detail-stage__media" ref={gallery} />
        </div>
      </div>
      <div className="detail-info" aria-hidden="true"><span /><span /><span /></div>
      <div className="detail-purchase" aria-hidden="true"><span /></div>
    </div>
  );
}

function ProductPurchase({ product, drawerBag, gallery }) {
  const { user, loading: checkingSession } = useAuth();
  const [quantity, setQuantity] = useState(1);
  const [status, setStatus] = useState("idle");
  const pending = useRef(false);
  const mounted = useRef(false);
  const flight = useRef(null);
  const feedback = useRef(0);
  const adding = status === "adding";
  const confirmed = status === "added";
  const signIn = !checkingSession && (!user || status === "expired");

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      flight.current?.();
      window.clearTimeout(feedback.current);
    };
  }, []);

  async function addToBag() {
    if (pending.current) return;
    pending.current = true;
    setStatus("adding");

    try {
      const { data } = await api.post("/cart", { productId: product._id, quantity });
      if (data?.success === false) throw new Error(data.message);
    } catch (error) {
      pending.current = false;
      if (!mounted.current) return;
      const expired = error.response?.status === 401;
      setStatus(expired ? "expired" : "idle");
      toast.error(expired
        ? "Please sign in to add this piece to your bag."
        : error.response?.data?.message || "Couldn't add this piece to your bag. Please try again.");
      return;
    }

    if (!mounted.current) return;
    function confirm() {
      pending.current = false;
      setStatus("added");
      feedback.current = window.setTimeout(() => setStatus("idle"), 1800);
    }
    const photo = gallery.current?.querySelector("[data-current] .detail-stage__photo");
    const frame = photo?.getBoundingClientRect();
    const stage = gallery.current?.getBoundingClientRect();
    const viewport = photo?.closest(".detail-document")?.getBoundingClientRect();
    const visible = frame && stage && viewport
      && frame.bottom > viewport.top && frame.top < viewport.bottom
      && Math.abs(frame.left - stage.left) < 1;
    flight.current?.();
    flight.current = flyShowcasePhoto(visible ? photo : null, drawerBag.current, confirm);
  }

  const bagLabel = adding ? "Adding to bag…" : confirmed ? "Added to Bag" : "Add to Bag";
  const BagIcon = adding ? LoaderCircle : confirmed ? Check : FiShoppingBag;
  const bagAction = signIn ? (
    <Link to="/login" className="detail-buy" aria-describedby="detail-sign-in">
      <FiShoppingBag aria-hidden="true" /> {bagLabel}
    </Link>
  ) : (
    <button className="detail-buy" type="button" onClick={addToBag}
      disabled={checkingSession || adding || confirmed} data-added={confirmed || undefined}>
      <span className="detail-buy__label" key={bagLabel}>
        <BagIcon className={adding ? "detail-buy__spinner" : undefined} aria-hidden="true" />
        {bagLabel}
      </span>
    </button>
  );

  return (
    <div className="detail-purchase">
      <div className="detail-purchase__row">
        <div className="detail-quantity" role="group" aria-label="Quantity">
          <button type="button" className="detail-icon-button" aria-label="Decrease quantity"
            disabled={adding || quantity === 1} onClick={() => setQuantity((current) => Math.max(1, current - 1))}>
            <FiMinus aria-hidden="true" />
          </button>
          <output aria-label="Current quantity">{quantity}</output>
          <button type="button" className="detail-icon-button" aria-label="Increase quantity"
            disabled={adding} onClick={() => setQuantity((current) => current + 1)}>
            <FiPlus aria-hidden="true" />
          </button>
        </div>
        {bagAction}
      </div>
      {signIn && <p className="detail-purchase__note" id="detail-sign-in">Sign in to add this piece to your bag.</p>}
      <p className="sr-only" role="status">{confirmed ? "Added to your bag." : ""}</p>
    </div>
  );
}

function ProductDetailsContent({ slug, selectedImage, drawerBag }) {
  const gallery = useRef(null);
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const product = result?.product;

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function loadProduct() {
      try {
        const { data } = await api.get(`/product/${encodeURIComponent(slug)}`, { signal });
        if (!signal.aborted) setResult(data.product ? { product: data.product } : { notFound: true });
      } catch (error) {
        if (!signal.aborted) setResult({ notFound: error.response?.status === 404 });
      }
    }

    loadProduct();
    return () => controller.abort();
  }, [slug, attempt]);

  function retry() {
    setResult(null);
    setAttempt((current) => current + 1);
  }

  const deliveryDays = product?.estimatedDeliveryDays;
  return (
    <div className="product-detail product-detail--drawer">
      <div className="detail-document">
        <section className="detail-hero" aria-label="Product details">
          <div className="detail-wrap">
            {!result && <DetailSkeleton gallery={gallery} />}
            {result && !product && (
              <div className="detail-error" role="status">
                <p className="detail-kicker">Soft Knot Crochet</p>
                <h1>{result.notFound ? "A little treasure is missing." : "We couldn’t load this piece."}</h1>
                <p>{result.notFound ? "This piece may have been removed from the collection." : "Please try loading the product again."}</p>
                {result.notFound
                  ? <Link className="detail-buy" to="/products">Explore the collection <ArrowUpRight aria-hidden="true" /></Link>
                  : <button className="detail-buy" type="button" onClick={retry}>Try again</button>}
              </div>
            )}
            {product && (
              <div className="detail-layout">
                <header className="detail-intro">
                  {product.category?.name && <p className="detail-kicker">{product.category.name}</p>}
                  <h1>{product.name}</h1>
                  <p className="detail-price">{productPrice.format(product.price)}</p>
                </header>
                <ProductDetailGallery product={product} gallery={gallery} openingImage={selectedImage} />
                {(product.description || Number.isFinite(deliveryDays)) && (
                  <div className="detail-info">
                    {product.description && <p className="detail-description">{product.description}</p>}
                    {Number.isFinite(deliveryDays) && (
                      <p className="detail-delivery">
                        <Truck aria-hidden="true" />
                        Estimated delivery in {deliveryDays} {deliveryDays === 1 ? "day" : "days"}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
        {product && <ProductRecommendations product={product} />}
      </div>
      {product && <ProductPurchase product={product} drawerBag={drawerBag} gallery={gallery} />}
    </div>
  );
}

export default function ProductDetails({ drawerBag }) {
  const { slug } = useParams();
  const { state, key } = useLocation();
  const opening = state?.productOpening ?? state?.catalogOpening ?? state?.featuredOpening;
  const selectedImage = opening?.slug === slug ? opening.image : undefined;
  return <ProductDetailsContent key={key} slug={slug} drawerBag={drawerBag} selectedImage={selectedImage} />;
}
