import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useLocation, useParams } from 'react-router';
import { DEMO_VARIANT, isHomeOnlyDemo, isShowroomPreview } from './core/demo/demo.js';
import { legacyTarget, showroomCatalogAt, showroomProductAt, showroomPageAt, showroomRouteFor } from './core/catalog/showroom.js';
import { museumPageAt } from './core/catalog/museum.js';
import { getProduct } from './core/catalog/lookup.js';
import { ErrorBoundary } from './core/layout/ErrorBoundary.jsx';
import { Shell } from './core/layout/Shell.jsx';
import { fallbackVariantPath } from './core/variants/paths.js';
import { isVariantId } from './core/variants/registry.js';
import { readLastVariant } from './core/variants/storage.js';
import { useVariant, VariantProvider } from './core/variants/VariantContext.jsx';

// Страницы ядра — ленивые: каждая в своём чанке.
const CatalogPage = lazy(() => import('./core/pages/CatalogPage.jsx'));
const ProductPage = lazy(() => import('./core/pages/ProductPage.jsx'));
const SolutionPage = lazy(() => import('./core/pages/SolutionPage.jsx'));
const ProjectsPage = lazy(() => import('./core/pages/ProjectsPage.jsx'));
const ProjectPage = lazy(() => import('./core/pages/ProjectPage.jsx'));
const AboutPage = lazy(() => import('./core/pages/AboutPage.jsx'));
const ContactsPage = lazy(() => import('./core/pages/ContactsPage.jsx'));
const RequestPage = lazy(() => import('./core/pages/RequestPage.jsx'));
const PrivacyPage = lazy(() => import('./core/pages/PrivacyPage.jsx'));
const NotFoundPage = lazy(() => import('./core/pages/NotFoundPage.jsx'));

/** `/` → последний выбранный вариант или showroom. */
function RootRedirect() {
  const { search } = useLocation();
  return <Navigate replace to={`/${isShowroomPreview() ? DEMO_VARIANT : readLastVariant()}${search}`} />;
}

function VariantLoading() {
  return <div className="min-h-dvh bg-bg" aria-busy="true" />;
}

/** Проверяет первый сегмент, грузит модуль варианта и рисует оболочку. */
function VariantGate() {
  const { variant } = useParams();
  const { pathname, search } = useLocation();
  const destination = isShowroomPreview() && variant === DEMO_VARIANT && legacyTarget(pathname.slice(('/' + DEMO_VARIANT).length));
  if (destination) return <Navigate replace to={(showroomRouteFor(destination) || '/showroom' + destination) + search} />;
  // Режим показа: открыта только главная одного варианта — чужой вариант возвращает на неё.
  if ((isHomeOnlyDemo() || isShowroomPreview()) && variant !== DEMO_VARIANT) return <Navigate replace to={`/${DEMO_VARIANT}`} />;
  if (!isVariantId(variant)) return <Navigate replace to={fallbackVariantPath(pathname, search)} />;
  return (
    <Suspense fallback={<VariantLoading />}>
      <VariantProvider id={variant}>
        <Shell />
      </VariantProvider>
    </Suspense>
  );
}

function VariantHome() {
  const { module } = useVariant();
  const Home = module.Home;
  return <Home />;
}

function CatalogRoute({ preview = false }) {
  const { pathname } = useLocation();
  const { module } = useVariant();
  if (isShowroomPreview()) {
    const path = pathname.slice('/showroom'.length);
    const product = showroomProductAt(path);
    if (product) return <module.MuseumProduct key={product.id} product={product} sample />;
    const scope = showroomCatalogAt(path);
    if (scope) return <module.MuseumCatalog key={scope.path} scope={scope} />;
    const archived = museumPageAt(pathname)?.product;
    return archived ? <module.MuseumProduct key={archived.id} product={archived} /> : <NotFoundPage />;
  }
  const page = museumPageAt(pathname);
  if (page) return page.product ? <module.MuseumProduct key={page.product.id} product={page.product} /> : <module.MuseumCatalog />;
  return preview ? <Navigate replace to={'/' + DEMO_VARIANT} /> : <CatalogPage />;
}

function ShowroomPageRoute({ project = false }) {
  const { pathname, search } = useLocation();
  const { module } = useVariant();
  const path = pathname.slice('/showroom'.length);
  const route = showroomRouteFor(path);
  if (route && route.replace(/\/$/, '') !== pathname.replace(/\/$/, '')) return <Navigate replace to={route + search} />;
  const page = showroomPageAt(path);
  if (page) {
    return <module.InformationPage key={path} page={page} />;
  }
  if (path === '/search' || path === '/search/') return <module.SearchPage />;
  if (path === '/site-map' || path === '/site-map/') return <module.SiteMap />;
  return project ? <ProjectPage /> : <NotFoundPage />;
}

function ProductRoute() {
  const { slug } = useParams();
  const product = getProduct(slug);
  if (isShowroomPreview() && product?.path) return <Navigate replace to={'/showroom' + product.path} />;
  return <ProductPage />;
}

/** Показ V3: главная и подготовленные страницы каталога. */
function DemoRoutes() {
  const home = <Navigate replace to={`/${DEMO_VARIANT}`} />;
  return (
    <Routes>
      <Route path="/" element={home} />
      <Route path=":variant" element={<VariantGate />}>
        <Route index element={<VariantHome />} />
        <Route path="catalog/*" element={<CatalogRoute preview />} />
        <Route path="*" element={home} />
      </Route>
    </Routes>
  );
}

export default function App() {
  if (isHomeOnlyDemo()) {
    return (
      <ErrorBoundary>
        <DemoRoutes />
      </ErrorBoundary>
    );
  }
  return (
    <ErrorBoundary>
      <Routes>
        <Route path="/" element={<RootRedirect />} />
        <Route path=":variant" element={<VariantGate />}>
          <Route index element={<VariantHome />} />
          {isShowroomPreview() ? <Route path="catalog/*" element={<CatalogRoute />} /> : <>
            <Route path="catalog" element={<CatalogPage />} />
            <Route path="catalog/:direction/:section?/:category?" element={<CatalogRoute />} />
          </>}
          <Route path="product/:slug" element={<ProductRoute />} />
          <Route path="solutions/:industry" element={<SolutionPage />} />
          <Route path="projects" element={<ProjectsPage />} />
          <Route path="projects/:slug" element={isShowroomPreview() ? <ShowroomPageRoute project /> : <ProjectPage />} />
          <Route path="about" element={isShowroomPreview() ? <Navigate replace to="/showroom/company/nashe-proizvodstvo/" /> : <AboutPage />} />
          <Route path="contacts" element={<ContactsPage />} />
          <Route path="request" element={<RequestPage />} />
          <Route path="privacy" element={isShowroomPreview() ? <Navigate replace to="/showroom/company/konfid.php" /> : <PrivacyPage />} />
          {import.meta.env.DEV && <Route path="__scroll-video" Component={lazy(() => import('./core/scroll-video/ScrollVideoDemo.jsx'))} />}
          <Route path="*" element={isShowroomPreview() ? <ShowroomPageRoute /> : <NotFoundPage />} />
        </Route>
      </Routes>
    </ErrorBoundary>
  );
}
