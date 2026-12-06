import { makeSearchEntries, showroomSearchEntries } from '../../core/catalog/site-search.js';
import { DEMO_REQUEST_ID } from '../../core/demo/demo.js';

export const homeSearchEntries = makeSearchEntries([
  ['Быстрая заявка', '#' + DEMO_REQUEST_ID],
  ['Подробный подбор оборудования', '#sr-detailed-title'],
  ['География наших заказчиков', '#geography'],
  ['Полный цикл от замера до монтажа', '#sr-cycle-title'],
  ['Решения для вашего объекта', '#sr-industries-title'],
  ['Госзаказ и тендеры', '#sr-trust-gov'],
  ['Частые вопросы и ответы', '#sr-faq-title'],
  ['Контакты офисов', '#sr-offices'],
].map(([title, path]) => [title, path, 'На главной']));

export const fullSearchEntries = [...homeSearchEntries, ...showroomSearchEntries];
