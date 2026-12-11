import { useEffect, useRef, useState } from 'react';
import {
  MAX_ITEM_SECONDS,
  MIN_ITEM_SECONDS,
  TYPES,
  TYPE_LABEL,
  addItems,
  clearItems,
  deleteItem,
  exportItems,
  formatTime,
  importItems,
  moveItem,
  parseLines,
  restoreAiSamples,
  setItemSeconds,
  shuffleItems,
  updateItem,
  useGame,
} from '../store.js';

const PRESETS = [20, 30, 45, 60];

function TimerSetting({ seconds }) {
  const [custom, setCustom] = useState(String(seconds));
  useEffect(() => setCustom(String(seconds)), [seconds]);

  return (
    <section className="card">
      <div className="row spread">
        <h2>Timer per item</h2>
        <span className="timer small-timer">{formatTime(seconds)}</span>
      </div>
      <div className="row">
        {PRESETS.map((p) => (
          <button key={p} className={`btn small ${p === seconds ? 'primary' : ''}`} onClick={() => setItemSeconds(p)}>
            {formatTime(p)}
          </button>
        ))}
      </div>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          setItemSeconds(custom);
        }}
      >
        <label className="muted small" htmlFor="custom-seconds">Custom (seconds)</label>
        <input
          id="custom-seconds"
          type="number"
          min={MIN_ITEM_SECONDS}
          max={MAX_ITEM_SECONDS}
          step={1}
          style={{ width: '7rem' }}
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
        />
        <button className="btn small" type="submit" disabled={custom === '' || Number(custom) === seconds}>Set</button>
      </form>
    </section>
  );
}

function AnswerToggle({ value, onChange }) {
  return (
    <div className="toggle" role="group" aria-label="Answer">
      <button type="button" className={value === 'human' ? 'on human' : ''} onClick={() => onChange('human')}>
        🧑 Human
      </button>
      <button type="button" className={value === 'ai' ? 'on ai' : ''} onClick={() => onChange('ai')}>
        🤖 AI
      </button>
    </div>
  );
}

function TypeSelect({ value, onChange, id }) {
  return (
    <select id={id} className="select" value={value} onChange={(e) => onChange(e.target.value)}>
      {TYPES.map((t) => (
        <option key={t} value={t}>{TYPE_LABEL[t]}</option>
      ))}
    </select>
  );
}

