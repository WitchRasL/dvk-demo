import { useEffect, useState } from 'react';
import { asset } from '../../lib/base-url.js';

const chunks = new Map();

function loadChunk(file) {
  if (!chunks.has(file)) {
    const pending = fetch(asset(file))
      .then(response => {
        if (!response.ok) throw new Error('Catalog ' + response.status);
        return response.json();
      })
      .catch(error => { chunks.delete(file); throw error; });
    chunks.set(file, pending);
    if (chunks.size > 12) chunks.delete(chunks.keys().next().value);
  }
  return chunks.get(file);
}

export function useProductDetail(product) {
  const [detail, setDetail] = useState(null);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    if (!product.detailChunk) return;
    let active = true;
    loadChunk(product.detailChunk).then(group => {
      if (!group[product.bitrixId]) throw new Error('Missing product details');
      if (active) setDetail({ source: product, product: { ...product, ...group[product.bitrixId] } });
    }).catch(() => { if (active) setDetail({ source: product, failed: true }); });
    return () => { active = false; };
  }, [product, attempt]);
  const current = detail?.source === product ? detail : null;
  return {
    product: current?.product ?? product,
    pending: Boolean(product.detailChunk && !current),
    failed: current?.failed,
    retry() { setDetail(null); retry(value => value + 1); },
  };
}
