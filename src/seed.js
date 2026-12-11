// The built-in list, loaded on a browser's first visit and by "Reset to
// built-in list" in Setup.
//
// src/data/items.json holds the real team list. It is NOT committed (see
// .gitignore): it stays on the host's machine. When it's missing (a fresh
// clone, or a Netlify build from git), the app falls back to
// src/data/items.sample.json, which only has AI-written sample lines.
const real = import.meta.glob('./data/items.json', { eager: true, import: 'default' });
import sample from './data/items.sample.json';

const data = real['./data/items.json'] ?? sample;

export const USING_SAMPLE = !real['./data/items.json'];

export const BUILTIN_ITEMS = data.items.map((item, i) => ({
  id: `builtin-${i + 1}`,
  author: '',
  ...item,
}));
