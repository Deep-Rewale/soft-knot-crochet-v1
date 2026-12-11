import { lazy, Suspense, use, useEffect } from 'react'
import { BrowserRouter, Link, Navigate, matchPath, Routes, Route, useLocation, useNavigationType } from 'react-router-dom'
import MainLayout from './layouts/MainLayout'
import AuthProvider from './context/AuthProvider'
import AdminRoute from './pages/admin/AdminRoute'
import ScrollToTop from './components/common/ScrollToTop'
import StorefrontToaster from './components/common/StorefrontToaster'
import { clearPublicCategories } from './services/publicCategories'
import { authPages, homePage, productDrawerPage, productDrawerPath, shopPages } from './routePages.js'
// The approved hero stylesheet also defines the shared storefront and auth header.
import './components/Home/hero.css'
import './components/Products/productCatalog.css'

const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'))
const Categories = lazy(() => import('./pages/admin/Categories'))
const Dashboard = lazy(() => import('./pages/admin/Dashboard'))
const Order = lazy(() => import('./pages/admin/Orders'))
const Product = lazy(() => import('./pages/admin/Products'))

function SplitPage({ route, ...props }) {
  const Page = route.Page ?? use(route.preload());
  return <Page {...props} />;
}

function StorefrontNotFound() {
  return (
    <section className="product-catalog" aria-labelledby="missing-page-title">
      <div className="catalog-shell catalog-empty">
        <div data-slot="empty-header">
          <h1 id="missing-page-title" data-slot="empty-title">This page isn’t available.</h1>
          <p data-slot="empty-description">The link may be out of date. You can still explore the shop.</p>
        </div>
        <div data-slot="empty-content"><Link to="/products" className="brand-button">Browse products</Link></div>
      </div>
    </section>
  );
}

function AppRoutes() {
  const location = useLocation();
  const pushed = useNavigationType() === "PUSH";
  const inDrawer = matchPath(productDrawerPath, location.pathname);
  const admin = Boolean(matchPath("/admin/*", location.pathname));
  const background = location.state?.productBackground ?? location.state?.catalogBackground;
  // Keep the page that opened the drawer mounted, including its scroll position.
  const page = inDrawer ? background ?? "/products" : location;

  useEffect(() => {
    if (admin) clearPublicCategories();
  }, [admin]);

  return (
    <>
      <Suspense fallback={null}>
        <ScrollToTop pathname={typeof page === "string" ? page : page.pathname} />
        <Routes location={page}>
          <Route path="/" element={<MainLayout />}>
            <Route index element={<SplitPage route={homePage} />} />
            {shopPages.map(([path, route]) => {
              const props = path === "/cart" ? { active: !inDrawer }
                : path === "/categories/:id" ? { animateOpening: pushed } : undefined;
              return <Route key={path} path={path} element={<SplitPage key={path} route={route} {...props} />} />;
            })}
            <Route path="*" element={<StorefrontNotFound />} />
          </Route>
          {authPages.map(([path, route]) => <Route key={path} path={path} element={<SplitPage key={path} route={route} />} />)}
          <Route path="/forget-password" element={<Navigate to="/login" state={{ openRecovery: true }} replace />} />
          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<Dashboard />} />
              <Route path="categories" element={<Categories />} />
              <Route path="products" element={<Product />} />
              <Route path="orders" element={<Order />} />
            </Route>
          </Route>
        </Routes>
      </Suspense>
      {inDrawer && (
        <Suspense fallback={null}>
          <Routes>
            <Route path={productDrawerPath} element={<SplitPage route={productDrawerPage} hasBackground={Boolean(background)} />} />
          </Routes>
        </Suspense>
      )}
    </>
  );
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <StorefrontToaster><AppRoutes /></StorefrontToaster>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App
