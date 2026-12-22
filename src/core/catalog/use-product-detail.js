import { useEffect, useState } from 'react';
import { asset } from '../../lib/base-url.js';

const chunks = new Map();

function loadChunk(file) {
  if (!chunks.has(file)) {
    const chunk = {};
    chunk.pending = fetch(asset(file))
      .then(response => {
        if (!response.ok) throw new Error('Catalog ' + response.status);
        return response.json();
      })
      .then(group => {
        chunk.group = group;
        return group;
      })
      .catch(error => {
        if (chunks.get(file) === chunk) chunks.delete(file);
        throw error;
      });
    chunks.set(file, chunk);
    if (chunks.size > 12) chunks.delete(chunks.keys().next().value);
  }
  return chunks.get(file).pending;
}

function readDetail(product, group) {
  const data = group?.[product.bitrixId];
  return data ? { source: product, product: { ...product, ...data } } : null;
}

export function useProductDetail(product) {
  // При возврате сразу строим карточку полной высоты до восстановления прокрутки.
  const [detail, setDetail] = useState(() => readDetail(product, chunks.get(product.detailChunk)?.group));
  const current = detail?.source === product ? detail : null;
  useEffect(() => {
    if (!product.detailChunk || current) return;
    let active = true;
    loadChunk(product.detailChunk).then(group => {
      if (active) setDetail(readDetail(product, group) ?? { source: product, failed: true });
    }).catch(() => { if (active) setDetail({ source: product, failed: true }); });
    return () => { active = false; };
  }, [product, current]);
  return {
    product: current?.product ?? product,
    pending: Boolean(product.detailChunk && !current),
    failed: current?.failed,
    retry() { setDetail(null); },
  };
}
