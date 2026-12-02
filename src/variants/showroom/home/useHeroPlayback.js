import { useEffect, useRef, useState } from 'react';
import { asset } from '../../../lib/base-url.js';

// Keep the element mounted so the first tap can call play() within the same user gesture.
export function useHeroPlayback(video, source, startPaused) {
  const action = useRef(null);
  const [status, setStatus] = useState(startPaused ? 'idle' : 'loading');

  useEffect(() => {
    const film = video.current;
    if (!film) return;
    const mp4 = asset(source.src);
    const webm = asset(source.webm);
    const webmOnly = !film.canPlayType('video/mp4; codecs="avc1.640028"') && film.canPlayType('video/webm; codecs="vp9"');
    const urls = webmOnly ? [webm, mp4] : [mp4, webm];
    let index = 0;
    let wanted = !startPaused;
    let version = 0;
    let pending = false;
    let retry = false;
    let timeout;
    film.defaultMuted = true;
    film.muted = true;

    function requestPlay() {
      if (!wanted || pending || document.hidden) return;
      pending = true;
      const attempt = ++version;
      film.play()?.then(() => {
        if (attempt === version) pending = false;
      }, error => {
        if (attempt !== version) return;
        pending = false;
        if (error.name === 'AbortError') return;
        if (error.name === 'NotSupportedError') return tryAlternate();
        wanted = false;
        clearTimeout(timeout);
        setStatus('blocked');
      });
    }

    function startSource() {
      ++version;
      pending = false;
      clearTimeout(timeout);
      retry = false;
      film.src = urls[index];
      setStatus('loading');
      requestPlay();
      // Some mobile browsers leave the first source pending without a decoder error.
      timeout = setTimeout(() => {
        if (!wanted || document.hidden || film.currentTime > 0) return;
        tryAlternate();
      }, 9000);
    }

    function tryAlternate() {
      clearTimeout(timeout);
      ++version;
      pending = false;
      if (index === 0 && wanted) {
        index = 1;
        startSource();
      } else {
        wanted = false;
        retry = true;
        setStatus('retry');
      }
    }

    function onError() { if (film.error) tryAlternate(); }
    function onPlaying() { pending = false; retry = false; clearTimeout(timeout); setStatus('playing'); }
    function onPause() {
      if (film.paused && !film.error && !retry) setStatus(previous => previous === 'blocked' ? previous : 'paused');
    }
    function resume() { if (wanted && film.paused && !document.hidden) requestPlay(); }
    action.current = () => {
      if (!retry && !film.paused && !film.error) {
        wanted = false;
        ++version;
        pending = false;
        clearTimeout(timeout);
        film.pause();
        return;
      }
      wanted = true;
      if (retry || !film.getAttribute('src') || film.error || film.readyState === 0) {
        if (retry || film.error) index = 0;
        startSource();
      } else {
        requestPlay();
      }
    };

    film.addEventListener('error', onError);
    film.addEventListener('playing', onPlaying);
    film.addEventListener('pause', onPause);
    film.addEventListener('canplay', resume);
    document.addEventListener('visibilitychange', resume);
    window.addEventListener('pageshow', resume);
    const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) resume();
    });
    observer?.observe(film);
    if (wanted) startSource();
    return () => {
      ++version;
      wanted = false;
      clearTimeout(timeout);
      action.current = null;
      observer?.disconnect();
      film.removeEventListener('error', onError);
      film.removeEventListener('playing', onPlaying);
      film.removeEventListener('pause', onPause);
      film.removeEventListener('canplay', resume);
      document.removeEventListener('visibilitychange', resume);
      window.removeEventListener('pageshow', resume);
    };
  }, [source, startPaused, video]);

  return { status, toggle: () => action.current?.() };
}
