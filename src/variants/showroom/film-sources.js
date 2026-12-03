const dir = 'media/showroom/island-loop';
export const mobileFilmMedia = '(width < 768px)';
export const phonePortraitMedia = mobileFilmMedia + ' and (orientation: portrait)';

export const filmSources = {
  desktop: { src: dir + '.mp4', webm: dir + '.webm', poster: dir + '-poster.webp', media: '(min-width: 768px)' },
  mobile: { src: dir + '-mobile.mp4', webm: dir + '-mobile.webm', poster: dir + '-poster-mobile.webp', media: mobileFilmMedia },
};
