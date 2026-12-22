// Главная «Шоурума»: ночной шоурум ДВК, где свет витрин и есть интерфейс.
// Раздел вопросов следует за письмами заказчиков и ведёт к формам заявки.
import { pageTop, scrollPage } from '../../core/layout/page-scroll.js';
import { useLayoutEffect, useMemo, useRef } from 'react';
import { useLocation, useNavigationType, useOutletContext } from 'react-router';
import '../../core/pages/pages.css';
import { usePageTitle } from '../../core/pages/parts/usePageTitle.js';
import { Bento } from './home/Bento.jsx';
import { Cycle } from './home/Cycle.jsx';
import { Faq } from './home/Faq.jsx';
import { Hero } from './home/Hero.jsx';
import { Industries } from './home/Industries.jsx';
import { followMapAnchor } from './home/ClientGeography.jsx';
import { Projects } from './home/Projects.jsx';
import { RequestScreen } from './home/RequestScreen.jsx';
import { Showcase } from './home/Showcase.jsx';
import { Trust } from './home/Trust.jsx';
import { TWEAKS_ENABLED, TweaksProvider } from './tweaks/store.jsx';
import { TweaksPanel } from './tweaks/TweaksPanel.jsx';

// В истории может быть несколько посещений главной с разными местами остановки.
function useHomePosition(main) {
  const { hash, key } = useLocation();
  const navigation = useNavigationType();
  const cache = useOutletContext();
  // У прямых переходов по якорям браузер может оставить один и тот же ключ default.
  const entry = key + hash;
  const saved = useMemo(() => navigation === 'POP' ? cache?.get(entry) : null, [cache, entry, navigation]);
  useLayoutEffect(() => {
    const home = main.current;
    // Уведомление меняет высоту ролика. Позиции ссылок зависят от нижней границы первого экрана.
    const afterHero = () => home.offsetTop + (home.firstElementChild?.offsetHeight ?? 0);
    const rails = home.querySelectorAll('.sr-industries__tabs, .sr-showcase__list, .sr-projects__grid');
    let stopFollowing;
    if (saved) {
      rails.forEach((list, i) => { list.scrollLeft = saved.left[i] ?? 0; });
      const top = saved.top > 0 ? Math.max(0, saved.top + afterHero() - saved.start) : 0;
      scrollPage({ top, left: 0, behavior: 'instant' });
    } else if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ block: 'start', behavior: 'instant' });
        if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
        if (hash === '#geography') stopFollowing = followMapAnchor(target);
      }
    } else if (cache) {
      scrollPage({ top: 0, left: 0, behavior: 'instant' });
    }
    return () => {
      stopFollowing?.();
      if (!cache) return;
      // Снимаем координаты до удаления узлов и сброса прокрутки следующей страницей.
      const activeIndex = (selector, attribute) =>
        [...home.querySelectorAll(selector)].findIndex(node => node.getAttribute(attribute) === 'true');
      cache.set(entry, {
        top: pageTop(),
        start: afterHero(),
        left: Array.from(rails, list => list.scrollLeft),
        industry: activeIndex('.sr-industries__tab', 'aria-selected'),
        question: activeIndex('.sr-faq__item button', 'aria-expanded'),
      });
      if (cache.size > 50) cache.delete(cache.keys().next().value);
    };
  }, [cache, entry, hash, main, saved]);
  return saved;
}

export function Home() {
  usePageTitle('Проектируем, производим и монтируем · V3');
  const main = useRef(null);
  const saved = useHomePosition(main);
  return (
    // Твики — инструмент отбора фото на этапе согласования; панель есть только при локальной работе.
    <TweaksProvider>
      <main ref={main} className="page page-home sr-home">
        <Hero />
        <Bento />
        <Cycle />
        <Industries initial={saved?.industry} />
        <Showcase />
        <Projects />
        <Trust />
        <Faq initial={saved?.question} />
        <RequestScreen />
      </main>
      {TWEAKS_ENABLED ? <TweaksPanel /> : null}
    </TweaksProvider>
  );
}
