/** Platform independent contract. Also imported by the Edge Function. */
export const ILLUSTRATION_STYLE = 'natural-object-48-v2';
export const SPRITE_SIZE = 48;
export const PIXEL_ALPHABET = '0123456789abcdefghijklmnopqrstuv';

export interface IllustrationInput {
  word: string;
  translation: string;
  definition?: string;
}

export interface PixelSprite {
  size: 48;
  palette: string[];
  /** One palette index per cell, in row-major order. Index zero is transparent. */
  pixels: string;
  label: string;
}

export type IllustrationResult =
  | { status: 'ready'; sprite: PixelSprite }
  | { status: 'skipped' }
  | { status: 'pending'; retryAfterMs: number }
  | { status: 'unavailable'; retryAfterMs: number };

const normalize = (value: string) => value.normalize('NFKC').replace(/\s+/g, ' ').trim();

export function normalizeIllustrationInput(value: unknown): IllustrationInput | null {
  if (!value || typeof value !== 'object') return null;
  const input = value as Record<string, unknown>;
  if (typeof input.word !== 'string' || typeof input.translation !== 'string') return null;
  const word = normalize(input.word).toLowerCase();
  const translation = normalize(input.translation);
  const definition = typeof input.definition === 'string' ? normalize(input.definition).slice(0, 1600) : '';
  // A translation is required: never guess a sense from the spelling alone.
  if (!word || word.length > 100 || !translation || translation.length > 1200) return null;
  if (!/^[a-z0-9][a-z0-9\s.'’()\/-]*$/i.test(word) || !/[a-z]/i.test(word)) return null;
  return { word, translation, ...(definition ? { definition } : {}) };
}

export function illustrationIdentity(input: IllustrationInput): string {
  // Definition is optional context, not identity, so a saved word warms the same cache.
  return JSON.stringify([ILLUSTRATION_STYLE, input.word, input.translation]);
}

export function isPixelSprite(value: unknown): value is PixelSprite {
  if (!value || typeof value !== 'object') return false;
  const sprite = value as PixelSprite;
  if (sprite.size !== SPRITE_SIZE || !Array.isArray(sprite.palette) || sprite.palette.length < 2 || sprite.palette.length > 32) return false;
  if (sprite.palette[0] !== 'transparent' || !sprite.palette.slice(1).every(color => typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color))) return false;
  if (typeof sprite.label !== 'string' || !sprite.label.trim() || sprite.label.length > 80) return false;
  if (typeof sprite.pixels !== 'string' || sprite.pixels.length !== SPRITE_SIZE * SPRITE_SIZE) return false;
  const foreground = sprite.pixels.replace(/0/g, '').length;
  if (foreground < 24 || foreground > 2200) return false;
  return [...sprite.pixels].every(char => PIXEL_ALPHABET.indexOf(char) >= 0 && PIXEL_ALPHABET.indexOf(char) < sprite.palette.length);
}

/** Keep one centered object; discard detached labels the image model sometimes adds. */
export function tidyObjectSprite(sprite: PixelSprite): PixelSprite {
  const visited = new Set<number>();
  let largest: number[] = [];
  for (let i = 0; i < sprite.pixels.length; i++) {
    if (sprite.pixels[i] === '0' || visited.has(i)) continue;
    const component = [i]; visited.add(i);
    for (let n = 0; n < component.length; n++) {
      const cell = component[n], x = cell % 48, y = Math.floor(cell / 48);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy, next = ny * 48 + nx;
        if (nx < 0 || nx >= 48 || ny < 0 || ny >= 48 || visited.has(next) || sprite.pixels[next] === '0') continue;
        visited.add(next); component.push(next);
      }
    }
    if (component.length > largest.length) largest = component;
  }
  if (largest.length < 24) return sprite;
  const xs = largest.map(i => i % 48), ys = largest.map(i => Math.floor(i / 48));
  const left = Math.max(0, Math.min(...xs) - 2), right = Math.min(47, Math.max(...xs) + 2);
  const top = Math.max(0, Math.min(...ys) - 2), bottom = Math.min(47, Math.max(...ys) + 2);
  const kept = [...sprite.pixels].flatMap((char, i) => char !== '0' && i % 48 >= left && i % 48 <= right && Math.floor(i / 48) >= top && Math.floor(i / 48) <= bottom ? [i] : []);
  const minX = Math.min(...kept.map(i => i % 48)), maxX = Math.max(...kept.map(i => i % 48));
  const minY = Math.min(...kept.map(i => Math.floor(i / 48))), maxY = Math.max(...kept.map(i => Math.floor(i / 48)));
  const offsetX = Math.floor((48 - (maxX - minX + 1)) / 2) - minX;
  const offsetY = Math.floor((48 - (maxY - minY + 1)) / 2) - minY;
  const pixels = Array<string>(2304).fill('0');
  for (const i of kept) pixels[(Math.floor(i / 48) + offsetY) * 48 + i % 48 + offsetX] = sprite.pixels[i];
  return { ...sprite, pixels: pixels.join('') };
}

export function parseIllustrationResult(value: unknown): IllustrationResult | null {
  if (!value || typeof value !== 'object') return null;
  const result = value as Record<string, unknown>;
  if (result.status === 'ready' && isPixelSprite(result.sprite)) return { status: 'ready', sprite: tidyObjectSprite(result.sprite) };
  if (result.status === 'skipped') return { status: 'skipped' };
  if (result.status === 'pending' || result.status === 'unavailable') {
    const delay = Number(result.retryAfterMs);
    return { status: result.status, retryAfterMs: Number.isFinite(delay) ? Math.max(1000, Math.min(delay, 86_400_000)) : 60_000 };
  }
  return null;
}

/** Horizontal runs preserve integer cell boundaries on Android and web. No SVG from AI. */
export function spritePaths(sprite: PixelSprite): { color: string; d: string }[] {
  const paths = sprite.palette.map(() => '');
  for (let y = 0; y < SPRITE_SIZE; y++) {
    let x = 0;
    while (x < SPRITE_SIZE) {
      const index = PIXEL_ALPHABET.indexOf(sprite.pixels[y * SPRITE_SIZE + x]);
      const start = x++;
      while (x < SPRITE_SIZE && sprite.pixels[y * SPRITE_SIZE + x] === PIXEL_ALPHABET[index]) x++;
      if (index > 0) paths[index] += `M${start} ${y}h${x - start}v1h-${x - start}z`;
    }
  }
  return paths.flatMap((d, i) => d ? [{ color: sprite.palette[i], d }] : []);
}
