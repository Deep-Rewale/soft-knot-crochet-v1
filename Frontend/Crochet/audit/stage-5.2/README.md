# Stage 5.2 — Products catalog

## Screenshots

- [Desktop catalog, 1440 × 1080](catalog-desktop.jpg)
- [Mobile catalog, 390 × 844](catalog-mobile.jpg)
- [Mobile category drawer](catalog-mobile-drawer.jpg)
- [Desktop autocomplete](catalog-search-desktop.jpg)
- [Second results page](catalog-page-2-desktop.jpg) and [pagination controls](catalog-pagination-desktop.jpg)

The catalog uses solid Warm Cream (`#F8F4EB`). The six-piece Kids Store showcase continues to use the first server page. Product cards keep the original ImageKit URLs and photo order; alternate images are requested on interaction. Aceternity's direction-aware hover was reviewed; the simpler crossfade keeps the photo switch and grid movement visually distinct.

## Functional verification

Production build tested in Chromium against the live API:

| Check | Result |
|---|---|
| Public catalog paging | `GET /products?page=1&limit=8` returned 8 products; page 2 returned 5. The two pages contained 13 distinct active product IDs, matching `totalProducts`. The browser rendered the names and links from both pages, correctly marked the current page, and disabled Next on the last page. |
| Catalog paging recovery | Simulated a failed page-two request in the browser, retried successfully, and returned to page one. The six showcase products stayed the same. |
| Category and combined search | All five live category labels were verified. Keychains matched the live filter response. Searching within Keychains narrowed the grid; **View all results** restored the global query. |
| Search paging and resets | `e` returned 12 matches; the UI showed 8 then 4 without another `/products` request. Changing category and clearing search/filters reset the page. |
| Autocomplete | Verified matched text, originals as thumbnails, INR pricing, keyboard arrows, Enter to open a product or view all, Escape, navbar focus, no-match and loading states, search failure/retry, and rapid typing without a request for the superseded term. |
| Photos | Desktop hover previewed the original second image and restored the cover on exit. Touch changed the photo without navigating. Single-photo cards had no photo control. |
| Drawer and layout | Touch opening/selection, swipe dismissal, Escape, and focus return passed. Resizing an open drawer to desktop returned focus to the selected desktop category. No horizontal overflow at 320, 390, 768, 844 landscape, 1024, 1440 or 1920 px. Reduced-motion changes were checked in the live session. |
| Build and runtime | `npm run build` and `npm run lint` passed with warnings outside the changed catalog source and a Vite bundle-size notice. No browser JavaScript errors; the only failed network loads in the final session were the two injected faults. |

## Performance

Single local production-preview run in headless Chromium, browser cache disabled, with no CPU/network throttling. Mobile was emulated. Load metrics cover the entire `/products` route, including Kids Store, rather than the catalog in isolation.

| Metric | Desktop 1440 × 1080 | Mobile 390 × 844 |
|---|---:|---:|
| Largest Contentful Paint | 448 ms | 712 ms |
| Observed layout shift score on initial load | 0.135 | 0.000 |
| DOM content loaded | 197 ms | 105 ms |
| First catalog API request | 56 ms | 57 ms |
| Main-thread tasks over 50 ms during measurement | 2 | 0 |

The desktop layout-shift observer attributed the movement to the initial Kids Store scene/layout, which this stage preserves. In a separate 600 ms desktop category-change sample, the 95th-percentile frame interval was 7 ms; the longest was 28 ms, with no main-thread tasks over 50 ms. These are local measurements, not production field data.

## Backend integrity

Before and after implementation: **42 files**, the same original aggregate SHA-256:

```text
72029C765F5C656B6DBA3A8F52195BC2B26E413BB3019390573F326BC84F90BF
```

The aggregate uses the sorted relative paths and per-file SHA-256 digests for root files (excluding `.log`) and recursive `src` and `public` files, joined by LF without a trailing newline. All implementation changes are inside `Frontend/Crochet/`.
