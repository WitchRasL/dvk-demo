import { pageTop, pageViewport, scrollPage } from './page-scroll.js';
import { Fragment, Suspense, useLayoutEffect, useRef, useState } from 'react';
import { Outlet, useLocation, useNavigationType } from 'react-router';
import { DemoGuard } from '../demo/DemoGuard.jsx';
import { isDemoHome, isHomeOnlyDemo, isShowroomPreview } from '../demo/demo.js';
import { useVariant } from '../variants/VariantContext.jsx';
import { VariantSwitcher } from './VariantSwitcher.jsx';

// Внутри Suspense координаты восстанавливаются после загрузки страницы.
// Перед Outlet успеваем запомнить прокрутку и раскрытые статьи до замены разметки.
function PagePosition() {
  const { pathname, search, hash, key } = useLocation();
  const navigation = useNavigationType();
  const positions = useRef(new Map());
  const previous = useRef(null);

  useLayoutEffect(() => {
    const changed = previous.current !== pathname;
    previous.current = pathname;
    // У главной и якорных ссылок собственное позиционирование.
    if (hash || isDemoHome(pathname.replace(/\/$/, '') || '/')) return;

    const entry = key + ':' + pathname + search;
    const cache = positions.current;
    const saved = navigation === 'POP' ? cache.get(entry) : undefined;
    const main = document.querySelector('main');
    if (main && saved?.open.length) {
      const details = main.querySelectorAll('details');
      for (const index of saved.open) {
        if (details[index]) details[index].open = true;
      }
    }
    // Замена параметров поиска и фильтра на той же странице не сбрасывает прокрутку.
    if (changed || saved) {
      // Если на другой странице закрыли уведомление, текст начинается выше.
      // Для нижнего меню по-прежнему важен отступ от конца страницы.
      let top = saved?.top ?? 0;
      if (saved?.fromBottom != null) top = pageViewport().scrollHeight - saved.fromBottom;
      else if (top > 0 && main) top = Math.max(0, top + main.offsetTop - saved.start);
      scrollPage({ top, left: 0, behavior: 'instant' });
    }

    // Пока подгружается новый раздел, прежний текст ещё можно прокрутить.
    // Для перехода по ссылке запоминаем место нажатия до смены страницы.
    let departure;
    function rememberLink(event) {
      const link = event.target.closest?.('a[href^="#/"]');
      if (!link || link.target === '_blank' || event.button !== 0 ||
          event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      if (link.href === window.location.href) return;
      departure = {
        href: link.href,
        top: pageTop(),
        start: main?.offsetTop,
        fromBottom: link.closest('footer') ? pageViewport().scrollHeight - pageTop() : undefined,
      };
    }
    // Ссылки нижнего меню находятся за пределами main.
    const root = main?.closest('.variant-root') ?? main;
    root?.addEventListener('click', rememberLink, true);
    return () => {
      root?.removeEventListener('click', rememberLink, true);
      const position = departure?.href === window.location.href ? departure : null;
      const open = [];
      main?.querySelectorAll('details').forEach((el, i) => { if (el.open) open.push(i); });
      cache.set(entry, {
        top: position?.top ?? pageTop(),
        start: position?.start ?? main?.offsetTop ?? 0,
        fromBottom: position?.fromBottom,
        open,
      });
      if (cache.size > 50) cache.delete(cache.keys().next().value);
    };
  }, [pathname, search, hash, key, navigation]);
  return null;
}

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
  // В превью управляем историей сами, включая горизонтальные ленты на главной.
  useLayoutEffect(() => {
    if (!isShowroomPreview() || !('scrollRestoration' in window.history)) return;
    const previous = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    return () => { window.history.scrollRestoration = previous; };
  }, []);
  useLayoutEffect(() => {
    if (hash || isShowroomPreview()) return;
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
              {isShowroomPreview() && <PagePosition />}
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
