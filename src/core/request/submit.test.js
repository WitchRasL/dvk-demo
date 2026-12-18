import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { submitRequest } from './index.js';
import { SUBMIT_ERRORS, trapFieldName } from './submit.js';

const ENDPOINT = 'https://forms.example.test/f/abc123';

const payload = {
  variant: 'showroom',
  captchaToken: 'token-from-test-provider',
  direction: 'retail',
  objectType: 'pharmacy',
  objectNote: 'Аптека, 80 м²',
  timing: 'в течение месяца',
  name: 'Анна',
  phone: '+7 (912) 345-67-89',
  email: 'anna@example.ru',
  city: 'spb',
  comment: '',
  consent: true,
  items: [
    { id: 'p01', name: 'Витрина узкая торговая', qty: 2, sourceUrl: 'https://example.test/vitrina-uzkaya' },
    { id: 'p04', name: 'Прилавок-касса', qty: 1, sourceUrl: null },
  ],
  file: null,
};

const okResponse = (body = { ok: true }) => ({ ok: true, status: 200, json: async () => body });
const failResponse = (status) => ({ ok: false, status, json: async () => ({ error: 'upstream' }) });

beforeEach(() => vi.stubEnv('VITE_TURNSTILE_SITE_KEY', 'unit-test-site-key'));

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('submitRequest: демо-режим', () => {
  it('без адреса формы ничего не уходит в сеть, ответ — демо-успех', async () => {
    const fetchImpl = vi.fn();
    expect(await submitRequest(payload, { endpoint: '', fetchImpl })).toEqual({ ok: true, demo: true });
    expect(await submitRequest(payload, { endpoint: '   ', fetchImpl })).toEqual({ ok: true, demo: true });
    expect(await submitRequest(payload, { endpoint: null, fetchImpl })).toEqual({ ok: true, demo: true });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('адрес по умолчанию — VITE_FORM_ENDPOINT; не задан — демо', async () => {
    const fetchImpl = vi.fn(async () => okResponse());
    vi.stubEnv('VITE_FORM_ENDPOINT', '');
    expect(await submitRequest(payload, { fetchImpl })).toEqual({ ok: true, demo: true });
    expect(fetchImpl).not.toHaveBeenCalled();

    vi.stubEnv('VITE_FORM_ENDPOINT', ENDPOINT);
    expect(await submitRequest(payload, { fetchImpl })).toEqual({ ok: true, demo: false });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(fetchImpl.mock.calls[0][0]).toBe(ENDPOINT);
  });
});

describe('submitRequest: отправка', () => {
  it('передаёт услуги и тип заказчика вместе с подборкой', async () => {
    const fetchImpl = vi.fn(async () => okResponse());
    await submitRequest({ ...payload, quoteOptions: { assembly: false, delivery: true, customerType: 'individual' } }, { endpoint: ENDPOINT, fetchImpl });
    const data = fetchImpl.mock.calls[0][1].body;
    expect([data.get('assembly'), data.get('delivery'), data.get('customerType')]).toEqual(['Нет', 'Да', 'Физическое лицо']);
    expect(data.get('items')).toContain(payload.items[0].name);
  });
  it('POST multipart/form-data с Accept: application/json; заголовок Content-Type ставит браузер', async () => {
    const fetchImpl = vi.fn(async () => okResponse());
    const result = await submitRequest(payload, { endpoint: ENDPOINT, fetchImpl });
    expect(result).toEqual({ ok: true, demo: false });
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe(ENDPOINT);
    expect(init.method).toBe('POST');
    expect(init.headers).toEqual({ Accept: 'application/json' });
    expect(init.body).toBeInstanceOf(FormData);
  });

  it('поля заявки и список КП уходят в форме; пустые поля пропускаются', async () => {
    const fetchImpl = vi.fn(async () => okResponse());
    await submitRequest(payload, { endpoint: ENDPOINT, fetchImpl });
    const body = fetchImpl.mock.calls[0][1].body;
    expect(body.get('cf-turnstile-response')).toBe(payload.captchaToken);
    expect(body.get('name')).toBe('Анна');
    expect(body.get('phone')).toBe('+7 (912) 345-67-89');
    expect(body.get('email')).toBe('anna@example.ru');
    expect(body.get('city')).toBe('spb');
    expect(body.get('direction')).toBe('retail');
    expect(body.get('objectType')).toBe('pharmacy');
    expect(body.get('objectNote')).toBe('Аптека, 80 м²');
    expect(body.get('timing')).toBe('в течение месяца');
    expect(body.get('variant')).toBe('showroom');
    expect(body.get('consent')).toBe('yes');
    expect(body.has('comment')).toBe(false);
    expect(body.has('attachment')).toBe(false);
    expect(body.get('items')).toBe(
      ['1. Витрина узкая торговая × 2 — https://example.test/vitrina-uzkaya', '2. Прилавок-касса × 1'].join('\n'),
    );
  });

  it('без позиций КП поле items не отправляется', async () => {
    const fetchImpl = vi.fn(async () => okResponse());
    await submitRequest({ ...payload, items: [] }, { endpoint: ENDPOINT, fetchImpl });
    expect(fetchImpl.mock.calls[0][1].body.has('items')).toBe(false);
  });

  it('файл прикладывается под именем attachment вместе с оригинальным именем', async () => {
    const fetchImpl = vi.fn(async () => okResponse());
    const file = new File(['%PDF-1.4'], 'plan.pdf', { type: 'application/pdf' });
    await submitRequest({ ...payload, file }, { endpoint: ENDPOINT, fetchImpl });
    const sent = fetchImpl.mock.calls[0][1].body.get('attachment');
    expect(sent).toBeInstanceOf(File);
    expect(sent.name).toBe('plan.pdf');
  });

  it('ключ доступа из адреса (Web3Forms: ?access_key=…) дублируется полем формы', async () => {
    const fetchImpl = vi.fn(async () => okResponse({ success: true }));
    await submitRequest(payload, { endpoint: 'https://api.web3forms.test/submit?access_key=test-key', fetchImpl });
    expect(fetchImpl.mock.calls[0][1].body.get('access_key')).toBe('test-key');
    await submitRequest(payload, { endpoint: ENDPOINT, fetchImpl });
    expect(fetchImpl.mock.calls[1][1].body.has('access_key')).toBe(false);
  });
});

describe('submitRequest: сбои', () => {
  it('не-2xx → ok: false с русским текстом, адрес в тексте не светится', async () => {
    for (const status of [400, 422, 500, 503]) {
      const result = await submitRequest(payload, { endpoint: ENDPOINT, fetchImpl: async () => failResponse(status) });
      expect(result.ok).toBe(false);
      expect(result.error).toMatch(/[а-я]/i);
      expect(result.error).not.toContain('forms.example.test');
    }
  });

  it('сеть недоступна → ok: false', async () => {
    const fetchImpl = vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    });
    const result = await submitRequest(payload, { endpoint: ENDPOINT, fetchImpl });
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/соединени|интернет|сет/i);
  });

  it('2xx, но сервис пишет об отказе в теле (Web3Forms success: false) → ok: false', async () => {
    const result = await submitRequest(payload, { endpoint: ENDPOINT, fetchImpl: async () => okResponse({ success: false }) });
    expect(result.ok).toBe(false);
  });

  it('2xx без подтверждения приёма не считается успехом', async () => {
    const response = { ok: true, status: 200, json: async () => { throw new SyntaxError('empty'); } };
    expect(await submitRequest(payload, { endpoint: ENDPOINT, fetchImpl: async () => response })).toEqual({ ok: false, error: SUBMIT_ERRORS.service });
    for (const body of [{}, { error: 'failed' }, { success: false, ok: true }, { ok: 'true' }]) {
      expect((await submitRequest(payload, { endpoint: ENDPOINT, fetchImpl: async () => okResponse(body) })).ok).toBe(false);
    }
  });

  it('зависший сервис не держит кнопку вечно: по таймауту → ok: false', async () => {
    const fetchImpl = (url, init) =>
      new Promise((resolve, reject) => {
        init.signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
      });
    const result = await submitRequest(payload, { endpoint: ENDPOINT, fetchImpl, timeoutMs: 20 });
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/[а-я]/i);
  });
});

