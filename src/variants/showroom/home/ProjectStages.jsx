import { useLayoutEffect, useRef } from 'react';
import { getCycleStep } from '../../../core/catalog/index.js';
import { useTabs } from '../../../core/hooks/useTabs.js';
import { HERO_CALLOUTS } from '../hero-config.js';

import { SectionMark } from '../ui.jsx';

const labels = { measure: 'Замер', design: 'Дизайн-проект', production: 'Производство', install: 'Монтаж' };
const stages = HERO_CALLOUTS.map(({ id, title, text }) => ({
  id, label: labels[id], ...(getCycleStep(id)?.overview ?? { title, text }),
}));
const stageNumber = value => String(value).padStart(2, '0');

export function ProjectStages() {
  const { selected, select, listProps, tabProps, panelProps } = useTabs({ count: stages.length, orientation: 'horizontal' });
  const listRef = useRef(null);
  const gesture = useRef(null);

  useLayoutEffect(() => {
    const list = listRef.current;
    const buttons = list.querySelectorAll('[role="tab"]');
    function alignTrack() {
      const centers = Array.from(buttons, button => button.offsetLeft + button.offsetWidth / 2);
      const first = centers[0];
      const length = centers.at(-1) - first;
      if (!length) return;
      list.style.setProperty('--track-start', first + 'px');
      list.style.setProperty('--track-length', length + 'px');
      list.style.setProperty('--track-progress', (centers[selected] - first) / length);
    }
    alignTrack();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(alignTrack);
    observer.observe(list);
    return () => observer.disconnect();
  }, [selected]);

  function startSwipe(event) {
    gesture.current = event.isPrimary && event.pointerType !== 'mouse'
      ? { id: event.pointerId, x: event.clientX, y: event.clientY }
      : null;
  }
  function finishSwipe(event) {
    const start = gesture.current;
    gesture.current = null;
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) < 38 || Math.abs(dx) < 1.5 * Math.abs(dy)) return;
    const next = selected + (dx < 0 ? 1 : -1);
    if (next >= 0 && next < stages.length) select(next);
  }

  return (
    <div className="v2-process">
      <div className="v2-process-inner">
        <div className="v2-process-heading">
          <div className="sr-section-identity"><h2 className="v2-process-title" id="v2-process-title">Как мы работаем</h2><SectionMark /></div>
          <span className="v2-stage-count tabular" aria-hidden="true">
            {stageNumber(selected + 1)} / {stageNumber(stages.length)}
          </span>
        </div>
        <div ref={listRef} className="v2-stage-tabs" {...listProps} aria-labelledby="v2-process-title">
          {stages.map(({ id, label }, index) => {
            const [word, suffix] = label.split('-');
            return (
              <button key={id} {...tabProps(index)} aria-label={label}>
                <span className="v2-stage-dot" aria-hidden="true" />
                <span className="v2-stage-label">{word}{suffix && <>-<span className="v2-stage-word">{suffix}</span></>}</span>
              </button>
            );
          })}
        </div>
        <div
          className="v2-stage-detail"
          {...panelProps}
          onPointerDown={startSwipe}
          onPointerUp={finishSwipe}
          onPointerCancel={() => { gesture.current = null; }}
        >
          {stages.map((stage, index) => (
            <div className="v2-stage-copy" key={stage.id} aria-hidden={index !== selected}>
              <h3>{stage.title}</h3>
              <p>{stage.text}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
