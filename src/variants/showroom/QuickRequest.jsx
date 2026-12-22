import { createContext, useContext, useId, useLayoutEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check, MessageCircle, Phone, Send, X } from 'lucide-react';
import { useCity } from '../../core/city/index.js';
import { useMediaQuery } from '../../core/hooks/media.js';
import { getCompany, getRepresentativeOffices } from '../../core/catalog/index.js';
import { kpItemsToPayload, useKp } from '../../core/kp/index.js';
import { formatPhone, isPhoneComplete, submitRequest } from '../../core/request/index.js';
import { RequestCaptcha } from '../../core/request/RequestCaptcha.jsx';
import { SpamTrap } from '../../core/request/SpamTrap.jsx';
import { MailDraft } from '../../core/request/MailDraft.jsx';
import { mailMode, prepareMail } from '../../core/request/mail-draft.js';
import { trapFieldName } from '../../core/request/submit.js';
import { getQuoteOptions } from '../../core/request/quote-options.js';
import { OfferNotice } from '../../core/ui/OfferNotice.jsx';
import { toTel } from '../../core/ui/format.js';
import { asset } from '../../lib/base-url.js';
import { SectionLink } from './navigation.jsx';

export const consultantPortrait = asset('images/company/consultant.webp?v=3');

const CallbackContext = createContext(null);
export const useCallbackForm = () => useContext(CallbackContext);
export const PRIVACY_URL = import.meta.env.VITE_DEMO === 'showroom' ? '#/showroom/company/konfid.php' : 'https://dvk-style.ru/company/konfid.php';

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
  const [drafts, setDrafts] = useState({});
  function update(kind, change) {
    setDrafts(previous => ({ ...previous, [kind]: change(previous[kind]) }));
  }
  function open(kind, opener = document.activeElement, officePhone, officeCity) {
    update(kind, draft => ({ ...draft, opener, officePhone, officeCity }));
  }
  return <CallbackContext.Provider value={open}>
    {children}
    {Object.entries(drafts).map(([kind, draft]) => draft && (
      <Dialog key={kind} opener={draft.opener} title={kind === 'phone' ? 'Обратный звонок' : 'Быстрая заявка'}
        onClose={() => update(kind, current => current.sent ? null : { ...current, opener: null })}>
        <QuickRequestForm active={Boolean(draft.opener)} phoneOnly={kind === 'phone'} officePhone={draft.officePhone} officeCity={draft.officeCity}
          onCompletedChange={sent => update(kind, current => current?.opener ? { ...current, sent } : null)} />
      </Dialog>
    ))}
  </CallbackContext.Provider>;
}

// Медиазапрос учитывает маленькие сенсорные экраны и поворот телефона.
// Явный тип устройства отличает планшет в узком окне и телефон в альбомной ориентации.
function usePhoneDialer() {
  const compactTouch = useMediaQuery('(pointer: coarse) and (max-width: 700px), (pointer: coarse) and (orientation: landscape) and (max-height: 520px)');
  const agent = globalThis.navigator;
  const ua = agent?.userAgent ?? '';
  if (/iPad/i.test(ua) || (/Macintosh/i.test(ua) && agent.maxTouchPoints > 1)) return false;
  if (/iPhone|iPod|Android.+Mobile|Windows Phone/i.test(ua) || agent?.userAgentData?.mobile) return true;
  if (/Android/i.test(ua)) return false;
  return compactTouch;
}

export function CallbackPhone({ phone, officeCity, children, className, ...props }) {
  const dial = usePhoneDialer();
  const openForm = useCallbackForm();
  if (dial || !openForm) {
    return <a className={className} href={'tel:' + toTel(phone)} aria-label={'Позвонить по номеру ' + phone} {...props}>{children ?? phone}</a>;
  }
  return <button type="button" className={className} aria-haspopup="dialog" aria-label={'Обратный звонок, ' + phone}
    onClick={event => openForm('phone', event.currentTarget, phone, officeCity)} {...props}>{children ?? phone}</button>;
}

