import { asset } from '../../lib/base-url.js';

const reviewsUrl = 'https://yandex.ru/search/?text=отзывы+двк+стиль&clid=1955454';

export function YandexReviewLink({ write = false }) {
  const label = write ? 'Оставить отзыв о ДВК Стиль в Яндексе' : 'Читать отзывы о ДВК Стиль в Яндексе';
  return (
    <a className="sr-yandex-review" href={reviewsUrl} target="_blank" rel="noopener noreferrer">
      {write ? (
        <img src={asset('images/brand/yandex-write-review.png')} width={1015} height={497} alt={label} loading="lazy" />
      ) : (
        <img src={asset('images/brand/yandex-read-reviews.png')} width={1117} height={685} alt={label} loading="lazy" />
      )}
      <span className="sr-only"> (откроется в новой вкладке)</span>
    </a>
  );
}
