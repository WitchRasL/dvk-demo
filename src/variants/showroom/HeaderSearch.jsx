import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { ArrowRight, LayoutGrid, Search } from 'lucide-react';
import { useCity } from '../../core/city/index.js';
import { getCompany, loadSiteSearch, museumRouteFor, primarySearchEntries, searchHost, searchSite } from '../../core/catalog/index.js';
import { isShowroomPreview } from '../../core/demo/demo.js';
import { useMediaQuery } from '../../core/hooks/media.js';
import { SectionLink } from './navigation.jsx';
import { fullSearchEntries, homeSearchEntries } from './search-entries.js';
import { BackToTop } from './BackToTop.jsx';
import { CallbackPhone } from './QuickRequest.jsx';

export function HeaderSearch({ onCatalogClick }) {
  const { city } = useCity();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const preview = isShowroomPreview();
  const compact = useMediaQuery('(max-width: 409px), (min-width: 1100px) and (max-width: 1620px)');
  const home = pathname === '/' || pathname.replace(/\/$/, '') === '/showroom';
  const id = useId();
  const field = useRef(null);
  const form = useRef(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(null);
  const [unavailable, setUnavailable] = useState(false);
  const host = searchHost(city);
  const action = preview ? '#/showroom/search' : host + '/search/';
  const term = query.trim();
  const resultsRoute = '/showroom/search?q=' + encodeURIComponent(term);
  const entries = useMemo(() => {
    if (preview) return fullSearchEntries;
    const available = index ?? primarySearchEntries;
    return home ? homeSearchEntries.concat(available) : available;
  }, [home, index, preview]);
  const results = useMemo(() => searchSite(term, entries), [term, entries]);
  const visible = open && Boolean(term);
  const tollFree = getCompany().tollFreePhone;

  useEffect(() => {
    if (!visible) return;
    function closeOutside(event) {
      if (!form.current?.contains(event.target)) setOpen(false);
    }
    function close() { setOpen(false); }
    document.addEventListener('pointerdown', closeOutside, true);
    document.addEventListener('focusin', closeOutside);
    window.addEventListener('blur', close);
    return () => {
      document.removeEventListener('pointerdown', closeOutside, true);
      document.removeEventListener('focusin', closeOutside);
      window.removeEventListener('blur', close);
    };
  }, [visible]);

  function activate() {
    setOpen(true);
    if (!preview && !index) loadSiteSearch().then(data => { setIndex(data); setUnavailable(false); })
      .catch(() => setUnavailable(true));
  }
  function handleKey(event) {
    if (event.key === 'Escape' && visible) {
      event.preventDefault();
      event.stopPropagation();
      field.current.focus();
      setOpen(false);
      return;
    }
    if (!term || !['ArrowDown', 'ArrowUp'].includes(event.key)) return;
    event.preventDefault();
    if (!visible) { activate(); return; }
    const links = Array.from(form.current.querySelectorAll('.sr-search-results a'));
    const at = links.indexOf(document.activeElement);
    const next = event.key === 'ArrowDown' ? Math.min(at + 1, links.length - 1) : at < 0 ? links.length - 1 : at - 1;
    (links[next] ?? field.current).focus();
  }
  return <div className="sr-header__search-area">
    {preview && <Link to="/showroom/catalog/" onClick={onCatalogClick} className="sr-btn sr-btn--primary sr-btn--sm sr-catalog-shortcut">
      <LayoutGrid size={16} aria-hidden="true" />Каталог
    </Link>}
    <form ref={form} className="sr-site-search" role="search" aria-label="Поиск по сайту" action={action} method="get"
      onSubmit={event => {
        if (!term) { event.preventDefault(); field.current.value = ''; setQuery(''); field.current.reportValidity(); }
        else if (preview) { event.preventDefault(); setOpen(false); navigate(resultsRoute); }
        else field.current.value = term;
      }} onKeyDown={handleKey}>
      <input ref={field} type="search" name="q" value={query} enterKeyHint="search" aria-label="Поиск по сайту" placeholder={compact ? 'Поиск' : 'Поиск по сайту'}
        autoComplete="off" maxLength={200} required aria-controls={visible ? id : undefined}
        onFocus={activate} onClick={activate} onChange={event => { setQuery(event.target.value); setOpen(true); if (!index && !open) activate(); }} />
      <button type="submit" aria-label="Найти"><Search size={19} aria-hidden="true" /></button>
      {visible && <div id={id} className="sr-search-results" role="region" aria-label="Подсказки поиска">
        {results.length > 0 && <span className="sr-only" role="status">Найденные ссылки доступны ниже. Для выбора используйте стрелки.</span>}
        {results.length > 0 ? <ul>
          {results.map(item => {
            const label = <><span>{item.title}</span><small>{item.kind}</small></>;
            const route = preview && !item.path.startsWith('#') ? '/showroom' + item.path : museumRouteFor(host + item.path);
            if (route) return <li key={item.path}><Link to={route} onClick={() => setOpen(false)}>{label}</Link></li>;
            return <li key={item.path}>{item.path.startsWith('#')
              ? <SectionLink targetId={item.path.slice(1)} to={'/showroom' + item.path} onClick={() => setOpen(false)}>{label}</SectionLink>
              : <a href={host + item.path}>{label}</a>}</li>;
          })}
        </ul> : <p role="status">{preview || index ? 'Совпадений не найдено' : unavailable ? 'Полный поиск доступен по ссылке ниже' : 'Ищем на сайте…'}</p>}
        {preview ? <Link to={resultsRoute} onClick={() => setOpen(false)} className="sr-search-all">Все результаты <ArrowRight size={16} aria-hidden="true" /></Link>
          : <a href={action + '?q=' + encodeURIComponent(term)} className="sr-search-all">Все результаты <ArrowRight size={16} aria-hidden="true" /></a>}
      </div>}
    </form>
    <BackToTop inHeader />
    {tollFree && <CallbackPhone phone={tollFree} className="sr-header__toll-free tabular" />}
  </div>;
}
