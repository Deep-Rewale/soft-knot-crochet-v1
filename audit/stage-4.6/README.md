# Soft Knot Crochet — Stage 4.6 homepage review

The homepage is ready for visual approval. The mobile menu, responsive Art Toys hero, card swipes, and featured closer-look controls are fixed. The approved desktop composition and homepage section order remain in place. The Products listing redesign is pending approval.

## Visual comparisons

| Area | Before and after |
|---|---|
| Mobile hero and header | [320 px and 390 px side by side](mobile-hero-comparison.jpg) · [Open menu at 390 px](mobile-menu.jpg) |
| Desktop Art Toys hero | [1440 px side by side](desktop-hero-comparison.jpg) |
| Featured → violet story | [390 px handoff side by side](featured-to-story-comparison.jpg) |
| Tablet story lead-in | [768 px side by side](tablet-story-comparison.jpg) |
| Full homepage | [Mobile before](../stage-4.5/homepage-mobile.webp) → [mobile after](homepage-mobile.jpg) · [desktop before](../stage-4.5/homepage-desktop.webp) → [desktop after](homepage-desktop.jpg) |
| Interactive details | [First-visit loader](mobile-loader.jpg) · [Five original hero scenes](five-original-hero-scenes.jpg) · [Featured closer look](mobile-closer-look.jpg) |

The mobile portrait hero groups the title, artwork, slide controls, and shopping actions into distinct rows. Tablet portrait and short landscape place the title beside the artwork. The figure now enters and exits relative to the artwork area in the compact layouts. The wide hero still uses the approved word placement, image composition, and controls; the visible storefront label is **Products**. The story cover now eases from the featured section’s light paper tones into violet. At 768 × 1024 the editorial section height went from 1,024 px to 768 px, reducing the violet space above the spread.

## Responsive checks

These were Chromium viewport and touch emulation checks. An existing signed-in browser session was used for authenticated checks. No physical phones or tablets were used.

| Scope | Viewports in CSS pixels | Results |
|---|---|---|
| Full homepage | 320 × 740, 390 × 844, 768 × 1024, 1024 × 768, 1440 × 960, 1920 × 1080 | Reviewed every section in scroll order. No document-wide horizontal scroll; five live categories and four featured products rendered at every size. |
| Phone navbar and hero | 320 × 568, 320 × 740, 360 × 640, 375 × 667, 390 × 844, 414 × 896, 430 × 932, 480 × 800 | [Phone screenshots](phone-breakpoints.jpg). Checked header fit, product visibility, text, price, and shopping controls. At 320 × 568 the hero extends a few pixels below the viewport, with the tested shopping controls still visible. |
| Tablet and desktop navbar and hero | 768 × 1024, 1024 × 1366, 1024 × 768, 1440 × 960, 1920 × 1080 | [Tablet and desktop screenshots](tablet-desktop-breakpoints.jpg). Portrait tablets show the menu button; wide layouts retain inline navigation. |
| Short landscape | 667 × 375, 844 × 390, 932 × 430 | [Landscape screenshots](landscape-breakpoints.jpg). The product area and shopping row fit the viewport at each size. |
| Live resizing | 390 × 844 → 844 × 390 during initial loader; 844 × 390 → 1440 × 960 during a slide change; back to 320 × 568 | Loader handed off successfully. Slides settled with no outgoing layer or leftover blur; drawer state cleared on switching to desktop and reopened normally on mobile. Turning on reduced motion mid-slide snapped to the selected piece. |

Checked all five slides at seven representative sizes, including the shortest phone, portrait tablet, landscape, and desktop. The original cutouts fit the available artwork area. At 320 px all three live prices stayed on one line for guests and signed-in users: ₹320, ₹299, and ₹349. The two photo-only slides omitted price and add-to-bag controls.

## Functional and accessibility checks

- **Mobile navigation:** The old trigger was gated to non-hero pages. The shared navbar now uses one animated drawer with the existing routes, search, bag, guest login, and signed-in account links. Verified close on selection, Escape, focus on opening, focus return, keyboard containment, background scroll lock, and stacking over the hero. Search still navigates to `/products` and focuses the input. The signed-in account panel measured x = 22–310 at 320 px and closed on Escape. The signed-in drawer showed profile, orders, addresses, and logout; the hero displayed its normal add-to-bag controls.
- **Swipes:** Category and featured gestures now ignore capture loss from the child when capture transfers to the gesture surface. At 320, 390, and 768 px, horizontal touch swipes advanced both selections without scrolling vertically or opening a link or panel. Vertical swipes starting on each card scrolled the page. Desktop mouse drags at 1440 px and the existing arrow controls worked. Hero touch-swipe and keyboard arrows also advanced the slides.
- **Featured closer look:** The active photo and visible price have separate, keyboard-focusable hit areas. Checked photo and price opening, alternate ImageKit photos, product arrival, focus on “Back to the lineup,” and Escape returning to the opening control.
- **Live data and retry:** Live `/category` and `/products/featured` returned five categories and four featured pieces in API order. All **30 original ImageKit assets** decoded: five category photos and 25 product photos. Held the real requests to verify loading, then aborted them at the browser to verify error states. The category retry recovered all five cards without reloading; the featured retry recovered all four. The empty branches were source-reviewed: the live catalog is populated, so naturally empty responses were not browser-tested.
- **Reduced motion:** Verified the initial loader and autoplay are suppressed, the category gallery uses its static layout, the featured closer look omits the `lineup-photo` fade and motion, the story and footer use their static states, and page scrolling computes to `auto`. The story anchor still jumps and moves focus to the statement.
- **Normal motion and cleanup:** Verified the stitched loader and handoff, hero drop and autoplay, category scroll choreography, featured selection and closer-look transitions, story reveals, and sticky footer reveal. Leaving home removed its DOM and loader portal. At both 1440 and 390 px, window scroll/resize/focus and document visibility listeners went from `2 / 1 / 1 / 2` on home to `0 / 0 / 0 / 0` away and back to `2 / 1 / 1 / 2` on return.
- **Routes and console:** Verified existing product, category, shopping bag, login, and search destinations, including the category and product arrival animations. No uncaught homepage browser exceptions were observed. The expected guest `/auth/me` 401, the existing guest-cart 401, and intentionally aborted transport requests were visible in the relevant checks.

