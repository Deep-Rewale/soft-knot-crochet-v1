import { useCallback, useEffect, useRef, useState } from "react";
import api from "../../services/api";

const emptyBag = { items: [], totalPrice: 0 };
const timeout = 10000;

export async function readBag(signal) {
  try {
    const { data } = await api.get("/cart", { signal, timeout });
    const bag = data?.cart;
    if (!Array.isArray(bag?.items) || !Number.isFinite(bag.totalPrice)) {
      throw new Error("Invalid shopping bag response");
    }
    return bag;
  } catch (error) {
    const response = error.response;
    if (response?.status === 404 && response.data?.success === false
      && response.data.message === "Your cart is looking a little empty. Add something you love!") return emptyBag;
    throw error;
  }
}

export default function useShoppingBag(active, checkingSession) {
  const lifetime = useRef(null);
  const operation = useRef(null);
  const [bag, setBag] = useState(null);
  const [status, setStatus] = useState("loading");
  const [pending, setPending] = useState(null);
  const [issue, setIssue] = useState("");
  const [announcement, setAnnouncement] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    lifetime.current = controller;
    return () => {
      controller.abort();
      operation.current = null;
    };
  }, []);

  const run = useCallback(async (task) => {
    const signal = lifetime.current?.signal;
    if (!signal || signal.aborted || operation.current) return false;
    const token = {};
    operation.current = token;
    setPending(task ?? { type: "read" });
    setAnnouncement("");
    let saved = false;

    try {
      if (task) {
        const options = { signal, timeout };
        const itemPath = `/cart/item/${encodeURIComponent(task.productId ?? "")}`;
        if (task.type === "quantity") await api.post(itemPath, { quantity: task.quantity }, options);
        else await api.delete(task.type === "clear" ? "/cart/remove" : itemPath, options);
        saved = true;
      }

      // Write responses have unpopulated product references. Always reconcile with the cart read.
      const nextBag = await readBag(signal);
      if (signal.aborted) return false;
      task?.beforeUpdate?.(nextBag);
      setBag(nextBag);
      setStatus("ready");
      setIssue("");
      if (task) setAnnouncement(task.message);
      return true;
    } catch (error) {
      if (signal.aborted) return false;
      if (error.response?.status === 401) {
        setBag(null);
        setIssue("");
        setStatus("guest");
      } else {
        const message = saved
          ? "Your change was saved, but we couldn’t refresh your bag."
          : task
            ? error.response?.data?.message || "We couldn’t confirm that change."
            : "We couldn’t load your bag.";
        setIssue(message);
        setStatus("error");
      }
      return false;
    } finally {
      if (operation.current === token) {
        operation.current = null;
        if (!signal.aborted) setPending(null);
      }
    }
  }, []);

  useEffect(() => {
    // A product drawer can keep the cart mounted while the shopper adds another item.
    if (active && !checkingSession) run();
  }, [active, checkingSession, run]);

  return { bag, status, pending, issue, announcement, run };
}
