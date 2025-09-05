import { nanoid } from 'nanoid';

/**
 * Generate a lowercase, kebab-case id composed of alphanumeric chunks.
 * @param size raw nanoid size (default 16)
 * @param chunk every N chars gets a dash (default 4)
 */
export function generateKebabId(size = 16, chunk = 4): string {
  const raw = nanoid(size);
  const alnum = raw.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
  return alnum.match(new RegExp(`.{1,${chunk}}`, 'g'))!.join('-');
}
