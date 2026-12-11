import { useEffect, useRef, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { FiShoppingBag, FiX } from "react-icons/fi";
import { Link, useNavigate, useParams } from "react-router-dom";
import ProductDetails from "./ProductDetails";
import { StorefrontToastSlot } from "../components/common/StorefrontToastSlot";
import "./productDetailDrawer.css";

export default function ProductDetailDrawer({ hasBackground }) {
  const navigate = useNavigate();
  const { slug } = useParams();
  const [open, setOpen] = useState(true);
  const close = useRef(null);
  const panel = useRef(null);
  const scrim = useRef(null);
  const bag = useRef(null);
  const lastSlug = useRef(slug);

  useEffect(() => {
    if (lastSlug.current !== slug) {
      lastSlug.current = slug;
      close.current?.focus();
    }
  }, [slug]);

  function changeOpen(nextOpen) {
    if (!nextOpen && panel.current && scrim.current) {
      panel.current.style.setProperty("--drawer-close-from", getComputedStyle(panel.current).transform);
      scrim.current.style.setProperty("--drawer-scrim-from", getComputedStyle(scrim.current).opacity);
    }
    setOpen(nextOpen);
  }

  function afterTransition(nextOpen) {
    if (nextOpen) return;
    if (hasBackground) navigate(-1);
    else navigate("/products", { replace: true });
  }

  return (
    <Dialog.Root open={open} onOpenChange={changeOpen} onOpenChangeComplete={afterTransition}>
      <Dialog.Portal>
        <Dialog.Backdrop className="product-drawer-scrim" ref={scrim} />
        <Dialog.Popup className="product-drawer" initialFocus={close} ref={panel}>
          <header className="product-drawer__header">
            <Dialog.Title className="product-drawer__eyebrow">Soft Knot Crochet <span>·</span> Product details</Dialog.Title>
            <div className="product-drawer__actions">
              <Link className="product-drawer__icon product-drawer__bag" ref={bag} to="/cart" aria-label="View your bag">
                <FiShoppingBag aria-hidden="true" />
              </Link>
              <Dialog.Close className="product-drawer__icon product-drawer__close" ref={close} aria-label="Close product details">
                <FiX aria-hidden="true" />
              </Dialog.Close>
            </div>
          </header>
          {open && <StorefrontToastSlot placement="drawer" />}
          <ProductDetails drawerBag={bag} />
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
