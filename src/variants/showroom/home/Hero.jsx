import { Fragment, useRef, useState } from 'react';
import { ArrowDownRight, MessageCircle, Pause, Phone, Play } from 'lucide-react';
import { getCompany } from '../../../core/catalog/index.js';
import { useCity } from '../../../core/city/index.js';
import { useMediaQuery, usePrefersReducedMotion } from '../../../core/hooks/media.js';
import { phaseAt } from '../../../core/scroll-video/index.js';
import { useVariant } from '../../../core/variants/VariantContext.jsx';
import { asset } from '../../../lib/base-url.js';
import { HERO_CALLOUTS, HERO_PHASES, HERO_POSTERS } from '../hero-config.js';
import { filmSources, mobileFilmMedia, portraitFilmMedia } from '../film-sources.js';
import { SectionLink, useShowroomNav } from '../navigation.jsx';
import { CallbackPhone, useCallbackForm } from '../QuickRequest.jsx';
import { heroPhoto } from '../tweaks/photos.js';
import { useTweaks } from '../tweaks/store.jsx';
import { Button } from '../ui.jsx';

const teasers = {
  retail: 'Музейные витрины, прилавки, островки',
  landscape: 'Скамейки, площадки, уличная мебель',
  metal: 'Верстаки, стеллажи, шкафы',
};

function PhaseStrip({ progress, seekTo }) {
  const active = phaseAt(progress, HERO_PHASES);
  return (
    <div role="group" aria-label="Этапы работы на видео" className="sr-phases">
      {HERO_PHASES.map((phase, index) => {
        const fill = Math.max(0, Math.min(1, (progress - phase.from) / (phase.to - phase.from)));
        return (
          <Fragment key={phase.id}>
            {index > 0 && <span className="sr-phases__slash" aria-hidden="true">/</span>}
            <button type="button" className="sr-phases__step" data-state={phase === active ? 'active' : fill === 1 ? 'past' : 'future'}
              aria-pressed={phase === active} onClick={() => seekTo(phase.from + .04)}>
              <span className="sr-phases__label">{phase.label}</span>
              <span className="sr-phases__track" aria-hidden="true">
                <span className="sr-phases__fill" style={{ transform: `scaleX(${fill})` }} />
              </span>
            </button>
          </Fragment>
        );
      })}
    </div>
  );
}

function HeroScene({ photo, still, source }) {
  const { id } = useVariant();
  const { contacts } = useCity();
  const { directions } = useShowroomNav();
  const openForm = useCallbackForm();
  const video = useRef(null);
  const clock = useRef({ lap: 0, last: 0 });
  const [enabled, setEnabled] = useState(!photo && !still);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [progress, setProgress] = useState(still || photo ? .04 : 0);
  const phone = contacts?.phones?.[0];
  const note = HERO_CALLOUTS.find(item => progress >= item.from && progress < item.to);

  // Four callouts share two laps of the film, giving each about six seconds on screen.
  function syncProgress({ currentTarget: film }) {
    if (!Number.isFinite(film.duration) || film.duration <= 0) return;
    const fraction = film.currentTime / film.duration;
    const time = clock.current;
    if (time.last > .75 && fraction < .25) time.lap = 1 - time.lap;
    time.last = fraction;
    setProgress((time.lap + fraction) / 2);
  }

  function seekTo(value) {
    const fraction = (value * 2) % 1;
    clock.current = { lap: Math.floor(value * 2), last: fraction };
    if (Number.isFinite(video.current?.duration)) video.current.currentTime = fraction * video.current.duration;
    setProgress(value);
  }

  function toggleFilm() {
    if (!enabled) { setEnabled(true); return; }
    if (!video.current) return;
    if (playing) video.current.pause();
    else video.current.play()?.catch(() => setPlaying(false));
  }

  return (
    <div className="v3-stage">
      <div className="v3-media" data-photo={photo ? true : undefined}>
        <img className="v2-poster" src={asset(photo?.src ?? source.poster)} alt={photo?.alt ?? HERO_POSTERS.first.alt} fetchPriority="high" />
        {enabled && !failed && <video ref={video} className="v2-film" src={asset(source.src)} poster={asset(source.poster)}
          muted autoPlay loop playsInline preload="auto" aria-hidden="true" data-ready={ready || undefined}
          onLoadedData={() => setReady(true)} onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)}
          onTimeUpdate={syncProgress} onError={() => { setFailed(true); setPlaying(false); setProgress(.04); }} />}
      </div>
      {!photo && !failed && <button type="button" className="v3-film-toggle" onClick={toggleFilm}
        aria-label={playing ? 'Приостановить видео и подсказки' : 'Воспроизвести видео и подсказки'}>
        {playing ? <Pause size={17} /> : <Play size={17} />}
      </button>}
      <div className="v3-cue" aria-label="Подсказки на видео">
        {note && <div className="v3-cue__card" key={note.id} data-note={note.id}>
          <strong>{note.title}</strong><p>{note.overview?.text ?? note.text}</p>
        </div>}
      </div>
      <div className="v3-content">
        <div className="v3-copy">
          <div className="v2-intro">
            <h1 id="sr-hero-title">
              <span>Проектируем,</span>{' '}<span>производим</span>{' '}<span>и <em>монтируем</em></span>
            </h1>
          </div>
          <div className="v2-offer">
            <p className="v2-intro-copy">От витрины до детской площадки, по всей России.</p>
            <div className="v2-scene-actions">
              <Button variant="secondary" to={'/' + id + '/request'}>Подобрать оборудование</Button>
              <Button aria-haspopup="dialog" onClick={event => openForm('callback', event.currentTarget)}>
                <MessageCircle size={17} aria-hidden="true" /> Быстрая заявка
              </Button>
              {phone && <CallbackPhone phone={phone} className="v2-hero-phone tabular">
                <Phone size={17} aria-hidden="true" /> {phone}
              </CallbackPhone>}
            </div>
            <p className="sr-hero__promise">{getCompany().promise}</p>
          </div>
        </div>
        <div className="v3-console">
          <PhaseStrip progress={progress} seekTo={seekTo} />
          <nav className="v2-directions" aria-label="Направления">
            {directions.map(d => (
              <SectionLink key={d.id} to={d.to} targetId={'bay-' + d.id}>
                <strong>{d.name}</strong><span>{teasers[d.id]}</span><ArrowDownRight size={17} aria-hidden="true" />
              </SectionLink>
            ))}
          </nav>
        </div>
      </div>
    </div>
  );
}

export function Hero() {
  const photo = heroPhoto(useTweaks().values.hero);
  const reduced = usePrefersReducedMotion();
  const portrait = useMediaQuery(portraitFilmMedia);
  const mobile = useMediaQuery(mobileFilmMedia);
  const source = portrait ? filmSources.portrait : mobile ? filmSources.mobile : filmSources.desktop;
  const still = Boolean(reduced || globalThis.navigator?.connection?.saveData);
  return <section className="sr-hero v2-hero" aria-labelledby="sr-hero-title">
    <HeroScene key={photo?.id ?? source.src + still} photo={photo} still={still} source={source} />
  </section>;
}
