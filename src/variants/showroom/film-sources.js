const dir = 'media/showroom/island-loop';
export const portraitFilmMedia = '(max-width: 1100px) and (orientation: portrait)';
export const mobileFilmMedia = '(max-width: 767px) and (orientation: landscape)';
export const filmSources = {
  desktop: { src: dir + '.mp4', webm: dir + '.webm', poster: dir + '-poster.webp', media: '(min-width: 1101px), (min-width: 768px) and (orientation: landscape)' },
  mobile: { src: dir + '-mobile.mp4', webm: dir + '-mobile.webm', poster: dir + '-poster-mobile.webp', media: mobileFilmMedia },
  portrait: { src: dir + '-portrait.mp4', webm: dir + '-portrait.webm', poster: dir + '-portrait.webp', media: portraitFilmMedia },
};
