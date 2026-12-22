import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { pageTop, scrollPage } from '../../core/layout/page-scroll.js';
import { PRIVACY_URL } from './QuickRequest.jsx';
import { Button } from './ui.jsx';
import './cookies.css';

const cookieName = 'dvk_v4_consent';
const choiceDays = 180;
const lifetime = choiceDays * 24 * 60 * 60;
const CookieContext = createContext(null);

// Не делим выбор с другими версиями демонстрационного сайта на том же домене.
function readChoice() {
  try {
    const prefix = cookieName + '=';
    const value = document.cookie.split(';').map(part => part.trim())
      .find(part => part.startsWith(prefix))?.slice(prefix.length);
    return value === 'necessary' || value === 'all' ? value : null;
  } catch {
    return null;
  }
}

function saveChoice(value) {
  try {
    const secure = location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${cookieName}=${value}; Path=${import.meta.env.BASE_URL}; Max-Age=${lifetime}; SameSite=Lax${secure}`;
    return readChoice() === value;
  } catch {
    return false;
  }
}

function PolicyLink({ compact = false }) {
  const title = compact ? 'Подробнее в Политике конфиденциальности' : 'Политика конфиденциальности';
  return <a className="sr-cookie-policy" href={PRIVACY_URL} target="_blank" rel="noopener noreferrer"
    aria-label={title + ' (откроется в новой вкладке)'}>
    {compact ? 'Подробнее' : title}
  </a>;
}

function Notice({ viewport, onChoose, onConfigure }) {
  const panel = useRef(null);

  // Высота нужна ролику, меню и кнопке возврата. Размер строки задаёт сама вёрстка.
  useLayoutEffect(() => {
    const element = panel.current;
    const pane = viewport.current;
    const style = pane.style;
    // Page Down и End работают до первого клика, не забирая фокус у полей или ссылок.
    if (pane.scrollTo && document.activeElement === document.body) pane.focus({ preventScroll: true });
    const measure = () => {
      style.setProperty('--sr-cookie-height', element.offsetHeight + 'px');
      style.setProperty('--sr-page-scrollbar', (pane.offsetWidth - pane.clientWidth) + 'px');
    };
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(element, { box: 'border-box' });
    observer?.observe(pane);
    if (!observer) window.addEventListener('resize', measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
      style.removeProperty('--sr-cookie-height');
      style.removeProperty('--sr-page-scrollbar');
    };
  }, [viewport]);

  return (
    <section ref={panel} className="sr-cookie-notice" aria-label="Файлы cookie">
      <div className="sr-cookie-inner">
        <p>
          Cookie сохраняют настройки. Аналитика — только с&nbsp;вашего согласия.{' '}
          <PolicyLink compact />
        </p>
        <div className="sr-cookie-actions">
          <Button size="sm" onClick={() => onChoose('all')}>Принять все</Button>
          <Button size="sm" variant="secondary" onClick={() => onChoose('necessary')}>Только необходимые</Button>
        </div>
        <button type="button" className="sr-cookie-configure" aria-haspopup="dialog" onClick={onConfigure}>
          <SlidersHorizontal size={16} aria-hidden="true" /> Настроить
        </button>
      </div>
    </section>
  );
}

function Preferences({ choice, onChoose, onClose }) {
  const dialog = useRef(null);
  const [analytics, setAnalytics] = useState(choice === 'all');

  useLayoutEffect(() => {
    const element = dialog.current;
    if (element.showModal) element.showModal();
    else element.setAttribute('open', '');
    return () => element.close?.();
  }, []);

  return (
    <dialog ref={dialog} className="sr-cookie-dialog" aria-labelledby="sr-cookie-title"
      onCancel={onClose} onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="sr-cookie-settings">
        <div className="sr-cookie-heading">
          <h2 id="sr-cookie-title">Настройки cookie</h2>
          <button type="button" aria-label="Закрыть настройки cookie" onClick={onClose}>
            <X size={21} aria-hidden="true" />
          </button>
        </div>
        <div className="sr-cookie-option">
          <strong>Необходимые</strong>
          <span className="sr-cookie-required">Всегда включены</span>
          <span>Сайт запоминает город, товары в запросе КП и черновик заявки. Настройки cookie сохраняются на {choiceDays} дней.</span>
        </div>
        <label className="sr-cookie-option">
          <strong>Аналитические</strong>
          <input type="checkbox" checked={analytics} onChange={event => setAnalytics(event.target.checked)}
            aria-label="Аналитические cookie" aria-describedby="sr-cookie-analytics" />
          <span id="sr-cookie-analytics">Разрешить сбор статистики посещений, чтобы узнать, какие разделы сайта наиболее полезны.</span>
        </label>
        <PolicyLink />
        <div className="sr-cookie-actions">
          <Button size="sm" onClick={() => onChoose(analytics ? 'all' : 'necessary')}>Сохранить выбор</Button>
          <Button size="sm" variant="secondary" onClick={onClose}>Отмена</Button>
        </div>
      </div>
    </dialog>
  );
}

export function CookieSettings() {
  const consent = useContext(CookieContext);
  return consent && (
    <button type="button" className="sr-cookie-reopen" aria-haspopup="dialog" onClick={consent.configure}>
      Настройки cookie
    </button>
  );
}

export function CookieConsent({ children }) {
  const [choice, setChoice] = useState(readChoice);
  const [editing, setEditing] = useState(false);
  const inMemory = useRef(false);
  const position = useRef(null);
  const viewport = useRef(null);

  const changeChoice = useCallback(value => {
    if (Boolean(choice) !== Boolean(value)) {
      const top = pageTop();
      const hero = document.querySelector('.sr-hero');
      position.current = { top, hero, height: hero?.offsetHeight ?? 0 };
    }
    setChoice(value);
  }, [choice]);

  // Переключаем прокрутку до отрисовки кадра, сохраняя место чтения и состояние форм.
  useLayoutEffect(() => {
    if (!position.current) return;
    const { top, hero, height } = position.current;
    position.current = null;
    const delta = top && hero?.isConnected ? hero.offsetHeight - height : 0;
    scrollPage({ top: Math.max(0, top + delta), behavior: 'instant' });
  }, [choice]);

  useEffect(() => {
    // Политика открывается в новой вкладке, где посетитель тоже может сделать выбор.
    function refresh() {
      if (!inMemory.current) changeChoice(readChoice());
    }
    window.addEventListener('focus', refresh);
    window.addEventListener('pageshow', refresh);
    return () => {
      window.removeEventListener('focus', refresh);
      window.removeEventListener('pageshow', refresh);
    };
  }, [changeChoice]);

  function choose(value) {
    inMemory.current = !saveChoice(value);
    changeChoice(value);
    setEditing(false);
  }

  const configure = () => setEditing(true);
  return <CookieContext.Provider value={{ configure }}>
    <div ref={viewport} className="sr-page-viewport" data-page-scroll={!choice || undefined}
      tabIndex={choice ? undefined : -1}>
      {children}
    </div>
    {!choice && <Notice viewport={viewport} onChoose={choose} onConfigure={configure} />}
    {editing && <Preferences key={choice} choice={choice} onChoose={choose} onClose={() => setEditing(false)} />}
  </CookieContext.Provider>;
}
