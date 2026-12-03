import details from '../../data/museum-details.json';

export function getMuseumDetails(slug) {
  return details[slug];
}