function ItemRow({ item, index, count }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(item);

  if (editing) {
    return (
      <li className="item-row editing">
        <form
          className="edit-form"
          onSubmit={(e) => {
            e.preventDefault();
            updateItem(item.id, draft);
            setEditing(false);
          }}
        >
          <textarea rows={3} value={draft.text} onChange={(e) => setDraft({ ...draft, text: e.target.value })} />
          <div className="row">
            <TypeSelect value={draft.type} onChange={(type) => setDraft({ ...draft, type })} />
            <AnswerToggle value={draft.answer} onChange={(answer) => setDraft({ ...draft, answer })} />
          </div>
          <input
            placeholder="Author shown on reveal (optional), e.g. Joy, GNO"
            value={draft.author}
            onChange={(e) => setDraft({ ...draft, author: e.target.value })}
          />
          <div className="row">
            <button className="btn small primary" type="submit" disabled={!draft.text.trim()}>Save</button>
            <button className="btn small ghost" type="button" onClick={() => setEditing(false)}>Cancel</button>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li className="item-row">
      <span className="item-num mono muted">{index + 1}</span>
      <div className="grow">
        <div className="row tight">
          <span className="tag">{TYPE_LABEL[item.type]}</span>
          <span className={`answer-pill ${item.answer}`}>{item.answer === 'human' ? '🧑 Human' : '🤖 AI'}</span>
          {item.author && <span className="muted small">— {item.author}</span>}
        </div>
        <div className="item-text mono">{item.text}</div>
      </div>
      <div className="row tight">
        <button className="btn small ghost" title="Move up" disabled={index === 0} onClick={() => moveItem(item.id, -1)}>↑</button>
        <button className="btn small ghost" title="Move down" disabled={index === count - 1} onClick={() => moveItem(item.id, 1)}>↓</button>
        <button
          className="btn small ghost"
          onClick={() => {
            setDraft(item);
            setEditing(true);
          }}
        >
          Edit
        </button>
        <button className="btn small danger" onClick={() => confirm('Delete this line?') && deleteItem(item.id)}>
          Delete
        </button>
      </div>
    </li>
  );
}

export default function Setup() {
  const { items, settings, game } = useGame();
  const [answer, setAnswer] = useState('human');
  const [defaultType, setDefaultType] = useState('commit');
  const [bulk, setBulk] = useState('');
  const fileRef = useRef(null);
  const humans = items.filter((i) => i.answer === 'human').length;
  const preview = bulk.trim() ? parseLines(bulk, answer, defaultType) : [];

  const download = () => {
    const blob = new Blob([exportItems()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'human-or-ai-items.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    importItems(await file.text(), answer, defaultType);
    e.target.value = '';
  };

  return (
    <main className="page">
      <p className="muted mono">$ vim lines.txt</p>
      <h1>Setup: the lines</h1>
      <p className="muted">
        The AI lines come built in. Add the team's real lines here. They are saved in this browser only, so use
        Export / Import to move them to the presentation laptop. <b>Players shouldn't open this page.</b>
      </p>
      {game.status !== 'lobby' && (
        <p className="small warn-text">⚠ A game is in progress. Changing the order now changes what comes next.</p>
      )}

      <div className="grid-2">
        <div>
          <section className="card">
            <h2>Add lines</h2>
            <div className="row">
              <span className="muted small">Add as</span>
              <AnswerToggle value={answer} onChange={setAnswer} />
            </div>
            <textarea
              rows={7}
              placeholder={
                'One per line: type: text | author (optional)\n' +
                'commit: fix: handle null user on login redirect | Joy, GNO\n' +
                "comment: // don't touch this, it works and nobody knows why\n" +
                'spec: The system shall auto-save drafts every 30 seconds.'
              }
              value={bulk}
              onChange={(e) => setBulk(e.target.value)}
            />
            <div className="row">
              <label className="muted small" htmlFor="default-type">Lines without a type are</label>
              <TypeSelect id="default-type" value={defaultType} onChange={setDefaultType} />
            </div>
            <div className="row">
              <button
                className="btn primary"
                disabled={!preview.length}
                onClick={() => {
                  addItems(preview);
                  setBulk('');
                }}
              >
                Add {preview.length || ''} {answer === 'human' ? 'human' : 'AI'} line{preview.length === 1 ? '' : 's'}
              </button>
              <span className="muted small">Duplicates are skipped.</span>
            </div>

            <h2>Move the list</h2>
            <div className="row">
              <button className="btn" onClick={download} disabled={!items.length}>Export JSON</button>
              <button className="btn" onClick={() => fileRef.current?.click()}>Import JSON / TXT</button>
              <input ref={fileRef} type="file" accept=".json,.txt,application/json,text/plain" hidden onChange={importFile} />
            </div>
            <p className="muted small">Exports keep everything. Plain-text files use “Add as” and the type above.</p>
          </section>

          <TimerSetting seconds={settings.itemSeconds} />
        </div>

        <section className="card">
          <div className="row spread">
            <h2>
              Play order <span className="muted">({items.length}: {humans} human · {items.length - humans} AI)</span>
            </h2>
            <div className="row tight">
              <button className="btn small" onClick={shuffleItems} disabled={items.length < 2}>🔀 Shuffle</button>
              <button className="btn small ghost" onClick={restoreAiSamples}>Restore AI lines</button>
              <button
                className="btn small danger"
                disabled={!items.length}
                onClick={() => confirm('Delete ALL lines and reset the game?') && clearItems()}
              >
                Clear all
              </button>
            </div>
          </div>
          {humans === 0 && items.length > 0 && (
            <p className="small warn-text">⚠ No human lines yet. Add the team's real lines on the left.</p>
          )}
          {items.length === 0 ? (
            <p className="muted">No lines yet.</p>
          ) : (
            <ol className="item-list">
              {items.map((item, i) => (
                <ItemRow key={item.id} item={item} index={i} count={items.length} />
              ))}
            </ol>
          )}
        </section>
      </div>
    </main>
  );
}
