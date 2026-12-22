// При наличии отдельной нижней строки страницу прокручивает область над ней.
// После выбора пользователя прокрутка снова принадлежит окну.
export function pageViewport() {
  const pane = document.querySelector('[data-page-scroll]');
  return pane?.scrollTo ? pane : document.documentElement;
}

export function pageTop() {
  const viewport = pageViewport();
  return viewport === document.documentElement ? window.scrollY : viewport.scrollTop;
}

export function scrollPage(options) {
  const viewport = pageViewport();
  (viewport === document.documentElement ? window : viewport).scrollTo(options);
}

export function onPageScroll(handler) {
  // Слушатель остаётся активным при смене области прокрутки, но не реагирует на карусели.
  function onScroll(event) {
    if (event.target === document || event.target === window || event.target.hasAttribute?.('data-page-scroll')) handler();
  }
  window.addEventListener('scroll', onScroll, { capture: true, passive: true });
  return () => window.removeEventListener('scroll', onScroll, true);
}
