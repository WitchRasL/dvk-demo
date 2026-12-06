import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { searchSite } from '../../core/catalog/site-search.js';
import { fullSearchEntries } from './search-entries.js';
import { Directory, PageLinks } from './Directory.jsx';

export default function SearchPage() {
  const [params, setParams] = useSearchParams();
  const term = params.get('q') ?? '';
  const [draft, setDraft] = useState(term);
  useEffect(() => setDraft(term), [term]);
  const result = searchSite(term, fullSearchEntries, fullSearchEntries.length);
  return <Directory title="Поиск по сайту">
    <form className="sr-directory-search" role="search" aria-label="Результаты поиска" onSubmit={e => {
      e.preventDefault(); setParams(draft.trim() ? { q: draft.trim() } : {});
    }}>
      <input type="search" aria-label="Что найти" placeholder="Название раздела, товара или модели" value={draft} onChange={e => setDraft(e.target.value)} />
      <button className="sr-btn sr-btn--primary sr-btn--md">Найти</button>
    </form>
    {term && <p role="status">{result.length ? 'Найдено по запросу «' + term + '» — ' + result.length : 'По запросу «' + term + '» ничего не найдено. Попробуйте название раздела или часть модели.'}</p>}
    <PageLinks items={result.map(p => ({ title: p.title, caption: p.kind, to: '/showroom' + p.path }))} />
  </Directory>;
}
