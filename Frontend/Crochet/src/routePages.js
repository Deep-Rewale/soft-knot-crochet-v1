import { matchPath } from 'react-router-dom'

function splitPage(importPage) {
  let loadedPage;
  let request;

  function preload() {
    request ??= importPage().then(({ default: Page }) => {
      loadedPage = Page;
      return Page;
    });
    return request;
  }

  return {
    get Page() { return loadedPage; },
    preload,
  };
}

export const productDrawerPath = "/product/:slug";
export const homePage = splitPage(() => import('./pages/Home'));
export const productDrawerPage = splitPage(() => import('./pages/ProductDetailDrawer'));
const productsPage = splitPage(() => import('./pages/Products'));
const loginPage = splitPage(() => import('./pages/Login'));

export const shopPages = [
  ["/products", productsPage],
  ["/cart", splitPage(() => import('./pages/Cart').then(({ Cart }) => ({ default: Cart })))],
  ["/checkout", splitPage(() => import('./pages/Checkout'))],
  ["/orders", splitPage(() => import('./pages/Orders'))],
  ["/profile", splitPage(() => import('./pages/Profile'))],
  ["/addresses", splitPage(() => import('./pages/Addresses'))],
  ["/categories", splitPage(() => import('./pages/CategoriesPage'))],
  ["/categories/:id", splitPage(() => import('./pages/CategoryProducts'))],
];

export const authPages = [
  ["/login", loginPage],
  ["/register", splitPage(() => import('./pages/Register'))],
  ["/verify-otp", splitPage(() => import('./pages/VerifyOTP'))],
  ["/login-verify-otp", splitPage(() => import('./pages/LoginVerifyOTP'))],
];

export function preloadEntryPage(pathname) {
  // Direct product URLs open the drawer over the catalog. Start both loads together.
  if (matchPath(productDrawerPath, pathname)) return Promise.all([productsPage.preload(), productDrawerPage.preload()]);
  if (matchPath("/", pathname)) return homePage.preload();
  if (matchPath("/forget-password", pathname)) return loginPage.preload();
  const match = [...shopPages, ...authPages].find(([path]) => matchPath(path, pathname));
  return match?.[1].preload();
}
