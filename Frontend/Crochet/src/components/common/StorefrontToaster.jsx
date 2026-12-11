import { AnimatePresence, motion, useIsPresent } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { resolveValue, useToaster } from "react-hot-toast";
import { useMatch } from "react-router-dom";
import storefrontToast, { storefrontToasterId, StorefrontToastTarget, warningToastClass } from "./storefrontToast";
import "./storefrontToast.css";

const compactQuery = "(max-width: 40rem), (max-height: 32rem)";
const reducedQuery = "(prefers-reduced-motion: reduce)";
const toastOptions = {
  duration: 3500,
  removeDelay: 240,
  success: { duration: 3000 },
  error: { duration: 4000 },
  loading: { duration: Infinity },
};

const labels = {
  success: "Success",
  error: "Error",
  warning: "Warning",
  info: "Information",
  loading: "Loading",
};

function mediaPreference(query) {
  return {
    subscribe(change) {
      const media = window.matchMedia(query);
      media.addEventListener("change", change);
      return () => media.removeEventListener("change", change);
    },
    current: () => window.matchMedia(query).matches,
  };
}

const compactPreference = mediaPreference(compactQuery);
const reducedPreference = mediaPreference(reducedQuery);

function toneOf(toast) {
  if (toast.type in labels) return toast.type;
  return toast.className?.split(/\s+/).includes(warningToastClass) ? "warning" : "info";
}

function ToastSticker({ tone }) {
  return (
    <svg className="stitch-toast__sticker" viewBox="0 0 56 56" aria-hidden="true" focusable="false"
      fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {tone === "success" ? (
        <>
          <circle cx="24" cy="29" r="16" fill="var(--brand-gold)" />
          <path d="M10 23c8 0 17 8 20 20M10 34c6-9 14-16 26-16M18 15c10 3 16 9 20 18M17 42c8-6 13-12 18-22" />
          <path className="stitch-toast__draw" d="M23 45c7 4 14 3 17-3l3 3 7-8" pathLength="1" />
          <path className="stitch-toast__spark" d="M44 7v12m-6-6h12m1 11v6m-3-3h6" stroke="var(--brand-green)" />
        </>
      ) : tone === "error" ? (
        <>
          <path className="stitch-toast__knot" d="M8 38c6 4 12-1 13-8 1-8 9-13 14-9 7 6-3 18-11 15-10-3-10-17-2-19 14-4 16 24 27 20"
            stroke="#874d51" strokeWidth="3.2" />
          <path d="m37 8 7 7m0-7-7 7M13 11l-3 4" />
        </>
      ) : tone === "warning" ? (
        <>
          <path d="M27 8c5 0 6 5 4 9l-9 19c-2 5 2 9 7 9 4 0 6-3 5-7l-4-13c-1-4 2-7 6-7 3 0 6 3 5 7l-4 18"
            strokeWidth="3.5" stroke="var(--brand-green)" />
          <path d="M12 24v9m0 5v.5m35-25 4-4m-3 9 5-1" />
        </>
      ) : tone === "loading" ? (
        <>
          <path d="M14 13h28v6h-5v18h5v6H14v-6h5V19h-5z" fill="var(--brand-gold)" />
          <path d="M19 24h18m-18 4h18m-18 4h18" />
          <path className="stitch-toast__wind" d="M37 34c13-3 17 5 9 11-5 4-11 3-14 2" pathLength="1" />
        </>
      ) : (
        <>
          <path d="M12 15h29a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4H29l-10 8v-8h-7a4 4 0 0 1-4-4V19a4 4 0 0 1 4-4Z"
            fill="var(--brand-cream)" />
          <path className="stitch-toast__draw" d="M16 28c6-8 9 8 14 0 2-4 5-4 8-2" pathLength="1" />
          <path d="M46 8v7m-3.5-3.5h7" stroke="var(--brand-green)" />
        </>
      )}
    </svg>
  );
}

function StitchTimer({ toast, pauseTime, reduced }) {
  const thread = useRef(null);

  useLayoutEffect(() => {
    if (reduced || !thread.current) return;
    const animation = thread.current.animate(
      [{ clipPath: "inset(0 0 0 0)" }, { clipPath: "inset(0 100% 0 0)" }],
      { duration: toast.duration, fill: "both" },
    );
    const elapsed = (pauseTime ?? Date.now()) - toast.createdAt - toast.pauseDuration;
    animation.currentTime = Math.max(0, Math.min(toast.duration, elapsed));
    if (pauseTime != null) animation.pause();
    return () => animation.cancel();
  }, [pauseTime, reduced, toast.createdAt, toast.duration, toast.pauseDuration]);

  return <span className="stitch-toast__timer" aria-hidden="true"><span ref={thread} /></span>;
}

