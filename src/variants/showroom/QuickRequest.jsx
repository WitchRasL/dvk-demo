import { createContext, useContext, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check, Copy, MessageCircle, Phone, Send, X } from 'lucide-react';
import { useCity } from '../../core/city/index.js';
import { getCompany } from '../../core/catalog/index.js';
import { kpItemsToPayload, useKp } from '../../core/kp/index.js';
import { formatPhone, isPhoneComplete, submitRequest } from '../../core/request/index.js';
import { toTel } from '../../core/ui/format.js';
import { CursorLight } from './CursorLight.jsx';

const CallbackContext = createContext(null);
export const useCallbackForm = () => useContext(CallbackContext);
export const PRIVACY_URL = 'https://dvk-style.ru/company/konfid.php';

function Dialog({ opener, onClose, title, children }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    if (!opener) return;
    const dialog = ref.current;
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else {
      dialog.setAttribute('open', '');
      dialog.querySelector('.v2-dismiss').focus({ preventScroll: true });
    }

    if (opener?.isConnected && opener !== document.body) {
      const button = opener.getBoundingClientRect();
      const panel = dialog.getBoundingClientRect();
      if (button.width && button.height && panel.width && panel.height) {
        dialog.style.setProperty('--from-x', (button.left - panel.left + (button.width - panel.width) / 2) + 'px');
        dialog.style.setProperty('--from-y', (button.top - panel.top + (button.height - panel.height) / 2) + 'px');
        dialog.style.setProperty('--from-width', button.width / panel.width);
        dialog.style.setProperty('--from-height', button.height / panel.height);
        dialog.dataset.reveal = 'trigger';
      }
    }
    return () => {
      delete dialog.dataset.reveal;
      if (dialog.open && typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [opener]);
  function handleKey(event) {
    // Вложенное окно обрабатывает клавиатуру само, когда оно вызвано из меню.
    if (event.key === 'Tab' || event.key === 'Escape') event.stopPropagation();
    if (event.key === 'Escape' && typeof event.currentTarget.showModal !== 'function') {
      event.preventDefault();
      onClose();
    }
  }
  return <dialog ref={ref} className="v2-dialog" aria-label={title} onCancel={event => { event.preventDefault(); onClose(); }}
    onKeyDown={handleKey}
    onClick={event => { if (event.target === ref.current) onClose(); }}>
    <div className="v2-dialog-body">
      <button className="v2-dismiss" type="button" aria-label="Закрыть" onClick={onClose}><X size={21} /></button>
      {children}
    </div>
  </dialog>;
}

export function CallbackProvider({ children }) {
  const [callback, setCallback] = useState(null);
  const [maxOpener, setMaxOpener] = useState(null);
  function open(mode, opener = document.activeElement) {
    if (mode === 'max') setMaxOpener(opener);
    else setCallback(draft => ({ ...draft, opener }));
  }
  // Закрытый диалог хранит ввод и незавершённую отправку только в памяти текущей страницы.
  return <CallbackContext.Provider value={open}>
    <CursorLight />
    {children}
    {callback && <Dialog opener={callback.opener} title="Быстрая заявка"
      onClose={() => setCallback(draft => draft.sent ? null : { ...draft, opener: null })}>
      <QuickRequestForm onCompletedChange={sent => setCallback(draft => draft?.opener ? { ...draft, sent } : null)} />
    </Dialog>}
    {maxOpener && <Dialog opener={maxOpener} title="Связаться в MAX" onClose={() => setMaxOpener(null)}><MaxContact /></Dialog>}
  </CallbackContext.Provider>;
}

export function CallbackPhone({ phone, children, className, ...props }) {
  return <a className={className} href={'tel:' + toTel(phone)} {...props}>
    {children ?? phone}
  </a>;
}

// В обеих карточках площадок указан один и тот же мобильный номер компании.
function messengerNumber() {
  const cities = getCompany().cities;
  return cities.spb.phones.find(phone => /^\+79/.test(toTel(phone)) && cities.msk.phones.includes(phone));
}

export function Messengers() {
  const open = useCallbackForm();
  const phone = messengerNumber();
  const cleanup = useRef(null);
  useEffect(() => () => cleanup.current?.(), []);
  const profile = import.meta.env.VITE_MAX_PROFILE_URL?.trim();
  function offerWebFallback(event) {
    if (profile || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    cleanup.current?.();
    const opener = event.currentTarget;
    function cancel() {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', cancel);
      cleanup.current = null;
    }
    function onVisibility() { if (document.hidden) cancel(); }
    const timer = window.setTimeout(() => {
      cancel();
      if (!document.hidden && opener.isConnected) open('max', opener);
    }, 1400);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', cancel);
    cleanup.current = cancel;
  }
  if (!phone) return null;
  const number = toTel(phone).replace(/^\+/, '');
  return <div className="v2-messengers" role="group" aria-label="Мессенджеры">
    <span className="v2-messenger-number">Номер для мессенджеров <span>{phone}</span></span>
    <a href={'https://t.me/+' + number} target="_blank" rel="noreferrer"><Send size={17} /> Telegram</a>
    <a href={'https://wa.me/' + number} target="_blank" rel="noreferrer"><Phone size={16} /> WhatsApp</a>
    <a href={profile || 'max://max.ru/'} onClick={offerWebFallback}><MessageCircle size={17} /> MAX</a>
  </div>;
}

function MaxContact() {
  const phone = messengerNumber();
  const [message, setMessage] = useState('');
  async function copy() {
    try { await navigator.clipboard.writeText(toTel(phone)); setMessage('Номер скопирован'); }
    catch { setMessage('Выделите номер и скопируйте его.'); }
  }
  return <div className="v2-max"><h2>Связаться в MAX</h2><p>Откройте «Контакты» в MAX и найдите ДВК Стиль по номеру.</p>
    <strong>{phone}</strong><button type="button" onClick={copy}><Copy size={16} /> Скопировать номер</button>
    <a href="https://web.max.ru/" target="_blank" rel="noreferrer">Открыть MAX в браузере <ArrowUpRight size={16} /></a><p role="status">{message}</p></div>;
}

export function QuickRequestForm({ inline = false, onCompletedChange }) {
  const { city } = useCity();
  const kp = useKp();
  const id = useId();
  const busy = useRef(false);
  const [state, setState] = useState('idle');
  const [error, setError] = useState('');
  const [invalid, setInvalid] = useState('');
  const [comment, setComment] = useState(false);
  async function submit(event) {
    event.preventDefault();
    if (busy.current) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const name = fields.get('name').trim();
    const contact = fields.get('contact').trim();
    const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
    const phone = /^[+\d\s().-]+$/.test(contact) && isPhoneComplete(contact);
    if (!name || !(email || phone)) {
      const field = name ? 'contact' : 'name';
      setInvalid(field);
      setError(name ? 'Введите телефон с кодом города или электронную почту.' : 'Укажите ваше имя.');
      form.elements[field].focus();
      return;
    }
    busy.current = true;
    setInvalid('');
    setError('');
    setState('sending');
    try {
      const result = await submitRequest({ variant: 'showroom', objectType: 'Быстрая заявка', city: getCompany().cities[city]?.label ?? city, name,
        email: email ? contact : '', phone: phone ? formatPhone(contact) : '', comment: fields.get('comment')?.trim() ?? '', consent: fields.has('consent'),
        items: kpItemsToPayload(kp.items) });
      if (result.ok) { setState(result.demo ? 'demo' : 'sent'); onCompletedChange?.(true); }
      else { setError(result.error); setState('idle'); }
    } catch { setError('Не удалось отправить заявку. Попробуйте ещё раз.'); setState('idle'); }
    finally { busy.current = false; }
  }
  const done = state === 'sent' || state === 'demo';
  return <div className="v2-quick-card">
    <div className="v2-quick-intro">
      <div className="v2-quick-label">
        <MessageCircle size={24} strokeWidth={1.6} aria-hidden="true" />
        {inline ? <span>Быстрая заявка</span> : <h2 id={id + '-title'}>Быстрая заявка</h2>}
      </div>
      {inline && <h2 id={id + '-title'}>Проще обсудить с менеджером?</h2>}
      <p>Оставьте имя и удобный контакт. Детали обсудим лично.</p>
    </div>
    {done ? <div className="v2-thanks" role="status"><Check size={24} /><strong>{state === 'demo' ? 'Демонстрационная заявка заполнена' : 'Заявка отправлена'}</strong>
      <p>{state === 'demo' ? 'Это тестовая версия. Контакты остались в браузере.' : 'Менеджер свяжется с вами по указанному контакту.'}</p>
      <button type="button" onClick={() => { setState('idle'); setComment(false); onCompletedChange?.(false); }}>Заполнить ещё раз</button></div>
      : <form onSubmit={submit} aria-labelledby={id + '-title'}>
        {kp.count > 0 && <details className="v2-quick-items"><summary>В заявку войдут товары ({kp.count})</summary>
          <ul>{kp.items.map(item => <li key={item.id}>{item.product?.name ?? item.id} × {item.qty}</li>)}</ul></details>}
        <label>Ваше имя<input className="v2-quick-input" placeholder="Как к вам обращаться" name="name" autoComplete="given-name" maxLength="100" required
          aria-invalid={invalid === 'name' || undefined} aria-describedby={invalid === 'name' ? id + '-error' : undefined} /></label>
        <label>Телефон или почта<input className="v2-quick-input" placeholder="Номер или адрес почты" name="contact" autoComplete="off" maxLength="254" required
          aria-invalid={invalid === 'contact' || undefined} aria-describedby={invalid === 'contact' ? id + '-error' : undefined} /></label>
        {comment ? <label className="v2-full">Комментарий <span>(по желанию)</span><textarea className="v2-quick-input" name="comment" rows="2" maxLength="3000" /></label>
          : <button className="v2-add-note" type="button" onClick={() => setComment(true)}>+ Добавить комментарий</button>}
        <label className="v2-consent"><input name="consent" type="checkbox" required /><span>Я соглашаюсь на <a href={PRIVACY_URL} target="_blank" rel="noreferrer">обработку персональных данных</a></span></label>
        {error && <p role="alert" id={id + '-error'} className="v2-form-error">{error}</p>}
        <button type="submit" className="v2-send" disabled={state === 'sending'}>{state === 'sending' ? 'Отправляем…' : 'Свяжитесь со мной'} <ArrowUpRight size={16} /></button>
      </form>}
  </div>;
}