describe('защита заявки от спама', () => {
  it('останавливает отправку без токена и не передаёт тестовую проверку в рабочую форму', async () => {
    const fetchImpl = vi.fn();
    for (const captchaToken of ['', 'XXXX.DUMMY.TOKEN.XXXX']) {
      expect(await submitRequest({ ...payload, captchaToken }, { endpoint: ENDPOINT, fetchImpl }))
        .toMatchObject({ ok: false });
    }
    for (const siteKey of ['', '3x00000000000000000000FF']) {
      vi.stubEnv('VITE_TURNSTILE_SITE_KEY', siteKey);
      expect(await submitRequest(payload, { endpoint: ENDPOINT, fetchImpl })).toMatchObject({ ok: false });
    }
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it.each(['', ENDPOINT, 'https://api.web3forms.com/submit'])('заполненная ловушка останавливает отправку %s', async endpoint => {
    const fetchImpl = vi.fn();
    const result = await submitRequest({ ...payload, spamTrap: 'on' }, { endpoint, fetchImpl });
    expect(result.ok).toBe(false);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it.each([
    ['https://formspree.io/f/example', '_gotcha'],
    ['https://api.web3forms.com/submit', 'botcheck'],
  ])('отправляет обычную заявку по правилам сервиса %s', async (endpoint, name) => {
    const fetchImpl = vi.fn().mockResolvedValue(okResponse());
    expect(trapFieldName(endpoint)).toBe(name);
    expect(await submitRequest({ ...payload, spamTrap: '' }, { endpoint, fetchImpl })).toEqual({ ok: true, demo: false });
    const data = fetchImpl.mock.calls[0][1].body;
    expect(data.get(name)).toBe(name === '_gotcha' ? '' : null);
  });
});
