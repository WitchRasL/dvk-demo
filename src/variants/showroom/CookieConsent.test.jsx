import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterAll, afterEach, expect, it, vi } from 'vitest';
import { installBrowserStubs, renderApp } from '../../core/pages/test-utils.jsx';
import { CookieConsent, CookieSettings } from './CookieConsent.jsx';

vi.hoisted(() => {
  vi.stubEnv('VITE_DEMO', 'showroom');
  vi.stubEnv('BASE_URL', '/dvk-demo/v4/');
});
installBrowserStubs();
window.history.replaceState(null, '', import.meta.env.BASE_URL);

const setCookie = value => { document.cookie = 'dvk_v4_consent=' + value + '; Path=/dvk-demo/v4/'; };
const notice = () => screen.queryByRole('region', { name: 'Файлы cookie' });
const click = name => fireEvent.click(screen.getByRole('button', { name }));
const analytics = () => screen.getByRole('checkbox', { name: 'Аналитические cookie' });
const renderConsent = () => render(<CookieConsent><CookieSettings /></CookieConsent>);

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  setCookie('; Max-Age=0');
});
afterAll(() => vi.unstubAllEnvs());

it('показывает плашку и ссылку на политику при первом входе на внутреннюю страницу V4', async () => {
  await renderApp('/showroom/contacts');
  const panel = await screen.findByRole('region', { name: 'Файлы cookie' });
  const pane = document.querySelector('[data-page-scroll]');
  expect(panel.previousElementSibling).toBe(pane);
  expect(await within(pane).findByRole('main')).toBeTruthy();
  expect(pane.contains(screen.getByRole('contentinfo'))).toBe(true);
  expect(within(screen.getByRole('contentinfo')).getByRole('button', { name: 'Настройки cookie' })).toBeTruthy();
  expect(within(panel).queryByRole('heading')).toBeNull();
  expect(panel.textContent.replace(/\s+/g, ' ')).toContain('Cookie сохраняют настройки. Аналитика — только с вашего согласия. Подробнее');
  expect(panel.textContent).not.toContain('180 дней');
  const policy = within(panel).getByRole('link', { name: 'Подробнее в Политике конфиденциальности (откроется в новой вкладке)' });
  expect(policy.textContent).toBe('Подробнее');
  expect(policy.getAttribute('href')).toBe('#/showroom/company/konfid.php');
  expect(policy.target).toBe('_blank');
  fireEvent.click(within(panel).getByRole('button', { name: 'Настроить' }));
  expect(screen.getByRole('dialog').textContent).toContain('Настройки cookie сохраняются на 180 дней.');
  expect(analytics().checked).toBe(false);
  fireEvent.click(screen.getByRole('button', { name: 'Закрыть настройки cookie' }));
  expect(notice()).toBeTruthy();
  expect(document.cookie).not.toContain('dvk_v4_consent=');
});

it.each([['Только необходимые', 'necessary'], ['Принять все', 'all']])(
  'помнит выбор «%s» после перезагрузки и позволяет его изменить в подвале',
  (name, value) => {
    renderConsent();
    click(name);
    expect(document.querySelector('[data-page-scroll]')).toBeNull();
    expect(notice()).toBeNull();
    expect(document.cookie).toContain('dvk_v4_consent=' + value);
    cleanup();
    renderConsent();
    expect(notice()).toBeNull();
    click('Настройки cookie');
    expect(analytics().checked).toBe(value === 'all');
    fireEvent.click(analytics());
    click('Отмена');
    click('Настройки cookie');
    expect(analytics().checked).toBe(value === 'all');
    fireEvent.click(analytics());
    click('Сохранить выбор');
    expect(document.cookie).toContain('dvk_v4_consent=' + (value === 'all' ? 'necessary' : 'all'));
    expect(screen.queryByRole('dialog')).toBeNull();
  }
);

it('игнорирует неизвестный выбор и учитывает изменения из другой вкладки', () => {
  setCookie('unknown');
  renderConsent();
  expect(notice()).toBeTruthy();
  click('Настроить');
  expect(analytics().checked).toBe(false);
  setCookie('all');
  fireEvent.focus(window);
  expect(analytics().checked).toBe(true);
  click('Отмена');
  expect(notice()).toBeNull();
  setCookie('; Max-Age=0');
  fireEvent.focus(window);
  expect(notice()).toBeTruthy();
});

it('при запрете cookie сохраняет выбор в памяти до перезагрузки', () => {
  vi.spyOn(Document.prototype, 'cookie', 'get').mockImplementation(() => { throw new Error('blocked'); });
  vi.spyOn(Document.prototype, 'cookie', 'set').mockImplementation(() => { throw new Error('blocked'); });
  renderConsent();
  click('Только необходимые');
  fireEvent.focus(window);
  expect(notice()).toBeNull();
  click('Настройки cookie');
  expect(analytics().checked).toBe(false);
  cleanup();
  renderConsent();
  expect(notice()).toBeTruthy();
});
