import { useEffect, useRef } from 'react';
import ItemView from '../components/ItemView.jsx';
import { fireConfetti } from '../sound.js';
import { BONUS_SECONDS, formatTime, isPaused, roomVerdict, secondsLeft, summary, useGame, useNow } from '../store.js';

/** Run `fn` when `key` changes to a truthy value (not on page load/refresh). */
function useOnChange(key, fn) {
  const prev = useRef(key);
  useEffect(() => {
    if (key && key !== prev.current) fn();
    prev.current = key;
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
}

function VoteBar({ votes, answer }) {
  const total = votes.human + votes.ai;
  if (!total) return <div className="vote-bar empty mono muted">✋ Hands up: Human or AI?</div>;
  const h = (votes.human / total) * 100;
  return (
    <div className={`vote-bar ${answer ? `answered ${answer}` : ''}`}>
      <div className="seg human" style={{ width: `${h}%` }}>
        {votes.human > 0 && <span>🧑 {votes.human}</span>}
      </div>
      <div className="seg ai" style={{ width: `${100 - h}%` }}>
        {votes.ai > 0 && <span>🤖 {votes.ai}</span>}
      </div>
    </div>
  );
}

function Header({ game, items, left, paused, now }) {
  const timeUp = game.status === 'showing' && !paused && left === 0;
  const bonusFlash = game.bonusAt && now - game.bonusAt < 1800;
  return (
    <div className="row spread display-bar">
      <p className="mono muted">
        line {game.index + 1}/{items.length}
        {timeUp ? '  ·  $ vote --now' : paused ? '  ·  $ kill -STOP' : ''}
      </p>
      {game.status === 'showing' && (
        <div className="timer-wrap">
          {bonusFlash && (
            <span key={game.bonusAt} className="bonus-flash">+{formatTime(BONUS_SECONDS)}</span>
          )}
          <div className={`big-timer ${left <= 5 && !paused ? 'urgent' : ''} ${paused ? 'paused' : ''}`}>
            {formatTime(left ?? 0)}
          </div>
        </div>
      )}
    </div>
  );
}

export default function Display() {
  const { items, game } = useGame();
  const now = useNow();
  const item = items[game.index];
  const left = secondsLeft(game, now);
  const paused = isPaused(game);
  const status = (game.status === 'showing' || game.status === 'revealed') && !item ? 'lobby' : game.status;

  useOnChange(status === 'revealed' ? `r${game.index}` : null, () => fireConfetti(item?.answer));
  useOnChange(status === 'finished' ? 'finished' : null, () => fireConfetti('human'));

  return (
    <main className="display">
      <div className="display-corner mono muted">~/devys/human-or-ai</div>

      {status === 'lobby' && (
        <div className="display-center">
          <p className="mono muted">$ git blame --human-or-ai</p>
          <h1 className="display-title">
            <span className="gold">Human</span> or <span className="blue">AI</span>?
          </h1>
          <div className="versus">🧑 <span className="muted">vs</span> 🤖</div>
          <p className="display-sub blink-cursor">Starting soon</p>
        </div>
      )}

      {status === 'showing' && (
        <div className="display-play">
          <Header game={game} items={items} left={left} paused={paused} now={now} />
          {left === 0 && !paused && <div className="banner red">✋ Time's up! Hands up: Human or AI?</div>}
          {paused && <div className="banner blue">⏸ Paused</div>}
          <div className="display-item" key={game.index}>
            <ItemView item={item} big />
          </div>
          <VoteBar votes={game.votes} />
        </div>
      )}

      {status === 'revealed' && (
        <div className="display-play">
          <Header game={game} items={items} left={left} paused={paused} now={now} />
          <div className="display-item revealed-item">
            <ItemView item={item} big />
          </div>
          <div className={`stamp ${item.answer}`}>
            {item.answer === 'human' ? '🧑 HUMAN' : '🤖 AI'}
          </div>
          {item.author && item.answer === 'human' && <p className="stamp-author mono">— {item.author}</p>}
          <div className="reveal-foot">
            <VoteBar votes={game.votes} answer={item.answer} />
            {roomVerdict(item, game.votes) === true && <p className="verdict green mono">✅ The room got it right!</p>}
            {roomVerdict(item, game.votes) === false && <p className="verdict red mono">😈 The room got fooled!</p>}
          </div>
        </div>
      )}

      {status === 'finished' && <Results items={items} results={game.results} />}
    </main>
  );
}

function Results({ items, results }) {
  const { scored, right, fooled } = summary(items, results);
  return (
    <div className="display-center results">
      <p className="mono muted">$ exit 0</p>
      {scored > 0 ? (
        <>
          <h1 className="display-title">
            The room was right on <span className="gold">{right}</span>
            <span className="muted"> / {scored}</span>
          </h1>
          <p className="display-sub">
            {right === scored ? 'Flawless. The AI never stood a chance. 🧠' : right >= scored / 2 ? 'Not bad, humans. 👏' : 'The machines win this round. 🤖'}
          </p>
          {fooled && (
            <div className="fooled">
              <p className="mono muted">Fooled the most ({fooled.wrong} of {fooled.total} got it wrong):</p>
              <ItemView item={fooled.item} />
              <p className={`fooled-answer ${fooled.item.answer}`}>
                It was {fooled.item.answer === 'human' ? '🧑 a human' : '🤖 an AI'}
                {fooled.item.author && fooled.item.answer === 'human' ? ` (${fooled.item.author})` : ''}!
              </p>
            </div>
          )}
        </>
      ) : (
        <h1 className="display-title">Thanks for playing!</h1>
      )}
    </div>
  );
}
