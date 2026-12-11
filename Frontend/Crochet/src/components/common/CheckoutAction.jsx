import { ArrowRight } from "lucide-react";

export default function CheckoutAction({ children, className = "", disabled, onClick }) {
  return (
    <button type="button" className={`brand-button shopping-action ${className}`} disabled={disabled} onClick={onClick}>
      <span className="shopping-action__label">{children}</span>
      <span className="shopping-action__icon" aria-hidden="true"><ArrowRight size={20} /></span>
    </button>
  );
}
