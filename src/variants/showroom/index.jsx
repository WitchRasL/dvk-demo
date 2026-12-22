// Вариант 1 «Шоурум»: ночной шоурум ДВК, где свет витрин и есть интерфейс.
// Шрифты и CSS импортируются здесь — грузятся только вместе с этим вариантом (ленивый чанк).
// Только нужные начертания: Tenor Sans 400, PT Serif Italic 400 (слово-акцент), Golos Text 400/500/600 — кириллица + латиница.
import { lazy } from 'react';
import '@fontsource/tenor-sans/cyrillic-400.css';
import '@fontsource/tenor-sans/latin-400.css';
import '@fontsource/pt-serif/cyrillic-400-italic.css';
import '@fontsource/pt-serif/latin-400-italic.css';
import '@fontsource/golos-text/cyrillic-400.css';
import '@fontsource/golos-text/latin-400.css';
import '@fontsource/golos-text/cyrillic-500.css';
import '@fontsource/golos-text/latin-500.css';
import '@fontsource/golos-text/cyrillic-600.css';
import '@fontsource/golos-text/latin-600.css';
import '../../core/ui/reduced-motion.css';
import './showroom.css';
import './home.css';
import './pages.css';
import './v2.css';
import './v3.css';
import './directory.css';
import './v4.css';
import { CallbackPhone, CallbackProvider, Messengers } from './QuickRequest.jsx';
import { ImageViewerProvider } from './ImageViewer.jsx';
import { QuoteForms } from './QuoteForms.jsx';
import './tweaks/tweaks.css';
import { Footer } from './Footer.jsx';
import { isShowroomPreview } from '../../core/demo/demo.js';
import { CookieConsent, CookieNotice } from './CookieConsent.jsx';
import { Header } from './Header.jsx';
import { heroConfig } from './hero-config.js';
import { Home } from './Home.jsx';
import { Button, PageHeader, ProductCard, Reveal, SectionHeading } from './ui.jsx';

function ShellProvider({ children }) {
  return <CallbackProvider><ImageViewerProvider>
    {isShowroomPreview() ? <CookieConsent>{children}</CookieConsent> : children}
  </ImageViewerProvider></CallbackProvider>;
}

function ShowroomHeader() {
  return <><Header /><CookieNotice /></>;
}

export default {
  id: 'showroom',
  ShellProvider,
  QuoteForms,
  Header: ShowroomHeader,
  Footer,
  Home,
  MuseumCatalog: lazy(() => import('./MuseumCatalog.jsx')),
  MuseumProduct: lazy(() => import('./MuseumProduct.jsx')),
  ContactDirectory: lazy(() => import('./ContactDirectory.jsx')),
  InformationPage: lazy(() => import('./InformationPage.jsx')),
  SiteMap: lazy(() => import('./SiteMap.jsx')),
  SearchPage: lazy(() => import('./SearchPage.jsx')),
  ui: { Button, PhoneLink: CallbackPhone, Messengers, ProductCard, SectionHeading, PageHeader, Reveal,
    ProjectCollections: lazy(() => import('./PublicationCollections.jsx').then(m => ({ default: m.ProjectCollections }))) },
  heroConfig,
};
