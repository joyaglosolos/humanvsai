# Human or AI?

Ice breaker game 2 for the 2026 Devs Year-End Review. A commit message or code comment
appears on the projector. The room votes with a show of hands: did a dev write it, or an AI?

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # outputs dist/
```

## Pages

| Route      | Where          | What                                                              |
| ---------- | -------------- | ----------------------------------------------------------------- |
| `/setup`   | Laptop (hosts) | Lines (text, type, answer, optional author), timer, export & import |
| `/host`    | Laptop screen  | Start → hand counts → Reveal → Next → results                     |
| `/display` | Projector      | The line, countdown, live vote bar, HUMAN / AI stamp, final results |

## The lines

- **The built-in list is `src/data/items.json`** (same format as Export), loaded on a browser's first
  visit and by **Reset to built-in list** in Setup. It holds the real team lines, so it is **not committed**
  (`.gitignore`). Without it (a fresh clone, or a Netlify build from git) the app falls back to
  `src/data/items.sample.json`, which only has AI-written sample lines. In that case, import the real
  list in Setup on the presentation laptop, or build locally with `items.json` present and drag `dist/`
  to Netlify.
- **More lines can be added in Setup**, one per line:

  ```
  commit: fix: handle null user on login redirect | Joy, GNO
  comment: // don't touch this, it works and nobody knows why
  ```

  The `| author` part is optional and only shown on the reveal. Lines added in Setup live in that
  browser's localStorage; use Export / Import to move them between browsers.

## Host controls

- Keyboard on `/host`: **H** / **A** add a Human / AI vote (**Shift** to remove one), **R** reveal,
  **N** next, **P** pause / resume.
- **+30s**, **Pause** and **Reset game** buttons; **👁 Peek** to see the answer before revealing.
- Timer per line is set in Setup (default 0:30).
- The room "gets it right" when the majority of hands picked the right answer. Lines with no votes entered
  are left out of the final score.

## On the day

1. Open the deployed site on the presentation laptop, add or import the lines. Every **Start the game** shuffles them into a new random order.
2. Set the laptop display to **Extend** (Win + P), not Duplicate.
3. Click **Open display ↗**, drag it to the projector, press **F11**.
4. Run the game from `/host`. Sounds play from the laptop.

## Deploy (Netlify)

- **Drag & drop:** `npm run build`, then drop the `dist/` folder on Netlify.
- **From git:** connect the repo; build command and publish folder are in `netlify.toml`.
  `public/_redirects` makes `/host` and `/display` load directly.
