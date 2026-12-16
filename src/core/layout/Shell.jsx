import { Fragment, Suspense, useLayoutEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router';
import { DemoGuard } from '../demo/DemoGuard.jsx';
import { isDemoHome, isHomeOnlyDemo, isShowroomPreview } from '../demo/demo.js';
import { useVariant } from '../variants/VariantContext.jsx';
import { VariantSwitcher } from './VariantSwitcher.jsx';

function PageFallback() {
  return <div className="min-h-[60vh]" aria-busy="true" />;
}

/**
 * Оболочка варианта: data-variant на корне (токены варианта), его шапка и футер,
 * страница в <Outlet/>. Переключатель — снаружи корня варианта, чтобы стили
 * варианта его не задевали. В режиме показа («только главная») переключателя нет,
 * а ссылки внутрь сайта перехватывает сторож.
 */
export function Shell() {
  const { id, module } = useVariant();
  const { Header, Footer, ShellProvider = Fragment } = module;
  const { pathname, hash, key } = useLocation();
  const pagePath = pathname.replace(/^\/[^/]*/, ''); // путь без варианта
  const rootRef = useRef(null);
  const [homePositions] = useState(() => isShowroomPreview() ? new Map() : null);
  const demo = isHomeOnlyDemo();

  // При повторном переходе по логотипу путь прежний, но ключ записи истории меняется.
  const singleVariant = demo || isShowroomPreview();
  const homeEntry = singleVariant && isDemoHome(pathname.replace(/\/$/, '') || '/') ? key : null;
  // В V3 положением главной и её горизонтальных лент управляет сама страница.
  useLayoutEffect(() => {
    if (!isShowroomPreview() || !('scrollRestoration' in window.history)) return;
    const previous = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    return () => { window.history.scrollRestoration = previous; };
  }, []);
  useLayoutEffect(() => {
    if (hash || (homeEntry != null && isShowroomPreview())) return;
    function openAtTop() { window.scrollTo({ top: 0, left: 0, behavior: 'instant' }); }
    openAtTop();
    if (homeEntry == null) return;
    window.addEventListener('pageshow', openAtTop);
    return () => window.removeEventListener('pageshow', openAtTop);
  }, [pagePath, hash, homeEntry]);

  return (
    <>
      <div ref={rootRef} data-variant={id} className="variant-root flex min-h-dvh flex-col bg-bg font-body text-fg">
        <ShellProvider>
          {Header ? <Header /> : null}
          <div className="flex-1">
            <Suspense fallback={<PageFallback />}>
              <Outlet context={homePositions} />
            </Suspense>
          </div>
          {Footer ? <Footer /> : null}
        </ShellProvider>
        {demo ? <DemoGuard rootRef={rootRef} /> : null}
      </div>
      {singleVariant ? null : <VariantSwitcher />}
    </>
  );
}
