import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowDownRight, MessageCircle, Pause, Phone, Play } from 'lucide-react';
import { useCity } from '../../../core/city/index.js';
import { usePrefersReducedMotion } from '../../../core/hooks/media.js';
import { useVariant } from '../../../core/variants/VariantContext.jsx';
import { asset } from '../../../lib/base-url.js';
import { HERO_CALLOUTS, HERO_POSTERS } from '../hero-config.js';
import { filmPoster, mobileFilmMedia, mobileFilmPoster } from '../film-sources.js';
import { SectionLink, useShowroomNav } from '../navigation.jsx';
import { useCallbackForm, CallbackPhone } from '../QuickRequest.jsx';
import { heroPhoto } from '../tweaks/photos.js';
import { useTweaks } from '../tweaks/store.jsx';
import { Button } from '../ui.jsx';
import { ProjectStages } from './ProjectStages.jsx';

const teasers = {
  retail: 'Музейные витрины, прилавки, островки',
  landscape: 'Скамейки, площадки, уличная мебель',
  metal: 'Верстаки, стеллажи, шкафы',
};

function ShowroomMedia({ photo, reducedMotion, filmRef, children }) {
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [failed, setFailed] = useState(false);
  const hasFilm = !photo && !failed;
  const [posterReady, setPosterReady] = useState(false);
  const autoPlay = !reducedMotion && !navigator.connection?.saveData;

  useEffect(() => {
    const film = filmRef.current;
    if (reducedMotion && film && !film.paused) film.pause();
  }, [reducedMotion]);

  function toggleFilm() {
    const film = filmRef.current;
    if (!film) return;
    if (film.paused) film.play().catch(() => setPlaying(false));
    else film.pause();
  }

  return (
    <>
      <div className="v2-frame">
        <picture>
          {!photo && <source media={mobileFilmMedia} srcSet={asset(mobileFilmPoster)} />}
          <img
            className="v2-poster"
            src={asset(photo?.src ?? filmPoster)}
            alt={photo?.alt ?? HERO_POSTERS.lit.alt}
            fetchPriority="high"
            onLoad={() => setPosterReady(true)}
            onError={() => setPosterReady(true)}
          />
        </picture>
        {hasFilm && (
          <video
            ref={filmRef}
            className="v2-film"
            data-started={started || undefined}
            autoPlay={autoPlay && posterReady}
            muted
            playsInline
            loop
            preload={autoPlay && posterReady ? 'auto' : 'none'}
            aria-hidden="true"
            onPlaying={() => { setStarted(true); setPlaying(true); }}
            onPause={() => setPlaying(false)}
            onError={() => setFailed(true)}
          >
            <source media={mobileFilmMedia} src={asset('media/showroom/island-loop-mobile.mp4')} type="video/mp4" />
            <source src={asset('media/showroom/island-loop.mp4')} type="video/mp4" onError={() => setFailed(true)} />
          </video>
        )}
        {children}
      </div>
      {hasFilm && (
        <div className="v2-media-controls">
          <button type="button" onClick={toggleFilm} aria-label={playing ? 'Приостановить видео' : 'Воспроизвести видео'}>
            {playing ? <Pause size={15} /> : <Play size={15} />}
          </button>
        </div>
      )}
    </>
  );
}

