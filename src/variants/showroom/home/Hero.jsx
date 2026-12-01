import { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import { ArrowDownRight, ArrowUpRight, MessageCircle, Pause, Play } from 'lucide-react';
import { useCity } from '../../../core/city/index.js';
import { useFinePointer, usePrefersReducedMotion } from '../../../core/hooks/media.js';
import { useTabs } from '../../../core/hooks/useTabs.js';
import { useVariant } from '../../../core/variants/VariantContext.jsx';
import { asset } from '../../../lib/base-url.js';
import { HERO_CALLOUTS, HERO_POSTERS } from '../hero-config.js';
import { usePointerLight } from '../light.js';
import { SectionLink, useShowroomNav } from '../navigation.jsx';
import { useCallbackForm, CallbackPhone } from '../QuickRequest.jsx';
import { heroPhoto } from '../tweaks/photos.js';
import { useTweaks } from '../tweaks/store.jsx';
import { Button } from '../ui.jsx';

const teasers = {
  retail: 'Музейные витрины, прилавки, островки',
  landscape: 'Скамейки, площадки, уличная мебель',
  metal: 'Верстаки, стеллажи, шкафы',
};

const stageNames = {
  measure: 'Замер',
  design: 'Дизайн-проект',
  production: 'Производство',
  install: 'Монтаж',
};

const loopPoster = 'media/showroom/island-loop-poster.webp';

function ShowroomMedia({ photo, reducedMotion }) {
  const frameRef = useRef(null);
  const filmRef = useRef(null);
  const { scrollYProgress } = useScroll({ target: frameRef, offset: ['start start', 'end start'] });
  const opacity = useTransform(() => {
    const progress = scrollYProgress.get();
    return 1 - progress * progress * (3 - 2 * progress);
  });
  const y = useTransform(scrollYProgress, [0, 1], ['0%', '16%']);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [failed, setFailed] = useState(false);
  const hasFilm = !photo && !failed;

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
      <div className="v2-frame" ref={frameRef}>
        <motion.div className="v2-scene-picture" style={reducedMotion ? { opacity: 1, y: 0 } : { opacity, y }}>
          <img
            className="v2-poster"
            src={asset(photo?.src ?? loopPoster)}
            alt={photo?.alt ?? HERO_POSTERS.lit.alt}
            fetchPriority="high"
          />
          {hasFilm && (
            <video
              ref={filmRef}
              className="v2-film"
              data-started={started || undefined}
              autoPlay={!reducedMotion}
              muted
              playsInline
              loop
              preload={reducedMotion ? 'none' : 'auto'}
              aria-hidden="true"
              onPlaying={() => { setStarted(true); setPlaying(true); }}
              onPause={() => setPlaying(false)}
              onError={() => setFailed(true)}
            >
              <source media="(max-width: 767px)" src={asset('media/showroom/island-loop-mobile.mp4')} type="video/mp4" />
              <source src={asset('media/showroom/island-loop.mp4')} type="video/mp4" onError={() => setFailed(true)} />
            </video>
          )}
        </motion.div>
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

function ProjectStages() {
  const tabs = useTabs({ count: HERO_CALLOUTS.length, orientation: 'horizontal' });
  return (
    <div className="v2-process">
      <div className="v2-process-inner">
        <h2 className="v2-process-title" id="v2-process-title">Как мы работаем</h2>
        <div className="v2-stage-tabs" {...tabs.listProps} aria-labelledby="v2-process-title">
          {HERO_CALLOUTS.map((item, index) => (
            <button key={item.id} {...tabs.tabProps(index)}>{stageNames[item.id]}</button>
          ))}
        </div>
        <div className="v2-stage-detail" {...tabs.panelProps}>
          <p>{HERO_CALLOUTS[tabs.selected].text}</p>
        </div>
      </div>
    </div>
  );
}

export function Hero() {
  const { id } = useVariant();
  const { contacts } = useCity();
  const { directions } = useShowroomNav();
  const openForm = useCallbackForm();
  const photo = heroPhoto(useTweaks().values.hero);
  const reducedMotion = usePrefersReducedMotion();
  const fine = useFinePointer();
  const stage = useRef(null);
  usePointerLight(stage, { enabled: fine && !reducedMotion });

  return (
    <section className="sr-hero v2-hero" aria-labelledby="sr-hero-title">
      <div className="v2-scene" ref={stage}>
        <ShowroomMedia key={photo?.id ?? 'film'} photo={photo} reducedMotion={reducedMotion} />
        <div className="v2-wash" aria-hidden="true" />
        <div className="v2-light" aria-hidden="true"><span data-spot="" /></div>
        <div className="v2-scene-inner">
          <div className="v2-intro">
            <h1 id="sr-hero-title"><span>Проектируем, производим</span> <span>и <em>монтируем</em></span></h1>
          </div>
          <div className="v2-offer">
            <p className="v2-intro-copy">Оборудование для магазинов, музеев и городских пространств по всей России.</p>
            <div className="v2-scene-actions">
              <Button to={'/' + id + '/request'}>Подобрать оборудование <ArrowUpRight size={17} /></Button>
              <button type="button" className="v2-quick-link" onClick={() => openForm()}>
                <MessageCircle size={16} /> Быстрая заявка
              </button>
              {contacts?.phones?.[0] && <CallbackPhone phone={contacts.phones[0]} className="v2-hero-phone" />}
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
