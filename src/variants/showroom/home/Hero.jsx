import { useEffect, useRef, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, MessageCircle, Pause, Play, Plus, X } from 'lucide-react';
import { useCity } from '../../../core/city/index.js';
import { useFinePointer, usePrefersReducedMotion, useMediaQuery } from '../../../core/hooks/media.js';
import { useVariant } from '../../../core/variants/VariantContext.jsx';
import { asset } from '../../../lib/base-url.js';
import { HERO_CALLOUTS, HERO_POSTERS } from '../hero-config.js';
import { usePointerLight } from '../light.js';
import { SectionLink, useShowroomNav } from '../navigation.jsx';
import { useCallbackForm, CallbackPhone } from '../QuickRequest.jsx';
import { heroPhoto } from '../tweaks/photos.js';
import { useTweaks } from '../tweaks/store.jsx';
import { Button } from '../ui.jsx';

const teasers = { retail: 'Музейные витрины, прилавки, островки', landscape: 'Скамейки, площадки, уличная мебель', metal: 'Верстаки, стеллажи, шкафы' };

export function Hero() {
  const { id } = useVariant();
  const { contacts } = useCity();
  const { directions } = useShowroomNav();
  const openForm = useCallbackForm();
  const photo = heroPhoto(useTweaks().values.hero);
  const reduce = usePrefersReducedMotion();
  const wide = useMediaQuery('(min-width: 768px)');
  const fine = useFinePointer();
  const stage = useRef(null);
  const video = useRef(null);
  const markers = useRef(null);
  const [detail, setDetail] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const canPlay = !photo && wide && !reduce;
  usePointerLight(stage, { enabled: fine && !reduce });

  useEffect(() => {
    if (!detail) return;
    const outside = event => {
      if (!markers.current?.contains(event.target)) setDetail(null);
    };
    const escape = event => { if (event.key === 'Escape') setDetail(null); };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [detail]);

  function toggleFilm() {
    const film = video.current;
    if (!film) return;
    if (!film.paused) { film.pause(); return; }
    if (film.ended) film.currentTime = 0;
    film.play().catch(() => setPlaying(false));
  }

  return (
    <section className="sr-hero v2-hero" aria-labelledby="sr-hero-title">
      <div className="v2-scene" ref={stage}>
        <div className="v2-frame">
          <img className="v2-poster" src={asset(photo?.src ?? HERO_POSTERS.lit.src)} alt={photo?.alt ?? HERO_POSTERS.lit.alt} fetchPriority="high" />
          {canPlay ? <video ref={video} className="v2-film" data-started={started || undefined} src={asset('media/showroom/hero-lit-motion.mp4')} preload="none" muted playsInline aria-hidden="true"
            onPlaying={() => { setStarted(true); setPlaying(true); }} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} onError={() => { setStarted(false); setPlaying(false); }} /> : null}
        </div>
        <div className="v2-wash" aria-hidden="true" />
        <div className="v2-light" aria-hidden="true"><span data-spot="" /></div>
        <div className="v2-scene-inner">
          <div className="v2-intro">
            <h1 id="sr-hero-title"><span>Проектируем,</span> <span>производим</span> <span>и <em>монтируем</em></span></h1>
            <p className="v2-intro-copy">Оборудование для магазинов, музеев и городских пространств по всей России.</p>
            <div className="v2-scene-actions">
              <Button to={'/' + id + '/request'}>Подобрать оборудование <ArrowUpRight size={17} /></Button>
              <button type="button" className="v2-quick-link" onClick={() => openForm()}><MessageCircle size={17} /> Быстрая заявка</button>
            </div>
            {contacts?.phones?.[0] && <CallbackPhone phone={contacts.phones[0]} className="v2-hero-phone" />}
          </div>
          <div ref={markers} className="v2-points" role="group" aria-label="Подробнее о работе ДВК Стиль">
            {HERO_CALLOUTS.map(item => (
              <div key={item.id} className="v2-point" data-id={item.id} data-open={detail === item.id || undefined}>
                <button type="button" aria-expanded={detail === item.id} aria-controls={'v2-info-' + item.id} aria-label={item.title}
                  title={item.title} onClick={() => setDetail(detail === item.id ? null : item.id)}>
                  {detail === item.id ? <X size={14} /> : <Plus size={14} />}<span>{item.title}</span>
                </button>
                <div id={'v2-info-' + item.id} className="v2-point-card" hidden={detail !== item.id}><strong>{item.title}</strong><p>{item.text}</p></div>
              </div>
            ))}
          </div>
          <div className="v2-scene-foot">
            <span>Проектирование <i>/</i> Производство <i>/</i> Монтаж</span>
            <div>{canPlay && <button type="button" onClick={toggleFilm} aria-label={playing ? 'Приостановить видео' : 'Посмотреть видео витрины'}>{playing ? <Pause size={13} /> : <Play size={13} />}</button>}
              <small>{photo ? 'Кадр ' + photo.code + ': визуализация интерьера, не объект ДВК' : 'Визуализация торгового островка'}</small></div>
          </div>
        </div>
      </div>
      <nav className="v2-directions" aria-label="Направления">
        {directions.map(d => <SectionLink key={d.id} to={d.to} targetId={'bay-' + d.id}><strong>{d.name}</strong><span>{teasers[d.id]}</span><ArrowDownRight size={17} /></SectionLink>)}
      </nav>
    </section>
  );
}
