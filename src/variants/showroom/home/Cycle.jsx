import { onPageScroll, pageViewport } from '../../../core/layout/page-scroll.js';
import { useLayoutEffect, useRef, useState } from 'react';
import { getCompany } from '../../../core/catalog/index.js';
import { usePrefersReducedMotion } from '../../../core/hooks/media.js';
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

function ListStep({ step, index, total, lit }) {
  return (
    <li id={'sr-step-' + step.id} className="sr-cycle__item" data-lit={lit || undefined}>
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
  const listRef = useRef(null);
  const reducedMotion = usePrefersReducedMotion();
  const [litCount, setLitCount] = useState(0);

  useLayoutEffect(() => {
    if (reducedMotion) return;
    const list = listRef.current;
    const dots = Array.from(list.querySelectorAll('.sr-cycle__dot'));
    let frame = 0;
    function measure() {
      frame = 0;
      const bounds = list.getBoundingClientRect();
      const height = pageViewport().clientHeight;
      if (bounds.top > height || bounds.bottom < 0) {
        setLitCount(bounds.bottom < 0 ? dots.length : 0);
        return;
      }
      const boxes = dots.map(dot => dot.getBoundingClientRect());
      const left = boxes[0].left;
      const span = Math.max(...boxes.map(box => box.left)) - left;
      // В многорядной сетке последний огонь ряда загорается раньше первого огня следующего.
      const rowGaps = boxes.slice(1).map((box, i) => box.top - boxes[i].top).filter(gap => gap > 1);
      const stagger = Math.min(height * .36, ...rowGaps.map(gap => gap * .6));
      const next = boxes.findIndex(box => {
        const column = span > 1 ? (box.left - left) / span : 0;
        return box.top + box.height / 2 > height * .78 - stagger * column;
      });
      setLitCount(next === -1 ? dots.length : next);
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(measure);
    }
    measure();
    const stopScroll = onPageScroll(schedule);
    window.addEventListener('resize', schedule);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(schedule);
    observer?.observe(list);
    return () => {
      stopScroll();
      window.removeEventListener('resize', schedule);
      observer?.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [steps, reducedMotion]);
  return (
    <div className="sr-wrap sr-cycle__layout sr-cycle__layout--list">
      <SectionHeading id="sr-cycle-title" title={TITLE} lead={LEAD} className="sr-cycle__heading" />
      <ol ref={listRef} className="sr-cycle__list">
        {steps.map((step, index) => (
          <ListStep key={step.id} step={step} index={index} total={steps.length} lit={reducedMotion || index < litCount} />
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
