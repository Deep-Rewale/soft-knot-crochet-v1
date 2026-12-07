# Soft Knot Crochet — Stage 4.5 homepage audit

The redesigned homepage reads as one storefront: the hero, shopping sections, violet editorial story, and deep-green footer share a consistent type hierarchy, palette, and photography. The live catalog and primary navigation work. The highest-priority findings are mobile swipe behavior, the wrapped hero prices at 320 px, and the signed-in account menu extending off the left edge at 320 px.

This was a read-only application review. The only workspace additions are this report and the screenshots. No application code, backend files, API contracts, catalog records, or account records were changed.

## Visual and responsive review

The contact sheets show the hero, category showcase, featured products, story cover, story statement, editorial spread, and footer, in reading order.

| Screenshot | What it shows |
|---|---|
| [First-visit loader](loader-1440.webp) | Deep-green field, stitched progress bar, and percentage |
| [Desktop contact sheet](homepage-desktop.webp) | Seven moments across the homepage at 1440 px |
| [Mobile contact sheet](homepage-mobile.webp) | The same seven moments at 390 px |
| [Hero at all six widths](hero-breakpoints.webp) | 320, 390, 768, 1024, 1440, and 1920 px in reading order |
| [320 px hero](hero-320.webp) | Price split across two lines |
| [768 px editorial](editorial-768.webp) | Three-column spread with substantial space above the content |
| [390 px closer look](featured-expanded-mobile.webp) · [390 px footer](footer-390.webp) | The expanded shopping interaction and final footer handoff |

| Viewport | Verified layout and notes |
|---|---|
| **320 × 740** | No page-wide horizontal overflow. Hero links and stacked footer fit. All three priced hero slides split their INR amount over two lines. The signed-in account panel protruded roughly 9 px past the left edge even though the document width stayed at 320 px. |
| **390 × 844** | No page-wide horizontal overflow. Hero price fits, featured details stack legibly, and both categories and featured arrows respond to taps. Horizontal swipes started on the cards did not change either selection; the hero swipe worked. Footer reveals normally. |
| **768 × 1024** | No overflow. Hero and navigation use their two-row portrait layout. The story switches to three columns, leaving narrow text and a large violet lead-in. There is a noticeable density change from the mobile stack. |
| **1024 × 768** | No overflow. One-row navigation, hero details, and shopping controls remained visible. Featured and story columns fit. |
| **1440 × 960** | No overflow. Hero overlaps between type and cutouts are intentional. The category fan, featured lineup, and story spread are distinct. The footer uncovers directly beneath the violet story with no intervening gap. |
| **1920 × 1080** | No overflow. The category fan has room for all five cards; the story spread and footer content stay width-limited and centered. |

**Design notes:** Archivo headlines and Inter Tight body text consistently carry the approved design. Deep green repeats from the loader through the footer; sage and cream connect the shopping sections. The pale woven featured background changes abruptly to violet at the Handmade cover, while the later violet-to-cream dissolve is deliberately softer. The full-height cream statement and the 768 px editorial top gap are the two strongest candidates for spacing review. The homepage header works visually as part of the hero and becomes cream below it. It uses “Collection” for `/products`, while the footer calls that same destination “Products.” That is a minor consistency issue, not a routing defect.

## Verified findings and recommendations

