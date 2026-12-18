// Подборка и способы оформить по ней запрос на коммерческое предложение.
import './pages.css';
import { useRef } from 'react';
import { isShowroomPreview } from '../demo/demo.js';
import { useKp } from '../kp/index.js';
import { KpList } from '../request/KpList.jsx';
import { Quiz } from '../request/Quiz.jsx';
import { Container } from '../ui/layout.jsx';
import { useVariant } from '../variants/VariantContext.jsx';
import { usePageTitle } from './parts/usePageTitle.js';

export default function RequestPage() {
  const { id, ui, module } = useVariant();
  const { count } = useKp();
  const formsRef = useRef(null);
  const quoteForms = isShowroomPreview() && module.QuoteForms;
  const Forms = quoteForms || Quiz;
  usePageTitle('Запрос КП');
  function goToForms() {
    formsRef.current?.scrollIntoView({ block: 'start' });
    formsRef.current?.focus({ preventScroll: true });
  }
  return (
    <main className="page page-request">
      <Container className="pt-8 md:pt-12">
        <ui.PageHeader
          title="Запрос КП"
          lead={quoteForms ? (count ? 'Проверьте товары и количество.' : 'Для быстрого запроса достаточно имени и телефона или почты.') : 'Соберите подборку товаров и оставьте заявку: подберём оборудование и подготовим коммерческое предложение.'}
          breadcrumbs={[{ label: 'Главная', to: `/${id}` }, { label: 'Запрос КП' }]}
        />
      </Container>
      <Container className="grid gap-12 py-8 md:py-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16">
        <ui.Reveal className="min-w-0">
          <KpList onRequest={quoteForms ? goToForms : undefined} />
        </ui.Reveal>
        <div ref={formsRef} tabIndex={-1} className="min-w-0 scroll-mt-[calc(var(--sr-header-h,5rem)+1rem)]">
          <Forms />
        </div>
      </Container>
    </main>
  );
}
