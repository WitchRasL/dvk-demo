import { useEffect } from 'react';
import { useLocation } from 'react-router';
import { isShowroomPreview } from '../../demo/demo.js';
import { pageSeo, productSeo, sourcePath } from '../../catalog/showroom-seo.js';

function setHeadField(tag, key, value) {
  const attr = tag === 'link' ? 'rel' : 'name';
  const field = tag === 'link' ? 'href' : 'content';
  const existing = document.head.querySelector(tag + '[' + attr + '="' + key + '"]');
  const node = existing || document.createElement(tag);
  const previous = node.getAttribute(field);
  node.setAttribute(attr, key);
  node.setAttribute(field, value);
  if (!existing) document.head.append(node);
  return () => {
    if (!existing) node.remove();
    else if (previous === null) node.removeAttribute(field);
    else node.setAttribute(field, previous);
  };
}

export function usePageTitle(title, product) {
  const { pathname } = useLocation();
  useEffect(() => {
    const previous = document.title;
    const path = product?.path || sourcePath(pathname);
    const meta = isShowroomPreview() ? (product ? productSeo(product) : pageSeo(path)) : {};
    document.title = meta.title || (title ? `${title} - ДВК Стиль` : 'ДВК Стиль');
    const restore = [];
    if (meta.title) {
      // The preview stays noindex. Canonical URLs never point to a hash or a filtered listing.
      const host = window.location.hostname === 'msk.dvk-style.ru' ? 'msk.dvk-style.ru' : 'dvk-style.ru';
      restore.push(setHeadField('link', 'canonical', 'https://' + host + path));
      restore.push(setHeadField('meta', 'description', meta.description || meta.title));
      if (meta.keywords) restore.push(setHeadField('meta', 'keywords', meta.keywords));
    }
    return () => {
      restore.forEach(reset => reset());
      document.title = previous;
    };
  }, [title, product, pathname]);
}
