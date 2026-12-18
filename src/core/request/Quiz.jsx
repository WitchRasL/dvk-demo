// Квиз подбора: направление → объект → сроки → контакты. Состояние и отправка — в useQuiz (core/request).
// Здесь только разметка: радио-плитки, поля с ошибками у поля, маска телефона, файл, согласие 152-ФЗ, экран успеха.
import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, ArrowRight, Check, CircleAlert, Phone } from 'lucide-react';
import { cn } from '../../lib/utils.js';
import { buildCatalogUrl, getCompany, getDirections } from '../catalog/index.js';
import { CITIES, useCity } from '../city/index.js';
import { useKp } from '../kp/index.js';
import { Field, FieldError, fieldClass } from '../ui/form.jsx';
import { OfferNotice } from '../ui/OfferNotice.jsx';
import { useVariant } from '../variants/VariantContext.jsx';
import { RequestCaptcha } from './RequestCaptcha.jsx';
import { SpamTrap } from './SpamTrap.jsx';
import { readSpamTrap } from './submit.js';
import { formatPhone } from './phone.js';
import { mailMode } from './mail-draft.js';
import { MailDraft } from './MailDraft.jsx';
import { useQuiz } from './quiz.js';
import { OTHER_CITY, validateFile, validateStep, industriesFor, UNSURE_DIRECTION, TIMING_OPTIONS, OTHER_OBJECT } from './validation.js';

const FILE_ACCEPT = '.pdf,.jpg,.jpeg,.png,.dwg,application/pdf,image/jpeg,image/png';

const STEP_LABELS = { direction: 'Направление', object: 'Объект', timing: 'Сроки', contacts: 'Контакты' };
const STEP_TITLES = {
  direction: 'Какое направление вас интересует?',
  object: 'Для какого объекта?',
  timing: 'Когда нужно оборудование?',
  contacts: 'Как с вами связаться?',
};

