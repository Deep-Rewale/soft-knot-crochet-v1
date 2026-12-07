import { useEffect, useState } from "react";
import api from "../../services/api";

const idle = { status: "idle", products: [] };
const pending = { status: "loading", products: [] };

export function useProductSearch(value) {
  const query = value.trim();
  const [response, setResponse] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!query) return;
    const request = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const { data } = await api.get("/product/search", {
          params: { q: query }, signal: request.signal, timeout: 10000,
        });
        if (!Array.isArray(data.searchProducts)) throw new Error("Invalid search response");
        if (!request.signal.aborted) {
          setResponse({ query, attempt, status: "ready", products: data.searchProducts });
        }
      } catch (error) {
        if (request.signal.aborted) return;
        const message = error.response?.data?.message;
        const noMatches = error.response?.status === 404
          && typeof message === "string" && message.startsWith("No products found matching your search");
        setResponse({ query, attempt, status: noMatches ? "ready" : "error", products: [] });
      }
    }, 300);
    return () => {
      window.clearTimeout(timer);
      request.abort();
    };
  }, [query, attempt]);

  return {
    query,
    result: !query ? idle : response?.query === query && response.attempt === attempt ? response : pending,
    retry: () => setAttempt((current) => current + 1),
  };
}