| Priority | Classification | Evidence and recommendation |
|---|---|---|
| **High** | **Redesign regression: swipe selection** | On 390 px Chromium touch emulation, a horizontal swipe starting on a category card or featured photo did not advance selection. The event trace shows implicit capture on the child transferring to the parent; the child's bubbling `lostpointercapture` reaches the parent's gesture cleanup before the actual `pointerup`. The hero swipe and both sets of arrow taps work. Restrict cleanup to capture lost by the active gesture owner and recheck on physical iOS and Android devices. |
| **High** | **Redesign regression: 320 px shopping layout** | `₹320`, `₹299`, and `₹349` each break across two lines. Keep currency and digits together and give the commerce row enough space for both guest and signed-in controls at narrow widths. |
| **High** | **Redesign regression: 320 px account panel placement** | Verified after signing in: the panel opened from approximately x = −9 to x = 279 at a 320 px viewport. Clamp the panel to both viewport edges. |
| **Medium** | **Redesign regression: featured hit areas** | The active photo opens the closer look, but the large button labeled “Open details…” sits underneath the photo and parts of the track. Its center was intercepted on desktop and mobile; only the exposed area near the price accepted the direct click. Give the photo and price predictable, non-overlapping hit areas or use one clearly named control. |
| **Medium** | **Redesign regression: reduced-motion exception** | The expanded featured photo still ran `lineup-photo` under reduced motion. The main lineup morph, hero autoplay/loader, category choreography, story reveals, and sticky footer reveal were suppressed. Cover the photo fade in the existing reduced-motion styles. |
| **Medium** | **New-feature resilience gap** | Aborting the category request showed “Unable to load categories” without an in-section retry; reloading recovered all five. Featured products offered “Try again” and recovered all four. A category retry and a bounded request timeout would make the new sections behave more consistently. |
| **Low** | **Redesign polish** | Review the Featured → violet handoff, reduce editorial padding around the 768 px breakpoint if desired, and align the link label for `/products`. At 320 px the account icon measured 32 × 32 px and several hero controls are smaller than the project's shared 44 px touch target. Increase hit areas where the narrow layout permits. |

**Pre-existing issues confirmed by the original audit:** the guest bag reaches `/cart` and receives a 401 but shows “Your bag couldn't be opened” instead of a sign-in prompt; `/categories/:slug` loads the right items but falls back to “Our Collection” because the API does not supply category metadata; the default products listing still takes the first API page; the FAQ footer link points home, Facebook points to the Facebook homepage, and Privacy Policy is plain text. The global `scroll-behavior: smooth` still applies in reduced motion; the story link itself jumps instantly in that mode. The signed-in account dropdown also stayed open after Escape; this audit verified the behavior but did not establish when it was introduced. Legacy route issues belong to their respective page reviews.

## Shopping, catalog and motion

- **Live API and original photography:** `/category` returned five active categories and `/products/featured` returned the four displayed pieces in API order: Reversible Crochet Doll ₹349, Single Sunflower Bouquet ₹299, Mini Sunflower Pot ₹249, Small Bouquet Keychain ₹200. All **5 category photos and 25 product photos across 13 active products** decoded from the original ImageKit URLs. All five category filters returned products. The category and featured transitions passed the selected slug into the destination route.
- **Hero:** First-visit progress and zoom-out handoff rendered. Autoplay advanced, Pause and arrow controls worked, and touch-swipe advanced on mobile. Three slides used the live product name, price, and detail slug; two photo-only slides correctly omitted price. Checked both shop destinations and all five original local cutouts.
- **Categories and Featured:** Category scroll choreography and arrows rendered, including a category-to-collection handoff. The featured lineup changed selection, tapped open, switched to an alternate original photo, and closed with both Escape and the Back button. Escape restored focus to the opening photo. The product handoff reached `/product/single-sunflower-bouquet`. Mobile card swipes and the overlapping detail button are the exceptions above.
- **Brand Story and footer:** The cover dissolved on scroll; the cream statement, photo circles, editorial portrait and rotating badge completed their reveals. “Read our story” targeted the statement; its reduced-motion path moved focus without a smooth scroll. “Explore the collection” reached `/products`. The footer's under-page reveal ran at normal motion where the viewport had room; the compact and reduced-motion versions scrolled in normal flow. Existing footer destinations and email were inspected. No message or external social action was sent.
- **Navigation and sign-in:** Search opened `/products` and focused the search input. The guest login and “Sign in to add” links targeted `/login`; the bag reached `/cart`. In the existing signed-in session, `/auth/me` and `GET /cart` both returned 200, the profile/orders/addresses/logout controls appeared, the hero showed “Add to bag,” and quantity increased from 1 to 2 locally. Add-to-bag submission, its success animation, logout, and checkout were not exercised because they would alter the cart or session.
- **Loading and failures:** Held the real category and featured requests to see their loading states, then aborted them in the browser to see error and retry behavior. No mock response or data was used. Both homepage empty branches were reviewed in source; the live catalog is populated, so naturally empty production responses were not browser-tested.
- **Animation cleanup:** On route change the homepage and loader portal unmounted. Desktop listener counts for window scroll, resize, focus, and document visibility changed from `2 / 1 / 1 / 2` on home to `0 / 0 / 0 / 0` away and returned to the original count on home. Source review also confirmed the homepage animation effects cancel their frames, observers, timers, and active timeline handles. The active homepage uses GSAP for the hero and navbar, browser animation APIs and CSS for the other sections, and CSS sticky positioning for the footer. No competing smooth-scroll library was observed.

