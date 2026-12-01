import { getCompany } from '../../../core/catalog/index.js';
import { useLitOnView } from '../light.js';
import { SectionHeading } from '../ui.jsx';

const TITLE = (
  <>
    Полный цикл: от замера до <em>монтажа</em>
  </>
);
const LEAD = 'Пять шагов у одной компании: выезд на замер, дизайн-проект, своё производство, доставка своим транспортом и монтаж.';

function StepNumber({ index, total }) {
  return (
    <span className="sr-cycle__num tabular" aria-hidden="true">
      {String(index + 1).padStart(2, '0')}
      <span>/{String(total).padStart(2, '0')}</span>
    </span>
  );
}

function ListStep({ step, index, total }) {
  const [ref, lit] = useLitOnView({ threshold: 0.6, rootMargin: '0px 0px -20% 0px' });
  return (
    <li ref={ref} className="sr-cycle__item" data-lit={lit || undefined}>
      <span className="sr-cycle__dot" aria-hidden="true" />
      <StepNumber index={index} total={total} />
      <h3 className="sr-cycle__title">
        <span className="sr-only">Шаг {index + 1}. </span>
        {step.title}
      </h3>
      <p className="sr-cycle__text">{step.text}</p>
    </li>
  );
}

/** Все этапы доступны при обычной прокрутке. */
function ListCycle({ steps }) {
  return (
    <div className="sr-wrap sr-cycle__layout sr-cycle__layout--list">
      <SectionHeading id="sr-cycle-title" title={TITLE} lead={LEAD} className="sr-cycle__heading" />
      <ol className="sr-cycle__list">
        {steps.map((step, index) => (
          <ListStep key={step.id} step={step} index={index} total={steps.length} />
        ))}
      </ol>
    </div>
  );
}

export function Cycle() {
  const steps = getCompany().cycle ?? [];
  if (!steps.length) return null;
  return (
    <section className="sr-screen sr-cycle" aria-labelledby="sr-cycle-title">
      <ListCycle steps={steps} />
    </section>
  );
}
