import { createContext } from "react";
import toast from "react-hot-toast";

export const storefrontToasterId = "storefront";
export const warningToastClass = "stitch-tone-warning";
export const StorefrontToastTarget = createContext(null);

const forStorefront = (notify) => (message, options) =>
  notify(message, {
    // An update by ID should use the new variant's defaults.
    className: undefined,
    duration: undefined,
    ...options,
    toasterId: storefrontToasterId,
  });

const storefrontToast = Object.assign(forStorefront(toast), {
  success: forStorefront(toast.success),
  error: forStorefront(toast.error),
  info: forStorefront(toast),
  warning(message, options) {
    return storefrontToast(message, {
      ...options,
      className: [options?.className, warningToastClass].filter(Boolean).join(" "),
    });
  },
  loading: forStorefront(toast.loading),
  dismiss: (id) => toast.dismiss(id, storefrontToasterId),
});

export default storefrontToast;