## Performance

**Comparable production build inventory** (same Vite in-memory method as the original audit):

| Metric | Original audit | Stage 4.5 | Change |
|---|---:|---:|---:|
| Entry JavaScript, uncompressed | 1,015 KiB | 707.6 KiB | **−30%** |
| Emitted assets, uncompressed | 39,443 KiB | 6,195 KiB | **−84%** |
| Emitted asset count | 23 | 18 | −5 |
| Frontend lint | 33 warnings | 30 warnings | −3, zero errors |

The old image-trail asset directory held **26.89 MiB** of originals. Those originals remain in the workspace; no trail-photo requests appeared on the redesigned homepage. Emitted assets are a build inventory, not a per-visit download.

**Current first-visit samples**, three fresh browser contexts per viewport, production bundle served locally with gzip for text assets, live API and ImageKit, unthrottled Chromium:

| Median | 1440 × 960 | 390 × 844 emulated |
|---|---:|---:|
| First Contentful Paint | 324 ms | 288 ms |
| Largest Contentful Paint | 356 ms | 288 ms |
| Visible loader handoff | 2.13 s | 2.11 s |
| Initial layout shift (CLS) | 0.0016 | 0.0006 |
| Encoded transfer in startup window | 2.14 MiB | 2.43 MiB |

The browser reported LCP before the foreground loader cleared, so the **~2.1 s handoff** is the more useful measure of when shoppers first see the main hero. Desktop FCP ranged from 296–756 ms; each run recorded one 82–109 ms startup long task. These are local lab measurements, not field metrics or a throttled mobile benchmark. The original audit did not measure FCP, LCP, CLS, or initial network transfer, so there is no like-for-like timing comparison.

**Largest avoidable cost:** the existing favicon `/logo.png` transferred about **1,147 KiB** on both viewports, roughly half of the startup bytes. Mobile also fetched the **446 KiB** story cutout within the startup window despite `loading="lazy"`; the first hero cutout cost **246 KiB**. Category cards loaded source images at roughly **1086 × 1448** for much smaller display areas. Consider a small derived favicon, alpha-preserving derivatives for the story/hero cutouts, and responsive ImageKit delivery while keeping the original files and URLs in the catalog. The footer's original logo SVG is **2.44 MB raw / 0.89 MB gzip** in the build; it was not part of the measured initial desktop traffic.

**Animation samples:** 95–101 consecutive animation-frame intervals per sequence. The p95 was about **7.0–7.1 ms** across the sampled hero change, category scroll, story dissolve, and featured slide in this desktop-rendered environment. Desktop had isolated **34.7–34.8 ms** intervals in the story and featured samples; no sustained stutter was observed. The emulated phone also used the desktop renderer, so slower handset GPU behavior is unverified. Featureless gaps and the 1.6 s featured selection sequence are perceived pacing even when frames are smooth.

**JavaScript and console:** `App.jsx` eagerly imports storefront, account, checkout, and admin routes into one **724.6 kB** entry (**207.3 kB gzip**, Vite output). Route splitting is a stronger next step than adding another animation library. `motion` and `framer-motion` are still installed and referenced by retained legacy components; neither was found in the active homepage component tree. Keep them until their other consumers are inventoried. The clean homepage runs logged the expected guest `/auth/me` 401, with no uncaught homepage exceptions. Guest cart logged a separate 401 and the error-state check logged the intentionally blocked requests. Production build passed, with the large-entry warning and the existing `__dirname` Vite compatibility warning.

## Backend integrity

Recomputed the original aggregate SHA-256 using the same sorted, relative-path/per-file-hash manifest. **All 42 backend files matched the original audit**. As in that audit, the inventory includes source and root configuration/manifests and excludes dependencies and runtime logs. The pre/post manifests also showed zero changes during this review.

```text
72029C765F5C656B6DBA3A8F52195BC2B26E413BB3019390573F326BC84F90BF
```

**Recommended approval order:** fix the confirmed mobile interaction and layout regressions, then address reduced-motion consistency and the biggest payload costs. Review the existing catalog, cart, and footer destination gaps when their respective pages come up.
