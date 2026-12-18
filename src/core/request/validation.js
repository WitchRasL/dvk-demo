// Проверки полей заявки; тексты ошибок — по-русски, их показывают у поля.
import { getDirections, getIndustries } from '../catalog/lookup.js';
import { formatPhone, isPhoneComplete } from './phone.js';

export const FILE_LIMIT = { maxBytes: 10 * 1024 * 1024, types: ['application/pdf', 'image/jpeg', 'image/png', '.dwg'] };

const FILE_EXTENSIONS = ['pdf', 'jpg', 'jpeg', 'png', 'dwg'];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const OTHER_CITY = 'Другой город';

/** @param {{ name?: string, type?: string, size?: number }|null|undefined} file → null (годится или файла нет) | текст ошибки */
export function validateFile(file) {
  if (!file) return null;
  const name = String(file.name ?? '').toLowerCase();
  const extension = name.includes('.') ? name.split('.').pop() : '';
  const allowedByType = FILE_LIMIT.types.includes(file.type);
  // dwg у браузеров приходит с самыми разными типами или без типа — для него и для файлов без типа смотрим расширение
  if (!allowedByType && !FILE_EXTENSIONS.includes(extension)) return 'Подходят PDF, JPG, PNG и DWG. Этот формат не принимаем.';
  if (file.size === 0) return 'Файл пустой. Выберите другой.';
  if (file.size > FILE_LIMIT.maxBytes) return 'Файл больше 10 МБ. Выберите файл поменьше.';
  return null;
}

/**
 * Поля шага «контакты». Почта необязательна, но если есть — должна быть похожа на адрес.
 * @param {{ name?: string, phone?: string, email?: string, consent?: boolean, file?: object|null }} values
 * @returns {Record<string, string>} поле → текст ошибки; пусто, если всё верно
 */
export function validateContacts(values = {}) {
  const errors = {};
  if (String(values.name ?? '').trim().length < 2) errors.name = 'Укажите имя';
  if (['', '+7'].includes(formatPhone(values.phone))) errors.phone = 'Укажите телефон';
  else if (!isPhoneComplete(values.phone)) errors.phone = 'Введите номер полностью: +7 (XXX) XXX-XX-XX';
  const email = String(values.email ?? '').trim();
  if (email && !EMAIL.test(email)) errors.email = 'Проверьте адрес почты';
  if (values.city === OTHER_CITY && !values.otherCity?.trim()) errors.otherCity = 'Укажите ваш город';
  if (values.consent !== true) errors.consent = 'Нужно согласие на обработку персональных данных';
  const fileError = validateFile(values.file);
  if (fileError) errors.file = fileError;
  return errors;
}

export const UNSURE_DIRECTION = 'Пока не знаю - нужна консультация';
export const OTHER_OBJECT = 'Другое';
export const TIMING_OPTIONS = ['Как можно скорее', 'В ближайшие 1–3 месяца', 'Через 3–6 месяцев и позже', 'Пока оцениваю варианты'];
const matches = (record, value) => record.id === value || record.name === value;
export function industriesFor(direction) {
  const match = getDirections().find(item => matches(item, direction));
  return getIndustries().filter(item => direction === UNSURE_DIRECTION || (match && item.directions?.includes(match.id)));
}

/** Ошибки шага квиза по id шага (см. QUIZ_STEPS). */
export function validateStep(stepId, values = {}) {
  switch (stepId) {
    case 'direction':
      return values.direction === UNSURE_DIRECTION || getDirections().some(item => matches(item, values.direction)) ? {} : { direction: 'Выберите направление' };
    case 'object':
      return values.objectType === OTHER_OBJECT || industriesFor(values.direction).some(item => matches(item, values.objectType)) ? {} : { objectType: 'Выберите тип объекта' };
    case 'timing':
      return values.timing ? {} : { timing: 'Выберите сроки' };
    case 'contacts':
      return validateContacts(values);
    default:
      return {};
  }
}
