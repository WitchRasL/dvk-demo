import { useLayoutEffect, useRef } from 'react';
import { frameToStage } from '../hero-config.js';

// Points on the canopy, glazing and plinth measured in the wide shot at 0, 2.4, 4.8 and 7.2 s.
// The second half of the film retraces the same camera path.
const tracks = {
  measure: [[.580, .405], [.528, .405], [.480, .405], [.437, .405]],
  design: [[.760, .550], [.736, .549], [.691, .548], [.657, .545]],
  production: [[.895, .708], [.892, .716], [.875, .725], [.870, .738]],
  install: [[.821, .385], [.802, .382], [.797, .381], [.798, .378]],
};
// When cover crops the outer case, use the matching joint on the front-facing case for the whole shot.
const innerTracks = {
  measure: tracks.measure,
  design: [[.581, .567], [.528, .570], [.480, .575], [.437, .578]],
  production: [[.649, .809], [.600, .810], [.563, .799], [.524, .788]],
  install: [[.580, .331], [.528, .335], [.480, .340], [.437, .344]],
};
const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

function reveal(seconds, duration) {
  const t = clamp(seconds / duration, 0, 1);
  return t * t * (3 - 2 * t);
}

function cameraPoint(track, fraction) {
  const position = clamp(1 - Math.abs(2 * fraction - 1), 0, 1) * (track.length - 1);
  const index = Math.min(Math.floor(position), track.length - 2);
  const blend = position - index;
  const [x, y] = track[index];
  return { x: x + (track[index + 1][0] - x) * blend, y: y + (track[index + 1][1] - y) * blend };
}

export function FilmCallout({ note, video, clock, portrait }) {
  const layer = useRef(null);
  const card = useRef(null);
  const pin = useRef(null);
  const line = useRef(null);

  useLayoutEffect(() => {
    if (!note || !video.current) return;
    const film = video.current;
    const overlay = layer.current;
    const label = card.current;
    const anchor = pin.current;
    const leader = line.current;
    const stage = overlay.closest('.v3-stage');
    const copy = stage.querySelector('.v3-copy');
    const control = stage.querySelector('.v3-film-toggle');
    let bounds;
    let frame;
    function draw(time) {
      if (!bounds || !Number.isFinite(film.duration) || film.duration <= 0) return;
      const fraction = time / film.duration;
      const progress = (clock.current.lap + fraction) / 2;
      const elapsed = (progress - note.from) * 2 * film.duration;
      const remaining = (note.to - progress) * 2 * film.duration;
      const stem = reveal(elapsed - .07, .28);
      const caption = reveal(elapsed - .19, .34);
      const shot = cameraPoint(bounds.track, fraction);
      // The portrait file contains the entire wide shot at its top, above a colour extension.
      const point = portrait ? shot : frameToStage(shot, bounds);
      const { width, height, cardWidth, cardHeight, minLeft, minTop, controlLeft, controlBottom } = bounds;
      const x = point.x * width;
      const y = point.y * height;
      const margin = portrait ? 10 : 16;
      const arm = clamp(width * .034, 18, 54);
      const spaceOnRight = note.id === 'measure' && !portrait && x + arm + cardWidth <= width - margin;
      const left = clamp(spaceOnRight ? x + arm : x - arm - cardWidth, minLeft, width - margin - cardWidth);
      const below = note.id === 'measure' || note.id === 'install';
      const minY = left + cardWidth + 8 > controlLeft ? controlBottom : minTop;
      const top = clamp(below ? y + arm * .62 : y - cardHeight - arm * .6,
        minY, height - margin - cardHeight);
      const endX = clamp(x, left + 10, left + cardWidth - 10);
      const endY = top > y ? top : top + cardHeight;
      const dx = endX - x;
      const dy = endY - y;
      anchor.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
      anchor.style.opacity = String(reveal(elapsed, .2));
      leader.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) rotate(' + Math.atan2(dy, dx) + 'rad) scaleX(' + (Math.hypot(dx, dy) * stem) + ')';
      label.style.transform = 'translate3d(' + left + 'px,' + (top + 4 * (1 - caption)) + 'px,0)';
      label.style.opacity = String(caption);
      overlay.style.opacity = String(reveal(remaining, .4));
    }

    function measure() {
      const area = overlay.getBoundingClientRect();
      if (!area.width || !area.height) return;
      const button = control.getBoundingClientRect();
      const cardWidth = label.offsetWidth;
      const margin = portrait ? 10 : 16;
      bounds = {
        width: area.width, height: area.height, cardWidth, cardHeight: label.offsetHeight,
        minLeft: portrait ? margin : clamp(copy.getBoundingClientRect().right - area.left + 18, margin, area.width - margin - cardWidth),
        minTop: portrait ? margin : button.top - area.top,
        controlLeft: button.left - area.left, controlBottom: button.bottom - area.top + 6,
      };
      const trackFits = tracks[note.id].every(([x, y]) => {
        const point = portrait ? { x, y } : frameToStage({ x, y }, bounds);
        const px = point.x * area.width;
        const py = point.y * area.height;
        return px >= margin && px <= area.width - margin && py >= bounds.minTop && py <= area.height - margin
          && (px < bounds.controlLeft - 7 || py > bounds.controlBottom);
      });
      bounds.track = trackFits ? tracks[note.id] : innerTracks[note.id];
      draw(film.currentTime);
    }
    function tick(_, metadata) {
      draw(metadata.mediaTime);
      frame = film.requestVideoFrameCallback(tick);
    }
    const sync = () => draw(film.currentTime);
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    for (const element of [overlay, label, copy, control]) observer?.observe(element);
    window.addEventListener('resize', measure);
    film.addEventListener('seeked', sync);
    // Browsers without frame callbacks still receive the media clock during playback.
    if (film.requestVideoFrameCallback) frame = film.requestVideoFrameCallback(tick);
    else film.addEventListener('timeupdate', sync);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
      film.removeEventListener('seeked', sync);
      film.removeEventListener('timeupdate', sync);
      if (frame !== undefined) film.cancelVideoFrameCallback(frame);
    };
  }, [note, video, clock, portrait]);

  if (!note) return null;
  return <div ref={layer} className="v3-cue" aria-label="Подсказка на видео">
    <i ref={line} className="v3-cue__line" aria-hidden="true" />
    <i ref={pin} className="v3-cue__pin" aria-hidden="true" />
    <div ref={card} className="v3-cue__card" data-note={note.id}>
      <strong>{note.overview?.title ?? note.title}</strong>
      <p>{note.overview?.text ?? note.text}</p>
    </div>
  </div>;
}
