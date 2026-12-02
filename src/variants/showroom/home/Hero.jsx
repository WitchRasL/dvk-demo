import { Fragment, useRef, useState } from 'react';
import { ArrowDownRight, MessageCircle, Phone } from 'lucide-react';
import { getCompany } from '../../../core/catalog/index.js';
import { useCity } from '../../../core/city/index.js';
import { useMediaQuery, usePrefersReducedMotion } from '../../../core/hooks/media.js';
import { phaseAt, useScrollVideo } from '../../../core/scroll-video/index.js';
import { useVariant } from '../../../core/variants/VariantContext.jsx';
import { asset } from '../../../lib/base-url.js';
import { HERO_CALLOUTS, HERO_PHASES, HERO_POSTERS, heroConfig } from '../hero-config.js';
import { mobileFilmMedia } from '../film-sources.js';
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

function SceneNotes({ visible }) {
  return (
    <ul className="sr-scene-notes" aria-label="Подсказки на видео" data-visible={visible || undefined}>
      {HERO_CALLOUTS.map(note => (
        <li key={note.id}>
          <strong>
            <span className="sr-scene-notes__title">{note.title}</span>
            <span className="sr-scene-notes__short">{note.overview?.title ?? note.title}</span>
          </strong>
          <p>{note.overview?.text ?? note.text}</p>
        </li>
      ))}
    </ul>
  );
}

function PhaseStrip({ progress, mode, seekTo }) {
  const isStatic = mode === 'static';
  const active = phaseAt(progress, HERO_PHASES);
  return (
    <div role="group" aria-label="Этапы работы на видео" className="sr-phases" data-static={isStatic || undefined}>
      {HERO_PHASES.map((phase, index) => {
        const state = isStatic ? 'lit' : phase === active ? 'active' : progress >= phase.to ? 'past' : 'future';
        const fill = isStatic ? 1 : Math.max(0, Math.min(1, (progress - phase.from) / (phase.to - phase.from)));
        return (
          <Fragment key={phase.id}>
            {index > 0 && <span className="sr-phases__slash" aria-hidden="true">/</span>}
            <button type="button" className="sr-phases__step" data-state={state} disabled={isStatic}
              aria-pressed={!isStatic && phase === active} onClick={() => seekTo(phase.from + .012)}>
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
  const track = useRef(null);
  const stage = useRef(null);
  const film = useRef(null);
  const [filmState, setFilmState] = useState('loading');
  const [posterReady, setPosterReady] = useState(false);
  const staticScene = still || filmState === 'error';
  const timeline = useScrollVideo(track, {
    stageRef: stage, videoRef: film, videoState: filmState,
    forceMode: staticScene ? 'static' : undefined, smoothingMs: 0,
  });
  const poster = photo ?? (staticScene ? HERO_POSTERS.lit : HERO_POSTERS.first);
  const phone = contacts?.phones?.[0];

  return (
    <div ref={track} className="sr-scene-track" data-static={staticScene || undefined}>
      <div ref={stage} className="sr-scene-stage">
        <div className="v2-scene">
          <div className="v2-frame">
            <img className="v2-poster" src={asset(poster.src)} alt={poster.alt} fetchPriority="high"
              onLoad={() => setPosterReady(true)} onError={() => setPosterReady(true)} />
            {!staticScene && (
              <video ref={film} src={asset(source)} className="v2-film" muted playsInline aria-hidden="true"
                preload={posterReady ? 'auto' : 'none'} data-ready={filmState === 'ready' || undefined}
                onLoadedData={() => setFilmState('ready')} onError={() => setFilmState('error')} />
            )}
            <SceneNotes visible={staticScene || timeline.progress >= HERO_CALLOUTS[0].from} />
          </div>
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
                {phone && (
                  <CallbackPhone phone={phone} className="v2-hero-phone tabular">
                    <Phone size={17} aria-hidden="true" /> {phone}
                  </CallbackPhone>
                )}
              </div>
              <p className="sr-hero__promise">{getCompany().promise}</p>
              <PhaseStrip {...timeline} />
            </div>
          </div>
        </div>
        <nav className="v2-directions" aria-label="Направления">
          {directions.map(d => (
            <SectionLink key={d.id} to={d.to} targetId={'bay-' + d.id}>
              <strong>{d.name}</strong><span>{teasers[d.id]}</span><ArrowDownRight size={17} />
            </SectionLink>
          ))}
        </nav>
      </div>
    </div>
  );
}

export function Hero() {
  const photo = heroPhoto(useTweaks().values.hero);
  const reducedMotion = usePrefersReducedMotion();
  const mobile = useMediaQuery(mobileFilmMedia);
  const source = mobile ? heroConfig.sources.mobile : heroConfig.sources.desktop;
  const still = Boolean(photo || reducedMotion || globalThis.navigator?.connection?.saveData);
  return (
    <section className="sr-hero v2-hero" aria-labelledby="sr-hero-title">
      <HeroScene key={photo?.id ?? (still ? 'still' : source)} photo={photo} still={still} source={source} />
    </section>
  );
}
