import { useEffect, useRef, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { prefersReducedMotion, useMediaQuery } from '../../core/hooks/media.js';

// В узкой вёрстке у страницы нет поля для плавающей кнопки. Используем строку поиска в шапке.
export function BackToTop({ privacy, inHeader = false }) {
  const narrow = useMediaQuery('(max-width: 1099px)');
  if (narrow !== inHeader) return null;
  return <ScrollButton privacy={privacy} />;
}

function ScrollButton({ privacy }) {
  const button = useRef(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const updateVisibility = () => setVisible(window.scrollY > 0);
    updateVisibility();
    window.addEventListener('scroll', updateVisibility, { passive: true });
    return () => window.removeEventListener('scroll', updateVisibility);
  }, []);

  useEffect(() => {
    if (!privacy) return;
    const control = button.current;
    const link = privacy.current;
    const footer = link.closest('footer');
    const alignToPrivacy = () => {
      // Отступ от конца страницы до середины ссылки одинаков в любой точке прокрутки.
      const rect = link.getBoundingClientRect();
      const centerFromBottom = footer.getBoundingClientRect().bottom - rect.bottom + rect.height / 2;
      const inset = centerFromBottom - control.getBoundingClientRect().height / 2;
      control.style.setProperty('--sr-back-to-top-inset', inset + 'px');
    };
    alignToPrivacy();
    window.addEventListener('resize', alignToPrivacy);
    const resize = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(alignToPrivacy) : null;
    for (const element of [footer, link, control]) resize?.observe(element, { box: 'border-box' });
    return () => {
      window.removeEventListener('resize', alignToPrivacy);
      resize?.disconnect();
    };
  }, [privacy]);

  function backToTop() {
    document.getElementById('sr-page-start')?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'instant' : 'smooth' });
  }

  return (
    <button ref={button} type="button" className="sr-back-to-top" data-visible={visible || undefined} disabled={!visible}
      aria-label="Наверх" title="Наверх" onClick={backToTop}>
      <ArrowUp size={19} aria-hidden="true" />
    </button>
  );
}
