import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { searchSite } from '../../core/catalog/site-search.js';
import { fullSearchEntries } from './search-entries.js';
import { Directory, PageLinks } from './Directory.jsx';

export default function SearchPage() {
  const [params, setParams] = useSearchParams();
  const term = params.get('q') ?? '';
  const [draft, setDraft] = useState(term);
  useEffect(() => setDraft(term), [term]);
  const result = useMemo(() => searchSite(term, fullSearchEntries, fullSearchEntries.length), [term]);
  const batch = 30;
  const limit = Math.max(1, Math.min(Number.parseInt(params.get('page'), 10) || 1, Math.ceil(result.length / batch))) * batch;
  const links = useMemo(() => result.slice(0, limit).map(p => ({
    title: p.title, caption: p.kind, to: '/showroom' + p.path,
  })), [result, limit]);
  return <Directory title="Поиск по сайту">
    <form className="sr-directory-search" role="search" aria-label="Результаты поиска" onSubmit={e => {
      e.preventDefault(); setParams(draft.trim() ? { q: draft.trim() } : {});
    }}>
      <input type="search" aria-label="Что найти" placeholder="Название раздела, товара или модели" value={draft} onChange={e => setDraft(e.target.value)} />
      <button className="sr-btn sr-btn--primary sr-btn--md">Найти</button>
    </form>
    {term && <p role="status">{result.length ? 'Найдено по запросу «' + term + '» - ' + result.length : 'По запросу «' + term + '» ничего не найдено. Попробуйте название раздела или часть модели.'}</p>}
    <PageLinks items={links} />
    {result.length > limit && <button className="sr-btn sr-btn--secondary sr-btn--md sr-search-more" type="button"
      onClick={() => setParams({ q: term, page: String(limit / batch + 1) }, { replace: true, preventScrollReset: true })}>
      Показать ещё {Math.min(batch, result.length - limit)}
    </button>}
  </Directory>;
}
