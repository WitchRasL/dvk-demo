import { isShowroomPreview } from '../demo/demo.js';

// На GitHub Pages письмо отправляет посетитель через своё почтовое приложение.
export const mailMode = () => isShowroomPreview() && !import.meta.env.VITE_FORM_ENDPOINT?.trim();

export function prepareMail(payload, office) {
  const options = payload.quoteOptions;
  const items = payload.items ?? [];
  const subject = items.length ? 'Запрос коммерческого предложения' : payload.objectType === 'Обратный звонок' ? 'Обратный звонок' : 'Заявка на подбор';
  const lines = [
    ['Имя', payload.name], ['Телефон', payload.phone], ['Электронная почта', payload.email], ['Город', payload.city],
    ['Телефон офиса', payload.officePhone], ['Направление', payload.direction], ['Объект', payload.objectType === 'Быстрая заявка' || payload.objectType === 'Обратный звонок' ? '' : payload.objectType],
    ['Об объекте', payload.objectNote], ['Сроки', payload.timing], ['Комментарий', payload.comment],
  ].filter(([, value]) => value).map(([field, value]) => field + ' — ' + value);
  if (options) {
    if (options.customerType === 'individual') lines.push('Заказчик — физическое лицо');
    if (options.customerType === 'company') lines.push('Заказчик — юридическое лицо');
    lines.push('Сборка — ' + (options.assembly ? 'да' : 'нет'), 'Доставка — ' + (options.delivery ? 'да' : 'нет'));
  }
  if (items.length) lines.push('', 'Товары', ...items.map((item, i) =>
    (i + 1) + '. ' + item.name + ' × ' + item.qty + (item.sourceUrl ? ' — ' + item.sourceUrl : '')));
  if (payload.consent) lines.push('', 'Согласие на обработку персональных данных дано.');
  const text = lines.join('\r\n');
  const to = office.emails[0];
  const href = 'mailto:' + to + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(text);
  // Длинная ссылка может обрезать список товаров в почтовой программе.
  return { to, text, href: href.length <= 1900 ? href : null, attachment: payload.file?.name };
}
