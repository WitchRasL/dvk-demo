import { expect, it } from 'vitest';
import { prepareMail } from './mail-draft.js';

const office = { emails: ['office@example.org'] };
const form = { name: 'Пётр', phone: '+7 000 000 00 00', quoteOptions: { assembly: false, delivery: false }, consent: true };

it('не подставляет тип заказчика или услуги без выбора', () => {
  const { text, href } = prepareMail(form, office);
  expect(text).not.toContain('Заказчик');
  expect(text).toContain('Сборка — нет');
  expect(text).toContain('Доставка — нет');
  expect(new URL(href).searchParams.get('body')).toBe(text);
});

it('защищает адрес и тему и передаёт все выбранные параметры', () => {
  const { text, href, attachment } = prepareMail({ ...form, comment: '&subject=abc&cc=other@example.org',
    items: [{ name: 'ТМ-14', qty: 3 }], quoteOptions: { delivery: true, customerType: 'individual' },
    file: { name: 'Схема.pdf' } }, office);
  expect(text).toContain('ТМ-14 × 3');
  expect(text).toContain('Доставка — да');
  expect(text).toContain('Заказчик — физическое лицо');
  expect(attachment).toBe('Схема.pdf');
  const url = new URL(href);
  expect(url.pathname).toBe(office.emails[0]);
  expect(url.searchParams.getAll('subject')).toEqual(['Запрос коммерческого предложения']);
  expect(url.searchParams.has('cc')).toBe(false);
});

it('оставляет полную длинную подборку для копирования без обрезанной ссылки', () => {
  const items = Array.from({ length: 150 }, (_, i) => ({ name: 'Витрина ' + i, qty: 2 }));
  const { text, href } = prepareMail({ ...form, items }, office);
  expect(href).toBeNull();
  expect(text).toContain('150. Витрина 149 × 2');
});
