import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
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

function Notice({ onChoose, onConfigure }) {
  const panel = useRef(null);

  // На главной весь кадр ролика должен помещаться под шапкой и уведомлением.
  useLayoutEffect(() => {
    const element = panel.current;
    const style = document.documentElement.style;
    const measure = () => style.setProperty('--sr-cookie-height', element.offsetHeight + 'px');
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(element);
    if (!observer) window.addEventListener('resize', measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
      style.removeProperty('--sr-cookie-height');
    };
  }, []);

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

export function CookieNotice() {
  const consent = useContext(CookieContext);
  return consent && !consent.choice
    ? <Notice onChoose={consent.choose} onConfigure={consent.configure} />
    : null;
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

  useEffect(() => {
    // Политика открывается в новой вкладке, где посетитель тоже может сделать выбор.
    function refresh() {
      if (!inMemory.current) setChoice(readChoice());
    }
    window.addEventListener('focus', refresh);
    window.addEventListener('pageshow', refresh);
    return () => {
      window.removeEventListener('focus', refresh);
      window.removeEventListener('pageshow', refresh);
    };
  }, []);

  function choose(value) {
    inMemory.current = !saveChoice(value);
    setChoice(value);
    setEditing(false);
  }

  return <CookieContext.Provider value={{ choice, choose, configure: () => setEditing(true) }}>
    {children}
    {editing && <Preferences key={choice} choice={choice} onChoose={choose} onClose={() => setEditing(false)} />}
  </CookieContext.Provider>;
}
