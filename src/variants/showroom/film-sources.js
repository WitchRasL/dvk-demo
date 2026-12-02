const dir = 'media/showroom/island-loop';
export const portraitFilmMedia = '(max-width: 900px) and (orientation: portrait)';
export const mobileFilmMedia = '(max-width: 767px) and (orientation: landscape)';
export const filmSources = {
  desktop: { src: dir + '.mp4', poster: dir + '-poster.webp', media: '(min-width: 901px), (min-width: 768px) and (orientation: landscape)' },
  mobile: { src: dir + '-mobile.mp4', poster: dir + '-poster-mobile.webp', media: mobileFilmMedia },
  portrait: { src: dir + '-portrait.mp4', poster: dir + '-portrait.webp', media: portraitFilmMedia },
};