export function Messengers({ city, compact = false, showNumber = !compact }) {
  const contacts = getCompany().messengers;
  const number = showNumber && <span className="v2-messenger-number">Телефон для мессенджеров <CallbackPhone phone={compact ? formatPhone(contacts.phone) : contacts.phone} officeCity={city} /></span>;
  return <div className="v2-messengers" data-compact={compact || undefined} role="group" aria-label={compact && city ? "Мессенджеры · " + city : "Мессенджеры"}>
    {!compact && number}
    <a href={contacts.telegram} target="_blank" rel="noreferrer"><Send size={17} aria-hidden="true" /> Telegram</a>
    <a href={contacts.whatsapp} target="_blank" rel="noreferrer"><Phone size={16} aria-hidden="true" /> WhatsApp</a>
    <a href={contacts.max} target="_blank" rel="noreferrer"><MessageCircle size={17} aria-hidden="true" /> MAX</a>
    {compact && number}
  </div>;
}

export function QuickRequestForm({ active = true, inline = false, quoteServices, phoneOnly = false, officePhone, officeCity, onCompletedChange }) {
  const { city } = useCity();
  const kp = useKp();
  const id = useId();
  const busy = useRef(false);
  const captcha = useRef(null);
  const [draft, setDraft] = useState(null);
  const [state, setState] = useState('idle');
  const [error, setError] = useState('');
  const [invalid, setInvalid] = useState('');
  const [comment, setComment] = useState(false);
  const heading = phoneOnly ? 'Обратный звонок' : 'Быстрая заявка';
  const quote = Boolean(quoteServices);
  const withSelection = quote && kp.count > 0;
  const submitLabel = mailMode() ? 'Подготовить письмо' : phoneOnly ? 'Перезвоните мне' : quote ? (withSelection ? 'Отправить запрос КП' : 'Отправить заявку') : 'Свяжитесь со мной';
  async function submit(event) {
    event.preventDefault();
    if (busy.current) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const name = fields.get('name').trim();
    const contact = fields.get('contact').trim();
    const email = !phoneOnly && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
    const phone = /^[+\d\s().-]+$/.test(contact) && isPhoneComplete(contact);
    if (!name || !(email || phone)) {
      const field = name ? 'contact' : 'name';
      setInvalid(field);
      setError(!name ? 'Укажите ваше имя.' : phoneOnly ? 'Введите полный номер телефона.' : 'Введите телефон с кодом города или электронную почту.');
      form.elements[field].focus();
      return;
    }
    setInvalid('');
    setError('');
    const check = captcha.current?.verify();
    if (!check) return;
    busy.current = true;
    setState('sending');
    try {
      // У нескольких офисов общий номер, но разные адреса для заявок.
      const offices = getCompany().cities;
      const mainOffices = Object.values(offices);
      const office = (officeCity && [...mainOffices, ...getRepresentativeOffices()].find(place => place.label === officeCity))
        || (officePhone && mainOffices.find(place => place.phones?.includes(officePhone)))
        || offices[city];
      const request = { variant: 'showroom', captchaToken: check.token, objectType: heading, spamTrap: fields.get(trapFieldName()), city: officeCity ?? office?.label ?? city, officePhone, name,
        email: email ? contact : '', phone: phone ? formatPhone(contact) : '', comment: fields.get('comment')?.trim() ?? '', consent: fields.has('consent'),
        quoteOptions: quote || kp.count > 0 ? getQuoteOptions(quoteServices) : undefined,
        items: kpItemsToPayload(kp.items) };
      const result = await submitRequest(request);
      if (result.demo && mailMode()) setDraft(prepareMail(request, office));
      if (result.ok) { setState(result.demo ? 'demo' : 'sent'); onCompletedChange?.(true); }
      else { captcha.current?.reset(); setError(result.error); setState('idle'); }
    } catch { captcha.current?.reset(); setError('Не удалось отправить заявку. Попробуйте ещё раз.'); setState('idle'); }
    finally { busy.current = false; }
  }
  const done = state === 'sent' || state === 'demo';
  return <div className={"v2-quick-card" + (inline ? " v3-quick-inline" : "")}>
    <div className="v2-quick-intro">
      <img src={consultantPortrait} alt="" width="900" height="900" loading={inline ? 'lazy' : 'eager'} decoding="async" />
      <div className="v2-quick-label">
        {phoneOnly ? <Phone size={24} aria-hidden="true" /> : <MessageCircle size={24} strokeWidth={1.6} aria-hidden="true" />}
        {inline ? <span>Быстрая заявка</span> : <h2 id={id + '-title'}>{quote ? 'Контактные данные' : heading}</h2>}
        {inline && kp.count > 0 && <SectionLink className="v3-quick-selection" to="/showroom#sr-kp-review" targetId="sr-kp-review">
          В заявку войдут товары ({kp.count})
        </SectionLink>}
      </div>
      {inline && <h2 id={id + '-title'}>Проще обсудить с менеджером?</h2>}
      {!done && mailMode() ? <p>Отправьте готовое письмо из своей почты.</p> : !done && !inline && <p>{phoneOnly ? 'Оставьте свой номер, и менеджер вам перезвонит.' : withSelection ? 'Подготовим коммерческое предложение по товарам из вашей подборки.' : 'Оставьте имя и удобный контакт. Детали обсудим лично.'}</p>}
    </div>
    {done ? <div className="v2-thanks" role="status"><Check size={24} /><strong>{draft ? 'Письмо подготовлено' : state === 'demo' ? 'Демонстрационная заявка заполнена' : 'Заявка отправлена'}</strong>
      {draft ? <MailDraft draft={draft} /> : <p>{state === 'demo' ? 'Это тестовая версия. Контакты остались в браузере.' : 'Менеджер свяжется с вами по указанному контакту.'}</p>}
      <button type="button" onClick={() => { setState('idle'); setDraft(null); setComment(false); onCompletedChange?.(false); }}>Заполнить ещё раз</button></div>
      : <form onSubmit={submit} aria-labelledby={id + '-title'}>
        <SpamTrap />
        {!inline && kp.count > 0 && <details className="v2-quick-items"><summary>В заявку войдут товары ({kp.count})</summary>
          <ul>{kp.items.map(item => <li key={item.id}>{item.product?.name ?? item.id} × {item.qty}</li>)}</ul>
        </details>}
        <div className="v2-quick-fields">
          <label>Ваше имя<input className="v2-quick-input" placeholder="Как к вам обращаться" name="name" autoComplete="given-name" maxLength="100" required
            aria-invalid={invalid === 'name' || undefined} aria-describedby={invalid === 'name' ? id + '-error' : undefined} /></label>
          <label>{phoneOnly ? 'Ваш телефон' : 'Телефон или почта'}<input className="v2-quick-input"
            type={phoneOnly ? 'tel' : 'text'} placeholder={phoneOnly ? '+7 (___) ___-__-__' : 'Номер или адрес почты'}
            name="contact" autoComplete={phoneOnly ? 'tel' : 'off'} maxLength={phoneOnly ? 32 : 254} required
            aria-invalid={invalid === 'contact' || undefined} aria-describedby={invalid === 'contact' ? id + '-error' : undefined} /></label>
        </div>
        {comment ? <label className="v2-full"><span>Комментарий (по желанию)</span><textarea className="v2-quick-input" name="comment" rows="2" maxLength="3000" /></label>
          : <button className="v2-add-note" type="button" onClick={() => setComment(true)}>+ Добавить комментарий</button>}
        {active && <RequestCaptcha verification={captcha} />}
        <div className="v2-consent-wrap">
          <label className="v2-consent"><input name="consent" type="checkbox" required /><span>Я соглашаюсь на <a href={PRIVACY_URL} target="_blank" rel="noreferrer">обработку персональных данных</a></span></label>
          <OfferNotice kind="form" />
        </div>
        {error && <p role="alert" id={id + '-error'} className="v2-form-error">{error}</p>}
        <button type="submit" className="v2-send" disabled={state === 'sending'}>{state === 'sending' ? 'Отправляем…' : submitLabel} <ArrowUpRight size={16} /></button>
      </form>}
  </div>;
}
