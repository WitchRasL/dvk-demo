import { useEffect, useId, useImperativeHandle, useRef, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { captchaConfig, loadTurnstile } from './turnstile.js';

const unavailable = 'Проверка не загрузилась. Проверьте соединение и попробуйте ещё раз.';

export function RequestCaptcha({ verification }) {
  const messageId = useId();
  const panel = useRef(null);
  const host = useRef(null);
  const current = useRef(null);
  const token = useRef('');
  const [size, setSize] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const [message, setMessage] = useState('');
  const [previewChecked, setPreviewChecked] = useState(false);
  const { previewOnly, siteKey } = captchaConfig();

  // Load on approach or when someone starts filling out the form. A narrow form uses the compact widget.
  useEffect(() => {
    if (!siteKey) return;
    const element = panel.current;
    const form = element.closest('form');
    let near = false;
    function fit() {
      if (near) setSize(element.clientWidth < 300 ? 'compact' : 'flexible');
    }
    function start() {
      near = true;
      observer?.disconnect();
      fit();
    }
    const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) start();
    }, { rootMargin: '200px' });
    if (observer) observer.observe(element);
    else start();
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(fit);
    if (resize) resize.observe(element);
    else window.addEventListener('resize', fit);
    form?.addEventListener('focusin', start);
    return () => {
      observer?.disconnect();
      resize?.disconnect();
      window.removeEventListener('resize', fit);
      form?.removeEventListener('focusin', start);
    };
  }, [siteKey]);

  useEffect(() => {
    if (!size || !siteKey) return;
    let active = true;
    let widget;
    function fail() {
      if (!active) return;
      token.current = '';
      setFailed(true);
      setMessage(unavailable);
    }
    setFailed(false);
    setMessage('');
    loadTurnstile().then(api => {
      if (!active) return;
      const id = api.render(host.current, {
        sitekey: siteKey, action: 'lead_request', theme: 'light', language: 'ru', size,
        'response-field': false, retry: 'never', 'refresh-expired': 'auto',
        callback(value) {
          if (!active) return;
          token.current = value;
          setFailed(false);
          setMessage('');
        },
        'expired-callback'() {
          if (!active) return;
          token.current = '';
          setMessage('Срок проверки истёк. Подтвердите её ещё раз.');
        },
        'error-callback': fail, 'unsupported-callback': fail,
        'timeout-callback'() { if (active) token.current = ''; },
      });
      widget = { api, id };
      current.current = widget;
    }).catch(fail);
    return () => {
      active = false;
      current.current = null;
      token.current = '';
      if (widget) widget.api.remove(widget.id);
    };
  }, [siteKey, size, attempt]);

  function restart() {
    token.current = '';
    setPreviewChecked(false);
    setFailed(false);
    setMessage('');
    setAttempt(value => value + 1);
  }
  useImperativeHandle(verification, () => ({
    verify() {
      if (previewOnly && previewChecked) return { token: null };
      const widget = current.current;
      if (widget && token.current && !widget.api.isExpired(widget.id)) return { token: token.current };
      token.current = '';
      if ((previewOnly || siteKey) && !failed) setMessage('Подтвердите проверку перед отправкой.');
      const target = panel.current.querySelector('input, button, iframe') || panel.current;
      target.focus();
      return null;
    },
    reset: restart,
  }));

  const unavailableKey = !previewOnly && !siteKey;
  return <div ref={panel} className="sr-captcha" role="group" aria-label="Проверка от спама" tabIndex={-1}>
    {previewOnly ? <label className="sr-captcha__check">
      <input type="checkbox" checked={previewChecked} aria-required="true" aria-invalid={Boolean(message) || undefined}
        aria-describedby={message ? messageId : undefined} onChange={event => {
          setPreviewChecked(event.target.checked);
          setMessage('');
        }} />
      <span>Подтвердите, что вы человек</span>
      <ShieldCheck size={23} strokeWidth={1.6} aria-hidden="true" />
    </label> : <div ref={host} className="sr-captcha__widget" hidden={!siteKey || failed} data-size={size} />}
    {(unavailableKey || message) && <p className="sr-captcha__message" id={messageId} role="status">{unavailableKey ? 'Проверка временно недоступна.' : message}</p>}
    {failed && <button type="button" className="sr-captcha__retry" onClick={restart}>Повторить проверку</button>}
  </div>;
}
