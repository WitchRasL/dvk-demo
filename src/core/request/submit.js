// Отправка заявки через адаптер. Адрес формы — только переменная VITE_FORM_ENDPOINT
// (Formspree или Web3Forms). Пока её нет, заявка никуда не уходит: демо-режим.

import { captchaConfig } from './turnstile.js';

const TEXT_FIELDS = ['variant', 'direction', 'objectType', 'objectNote', 'timing', 'name', 'phone', 'email', 'city', 'officePhone', 'comment'];
const DEFAULT_TIMEOUT_MS = 20000;

export const SUBMIT_ERRORS = {
  spam: 'Отправка остановлена защитой от спама. Если вы заполняли форму вручную, обновите страницу и попробуйте ещё раз.',
  captcha: 'Подтвердите проверку от спама и повторите отправку.',
  network: 'Нет соединения с сервисом заявок. Проверьте интернет и отправьте ещё раз.',
  service: 'Сервис приёма заявок сейчас недоступен. Повторите чуть позже или позвоните нам.',
};

// Названия полей поддерживаются серверными фильтрами обоих адаптеров.
export function trapFieldName(endpoint = import.meta.env.VITE_FORM_ENDPOINT) {
  try {
    return new URL(endpoint).hostname === 'api.web3forms.com' ? 'botcheck' : '_gotcha';
  } catch {
    return '_gotcha';
  }
}

export function readSpamTrap(form) {
  return String(new FormData(form).get(trapFieldName()) ?? '').trim();
}

/** Строки КП → читаемый список для письма: «1. Название × 2 — ссылка». */
function formatItems(items) {
  return items
    .map((item, index) => `${index + 1}. ${item.name} × ${item.qty}${item.sourceUrl ? ` — ${item.sourceUrl}` : ''}`)
    .join('\n');
}

function buildFormData(payload, endpoint) {
  const form = new FormData();
  for (const field of TEXT_FIELDS) {
    const value = payload[field];
    if (value != null && String(value).trim() !== '') form.append(field, String(value));
  }
  // Web3Forms ожидает botcheck только у отмеченного флажка.
  if (trapFieldName(endpoint) === '_gotcha') form.append('_gotcha', payload.spamTrap ?? '');
  if (payload.captchaToken) form.append('cf-turnstile-response', payload.captchaToken);
  form.append('consent', payload.consent ? 'yes' : 'no');
  if (payload.items?.length) form.append('items', formatItems(payload.items));
  if (payload.quoteOptions) {
    const { assembly, delivery, customerType } = payload.quoteOptions;
    form.append('assembly', assembly ? 'Да' : 'Нет');
    form.append('delivery', delivery ? 'Да' : 'Нет');
    if (customerType === 'individual') form.append('customerType', 'Физическое лицо');
    if (customerType === 'company') form.append('customerType', 'Юридическое лицо');
  }
  if (payload.file) form.append('attachment', payload.file, payload.file.name);
  // Web3Forms ждёт публичный ключ доступа в теле формы; храним его вместе с адресом в одной переменной.
  try {
    const accessKey = new URL(endpoint).searchParams.get('access_key');
    if (accessKey) form.append('access_key', accessKey);
  } catch {
    // не URL — fetch сам вернёт ошибку, ключ искать негде
  }
  return form;
}

/**
 * @param {{ variant, direction, objectType, objectNote, timing, name, phone, email, city, officePhone, comment, consent, spamTrap, captchaToken,
 *   items: { id, name, qty, sourceUrl }[], file: File|null }} payload
 * @param {{ endpoint?: string, fetchImpl?: typeof fetch, timeoutMs?: number }} [options]
 * @returns {Promise<{ ok: true, demo: boolean } | { ok: false, error: string }>}
 */
export async function submitRequest(
  payload,
  { endpoint = import.meta.env.VITE_FORM_ENDPOINT, fetchImpl = globalThis.fetch?.bind(globalThis), timeoutMs = DEFAULT_TIMEOUT_MS } = {},
) {
  if (String(payload.spamTrap ?? '').trim()) return { ok: false, error: SUBMIT_ERRORS.spam };
  const url = typeof endpoint === 'string' ? endpoint.trim() : '';
  if (!url) return { ok: true, demo: true };

  if (payload.variant === 'showroom') {
    const token = payload.captchaToken;
    if (!captchaConfig(url).siteKey || typeof token !== 'string' || !token.trim() || token.includes('.DUMMY.TOKEN.')) {
      return { ok: false, error: SUBMIT_ERRORS.captcha };
    }
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(url, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: buildFormData(payload, url),
      signal: controller.signal,
    });
    if (!response.ok) return { ok: false, error: SUBMIT_ERRORS.service };
    let body = null;
    try {
      body = await response.json();
    } catch {
      // пустое или не JSON-тело при 2xx — считаем отправку удавшейся
    }
    if (body && (body.success === false || body.ok === false)) return { ok: false, error: SUBMIT_ERRORS.service };
    return { ok: true, demo: false };
  } catch (error) {
    return { ok: false, error: error?.name === 'AbortError' ? SUBMIT_ERRORS.service : SUBMIT_ERRORS.network };
  } finally {
    clearTimeout(timer);
  }
}