function StitchToast({ toast, tone, message, pauseTime, reduced, onDismiss }) {
  const present = useIsPresent();
  const finite = Number.isFinite(toast.duration) && toast.duration > 0;

  return (
    <motion.div className="stitch-toast-item" layout={reduced ? false : "position"}
      exit={reduced ? { transition: { duration: 0 } } : { opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.18 }}
      inert={!present} aria-hidden={!present || undefined}>
      <div className="stitch-toast" data-tone={tone} data-toast-id={toast.id}>
        <ToastSticker key={`${tone}-${toast.createdAt}`} tone={tone} />
        <div className="stitch-toast__copy">
          <p className="stitch-toast__label">{labels[tone]}</p>
          <div className="stitch-toast__message">{message}</div>
        </div>
        <button className="stitch-toast__close" type="button" aria-label={`Dismiss ${labels[tone].toLowerCase()} notification`}
          onClick={(event) => onDismiss(toast.id, event.currentTarget)}>
          <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true" focusable="false"
            fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <path d="m6 6 8 8m0-8-8 8" />
          </svg>
        </button>
        {finite && <StitchTimer toast={toast} pauseTime={pauseTime} reduced={reduced} />}
      </div>
    </motion.div>
  );
}

function ToastAnnouncements({ entries }) {
  return (
    <>
      {["polite", "assertive"].map((politeness) => (
        <div key={politeness} className="sr-only" aria-live={politeness} aria-relevant="additions text">
          {entries.filter(({ toast }) => toast.ariaProps?.["aria-live"] === politeness)
            .map(({ toast, tone, message }) => (
              <div key={toast.id} aria-atomic="true">{labels[tone]}: {message}</div>
            ))}
        </div>
      ))}
    </>
  );
}

export default function StorefrontToaster({ children }) {
  const { toasts, handlers: { startPause, endPause } } = useToaster(toastOptions, storefrontToasterId);
  const admin = useMatch("/admin/*");
  const cart = useMatch("/cart");
  const checkout = useMatch("/checkout");
  const compact = useSyncExternalStore(compactPreference.subscribe, compactPreference.current);
  const reduced = useSyncExternalStore(reducedPreference.subscribe, reducedPreference.current);
  const [target, setTarget] = useState(null);
  const [hovered, setHovered] = useState(false);
  const [focusedId, setFocusedId] = useState(null);
  const previousFocus = useRef(null);
  const [pauseTime, setPauseTime] = useState(null);

  const visible = admin ? [] : toasts.filter((toast) => toast.visible);
  const focusedToast = visible.find((toast) => toast.id === focusedId);
  const shouldPause = visible.length > 0 && (hovered || Boolean(focusedToast));

  useEffect(() => {
    if (shouldPause && pauseTime == null) {
      setPauseTime(Date.now());
      startPause();
    } else if (!shouldPause && pauseTime != null) {
      setPauseTime(null);
      endPause();
    }
  }, [endPause, pauseTime, shouldPause, startPause]);

  useEffect(() => {
    setHovered(false);
    setFocusedId(null);
  }, [target, admin?.pathname]);

  const limit = compact || target ? 1 : 2;
  // Keep a focused dismiss button in place when a newer message comes in.
  const shown = focusedToast
    ? [focusedToast, ...visible.filter((toast) => toast !== focusedToast)].slice(0, limit)
    : visible.slice(0, limit);
  const entries = visible.map((toast) => ({ toast, tone: toneOf(toast), message: resolveValue(toast.message, toast) }));

  function dismiss(id, button) {
    if (button === document.activeElement && previousFocus.current?.isConnected) {
      previousFocus.current.focus({ preventScroll: true });
    }
    if (shown.length === 1) setHovered(false);
    storefrontToast.dismiss(id);
  }

  const viewport = (
    <>
      <ToastAnnouncements entries={entries} />
      <div className="stitch-toast-viewport" data-placement={target ? "dialog" : cart || checkout ? "shopping" : "page"}
        onPointerEnter={(event) => { if (event.pointerType !== "touch") setHovered(true); }}
        onPointerLeave={() => setHovered(false)}
        onFocusCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) previousFocus.current = event.relatedTarget;
          setFocusedId(event.target.closest("[data-toast-id]")?.dataset.toastId ?? null);
        }}
        onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setFocusedId(null);
        }}>
        <AnimatePresence initial={false}>
          {shown.map((toast) => {
            const entry = entries.find((item) => item.toast === toast);
            return <StitchToast key={toast.id} {...entry} pauseTime={pauseTime} reduced={reduced} onDismiss={dismiss} />;
          })}
        </AnimatePresence>
      </div>
    </>
  );

  return (
    <StorefrontToastTarget.Provider value={setTarget}>
      {children}
      {target ? createPortal(viewport, target) : viewport}
    </StorefrontToastTarget.Provider>
  );
}
