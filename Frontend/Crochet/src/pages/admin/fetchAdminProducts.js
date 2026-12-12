import api from "../../services/api";

const batchSize = 32;

export default async function fetchAdminProducts(signal) {
  const products = new Map();

  // This endpoint pages all products, but its totals and hasNextPage count only active products.
  // Walk to the end of the returned records so search and status filters cover the whole catalog.
  for (let page = 1; ; page += 1) {
    const { data } = await api.get("/auth/admin/products", {
      params: { page, limit: batchSize },
      signal,
      timeout: 10000,
    });
    const batch = data?.allProducts;
    if (!Array.isArray(batch) || data.currentPage !== page || batch.length > batchSize) {
      throw new Error("Invalid admin product page");
    }
    for (const product of batch) {
      if (!product?._id || products.has(product._id)) {
        throw new Error("Invalid or overlapping admin product page");
      }
      products.set(product._id, product);
    }
    if (batch.length < batchSize) return [...products.values()];
  }
}
