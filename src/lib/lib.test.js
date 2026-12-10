import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import photoRevisions from '../data/catalog-photo-revisions.json';
import { asset } from './base-url.js';
import { imageSrc, srcSet } from './images.js';
import { cn } from './utils.js';

describe('asset', () => {
  it('строит путь от base GitHub Pages', () => {
    expect(asset('images/products/vitrina/1-800.webp')).toBe('/dvk-demo/images/products/vitrina/1-800.webp');
  });

  it('ведущий слэш не ломает путь', () => {
    expect(asset('/media/showroom/hero.mp4')).toBe('/dvk-demo/media/showroom/hero.mp4');
  });

  it('внешние адреса и data: остаются как есть', () => {
    expect(asset('https://dvk-style.ru/upload/iblock/a.jpg')).toBe('https://dvk-style.ru/upload/iblock/a.jpg');
    expect(asset('data:image/png;base64,AA')).toBe('data:image/png;base64,AA');
  });
});

describe('srcSet и imageSrc', () => {
  it('обновляет адреса исправленных фото и миниатюр по содержимому файла', () => {
    for (const [file, revision] of Object.entries(photoRevisions)) {
      const [, base, width] = file.match(/^(.*)-(\d+)\.webp$/);
      const bytes = readFileSync(resolve('public', file));
      expect(createHash('sha256').update(bytes).digest('hex').slice(0, 12)).toBe(revision);
      expect(imageSrc(base, Number(width))).toBe(`${asset(file)}?v=${revision}`);
      expect(srcSet(base, [Number(width)])).toBe(`${imageSrc(base, Number(width))} ${width}w`);
    }
  });

  it('srcset из двух размеров WebP', () => {
    expect(srcSet('images/products/vitrina/1')).toBe(
      '/dvk-demo/images/products/vitrina/1-800.webp 800w, /dvk-demo/images/products/vitrina/1-1600.webp 1600w',
    );
  });

  it('src нужного размера, по умолчанию 800', () => {
    expect(imageSrc('images/projects/hermitage/2')).toBe('/dvk-demo/images/projects/hermitage/2-800.webp');
    expect(imageSrc('images/projects/hermitage/2', 1600)).toBe('/dvk-demo/images/projects/hermitage/2-1600.webp');
  });
});

describe('cn', () => {
  it('склеивает условные классы и разрешает конфликты Tailwind', () => {
    expect(cn('px-2 py-1', false && 'hidden', { 'text-fg': true, 'text-fg-muted': false }, 'px-4')).toBe('py-1 text-fg px-4');
  });

  it('токены варианта не конфликтуют с размером и насыщенностью шрифта', () => {
    expect(cn('text-sm font-bold', 'text-fg font-display')).toBe('text-sm font-bold text-fg font-display');
    expect(cn('bg-surface', 'bg-surface-2')).toBe('bg-surface-2');
  });

  it('собственные утилиты токенов вытесняют стандартные из той же группы', () => {
    expect(cn('rounded-xl', 'rounded-base')).toBe('rounded-base');
    expect(cn('shadow-lg', 'shadow-base')).toBe('shadow-base');
    expect(cn('duration-300', 'duration-fast')).toBe('duration-fast');
    expect(cn('duration-fast', 'duration-slow')).toBe('duration-slow');
    expect(cn('rounded-base', 'rounded-lg')).toBe('rounded-lg');
  });
});
