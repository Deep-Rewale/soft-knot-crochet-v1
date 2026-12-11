import api from "./api";

// Share public metadata across consecutive storefront routes.
const freshness = 15_000;
let cached;
let pending;

export function getPublicCategories({ refresh = false } = {}) {
  if (pending) return pending;
  if (!refresh && cached && Date.now() < cached.expires) return Promise.resolve(cached.categories);

  const request = api.get("/category", { timeout: 10000 }).then(({ data }) => {
    if (!Array.isArray(data.category)) throw new Error("Invalid category response");
    if (pending === request) cached = { categories: data.category, expires: Date.now() + freshness };
    return data.category;
  }).finally(() => {
    if (pending === request) pending = undefined;
  });
  pending = request;
  return request;
}

export function clearPublicCategories() {
  cached = undefined;
  pending = undefined;
}
