import { useEffect, useMemo, useState } from "react";
import api from "../../services/api";

export const PRODUCTS_PER_PAGE = 8;
const empty = [];
const pending = { status: "loading", products: empty };
const timeout = 10000;

async function getPage(page, signal) {
  const { data } = await api.get("/products", {
    params: { page, limit: PRODUCTS_PER_PAGE }, signal, timeout,
  });
  if (!Array.isArray(data.allProducts) || data.currentPage !== page
    || !Number.isInteger(data.totalPages) || !Number.isInteger(data.totalProducts)) {
    throw new Error("Invalid catalog page");
  }
  return {
    status: "ready",
    products: data.allProducts,
    totalPages: data.totalPages,
    totalProducts: data.totalProducts,
  };
}

export function useProductCatalog(search) {
  const { query, result: searchResult, retry: retrySearch } = search;
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const [first, setFirst] = useState(pending);
  const [later, setLater] = useState(null);
  const [filtered, setFiltered] = useState(null);
  const [firstAttempt, setFirstAttempt] = useState(0);
  const [pageAttempt, setPageAttempt] = useState(0);
  const [filterAttempt, setFilterAttempt] = useState(0);
  const [categories, setCategories] = useState({ status: "loading", items: empty });
  const [categoryListAttempt, setCategoryListAttempt] = useState(0);
  const serverPaged = !category && !query;

  useEffect(() => {
    const request = new AbortController();
    api.get("/category", { signal: request.signal, timeout }).then(({ data }) => {
      if (!Array.isArray(data.category)) throw new Error("Invalid category response");
      if (!request.signal.aborted) setCategories({ status: "ready", items: data.category });
    }).catch(() => {
      if (!request.signal.aborted) setCategories({ status: "error", items: empty });
    });
    return () => request.abort();
  }, [categoryListAttempt]);

  // Page one also seeds Kids Store. Later requests never replace that feed.
  useEffect(() => {
    const request = new AbortController();
    getPage(1, request.signal).then((result) => {
      if (!request.signal.aborted) setFirst(result);
    }, (error) => {
      if (!request.signal.aborted) {
        setFirst({ status: "error", products: empty,
          message: error.response?.data?.message || "Couldn't load products. Please try again." });
      }
    });
    return () => request.abort();
  }, [firstAttempt]);

  useEffect(() => {
    if (!serverPaged || page === 1) return;
    const request = new AbortController();
    getPage(page, request.signal).then((result) => {
      if (request.signal.aborted) return;
      setLater({ ...result, page, attempt: pageAttempt });
      const lastPage = Math.max(result.totalPages, 1);
      if (page > lastPage) {
        // The collection can shrink between loading the pager and opening a page.
        setPage(lastPage);
        if (lastPage === 1) {
          setFirst(pending);
          setFirstAttempt((attempt) => attempt + 1);
        }
      }
    }, () => {
      if (!request.signal.aborted) {
        setLater((previous) => ({
          ...previous, status: "error", products: empty, page, attempt: pageAttempt,
          message: "We couldn't load this page.",
        }));
      }
    });
    return () => request.abort();
  }, [page, pageAttempt, serverPaged]);

  useEffect(() => {
    if (!category) return;
    const request = new AbortController();
    api.get("/product/filter", {
      params: { category }, signal: request.signal, timeout,
    }).then(({ data }) => {
      if (!Array.isArray(data.filterProducts)) throw new Error("Invalid category results");
      if (!request.signal.aborted) {
        setFiltered({ status: "ready", products: data.filterProducts, category, attempt: filterAttempt });
      }
    }).catch((error) => {
      if (request.signal.aborted) return;
      const message = error.response?.data?.message;
      const noProducts = error.response?.status === 404
        && typeof message === "string" && message.startsWith("No products are available");
      setFiltered({
        status: noProducts ? "ready" : "error", products: empty, category, attempt: filterAttempt,
        message: "We couldn't load this category.",
      });
    });
    return () => request.abort();
  }, [category, filterAttempt]);

  const categoryResult = filtered?.category === category && filtered.attempt === filterAttempt ? filtered : pending;
  const pageResult = later?.page === page && later.attempt === pageAttempt ? later : pending;
  const current = category ? categoryResult : query ? searchResult : page === 1 ? first : pageResult;
  const matchingProducts = useMemo(() => {
    if (!category || !query) return current.products;
    const name = query.toLowerCase();
    return current.products.filter((product) => product.name?.toLowerCase().includes(name));
  }, [category, query, current.products]);
  const serverTotal = later?.totalProducts ?? first.totalProducts ?? 0;
  const total = serverPaged ? serverTotal : matchingProducts.length;
  const totalPages = serverPaged
    ? later?.totalPages ?? first.totalPages ?? 0
    : Math.ceil(total / PRODUCTS_PER_PAGE);
  const displayPage = Math.min(page, Math.max(totalPages, 1));
  const start = (displayPage - 1) * PRODUCTS_PER_PAGE;
  const products = useMemo(() => serverPaged
    ? matchingProducts
    : matchingProducts.slice(start, start + PRODUCTS_PER_PAGE), [matchingProducts, serverPaged, start]);

  function retryFirst() {
    setFirst((previous) => ({ ...previous, status: "loading" }));
    setFirstAttempt((attempt) => attempt + 1);
  }

  function retry() {
    if (category) setFilterAttempt((attempt) => attempt + 1);
    else if (query) retrySearch();
    else if (page === 1) retryFirst();
    else setPageAttempt((attempt) => attempt + 1);
  }

  function changeCategory(next) {
    if (category === next) return;
    setCategory(next);
    setFilterAttempt((attempt) => attempt + 1);
    setPage(1);
  }

  function goToPage(next) {
    if (serverPaged && next > 1 && page !== next) setPageAttempt((attempt) => attempt + 1);
    setPage(next);
  }

  return {
    first, retryFirst, current, retry, products, total, totalPages, displayPage, start, goToPage,
    category, categories, changeCategory,
    retryCategories() {
      setCategories({ status: "loading", items: empty });
      setCategoryListAttempt((attempt) => attempt + 1);
    },
  };
}
