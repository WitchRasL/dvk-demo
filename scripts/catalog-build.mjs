import { createHash } from 'node:crypto';

// Keep filter dimensions in the index. Full specifications and descriptions
// are consumed only by detail pages and quick view. Content hashes prevent
// a stale cached chunk from being used with a newer catalog.
export function splitCatalog() {
  return {
    name: 'showroom-product-details',
    apply: 'build',
    enforce: 'pre',
    transform(source, id) {
      if (!id.endsWith('/src/data/showroom-catalog.json')) return;
      const { sections, products } = JSON.parse(source);
      const codes = new Map(sections.map((section, index) => [section.code, index]));
      const size = 48;
      const chunks = [];
      const rows = [];
      for (let i = 0; i < products.length; i += size) {
        const batch = products.slice(i, i + size);
        const details = {};
        for (const p of batch) {
          const [, , folder, slug] = new URL(p.sourceUrl).pathname.split('/');
          if (slug !== p.slug || !codes.has(folder) || p.groups.some(g => !codes.has(g))) {
            throw new Error('Unresolved product URL or group: ' + p.sourceUrl);
          }
          details[p.bitrixId] = { specs: p.specs, description: p.description };
          const sizes = p.specs?.filter(({ label }) => /^(размеры |общая высота, мм|ширина верстака, мм)/iu.test(label));
          rows.push([p.bitrixId, p.slug, p.name, p.direction, p.sectionId, p.categoryId, p.groups.map(g => codes.get(g)),
            codes.get(folder), p.price, p.oldPrice, p.priceNote, sizes?.map(row => [row.label, row.value]), chunks.length]);
        }
        const data = JSON.stringify(details);
        const hash = createHash('sha256').update(data).digest('hex').slice(0, 16);
        const fileName = 'catalog-data/' + hash + '.json';
        chunks.push(fileName);
        this.emitFile({ type: 'asset', fileName, source: data });
      }
      return { code: JSON.stringify({ sections, rows, chunks }), map: null };
    },
  };
}
