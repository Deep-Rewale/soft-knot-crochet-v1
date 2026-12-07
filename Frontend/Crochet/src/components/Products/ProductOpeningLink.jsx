import { Link, useNavigate } from "react-router-dom";
import { catalogProductOpening, productPath } from "./productDisplay";

export default function ProductOpeningLink({ product, photoSelector = "img", children, ...props }) {
  const navigate = useNavigate();
  const to = productPath(product);

  function openProduct(event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey
      || event.shiftKey || event.altKey || (props.target && props.target !== "_self")) return;

    event.preventDefault();
    const photo = event.currentTarget.querySelector(photoSelector);
    navigate(to, { state: catalogProductOpening(product, photo) });
  }

  return <Link {...props} to={to} onClick={openProduct}>{children}</Link>;
}
