import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { openDisplay } from '../App.jsx';
import ItemView from '../components/ItemView.jsx';
import { playAi, playBuzzer, playHuman } from '../sound.js';
import {
  BONUS_SECONDS,
  addBonusTime,
  formatTime,
  isPaused,
  nextItem,
  pauseTimer,
  resetGame,
  resumeTimer,
  reveal,
  roomVerdict,
  secondsLeft,
  startGame,
  summary,
  useGame,
  useNow,
  vote,
} from '../store.js';

function doReveal(item) {
  reveal();
  if (item.answer === 'human') playHuman();
  else playAi();
}

function VoteCounter({ side, label, count, disabled }) {
  return (
    <div className={`vote-counter ${side}`}>
      <div className="vote-label">{label}</div>
      <div className="row center">
        <button className="btn" disabled={disabled || count === 0} onClick={() => vote(side, -1)} aria-label={`${label} minus one`}>
          −
        </button>
        <span className="vote-count mono">{count}</span>
        <button className="btn" disabled={disabled} onClick={() => vote(side, 1)} aria-label={`${label} plus one`}>
          +
        </button>
      </div>
      <div className="muted small mono">key: {side === 'human' ? 'H' : 'A'} (shift = −1)</div>
    </div>
  );
}

function Lobby({ items }) {
  const humans = items.filter((i) => i.answer === 'human').length;
  return (
    <section className="card center">
      <h2>{items.length} lines ready</h2>
      <p className="muted">
        {humans} human · {items.length - humans} AI from <Link to="/setup">Setup</Link>, shuffled into a random order when you start.
      </p>
      {humans === 0 && <p className="small warn-text">⚠ No human lines yet. Add them in Setup first.</p>}
      <button className="btn primary big" disabled={!items.length} onClick={startGame}>▶ Start the game</button>
    </section>
  );
}

function Finished({ items, results }) {
  const { scored, right, fooled } = summary(items, results);
  return (
    <section className="card center">
      <h2 className="gold">🏁 Game over: the summary is on the display</h2>
      {scored > 0 ? (
        <p className="lead">
          The room was right on <b>{right}</b> of <b>{scored}</b> lines.
          {fooled && (
            <>
              {' '}The one that fooled the most: <i>“{fooled.item.text}”</i>
            </>
          )}
        </p>
      ) : (
        <p className="muted">No votes were entered, so the display just says thanks.</p>
      )}
      <button className="btn" onClick={() => confirm('Start over from line 1?') && resetGame()}>↺ Play again</button>
    </section>
  );
}

export default function Host() {
  const { items, game } = useGame();
  const now = useNow();
  const item = items[game.index];
  const left = secondsLeft(game, now);
  const paused = isPaused(game);
  const showing = game.status === 'showing' && item;
  const revealed = game.status === 'revealed' && item;
  const timeUp = showing && !paused && left === 0;
  const [peek, setPeek] = useState(false);
  useEffect(() => setPeek(false), [game.index, game.status === 'lobby']);

  // Buzzer once per item when the clock hits 0.
  const buzzed = useRef(null);
  useEffect(() => {
    if (timeUp && buzzed.current !== game.index) {
      buzzed.current = game.index;
      playBuzzer();
    }
    if (game.status !== 'showing') buzzed.current = null;
  }, [timeUp, game.index, game.status]);

  // Keyboard shortcuts for the host.
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest('input, textarea, select') || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase();
      const g = game;
      const canVote = g.status === 'showing' || g.status === 'revealed';
      if (k === 'h' && canVote) vote('human', e.shiftKey ? -1 : 1);
      else if (k === 'a' && canVote) vote('ai', e.shiftKey ? -1 : 1);
      else if (k === 'r' && g.status === 'showing' && item) doReveal(item);
      else if (k === 'n' && g.status === 'revealed') nextItem();
      else if (k === 'p' && g.status === 'showing') (isPaused(g) ? resumeTimer : pauseTimer)();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [game, item]);

  const verdict = revealed ? roomVerdict(item, game.votes) : null;
  const isLast = game.index >= items.length - 1;

  return (
    <main className="page">
      <div className="row spread">
        <p className="muted mono">$ ./human-or-ai --host</p>
        <div className="row">
          <button className="btn small ghost" onClick={openDisplay}>Open display ↗</button>
          {game.status !== 'lobby' && (
            <button className="btn small danger" onClick={() => confirm('Reset the game back to the start?') && resetGame()}>
              Reset game
            </button>
          )}
        </div>
      </div>

      {game.status === 'lobby' && <Lobby items={items} />}
      {game.status === 'finished' && <Finished items={items} results={game.results} />}

      {(showing || revealed) && (
        <>
          <section className="card host-head">
            <div>
              <p className="muted small">Line {game.index + 1} of {items.length}</p>
              <div className="row">
                <span className="muted small">Answer:</span>
                <span className={`answer-pill ${item.answer} ${peek || revealed ? '' : 'hidden-answer'}`}>
                  {item.answer === 'human' ? '🧑 Human' : '🤖 AI'}
                </span>
                {item.author && (peek || revealed) && <span className="muted small">— {item.author}</span>}
                {!revealed && (
                  <button className="btn small ghost" onClick={() => setPeek((v) => !v)}>
                    {peek ? '🙈 Hide' : '👁 Peek'}
                  </button>
                )}
              </div>
            </div>
            {showing && (
              <div className="timer-box">
                <span className={`timer ${left <= 5 && !paused ? 'urgent' : ''} ${paused ? 'paused' : ''}`}>
                  {formatTime(left ?? 0)}
                </span>
                <div className="row">
                  {paused ? (
                    <button className="btn small primary" onClick={resumeTimer}>▶ Resume</button>
                  ) : (
                    <button className="btn small" onClick={pauseTimer} disabled={left === 0}>⏸ Pause</button>
                  )}
                  <button className="btn small" onClick={addBonusTime}>+{BONUS_SECONDS}s</button>
                </div>
              </div>
            )}
          </section>

          <ItemView item={item} />

          <section className="card">
            <div className="row spread">
              <h2>Hands up! Enter the counts</h2>
              <span className="muted small">The display shows the bar as you count.</span>
            </div>
            <div className="vote-grid">
              <VoteCounter side="human" label="🧑 Human" count={game.votes.human} />
              <VoteCounter side="ai" label="🤖 AI" count={game.votes.ai} />
            </div>
          </section>

          {timeUp && (
            <p className="center red mono">⏰ Time's up! Take the final hands, then reveal.</p>
          )}

          <div className="row center">
            {showing && (
              <button className="btn gold big" onClick={() => doReveal(item)}>🎭 Reveal (R)</button>
            )}
            {revealed && (
              <>
                <span className="lead">
                  {verdict === true && '✅ The room got it right!'}
                  {verdict === false && '😈 The room got fooled!'}
                  {verdict === null && game.votes.human + game.votes.ai > 0 && '🤝 Tie vote.'}
                </span>
                <button className="btn primary big" onClick={nextItem}>
                  {isLast ? '🏁 Show results (N)' : 'Next line → (N)'}
                </button>
              </>
            )}
          </div>
        </>
      )}
    </main>
  );
}