## Performance

The 64 × 64 transparent favicon is **10,329 bytes**, down from **1,174,334 bytes** (~99.1%). The original `public/logo.png` remains. The mobile startup trace also identified the brand-story sunflower load. Its new lossless WebP is **254,950 bytes**, down from **456,690 bytes** (−44.2%), at the original dimensions with identical visible RGBA pixels. The original transparent PNG remains. No catalog photo or hero cutout was recompressed.

Three fresh local production runs per viewport, with gzip for text, Chromium unthrottled, and live API and ImageKit. The browser reported LCP before the foreground loader cleared; the handoff is shown separately.

| Median | Desktop, Stage 4.5 → 4.6 | Mobile emulation, Stage 4.5 → 4.6 |
|---|---:|---:|
| Encoded startup transfer | 2.14 → 1.03 MiB | 2.43 → 1.16 MiB |
| First Contentful Paint | 324 → 532 ms | 288 → 304 ms |
| Largest Contentful Paint | 356 → 568 ms | 288 → 304 ms |
| Visible loader handoff | 2.13 → 2.14 s | 2.11 → 2.11 s |
| Initial CLS | 0.0016 → 0.0012 | 0.0006 → 0.0006 |

Startup transfer fell by roughly **52%** on both viewports. Paint timings in this local sample were slower and variable (desktop FCP ranged from 300 to 772 ms), while the visible loader handoff was essentially unchanged. The first hero cutout and original category photos are still requested where displayed or near the viewport. The deferred footer logo and eagerly bundled routes remain the next sizable costs. In the production `assets` directory, entry JS moved from 707.6 to 708.5 KiB and non-JS assets from 6,194.3 to 6,002.9 KiB, uncompressed. These figures exclude public files such as the favicon.

Sampled browser-frame intervals for the hero, categories, story, and featured motion were about **7.0–7.1 ms at p95**, consistent with Stage 4.5 on this renderer. The repeat run had isolated ~35 ms intervals in desktop story and emulated-phone featured motion. An initial desktop category sample contained a single 368 ms gap that did not recur in the repeat run. These samples do not measure handset GPU performance.

`npm run lint` passed with **26 warnings and zero errors** (Stage 4.5: 30 warnings). `npm run build` passed with the existing Vite `__dirname` compatibility and large-chunk warnings. No dependency changes.

## Files changed

Paths below are relative to `Frontend/Crochet/`.

| Area | Files |
|---|---|
| Navbar and mobile drawer | `src/components/common/Navbar.jsx`, `src/components/common/navbar.css` |
| Hero | `src/components/Home/Hero.jsx`, `src/components/Home/hero.css`, `src/components/Home/heroMotion.js` |
| Categories | `src/components/Home/Categories.jsx`, `src/components/Home/categories.css`, `src/components/Home/categoryMotion.js` |
| Featured | `src/components/Home/FeaturedProducts.jsx`, `src/components/Home/featuredProducts.css` |
| Story and reduced motion | `src/components/Home/OurStory.jsx`, `src/components/Home/ourStory.css`, `src/index.css`, `src/assets/images/BrandStory/sunflower-in-hand.webp` |
| Favicon | `index.html`, `public/brand-icon-64.png` |

## Remaining limitations and backend integrity

- Physical iOS and Android devices and non-Chromium browsers were not tested. Live empty-state testing needs an empty catalog response. No cart, order, payment, or catalog writes were made; the successful add-to-bag animation was not triggered.
- The pre-existing Products pagination, category collection-title fallback, and guest bag failure remain deferred.
- Footer destinations needed: **FAQ** currently points home, **Privacy Policy** is plain text, and **Facebook** points to the generic Facebook homepage. Instagram, WhatsApp, and the support email retain their existing destinations.
- **All 42 backend files matched the original baseline.** Recomputed the aggregate SHA-256 from the same sorted relative paths and per-file SHA-256 hashes, including root files and `src`/`public` where present, excluding runtime logs and dependencies.

```text
72029C765F5C656B6DBA3A8F52195BC2B26E413BB3019390573F326BC84F90BF
```
