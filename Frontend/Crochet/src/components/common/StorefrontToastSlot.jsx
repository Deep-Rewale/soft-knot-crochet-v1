import { useCallback, useContext } from "react";
import { StorefrontToastTarget } from "./storefrontToast";

export function StorefrontToastSlot({ placement }) {
  const setTarget = useContext(StorefrontToastTarget);
  const ref = useCallback((node) => {
    if (!node || !setTarget) return;
    setTarget(node);
    return () => setTarget((target) => target === node ? null : target);
  }, [setTarget]);

  return <div ref={ref} className="stitch-toast-slot" data-placement={placement} />;
}
