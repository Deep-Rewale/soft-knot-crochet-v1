import { Link, useLocation, useNavigate } from "react-router-dom";
import { productDrawerState, productPath } from "./productDisplay";

export default function ProductOpeningLink({ product, photoSelector = "img", children, replace, ...props }) {
  const navigate = useNavigate();
  const location = useLocation();
  const to = productPath(product);

  function openProduct(event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey
      || event.shiftKey || event.altKey || (props.target && props.target !== "_self")) return;

    event.preventDefault();
    const photo = event.currentTarget.querySelector(photoSelector);
    event.currentTarget.focus({ preventScroll: true });
    navigate(to, { replace, state: productDrawerState(product, photo, location) });
  }

  return <Link {...props} replace={replace} to={to} onClick={openProduct}>{children}</Link>;
}
