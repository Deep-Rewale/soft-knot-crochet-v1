import { useCallback, useEffect, useRef, useState } from "react";
import { NavLink, Link, useLocation, useNavigate } from "react-router-dom";
import { FiArrowUpRight, FiSearch, FiShoppingBag, FiUser } from "react-icons/fi";
import { FaRegUser } from "react-icons/fa";
import { LuLogOut, LuMapPin, LuMenu, LuPackage, LuX } from "react-icons/lu";
import { MdKeyboardArrowRight } from "react-icons/md";
import gsap from "gsap";
import Logo from "../../assets/svg/logo/logo.svg";
import { useAuth } from "../../context/useAuth";
import "./navbar.css";

const navLinks = [
  { name: "Home", to: "/" },
  { name: "Products", to: "/products" },
  { name: "Categories", to: "/categories" },
];

const accountLinks = [
  { name: "My Profile", to: "/profile", Icon: FaRegUser },
  { name: "My Orders", to: "/orders", Icon: LuPackage },
  { name: "Saved Addresses", to: "/addresses", Icon: LuMapPin },
];

const searchState = { focusProductSearch: true };

export default function Navbar({ surface }) {
  const hero = Boolean(surface);
  const { user, logout } = useAuth();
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
    if (!surface) return;
    const navbar = navbarRef.current;
    const heroSection = document.querySelector(surface === "home" ? ".art-hero" : ".kids-showcase");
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
      gsap.fromTo(menu, { opacity: 0, y: -8 }, { opacity: 1, y: 0, duration: 0.22, ease: "power2.out" });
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
      <header ref={navbarRef} className={`sticky z-50 top-0 flex justify-between px-4 py-3 sm:px-6 lg:px-10 xl:px-20 items-center bg-cream rounded-b-2xl${hero ? " storefront-nav--hero" : ""}${surface === "products" ? " storefront-nav--products" : ""}`}>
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
            <div className={hero ? undefined : "relative"}>
              <button ref={profileButton} type="button" aria-label="Account menu" aria-expanded={showProfile}
                onClick={() => setShowProfile((open) => !open)}
                className={hero ? "storefront-nav__icon" : "flex items-center justify-center w-9 h-9 rounded-full hover:bg-gray-200 cursor-pointer"}>
                {hero ? <FiUser aria-hidden="true" /> : <FaRegUser className="eyebrow" size={21} aria-hidden="true" />}
              </button>

              {showProfile && (
                <div ref={profileMenu} className="storefront-nav__account-menu absolute right-0 top-14 z-50 w-72 overflow-hidden rounded-lg border border-border/80 bg-cream shadow-[0_18px_50px_rgba(41,39,36,0.13)]">
                  <div className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sage text-lg font-semibold text-white">
                        {user.username?.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-charcoal">{user.username}</p>
                        <p className="truncate text-xs text-stone-500">{user.email}</p>
                      </div>
                    </div>
                    <p className="mt-4 rounded-md bg-sage-light px-3 py-2 text-xs text-sage">
                      Welcome back to your little corner of handmade joy.
                    </p>
                  </div>
                  <div className="px-2 pb-2">
                    {accountLinks.map(({ name, to, Icon }) => (
                      <Link key={to} to={to} onClick={() => setShowProfile(false)}
                        className="group flex items-center gap-3 rounded-md px-3 py-3 text-sm text-stone-700 transition-all duration-200 hover:translate-x-1 hover:bg-sage-light hover:text-sage">
                        <Icon size={18} className="text-sage" aria-hidden="true" />
                        {name}
                        <MdKeyboardArrowRight className="ml-auto opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true" />
                      </Link>
                    ))}
                  </div>
                  <div className="border-t border-border/80 p-2">
                    <button type="button" onClick={handleLogout} className="flex w-full items-center gap-3 rounded-md px-3 py-3 text-sm text-red-600 transition-colors hover:bg-red-50">
                      <LuLogOut size={18} aria-hidden="true" /> Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : hero ? (
            <Link className="storefront-nav__icon" to="/login" aria-label="Log in"><FiUser aria-hidden="true" /></Link>
          ) : (
            <Link className="btn-primary" to="/login">Login</Link>
          )}
          {hero && (
            <>
              <Link className="storefront-nav__icon" to="/products" state={searchState} aria-label="Search products"><FiSearch aria-hidden="true" /></Link>
              <Link to="/cart" data-cart-target aria-label="Shopping bag"><FiShoppingBag aria-hidden="true" /></Link>
              {menuButton("storefront-nav__icon storefront-nav__menu-toggle")}
            </>
          )}
        </div>
      </header>

      <dialog id="storefront-mobile-menu" ref={mobileMenu} className="storefront-mobile-menu" aria-labelledby="mobile-menu-heading"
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
            <Link to="/cart" onClick={(event) => followMenuLink(event, "/cart")}><FiShoppingBag aria-hidden="true" /> Shopping bag</Link>
          </div>

          <div className="storefront-mobile-menu__account" aria-label="Account">
            {user ? (
              <>
                {accountLinks.map(({ name, to, Icon }) => (
                  <Link to={to} key={to} onClick={(event) => followMenuLink(event, to)}><Icon aria-hidden="true" /> {name}</Link>
                ))}
                <button type="button" onClick={handleLogout}><LuLogOut aria-hidden="true" /> Logout</button>
              </>
            ) : <Link to="/login" onClick={(event) => followMenuLink(event, "/login")}><FiUser aria-hidden="true" /> Log in</Link>}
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
