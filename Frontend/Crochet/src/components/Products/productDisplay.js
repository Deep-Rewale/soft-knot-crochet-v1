export const productPath = ({ slug }) => `/product/${encodeURIComponent(slug)}`;

export function catalogProductOpening(product, photo) {
  const bounds = photo?.naturalWidth ? photo.getBoundingClientRect() : null;
  return {
    catalogOpening: {
      slug: product.slug,
      image: bounds ? photo.getAttribute("src") : null,
      source: bounds && { x: bounds.left, y: bounds.top, width: bounds.width, height: bounds.height },
    },
  };
}

export const productPrice = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
