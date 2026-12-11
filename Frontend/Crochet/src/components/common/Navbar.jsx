import { useCallback, useEffect, useRef, useState } from "react";
import { NavLink, Link, useLocation, useNavigate } from "react-router-dom";
import { FiArrowUpRight, FiSearch, FiShoppingBag, FiUser } from "react-icons/fi";
import { LuArrowRight, LuLogOut, LuMapPin, LuMenu, LuPackage, LuUserRound, LuX } from "react-icons/lu";
import gsap from "gsap";
import Logo from "../../assets/svg/logo/logo.webp";
import { useAuth } from "../../context/useAuth";
import "./navbar.css";

const navLinks = [
  { name: "Home", to: "/" },
  { name: "Products", to: "/products" },
  { name: "Categories", to: "/categories" },
];

const accountLinks = [
  { name: "My profile", description: "View your account details", to: "/profile", Icon: LuUserRound },
  { name: "My orders", description: "Track orders and see past purchases", to: "/orders", Icon: LuPackage },
  { name: "Saved addresses", description: "Manage your delivery addresses", to: "/addresses", Icon: LuMapPin },
];

const searchState = { focusProductSearch: true };

export default function Navbar({ surface }) {
  const hero = Boolean(surface);
  const surfaceClass = surface && surface !== "home" ? ` storefront-nav--${surface}` : "";
  const onCart = surface === "cart";
  const onProfile = surface === "profile";
  const shoppingSurface = onCart || surface === "checkout";
  const menuSurfaceClass = shoppingSurface ? " storefront-mobile-menu--shopping" : onProfile ? " storefront-mobile-menu--profile" : "";
  const signInState = onCart ? { returnToCart: true } : undefined;
  const { user, logout } = useAuth();
  const accountName = user?.username?.trim();
  const { key } = useLocation();
  const navigate = useNavigate();
  const [showProfile, setShowProfile] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const navbarRef = useRef(null);
  const logoRef = useRef(null);
  const linksRef = useRef(null);
  const actionsRef = useRef(null);
  const profileButton = useRef(null);
  const profileMenu = useRef(null);
  const mobileMenu = useRef(null);
  const mobilePanel = useRef(null);
  const closeAnimation = useRef(null);

  const closeMenu = useCallback((animate = false, afterClose) => {
    const dialog = mobileMenu.current;
    if (!dialog?.open) return;
    if (animate && closeAnimation.current) return;
    closeAnimation.current?.cancel();
    closeAnimation.current = null;
    if (!animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      delete dialog.dataset.closing;
      dialog.close();
      setMenuOpen(false);
      afterClose?.();
      return;
    }

    const panel = mobilePanel.current;
    const { opacity, transform } = getComputedStyle(panel);
    dialog.dataset.closing = "";
    const animation = panel.animate(
      [{ opacity, transform }, { opacity: 0, transform: "translateX(2rem)" }],
      { duration: 210, easing: "cubic-bezier(.4, 0, .7, 1)", fill: "forwards" },
    );
    closeAnimation.current = animation;
    animation.finished.then(() => {
      if (closeAnimation.current === animation) closeMenu(false, afterClose);
    }, () => {});
  }, []);

  function openMenu(event) {
    setShowProfile(false);
    event.currentTarget.focus({ preventScroll: true });
    mobileMenu.current.showModal();
    setMenuOpen(true);
  }

  function followMenuLink(event, to, state) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!to) {
      closeMenu();
      return;
    }
    event.preventDefault();
    closeMenu(true, () => navigate(to, { state }));
  }

  useEffect(() => {
    closeMenu();
    setShowProfile(false);
  }, [key, closeMenu]);

  useEffect(() => {
    const mobile = window.matchMedia(hero
      ? "(width < 1024px), (orientation: portrait) and (width <= 1100px)"
      : "(width < 1024px)");
    const handleResize = () => {
      if (!mobile.matches) closeMenu();
    };
    mobile.addEventListener("change", handleResize);
    return () => {
      mobile.removeEventListener("change", handleResize);
      closeAnimation.current?.cancel();
    };
  }, [closeMenu, hero]);

  useEffect(() => {
    if (hero) return;
    const media = gsap.matchMedia(navbarRef);
    media.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.timeline({ defaults: { ease: "power3.out" } })
        .from(navbarRef.current, { y: -20, opacity: 0, duration: 0.7 })
        .from(logoRef.current, { x: -15, opacity: 0, duration: 0.5 }, "-=0.35")
        .from(linksRef.current.children, { y: -8, opacity: 0, stagger: 0.1, duration: 0.4 }, "-=0.3")
        .from(actionsRef.current, { x: 12, opacity: 0, duration: 0.4 }, "-=0.3");
    });
    return () => media.revert();
  }, [hero]);

  useEffect(() => {
    if (surface !== "home") return;
    const navbar = navbarRef.current;
    const heroSection = document.querySelector(".art-hero");
    if (!heroSection) return;
    let observer;
    function observe() {
      observer?.disconnect();
      observer = new IntersectionObserver(([entry]) => {
        navbar.classList.toggle("storefront-nav--scrolled", !entry.isIntersecting && entry.boundingClientRect.top < 0);
      }, { rootMargin: `-${navbar.offsetHeight}px 0px 0px 0px` });
      observer.observe(heroSection);
    }
    observe();
    const resize = new ResizeObserver(observe);
    resize.observe(navbar);
    return () => {
      observer.disconnect();
      resize.disconnect();
      navbar.classList.remove("storefront-nav--scrolled");
    };
  }, [surface]);

  useEffect(() => {
    if (!showProfile || !profileMenu.current) return;
    const menu = profileMenu.current;
    const button = profileButton.current;
    const media = gsap.matchMedia(menu);
    media.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.timeline({ defaults: { ease: "power2.out" } })
        .from(menu, { opacity: 0, y: -7, duration: 0.22 })
        .from(".account-menu__row", { y: 5, duration: 0.18, stagger: 0.026 }, 0.04);
    });
    function onKeyDown(event) {
      if (event.key !== "Escape") return;
      setShowProfile(false);
      button.focus();
    }
    function onPointerDown(event) {
      if (!menu.contains(event.target) && !button.contains(event.target)) setShowProfile(false);
    }
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      media.revert();
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [showProfile]);

  async function handleLogout() {
    closeMenu();
    setShowProfile(false);
    await logout();
  }

  const menuButton = (className) => (
    <button
      className={className}
      type="button"
      aria-label="Open menu"
      aria-haspopup="dialog"
      aria-expanded={menuOpen}
      aria-controls="storefront-mobile-menu"
      onClick={openMenu}
    >
      <LuMenu aria-hidden="true" />
    </button>
  );

  return (
    <>
      <header ref={navbarRef} className={`sticky z-50 top-0 flex justify-between px-4 py-3 sm:px-6 lg:px-10 xl:px-20 items-center bg-cream rounded-b-2xl${hero ? " storefront-nav--hero" : ""}${surfaceClass}`}>
        {hero ? (
          <Link to="/" data-hero-wordmark>Soft Knot Crochet</Link>
        ) : (
          <div ref={logoRef} className="flex items-center gap-2">
            <img className="w-15 rounded-full shadow-2xl" src={Logo} alt="Brand logo" />
            <p className="eyebrow">SOFT KNOT CROCHET</p>
          </div>
        )}

        {!hero && (
          <div className="flex items-center gap-4 lg:hidden">
            <Link to="/cart" data-cart-target aria-label="Shopping bag" className="text-sage">
              <FiShoppingBag size={21} aria-hidden="true" />
            </Link>
            {menuButton("storefront-nav__legacy-menu")}
          </div>
        )}

        <nav ref={linksRef} className="storefront-nav__links hidden lg:flex gap-6 eyebrow" aria-label="Storefront">
          {navLinks.map(({ name, to }) => (
            <NavLink key={to} to={to} end={to === "/"} className={({ isActive }) => `group relative py-2 font-sans font-medium tracking-[0.12em] transition-colors duration-300 ${isActive ? "text-sage" : "text-charcoal hover:text-sage"}`}>
              {({ isActive }) => <>
                <span>{name}</span>
                <span className={`absolute bottom-0 left-0 h-[2px] bg-sage transition-all duration-300 ${isActive ? "w-full" : "w-0 group-hover:w-full"}`} />
              </>}
            </NavLink>
          ))}
        </nav>

        <div ref={actionsRef} className="storefront-nav__actions hidden lg:flex gap-5 items-center">
          {!hero && <Link to="/cart" data-cart-target aria-label="Shopping bag"><FiShoppingBag className="eyebrow" size={21} aria-hidden="true" /></Link>}
          {user ? (
            <div className={hero ? undefined : "relative"} onBlur={(event) => {
              if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setShowProfile(false);
            }}>
              <button ref={profileButton} type="button" aria-label="Account menu" aria-expanded={showProfile}
                aria-controls={showProfile ? "storefront-account-menu" : undefined}
                onClick={() => setShowProfile((open) => !open)}
                className={`storefront-nav__account-toggle${hero ? " storefront-nav__icon" : ""}`}>
                <FiUser size={19} aria-hidden="true" />
              </button>

              {showProfile && (
                <div ref={profileMenu} id="storefront-account-menu" className="storefront-nav__account-menu">
                  <div className="account-menu__identity">
                    <span className="account-menu__initial" aria-hidden="true">
                      {accountName ? Array.from(accountName)[0].toLocaleUpperCase() : <FiUser size={22} />}
                    </span>
                    <div className="account-menu__identity-copy">
                      <p className="account-menu__eyebrow">Your account</p>
                      <p className="account-menu__name">{accountName || "Welcome back"}</p>
                      {user.email && <p className="account-menu__email">{user.email}</p>}
                    </div>
                  </div>
                  <nav className="account-menu__links" aria-label="Account">
                    {accountLinks.map(({ name, description, to, Icon }) => (
                      <NavLink key={to} to={to} end onClick={() => setShowProfile(false)} className="account-menu__row">
                        <span className="account-menu__tile" aria-hidden="true"><Icon size={18} /></span>
                        <span className="account-menu__label">
                          {name}
                          <span className="account-menu__hint">{description}</span>
                        </span>
                        <span className="account-menu__arrow" aria-hidden="true"><LuArrowRight size={16} /></span>
                      </NavLink>
                    ))}
                  </nav>
                  <div className="account-menu__footer">
                    <button type="button" onClick={handleLogout} className="account-menu__row account-menu__sign-out">
                      <span className="account-menu__tile" aria-hidden="true"><LuLogOut size={18} /></span>
                      Sign out
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : hero ? (
            <Link className="storefront-nav__icon" to="/login" state={signInState} aria-label="Log in"><FiUser aria-hidden="true" /></Link>
          ) : (
            <Link className="btn-primary" to="/login">Login</Link>
          )}
          {hero && (
            <>
              <Link className="storefront-nav__icon" to="/products" state={searchState} aria-label="Search products"><FiSearch aria-hidden="true" /></Link>
              <Link to="/cart" data-cart-target aria-current={onCart ? "page" : undefined} aria-label="Shopping bag"><FiShoppingBag aria-hidden="true" /></Link>
              {menuButton("storefront-nav__icon storefront-nav__menu-toggle")}
            </>
          )}
        </div>
      </header>

      <dialog id="storefront-mobile-menu" ref={mobileMenu} className={`storefront-mobile-menu${menuSurfaceClass}`} aria-labelledby="mobile-menu-heading"
        onCancel={(event) => { event.preventDefault(); closeMenu(true); }}
        onClick={(event) => { if (event.target === event.currentTarget) closeMenu(true); }}>
        <div ref={mobilePanel} className="storefront-mobile-menu__panel">
          <div className="storefront-mobile-menu__top">
            <div>
              <p>Soft Knot Crochet</p>
              <h2 id="mobile-menu-heading">Explore</h2>
            </div>
            <button type="button" className="storefront-mobile-menu__close" autoFocus
              onClick={() => closeMenu(true)} aria-label="Close menu"><LuX aria-hidden="true" /></button>
          </div>

          <nav className="storefront-mobile-menu__routes" aria-label="Mobile storefront">
            {navLinks.map(({ name, to }, index) => (
              <NavLink to={to} key={to} end={to === "/"} onClick={(event) => followMenuLink(event, to)}>
                <span aria-hidden="true">0{index + 1}</span>{name}<FiArrowUpRight aria-hidden="true" />
              </NavLink>
            ))}
          </nav>

          <div className="storefront-mobile-menu__utility">
            <Link to="/products" state={searchState} onClick={(event) => followMenuLink(event, "/products", searchState)}><FiSearch aria-hidden="true" /> Search products</Link>
             <Link to="/cart" aria-current={onCart ? "page" : undefined} onClick={(event) => followMenuLink(event, "/cart")}><FiShoppingBag aria-hidden="true" /> Shopping bag</Link>
          </div>

          <div className="storefront-mobile-menu__account" aria-label="Account">
            {user ? (
              <>
                {accountLinks.map(({ name, to, Icon }) => (
                   <NavLink to={to} key={to} end
                     onClick={(event) => followMenuLink(event, to)}><Icon aria-hidden="true" /> {name}</NavLink>
                ))}
                <button type="button" onClick={handleLogout}><LuLogOut aria-hidden="true" /> Logout</button>
              </>
            ) : <Link to="/login" state={signInState} onClick={(event) => followMenuLink(event, "/login", signInState)}><FiUser aria-hidden="true" /> Log in</Link>}
          </div>

          <div className="storefront-mobile-menu__signoff">
            <p>Handmade with love.</p>
            <div aria-label="Social links">
              <a href="https://www.facebook.com/" target="_blank" rel="noopener noreferrer" onClick={followMenuLink}>Facebook</a>
              <a href="https://www.instagram.com/soft.knot.crochet?utm_source=ig_web_button_share_sheet&vrfl=ZDNlZDc0MzIxNw==" target="_blank" rel="noopener noreferrer" onClick={followMenuLink}>Instagram</a>
              <a href="https://wa.me/8766695116" target="_blank" rel="noopener noreferrer" onClick={followMenuLink}>Contact</a>
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}
