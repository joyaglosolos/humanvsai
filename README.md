# Human or AI?

Ice breaker game 2 for the 2026 Devs Year-End Review. A commit message, code comment or spec line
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
| `/setup`   | Laptop (hosts) | Lines (text, type, answer, optional author), order, shuffle, timer, export & import |
| `/host`    | Laptop screen  | Start → hand counts → Reveal → Next → results                     |
| `/display` | Projector      | The line, countdown, live vote bar, HUMAN / AI stamp, final results |

## The lines

- **AI lines are built in** (`src/seed.js`), so the app is ready out of the box.
- **Human lines are added in Setup** on the presentation laptop, one per line:

  ```
  commit: fix: handle null user on login redirect | Joy, GNO
  comment: // don't touch this, it works and nobody knows why
  spec: The system shall auto-save drafts every 30 seconds.
  ```

  The `| author` part is optional and only shown on the reveal. Human lines live in that browser's
  localStorage and are **not** in this repo; use Export / Import to move them between browsers.

## Host controls

- Keyboard on `/host`: **H** / **A** add a Human / AI vote (**Shift** to remove one), **R** reveal,
  **N** next, **P** pause / resume.
- **+30s**, **Pause** and **Reset game** buttons; **👁 Peek** to see the answer before revealing.
- Timer per line is set in Setup (default 0:30).
- The room "gets it right" when the majority of hands picked the right answer. Lines with no votes entered
  are left out of the final score.

## On the day

1. Open the deployed site on the presentation laptop, add or import the human lines, then **🔀 Shuffle**.
2. Set the laptop display to **Extend** (Win + P), not Duplicate.
3. Click **Open display ↗**, drag it to the projector, press **F11**.
4. Run the game from `/host`. Sounds play from the laptop.

## Deploy (Netlify)

- **Drag & drop:** `npm run build`, then drop the `dist/` folder on Netlify.
- **From git:** connect the repo; build command and publish folder are in `netlify.toml`.
  `public/_redirects` makes `/host` and `/display` load directly.
