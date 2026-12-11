import { Link } from 'react-router-dom';
import { openDisplay } from '../App.jsx';
import { useGame } from '../store.js';

export default function Home() {
  const { items } = useGame();
  const humans = items.filter((i) => i.answer === 'human').length;

  return (
    <main className="page narrow">
      <p className="muted mono">$ ./start-icebreaker --game 2</p>
      <h1>
        <span className="gold">Human</span> or <span className="blue">AI</span>?
      </h1>
      <p className="lead">
        A line appears on the screen: a commit message, a code comment or a spec line. Did a dev on the team write
        it, or an AI? Hands up, then reveal.
      </p>

      <ol className="steps">
        <li>
          <Link to="/setup">Setup</Link>: add the human lines ({humans} human · {items.length - humans} AI so far).
        </li>
        <li>
          <button className="link" onClick={openDisplay}>Open the display</button> and drag that window to the
          projector (press <kbd>F11</kbd> for full screen).
        </li>
        <li>
          On the laptop, open <Link to="/host">Host</Link> and run the game.
        </li>
      </ol>

      <div className="row">
        <Link className="btn primary" to="/host">▶ Host</Link>
        <button className="btn" onClick={openDisplay}>Open display ↗</button>
        <Link className="btn ghost" to="/setup">Setup</Link>
      </div>
    </main>
  );
}
