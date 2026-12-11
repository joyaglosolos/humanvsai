// Game state lives in localStorage so the Host window (laptop) and the Display
// window (projector) stay in sync, the same way as Emoji Pictionary.
import { useEffect, useState, useSyncExternalStore } from 'react';
import { AI_SEED } from './seed.js';

const KEY = 'human-or-ai:v1';
const LOCAL_EVENT = 'human-or-ai:change';

export const TYPES = ['commit', 'comment', 'spec'];
export const TYPE_LABEL = { commit: 'Commit message', comment: 'Code comment', spec: 'Spec line' };
export const DEFAULT_ITEM_SECONDS = 30;
export const MIN_ITEM_SECONDS = 5;
export const MAX_ITEM_SECONDS = 300;
export const BONUS_SECONDS = 30;

const clampSeconds = (n) => {
  const v = Math.round(Number(n));
  if (!Number.isFinite(v)) return DEFAULT_ITEM_SECONDS;
  return Math.min(MAX_ITEM_SECONDS, Math.max(MIN_ITEM_SECONDS, v));
};

export const formatTime = (secs) => `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;

// status: 'lobby' -> 'showing' -> 'revealed' -> 'showing' (next) ... -> 'finished'
// results: { [itemId]: { human, ai } } — the hand counts, saved on reveal.
const EMPTY_GAME = {
  status: 'lobby',
  index: 0,
  endsAt: null,
  pausedRemaining: null,
  bonusAt: null,
  votes: { human: 0, ai: 0 },
  results: {},
};

const DEFAULT_STATE = { items: AI_SEED, settings: { itemSeconds: DEFAULT_ITEM_SECONDS }, game: EMPTY_GAME };

let cachedRaw;
let cachedState = DEFAULT_STATE;

const cleanItem = (x) => ({
  id: x.id || newId(),
  type: TYPES.includes(x.type) ? x.type : 'comment',
  text: String(x.text ?? '').trim(),
  answer: x.answer === 'human' ? 'human' : 'ai',
  author: String(x.author ?? '').trim(),
});

function read() {
  const raw = localStorage.getItem(KEY);
  if (raw === cachedRaw) return cachedState;
  cachedRaw = raw;
  try {
    const parsed = raw ? JSON.parse(raw) : {};
    cachedState = {
      // First visit: start with the built-in AI lines.
      items: Array.isArray(parsed.items) ? parsed.items.map(cleanItem).filter((i) => i.text) : AI_SEED,
      settings: { itemSeconds: clampSeconds(parsed.settings?.itemSeconds ?? DEFAULT_ITEM_SECONDS) },
      game: {
        ...EMPTY_GAME,
        ...(parsed.game || {}),
        votes: { ...EMPTY_GAME.votes, ...(parsed.game?.votes || {}) },
        results: parsed.game?.results || {},
      },
    };
  } catch {
    cachedState = DEFAULT_STATE;
  }
  return cachedState;
}

function write(next) {
  localStorage.setItem(KEY, JSON.stringify(next));
  window.dispatchEvent(new Event(LOCAL_EVENT));
}

function update(fn) {
  write(fn(read()));
}

function subscribe(callback) {
  const onStorage = (e) => {
    if (e.key === KEY || e.key === null) callback();
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener(LOCAL_EVENT, callback);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(LOCAL_EVENT, callback);
  };
}

export function useGame() {
  return useSyncExternalStore(subscribe, read);
}

export function useNow(ms = 200) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

function newId() {
  return (crypto.randomUUID && crypto.randomUUID()) || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

// ---------- Derived ----------

export function secondsLeft(game, now) {
  if (game.status !== 'showing' || !game.endsAt) return null;
  const ms = game.pausedRemaining ?? game.endsAt - now;
  return Math.max(0, Math.ceil(ms / 1000));
}

export const isPaused = (game) => game.status === 'showing' && game.pausedRemaining != null;

/** Did the room's majority get it right? null if no votes were entered (or a tie). */
export function roomVerdict(item, votes) {
  if (!votes || votes.human + votes.ai === 0 || votes.human === votes.ai) return null;
  const majority = votes.human > votes.ai ? 'human' : 'ai';
  return majority === item.answer;
}

export function summary(items, results) {
  const scored = items
    .map((item) => ({ item, votes: results[item.id] }))
    .filter(({ votes }) => votes && votes.human + votes.ai > 0);
  const right = scored.filter(({ item, votes }) => roomVerdict(item, votes) === true).length;
  let fooled = null;
  for (const s of scored) {
    const total = s.votes.human + s.votes.ai;
    const wrong = s.item.answer === 'human' ? s.votes.ai : s.votes.human;
    const share = wrong / total;
    if (wrong > 0 && (!fooled || share > fooled.share)) fooled = { ...s, wrong, total, share };
  }
  return { scored: scored.length, right, fooled };
}

// ---------- Items ----------

/**
 * Bulk text, one item per line: "type: text | author". The type prefix is
 * optional (defaults to defaultType); "| author" is optional.
 */
export function parseLines(text, answer, defaultType = 'comment') {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      let type = defaultType;
      const m = line.match(/^(commit|comment|spec)\s*:\s*(.*)$/i);
      if (m) {
        type = m[1].toLowerCase();
        line = m[2];
      }
      let author = '';
      const bar = line.lastIndexOf(' | ');
      if (bar > 0) {
        author = line.slice(bar + 3).trim();
        line = line.slice(0, bar).trim();
      }
      return { type, text: line, answer, author };
    })
    .filter((x) => x.text);
}

export function addItems(list) {
  update((s) => {
    const seen = new Set(s.items.map((i) => i.text.toLowerCase()));
    const added = [];
    for (const x of list) {
      const item = cleanItem({ ...x, id: undefined });
      if (!item.text || seen.has(item.text.toLowerCase())) continue;
      seen.add(item.text.toLowerCase());
      added.push(item);
    }
    return { ...s, items: [...s.items, ...added] };
  });
}

export function updateItem(id, patch) {
  update((s) => ({ ...s, items: s.items.map((i) => (i.id === id ? cleanItem({ ...i, ...patch, id }) : i)) }));
}

export function deleteItem(id) {
  update((s) => ({ ...s, items: s.items.filter((i) => i.id !== id) }));
}

export function moveItem(id, dir) {
  update((s) => {
    const items = [...s.items];
    const i = items.findIndex((x) => x.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= items.length) return s;
    [items[i], items[j]] = [items[j], items[i]];
    return { ...s, items };
  });
}

export function shuffleItems() {
  update((s) => {
    const items = [...s.items];
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    return { ...s, items };
  });
}

export function clearItems() {
  update((s) => ({ ...s, items: [], game: EMPTY_GAME }));
}

/** Re-adds any built-in AI lines that were deleted. */
export function restoreAiSamples() {
  update((s) => {
    const have = new Set(s.items.map((i) => i.text.toLowerCase()));
    return { ...s, items: [...s.items, ...AI_SEED.filter((x) => !have.has(x.text.toLowerCase()))] };
  });
}

export function exportItems() {
  return JSON.stringify(
    {
      type: 'human-or-ai-items',
      version: 1,
      items: read().items.map(({ type, text, answer, author }) => ({ type, text, answer, author })),
    },
    null,
    2,
  );
}

/** Our export file, or plain lines (added with the given answer). */
export function importItems(text, answer, defaultType) {
  try {
    const data = JSON.parse(text);
    const list = Array.isArray(data) ? data : data?.items;
    if (Array.isArray(list)) {
      addItems(list.filter((x) => x && typeof x === 'object'));
      return;
    }
  } catch {
    /* plain text */
  }
  addItems(parseLines(text, answer, defaultType));
}

// ---------- Settings ----------

export function setItemSeconds(seconds) {
  update((s) => ({ ...s, settings: { ...s.settings, itemSeconds: clampSeconds(seconds) } }));
}

// ---------- Game ----------

const showItem = (s, index) => ({
  ...s.game,
  status: 'showing',
  index,
  endsAt: Date.now() + s.settings.itemSeconds * 1000,
  pausedRemaining: null,
  bonusAt: null,
  votes: { human: 0, ai: 0 },
});

export function startGame() {
  update((s) => (s.items.length ? { ...s, game: { ...showItem(s, 0), results: {} } } : s));
}

export function nextItem() {
  update((s) => {
    const next = s.game.index + 1;
    if (next >= s.items.length) return { ...s, game: { ...s.game, status: 'finished', endsAt: null } };
    return { ...s, game: showItem(s, next) };
  });
}

export function reveal() {
  update((s) => {
    const item = s.items[s.game.index];
    if (s.game.status !== 'showing' || !item) return s;
    return {
      ...s,
      game: {
        ...s.game,
        status: 'revealed',
        pausedRemaining: null,
        results: { ...s.game.results, [item.id]: s.game.votes },
      },
    };
  });
}

/** Host enters hand counts. Also allowed after the reveal (to fix a miscount). */
export function vote(side, delta) {
  update((s) => {
    if (s.game.status !== 'showing' && s.game.status !== 'revealed') return s;
    const votes = { ...s.game.votes, [side]: Math.max(0, s.game.votes[side] + delta) };
    const item = s.items[s.game.index];
    const results =
      s.game.status === 'revealed' && item ? { ...s.game.results, [item.id]: votes } : s.game.results;
    return { ...s, game: { ...s.game, votes, results } };
  });
}

export function pauseTimer() {
  update((s) => {
    const g = s.game;
    const left = g.endsAt - Date.now();
    if (g.status !== 'showing' || g.pausedRemaining != null || left <= 0) return s;
    return { ...s, game: { ...g, pausedRemaining: left } };
  });
}

export function resumeTimer() {
  update((s) => {
    const g = s.game;
    if (g.status !== 'showing' || g.pausedRemaining == null) return s;
    return { ...s, game: { ...g, endsAt: Date.now() + g.pausedRemaining, pausedRemaining: null } };
  });
}

export function addBonusTime() {
  update((s) => {
    const g = s.game;
    if (g.status !== 'showing') return s;
    const bonus = BONUS_SECONDS * 1000;
    const next =
      g.pausedRemaining != null
        ? { pausedRemaining: g.pausedRemaining + bonus }
        : { endsAt: Math.max(g.endsAt, Date.now()) + bonus };
    return { ...s, game: { ...g, ...next, bonusAt: Date.now() } };
  });
}

export function resetGame() {
  update((s) => ({ ...s, game: EMPTY_GAME }));
}
