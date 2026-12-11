import { matchPath } from "react-router-dom";

export const productPath = ({ slug }) => `/product/${encodeURIComponent(slug)}`;

export function productDrawerState(product, photo, location) {
  const productBackground = matchPath("/product/:slug", location.pathname)
    ? location.state?.productBackground ?? location.state?.catalogBackground
    : location;
  return {
    productBackground,
    productOpening: { slug: product.slug, image: photo?.getAttribute("src") },
  };
}

export const productPrice = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