// Use the measured travel of the sticky scene so touch, wheel and keyboard share the same timeline.
function useSceneProgress(track, scene, filmRef, reducedMotion) {
  const [step, setStep] = useState(0);
  useLayoutEffect(() => {
    const rail = track.current;
    const stage = scene.current;
    if (reducedMotion) {
      stage.style.removeProperty('--scene-scale');
      return;
    }
    let frame = 0;
    let goal = 0;
    let progress = 0;
    let lastTime = 0;
    let filmOrigin = 0;
    let progressOrigin = 0;
    const count = HERO_CALLOUTS.length;

    function paint(time) {
      const dt = lastTime ? Math.min(time - lastTime, 64) : 16;
      const delta = goal - progress;
      const increment = Math.sign(delta) * Math.min(Math.abs(delta), dt / 520);
      progress += increment;
      stage.style.setProperty('--scene-scale', String(1 + .035 * progress));
      setStep(Math.min(count - 1, Math.floor(progress * count)));
      const film = filmRef.current;
      if (film && !film.paused && film.readyState >= 2 && film.duration > 0 && Number.isFinite(film.duration) && increment) {
        if (!lastTime) {
          filmOrigin = film.currentTime;
          progressOrigin = progress - increment;
        }
        // The loop already contains the return journey. Half its duration is one camera pass.
        const position = filmOrigin + (progress - progressOrigin) * film.duration / 2;
        if (!film.seeking || progress === goal) film.currentTime = (position % film.duration + film.duration) % film.duration;
      }
      lastTime = progress === goal ? 0 : time;
      frame = lastTime ? requestAnimationFrame(paint) : 0;
    }
    function measure() {
      const travel = rail.offsetHeight - stage.offsetHeight;
      if (travel <= 0) return;
      const next = Math.max(0, Math.min(1, -rail.getBoundingClientRect().top / travel));
      if (goal === next) return;
      goal = next;
      if (!frame) frame = requestAnimationFrame(paint);
    }
    measure();
    window.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(rail);
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
    };
  }, [track, scene, filmRef, reducedMotion]);
  return step;
}

function SceneCallout({ index }) {
  const note = HERO_CALLOUTS[index];
  return <aside key={note.id} className="sr-scene-note" data-stage={note.id}
    style={{ '--note-x': note.x, '--note-y': note.y }} aria-hidden="true">
    <i className="sr-scene-note__pin" />
    <div className="sr-scene-note__card"><strong>{note.title}</strong><p>{note.brief ?? note.text}</p></div>
  </aside>;
}

export function Hero() {
  const { id } = useVariant();
  const { contacts } = useCity();
  const { directions } = useShowroomNav();
  const openForm = useCallbackForm();
  const photo = heroPhoto(useTweaks().values.hero);
  const reducedMotion = usePrefersReducedMotion();
  const track = useRef(null);
  const stage = useRef(null);
  const film = useRef(null);
  const step = useSceneProgress(track, stage, film, reducedMotion);

  return (
    <section className="sr-hero v2-hero" aria-labelledby="sr-hero-title">
      <div ref={track} className="sr-scene-track" data-static={reducedMotion || undefined}>
        <div className="v2-scene" ref={stage} data-reduced-motion={reducedMotion || undefined}>
          <ShowroomMedia key={photo?.id ?? 'film'} photo={photo} reducedMotion={reducedMotion} filmRef={film}>
            {!reducedMotion && <SceneCallout index={step} />}
          </ShowroomMedia>
          <div className="v2-scene-inner">
            <div className="v2-intro">
              <h1 id="sr-hero-title">
                <span>Проектируем,</span>{' '}
                <span>производим</span>{' '}
                <span>и <em>монтируем</em></span>
              </h1>
            </div>
            <div className="v2-offer">
              <p className="v2-intro-copy">От витрины до детской площадки, по всей России.</p>
              <div className="v2-scene-actions">
                <Button variant="secondary" to={'/' + id + '/request'}>Подобрать оборудование</Button>
                <Button aria-haspopup="dialog" onClick={event => openForm('callback', event.currentTarget)}>
                  <MessageCircle size={17} aria-hidden="true" /> Быстрая заявка
                </Button>
                {contacts?.phones?.[0] && (
                  <CallbackPhone phone={contacts.phones[0]} className="v2-hero-phone tabular">
                    <Phone size={17} aria-hidden="true" /> {contacts.phones[0]}
                  </CallbackPhone>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
      <ProjectStages />
      <nav className="v2-directions" aria-label="Направления">
        {directions.map(d => (
          <SectionLink key={d.id} to={d.to} targetId={'bay-' + d.id}>
            <strong>{d.name}</strong><span>{teasers[d.id]}</span><ArrowDownRight size={17} />
          </SectionLink>
        ))}
      </nav>
    </section>
  );
}
