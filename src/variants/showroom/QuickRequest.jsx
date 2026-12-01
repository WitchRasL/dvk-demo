import { createContext, useContext, useId, useLayoutEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check, Copy, MessageCircle, Phone, Send, X } from 'lucide-react';
import { useCity } from '../../core/city/index.js';
import { getCompany } from '../../core/catalog/index.js';
import { useMediaQuery } from '../../core/hooks/media.js';
import { formatPhone, isPhoneComplete, submitRequest } from '../../core/request/index.js';
import { toTel } from '../../core/ui/format.js';

const CallbackContext = createContext(null);
export const useCallbackForm = () => useContext(CallbackContext);
export const PRIVACY_URL = 'https://dvk-style.ru/company/konfid.php';

function Dialog({ opener, onClose, title, children }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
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
  const [dialog, setDialog] = useState(null);
  return <CallbackContext.Provider value={(mode = 'callback', city, opener = document.activeElement) => setDialog({ mode, city, opener })}>
    {children}
    {dialog ? <Dialog opener={dialog.opener} onClose={() => setDialog(null)} title={dialog.mode === 'max' ? 'Связаться в MAX' : 'Быстрая заявка'}>
      {dialog.mode === 'max' ? <MaxContact /> : <QuickRequestForm cityId={dialog.city} />}
    </Dialog> : null}
  </CallbackContext.Provider>;
}

export function CallbackPhone({ phone, cityId, children, className, ...props }) {
  const open = useCallbackForm();
  const mobile = useMediaQuery('(max-width: 767px)');
  return <a className={className} href={'tel:' + toTel(phone)} {...props}
    onClick={event => { if (!mobile && open) { event.preventDefault(); open('callback', cityId, event.currentTarget); } }}>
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
  if (!phone) return null;
  const number = toTel(phone).replace(/^\+/, '');
  return <div className="v2-messengers" role="group" aria-label="Мессенджеры">
    <a href={'https://t.me/+' + number} target="_blank" rel="noreferrer"><Send size={17} /> Telegram</a>
    <a href={'https://wa.me/' + number} target="_blank" rel="noreferrer"><Phone size={16} /> WhatsApp</a>
    <button type="button" onClick={event => open('max', undefined, event.currentTarget)}><MessageCircle size={17} /> MAX</button>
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
    <a href="https://web.max.ru/" target="_blank" rel="noreferrer">Открыть MAX <ArrowUpRight size={16} /></a><p role="status">{message}</p></div>;
}

export function QuickRequestForm({ inline = false, cityId }) {
  const { city } = useCity();
  const id = useId();
  const busy = useRef(false);
  const [state, setState] = useState('idle');
  const [error, setError] = useState('');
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
      setError(name ? 'Введите телефон с кодом города или электронную почту.' : 'Укажите ваше имя.');
      form.elements[field].focus();
      return;
    }
    busy.current = true;
    setError('');
    setState('sending');
    try {
      const result = await submitRequest({ variant: 'showroom', objectType: 'Быстрая заявка', city: getCompany().cities[cityId ?? city]?.label ?? city, name,
        email: email ? contact : '', phone: phone ? formatPhone(contact) : '', comment: fields.get('comment')?.trim() ?? '', consent: fields.has('consent') });
      if (result.ok) setState(result.demo ? 'demo' : 'sent');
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
      <button type="button" onClick={() => { setState('idle'); setComment(false); }}>Заполнить ещё раз</button></div>
      : <form onSubmit={submit} aria-labelledby={id + '-title'}>
        <label>Ваше имя<input className="v2-quick-input" placeholder="Как к вам обращаться" name="name" autoComplete="given-name" maxLength="100" required /></label>
        <label>Телефон или почта<input className="v2-quick-input" placeholder="Номер или адрес почты" name="contact" autoComplete="off" maxLength="254" required /></label>
        {comment ? <label className="v2-full">Комментарий <span>(по желанию)</span><textarea className="v2-quick-input" name="comment" rows="2" maxLength="3000" /></label>
          : <button className="v2-add-note" type="button" onClick={() => setComment(true)}>+ Добавить комментарий</button>}
        <label className="v2-consent"><input name="consent" type="checkbox" required /><span>Я соглашаюсь на <a href={PRIVACY_URL} target="_blank" rel="noreferrer">обработку персональных данных</a></span></label>
        {error && <p role="alert" className="v2-form-error">{error}</p>}
        <button type="submit" className="v2-send" disabled={state === 'sending'}>{state === 'sending' ? 'Отправляем…' : 'Свяжитесь со мной'} <ArrowUpRight size={16} /></button>
      </form>}
  </div>;
}
