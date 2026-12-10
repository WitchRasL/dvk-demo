// По одному товару из каждого направления в каждом ряду главной.
const scenes = {
  'vitrina-dlya-chasov-vchyu-23': 'Витрина для часов ВЧЮ-23 в часовом бутике',
  'igrovoy-kompleks-mgm-78-korablik': 'Игровой комплекс МГМ-78 «Кораблик» на площадке жилого двора',
  'shkaf-instrumentalnyy-hard-2000-062000': 'Инструментальный шкаф HARD 2000-062000 у стены мастерской',
  'torgovyy-modul-tmd-3210': 'Торговый островок ТМД-3210 в торговом центре',
  'detskaya-gorka-g-713-srednevekove': 'Детская горка Г-713 «Средневековье» на площадке во дворе',
  'verstak-vl-200-05-s-ekranom-vl-200-e4': 'Верстак ВЛ-200-05 с экраном ВЛ-200-Э4 в слесарной мастерской',
  'muzeynaya-vitrina-mvp-12': 'Музейная витрина МВП-12 в выставочном зале',
  'skameyka-stalnaya-gorod': 'Стальная скамейка «Город» у парковой дорожки',
  'stellazh-arkhivnyy-stf-1034-2-5': 'Стеллаж СТФ 1034-2.5 в архивном помещении',
};

export const showroomFeatured = Object.keys(scenes);

export function showroomFeaturedPhoto(slug) {
  const alt = scenes[slug];
  if (!alt) return undefined;
  return { base: `images/showcase-scenes/${slug}`, alt, w: 1280, h: 1024, widths: [1280] };
}
