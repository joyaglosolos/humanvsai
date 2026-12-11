// AI-written lines that ship with the app (written by Claude for this game).
// The real human lines are added in Setup on the presentation laptop, so they
// never end up in the repo. Some of these are deliberately human-sounding.
export const AI_SEED = [
  { type: 'commit', text: 'fix: stop the carousel from autoplaying when the tab is hidden' },
  { type: 'commit', text: 'chore: bump deps, pray nothing breaks' },
  { type: 'commit', text: 'refactor(media): extract upload validation into its own hook' },
  { type: 'comment', text: "// TODO: this works but I don't love it. revisit after the GNO launch" },
  { type: 'comment', text: '// Normalize the slug before lookup so legacy URLs with trailing slashes still resolve.' },
  { type: 'comment', text: '/* If you are reading this, the cache is probably the problem. It is always the cache. */' },
  {
    type: 'spec',
    text: 'The editor shall display a warning when the user attempts to publish an article without a featured image.',
  },
  {
    type: 'spec',
    text: "As a content producer, I want scheduled posts to show their publish time in Manila time so that I don't have to convert from UTC.",
  },
].map((item, i) => ({ id: `ai-seed-${i + 1}`, answer: 'ai', author: '', ...item }));
