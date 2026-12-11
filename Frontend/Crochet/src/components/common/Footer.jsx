import { Link } from "react-router-dom";
import { FaFacebook, FaInstagram, FaWhatsapp } from "react-icons/fa";
import { MdEmail } from "react-icons/md";
import logo from "../../assets/svg/logo/logo.webp";
import "./footer.css";

const shopLinks = [
  { label: "Home", to: "/" },
  { label: "Products", to: "/products" },
  { label: "Categories", to: "/categories" },
  { label: "FAQ", to: "/" },
];

const socials = [
  { label: "Instagram", href: "https://www.instagram.com/soft.knot.crochet?utm_source=ig_web_button_share_sheet&vrfl=ZDNlZDc0MzIxNw==", Icon: FaInstagram },
  { label: "Facebook", href: "https://www.facebook.com/", Icon: FaFacebook },
  { label: "WhatsApp", href: "https://wa.me/8766695116", Icon: FaWhatsapp },
];

function showFocusedLink({ target }) {
  if (!target.matches("a:focus-visible")) return;

  // Let the footer return to normal flow before scrolling to a keyboard-focused link.
  requestAnimationFrame(() => {
    if (document.activeElement === target) {
      target.scrollIntoView({ block: "nearest", behavior: "instant" });
    }
  });
}

export default function Footer({ reveal = false }) {
  return (
    <footer
      className={`storefront-footer${reveal ? " storefront-footer--reveal" : ""}`}
      onFocus={reveal ? showFocusedLink : undefined}
    >
      <div className="storefront-footer__stage">
        <div className="storefront-footer__panel">
          <div className="storefront-footer__inner">
            <div className="storefront-footer__directory">
              <div className="storefront-footer__brand">
                <div className="storefront-footer__mark">
                  <img src={logo} alt="" width="64" height="64" loading="lazy" decoding="async" />
                  <p className="storefront-footer__label">Handmade with love.</p>
                </div>
                <ul className="storefront-footer__socials" aria-label="Social media">
                  {socials.map(({ label, href, Icon }) => (
                    <li key={label}>
                      <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label}>
                        <Icon aria-hidden="true" />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>

              <nav aria-label="Footer">
                <h2 className="storefront-footer__label">Explore</h2>
                <ul className="storefront-footer__links">
                  {shopLinks.map(({ label, to }) => (
                    <li key={label}><Link to={to}>{label}</Link></li>
                  ))}
                </ul>
              </nav>

              <div className="storefront-footer__contact">
                <h2 className="storefront-footer__label">Help &amp; Support</h2>
                <a href="mailto:softknotcrochet05@gmail.com">
                  <MdEmail aria-hidden="true" />
                  <span>softknotcrochet05@gmail.com</span>
                </a>
              </div>
            </div>

            <p className="storefront-footer__wordmark"><span>Soft Knot</span>{" "}<span>Crochet</span></p>

            <div className="storefront-footer__legal">
              <p>© {new Date().getFullYear()} Soft Knot Crochet</p>
              <p>Privacy Policy</p>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
