import { onPageScroll } from '../../core/layout/page-scroll.js';
import { useEffect, useRef } from 'react';
import { useFinePointer, usePrefersReducedMotion } from '../../core/hooks/media.js';

export function CursorLight() {
  const ref = useRef(null);
  const fine = useFinePointer();
  const reducedMotion = usePrefersReducedMotion();
  useEffect(() => {
    if (!fine || reducedMotion) return;
    const lamp = ref.current;
    const stage = lamp.parentElement;
    let frame = 0;
    let x = 0;
    let y = 0;
    function move(event) {
      if (event.pointerType === 'touch') { hide(); return; }
      x = event.clientX;
      y = event.clientY;
      if (!frame) frame = requestAnimationFrame(() => {
        lamp.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        lamp.dataset.visible = '';
        frame = 0;
      });
    }
    function hide() {
      cancelAnimationFrame(frame);
      frame = 0;
      delete lamp.dataset.visible;
    }
    stage.addEventListener('pointermove', move, { passive: true });
    stage.addEventListener('pointerleave', hide);
    document.addEventListener('keydown', hide);
    window.addEventListener('blur', hide);
    const stopScroll = onPageScroll(hide);
    return () => {
      hide();
      stage.removeEventListener('pointermove', move);
      stage.removeEventListener('pointerleave', hide);
      document.removeEventListener('keydown', hide);
      window.removeEventListener('blur', hide);
      stopScroll();
    };
  }, [fine, reducedMotion]);
  return <span ref={ref} className="sr-site-light" aria-hidden="true" />;
}
