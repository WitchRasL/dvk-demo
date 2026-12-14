// Нормализация текста для поиска: регистр не важен, «ё» = «е», пробелы схлопнуты.
export function normalizeText(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Слова запроса после нормализации; пустая строка → []. */
export function tokenize(value) {
  const text = normalizeText(value);
  return text ? text.split(' ') : [];
}

/** Артикулы МВП-12 и МВП12 имеют один поисковый ключ. */
export function normalizeSearchKey(value) {
  return normalizeText(value).replace(/(\p{L})(\d)/gu, '$1 $2').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

// В запросе по серии буквы и номер относятся к одному артикулу.
// Например, «ЮВ-17» находит «ЮВ-17Б», но не «Витрины ювелирные ВЮ-17».
export function searchMatcher(query) {
  const key = normalizeSearchKey(query);
  if (/^\p{L}+(?:-\d*|\d+)$/u.test(normalizeText(query))) {
    const model = new RegExp('(?:^| )' + key + (key.includes(' ') ? '(?!\\d)' : ' '), 'u');
    return name => model.test(name);
  }
  const words = key.split(' ').filter(Boolean);
  return name => words.every(word => name.includes(word));
}