/** Радио-плитки: выбранная подсвечена рамкой и фоном, фокус виден. */
function ChoiceGroup({ legendRef, legend, hint, name, options, value, onChange, error, compactList = false }) {
  const errorId = useId();
  const legendId = useId();
  return (
    <fieldset className="min-w-0" data-invalid={error ? 'true' : undefined} aria-describedby={error ? errorId : undefined}>
      <legend id={legendId} ref={legendRef} tabIndex={-1} className="font-display text-xl leading-snug text-balance outline-offset-4 md:text-2xl">
        {legend}
      </legend>
      {hint ? <p className="mt-2 text-sm text-fg-muted">{hint}</p> : null}
      {compactList ? (
        <select name={name} value={value} onChange={event => onChange(event.target.value)} aria-labelledby={legendId}
          aria-invalid={error ? true : undefined} aria-describedby={error ? errorId : undefined} className={cn(fieldClass, 'mt-2')}>
          <option value="" disabled>Выберите тип объекта</option>
          {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      ) : (
        <div className="quiz-options mt-4 grid gap-3 sm:grid-cols-2">
          {options.map((option) => (
            <label
              key={option.value}
              className={cn(
                'quiz-option flex cursor-pointer items-start gap-3 rounded-lg border bg-surface p-4 transition-[opacity] duration-fast ease-out',
                'hover:bg-surface-2 has-checked:border-fg has-checked:bg-surface-2 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus',
                error ? 'border-[color:var(--danger)]' : 'border-line',
              )}
            >
              <input type="radio" name={name} value={option.value} checked={value === option.value} onChange={() => onChange(option.value)} className="mt-1 size-4 shrink-0" />
              <span className="min-w-0">
                <span className="block text-base font-medium text-pretty text-fg">{option.label}</span>
                {option.text ? <span className="mt-1 block text-sm text-pretty text-fg-muted">{option.text}</span> : null}
              </span>
            </label>
          ))}
        </div>
      )}
      <FieldError id={errorId} className="mt-3">
        {error}
      </FieldError>
    </fieldset>
  );
}

function StepProgress({ steps, step }) {
  return (
    <>
    <p className="quiz-progress-mobile sm:hidden">Шаг {step + 1} из {steps.length} · {STEP_LABELS[steps[step]]}</p>
    <ol aria-label="Шаги заявки" className="hidden sm:grid grid-cols-4 gap-2">
      {steps.map((stepId, index) => {
        const done = index < step;
        const current = index === step;
        return (
          <li key={stepId} aria-current={current ? 'step' : undefined} className={cn('flex min-w-0 flex-col gap-1.5 border-t-2 pt-2 text-xs sm:text-sm', done || current ? 'border-fg' : 'border-line')}>
            <span className={cn('flex items-center gap-1 truncate', current ? 'font-medium text-fg' : 'text-fg-muted')}>
              {done ? <Check className="size-3.5 shrink-0" aria-hidden="true" /> : <span className="tabular" aria-hidden="true">{index + 1}</span>}
              <span className="truncate">{STEP_LABELS[stepId]}</span>
              <span className="sr-only">{done ? ' - готово' : current ? ' - текущий шаг' : ''}</span>
            </span>
          </li>
        );
      })}
    </ol>
    </>
  );
}

function PhoneLine({ contacts, className, phoneLink: PhoneLink }) {
  const phone = contacts?.phones?.[0];
  if (!phone) return null;
  return (
    <p className={cn('flex flex-wrap items-center gap-x-2 text-sm text-fg-muted', className)}>
      <Phone className="size-4" aria-hidden="true" />
      Связаться с нами
      <PhoneLink phone={phone} className="tabular text-fg underline underline-offset-4 hover:no-underline" />
      <span>({contacts.label})</span>
    </p>
  );
}

function OptionalProjectFields({ compact, fileError, children }) {
  if (!compact) return children;
  return <details className="quiz-extras" open={fileError ? true : undefined}>
    <summary>Комментарий и план помещения</summary>
    <div className="quiz-extras__fields">{children}</div>
  </details>;
}

/** A containing section may supply its heading and contact links when embedding the quiz. */
export function Quiz({ className, labelledBy, title, privacyUrl, catalogHref, contactPortrait, compact = false, quoteServices, onSubmitted }) {
  const { id: variantId, ui } = useVariant();
  const quiz = useQuiz();
  const kp = useKp();
  const { contacts } = useCity();
  const company = getCompany();
  const formRef = useRef(null);
  const captcha = useRef(null);
  const stepNavRef = useRef(null);
  const legendRef = useRef(null);
  const successRef = useRef(null);
  const shownStep = useRef(null);
  const [fileKey, setFileKey] = useState(0);
  const [submitAttempt, setSubmitAttempt] = useState(0);

  const { values, errors, stepId, step, status } = quiz;
  const submitting = status === 'submitting';
  const fileError = errors.file ?? validateFile(values.file);

  // Новый шаг — фокус на его заголовок: клавиатура и скринридер не остаются на пропавшей кнопке.
  useEffect(() => {
    const previous = shownStep.current;
    shownStep.current = step;
    if (previous !== null && previous !== step) {
      legendRef.current?.focus({ preventScroll: true });
      stepNavRef.current?.scrollIntoView?.({ block: 'nearest', behavior: 'instant' });
    }
  }, [step]);

  // Нажали «Далее» без ответа — фокус на первое проблемное поле.
  useEffect(() => {
    if (!submitAttempt) return;
    const target = formRef.current?.querySelector('[data-invalid="true"] input, [aria-invalid="true"]');
    const details = target?.closest('details');
    if (details) details.open = true;
    target?.focus({ preventScroll: false });
  }, [submitAttempt]);

  useEffect(() => {
    if (status === 'success') successRef.current?.focus();
  }, [status]);

  async function onSubmit(event) {
    event.preventDefault();
    if (submitting) return;
    setSubmitAttempt(attempt => attempt + 1);
    if (!quiz.isLast) {
      quiz.next();
      return;
    }
    if (!values.city) quiz.set('city', contacts?.label ?? '');
    const contactErrors = validateStep('contacts', { ...values, city: values.city || contacts?.label });
    let captchaToken;
    if (variantId === 'showroom' && !Object.keys(contactErrors).length) {
      const check = captcha.current?.verify();
      if (!check) return;
      captchaToken = check.token;
    }
    const result = await quiz.submit({ variant: variantId, spamTrap: readSpamTrap(event.currentTarget), captchaToken, quoteServices });
    if (result?.ok) onSubmitted?.();
    if (result && !result.ok) captcha.current?.reset();
  }

  const directions = getDirections();
  const industries = industriesFor(values.direction);
  const cityOptions = [...CITIES.map((id) => company.cities?.[id]?.label).filter(Boolean), OTHER_CITY];
  const consentField = <div className="quiz-consent" data-invalid={errors.consent ? 'true' : undefined}>
    <ConsentField privacyUrl={privacyUrl} checked={values.consent} error={errors.consent} onChange={(checked) => quiz.set('consent', checked)} variantId={variantId} />
    {variantId === 'showroom' && <OfferNotice kind="form" />}
  </div>;
  const embeddedTitle = title && <h3 id={labelledBy}>{title}</h3>;

  if (status === 'success') {
    return (
      <section id="quiz" tabIndex={-1} className={cn('quiz outline-none', className)} aria-labelledby="quiz-done">
        {embeddedTitle}
        <div className="max-w-xl border-y border-line py-10" role="status">
          <h2 id="quiz-done" ref={successRef} tabIndex={-1} className="font-display text-2xl leading-tight text-balance outline-offset-4 md:text-3xl">
            {quiz.mail ? 'Письмо подготовлено' : quiz.demo ? 'Демо: заявка не отправлена' : 'Заявка отправлена'}
          </h2>
          {quiz.mail ? <MailDraft draft={quiz.mail} /> : <p className="mt-3 max-w-[56ch] text-base text-pretty text-fg-muted">
            {quiz.demo
              ? 'Так выглядит экран после отправки. Адрес приёма заявок пока не подключён, поэтому ничего никуда не ушло.'
              : `Мы получили вашу заявку. ${company.promise}.`}
          </p>}
          <div className="mt-6 flex flex-wrap gap-3">
            <ui.Button {...(catalogHref ? { href: catalogHref, target: '_blank', rel: 'noreferrer' } : { to: buildCatalogUrl(variantId, {}) })}>В каталог</ui.Button>
            <ui.Button variant="secondary" onClick={() => quiz.reset()}>
              Новая заявка
            </ui.Button>
          </div>
          <PhoneLine phoneLink={ui.PhoneLink} contacts={contacts} className="mt-6" />
        </div>
      </section>
    );
  }

  const backButton = !quiz.isFirst && (
    <ui.Button type="button" variant="ghost" onClick={quiz.back} disabled={submitting}>
      <ArrowLeft className="size-4" aria-hidden="true" />
      Назад
    </ui.Button>
  );
  const backAtTop = compact || Boolean(contactPortrait);
  const besideContactLegend = !compact && quiz.isLast && Boolean(contactPortrait);
  const stepNav = backAtTop && backButton && (
    <span ref={stepNavRef} className="quiz-step-nav">
      {backButton}
      {quiz.isLast && contactPortrait && <img className={compact ? 'quiz-header-portrait' : 'quiz-contact-portrait'}
        src={contactPortrait} alt="" width="360" height="360" decoding="async" />}
    </span>
  );

  return (
    <section id="quiz" tabIndex={-1} className={cn('quiz outline-none', className)} aria-label={labelledBy ? 'Анкета подбора оборудования' : undefined} aria-labelledby={labelledBy ? undefined : 'quiz-title'}>
      <header className="quiz-heading">
        {embeddedTitle}
        {!labelledBy && <h2 id="quiz-title" className="font-display text-2xl leading-tight text-balance md:text-3xl">
          Бесплатный подбор
        </h2>}
        {!besideContactLegend && stepNav}
        <p className="mt-2 max-w-[56ch] text-base text-pretty text-fg-muted">{company.promise}.</p>
      </header>

      <form ref={formRef} onSubmit={onSubmit} noValidate className="mt-7 flex flex-col gap-7">
        <SpamTrap />
        <StepProgress steps={quiz.steps} step={step} />

        <ui.Reveal key={stepId} className={compact ? 'quiz-step' : undefined}>
          {stepId === 'direction' ? (
            <ChoiceGroup
              legendRef={legendRef}
              legend={STEP_TITLES.direction}
              name="quiz-direction"
              value={values.direction}
              error={errors.direction}
              onChange={(value) => quiz.set('direction', value)}
              options={[
                ...directions.map((direction) => ({ value: direction.name, label: direction.name, text: direction.summary })),
                { value: UNSURE_DIRECTION, label: UNSURE_DIRECTION },
              ]}
            />
          ) : null}

          {stepId === 'object' ? (
            <div className="quiz-object flex flex-col gap-6">
              <ChoiceGroup
                legendRef={legendRef}
                legend={STEP_TITLES.object}
                name="quiz-object"
                compactList={compact && industries.length > 5}
                value={values.objectType}
                error={errors.objectType}
                onChange={(value) => quiz.set('objectType', value)}
                options={[...industries.map((industry) => ({ value: industry.name, label: industry.name })), { value: OTHER_OBJECT, label: OTHER_OBJECT }]}
              />
              <Field label="Что известно об объекте" optional hint="Город, площадь, что нужно разместить.">
                {(props) => (
                  <textarea
                    {...props}
                    rows={3}
                    maxLength={2000}
                    value={values.objectNote}
                    onChange={(event) => quiz.set('objectNote', event.target.value)}
                    className={cn(fieldClass, 'resize-y')}
                  />
                )}
              </Field>
            </div>
          ) : null}

          {stepId === 'timing' ? (
            <ChoiceGroup
              legendRef={legendRef}
              legend={STEP_TITLES.timing}
              name="quiz-timing"
              value={values.timing}
              error={errors.timing}
              onChange={(value) => quiz.set('timing', value)}
              options={TIMING_OPTIONS.map((option) => ({ value: option, label: option }))}
            />
          ) : null}

          {stepId === 'contacts' ? (
            <fieldset className="quiz-contacts flex min-w-0 flex-col gap-5" aria-label={STEP_TITLES.contacts}>
              <legend ref={legendRef} tabIndex={-1} className="mb-1 font-display text-xl leading-snug text-balance outline-offset-4 md:text-2xl">
                {STEP_TITLES.contacts}
                {besideContactLegend && stepNav}
              </legend>
              <div className="quiz-contact-fields grid gap-5 sm:grid-cols-2">
                <Field label="Имя" error={errors.name}>
                  {(props) => <input {...props} type="text" autoComplete="name" value={values.name} onChange={(event) => quiz.set('name', event.target.value)} className={fieldClass} />}
                </Field>
                <Field label="Телефон" error={errors.phone}>
                  {(props) => (
                    <input
                      {...props}
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      placeholder="+7 (___) ___-__-__"
                      value={values.phone}
                      onChange={(event) => quiz.set('phone', formatPhone(event.target.value))}
                      className={cn(fieldClass, 'tabular')}
                    />
                  )}
                </Field>
                <Field label="Почта" optional error={errors.email}>
                  {(props) => (
                    <input {...props} type="email" inputMode="email" autoComplete="email" value={values.email} onChange={(event) => quiz.set('email', event.target.value)} className={fieldClass} />
                  )}
                </Field>
                <Field label="Город">
                  {(props) => (
                    <select {...props} value={values.city || contacts?.label || ''} onChange={(event) => quiz.set('city', event.target.value)} className={fieldClass}>
                      {cityOptions.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  )}
                </Field>
                {values.city === OTHER_CITY && <Field label="Ваш город" error={errors.otherCity}>
                  {(props) => <input {...props} type="text" autoComplete="address-level2" maxLength={120} value={values.otherCity}
                    onChange={event => quiz.set('otherCity', event.target.value)} className={fieldClass} />}
                </Field>}
              </div>
              <div className="quiz-contact-options contents">
                <OptionalProjectFields compact={compact} fileError={fileError}>
                  <Field label="Комментарий" optional={!compact}>
                    {(props) => (
                      <textarea {...props} rows={3} maxLength={2000} value={values.comment} onChange={(event) => quiz.set('comment', event.target.value)} className={cn(fieldClass, 'resize-y')} />
                    )}
                  </Field>
                  <Field label="План помещения" optional={!compact} hint="PDF, JPG, PNG или DWG, до 10 МБ." error={fileError}>
                    {(props) => (
                      <div className="flex flex-wrap items-center gap-3">
                        <input
                          key={fileKey}
                          {...props}
                          type="file"
                          accept={FILE_ACCEPT}
                          onChange={(event) => quiz.set('file', event.target.files?.[0] ?? null)}
                          className={cn(
                            fieldClass,
                            'min-w-0 flex-1 cursor-pointer p-1.5 text-sm text-fg-muted',
                            'file:mr-3 file:min-h-8 file:cursor-pointer file:rounded-base file:border-0 file:bg-surface-2 file:px-3.5 file:py-1.5 file:text-sm file:font-medium file:text-fg',
                          )}
                        />
                        {values.file ? (
                          <ui.Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              quiz.set('file', null);
                              setFileKey((key) => key + 1);
                            }}
                          >
                            Убрать файл
                          </ui.Button>
                        ) : null}
                      </div>
                    )}
                  </Field>
                </OptionalProjectFields>

                {mailMode() && <p className="text-sm">Отправьте готовое письмо из своей почты. План помещения прикрепите к письму вручную.</p>}
                {variantId === 'showroom' && <RequestCaptcha verification={captcha} />}
                {!compact && consentField}

                {(!compact || kp.count > 0) && <p className="text-sm text-fg-muted">
                  {kp.count
                    ? `К заявке приложим вашу подборку: ${kp.count} из запроса КП.`
                    : 'Подборки товаров нет - это нормально: подберём оборудование сами.'}
                </p>}
              </div>
            </fieldset>
          ) : null}
        </ui.Reveal>

        {status === 'error' ? (
          <div role="alert" className="flex flex-col gap-2 rounded-base border border-[color:var(--danger)] p-4 text-base text-fg">
            <p className="flex items-center gap-2 font-medium">
              <CircleAlert className="size-5 shrink-0 text-[color:var(--danger)]" aria-hidden="true" />
              Заявка не отправилась
            </p>
            <p className="text-pretty">{quiz.error} Введённые данные сохранены.</p>
            <PhoneLine phoneLink={ui.PhoneLink} contacts={contacts} className="text-fg" />
          </div>
        ) : null}

        <div className="quiz-actions flex flex-wrap items-center gap-3">
          {compact && quiz.isLast && consentField}
          {!backAtTop && backButton}
          <ui.Button type="submit" loading={submitting} className="min-w-44">
            {submitting ? 'Отправляем…' : quiz.isLast ? mailMode() ? 'Подготовить письмо' : (status === 'error' ? 'Отправить ещё раз' : 'Отправить заявку') : 'Далее'}
            {!submitting && !quiz.isLast ? <ArrowRight className="size-4" aria-hidden="true" /> : null}
          </ui.Button>
        </div>
        {quiz.isLast && !compact && status !== 'error' ? <PhoneLine phoneLink={ui.PhoneLink} contacts={contacts} /> : null}
      </form>
    </section>
  );
}

function ConsentField({ checked, error, onChange, variantId, privacyUrl }) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="flex cursor-pointer items-start gap-3 text-sm text-pretty text-fg">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="mt-0.5 size-5 shrink-0"
        />
        <span>
          Согласен на обработку персональных данных (152-ФЗ).{' '}
          <Link to={privacyUrl ?? `/${variantId}/privacy`} target="_blank" rel="noopener" className="underline underline-offset-4 hover:no-underline">
            Политика обработки данных
          </Link>
        </span>
      </label>
      <FieldError id={errorId}>{error}</FieldError>
    </div>
  );
}
