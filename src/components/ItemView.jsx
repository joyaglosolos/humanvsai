import { TYPE_LABEL } from '../store.js';

// Stable fake values (commit hash, line number) from the text.
function hash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

function sizeClass(text) {
  const n = text.length;
  if (n <= 50) return 'len-s';
  if (n <= 100) return 'len-m';
  if (n <= 170) return 'len-l';
  return 'len-xl';
}

// Show the text as-is if it already is (or contains) a comment, e.g.
// "delete payload.trace_id;   // prod: never ship debug trace". Otherwise add "// ".
const isComment = (t) => /^(#|--|\*)/.test(t.trim()) || /(\/\/|\/\*|<!--)/.test(t);

/** One line, styled by its type. `big` = projector size. */
export default function ItemView({ item, big = false }) {
  const h = hash(item.text);
  const cls = `item item-${item.type} ${big ? `big ${sizeClass(item.text)}` : ''}`;

  if (item.type === 'commit') {
    return (
      <div className={cls}>
        <div className="item-bar">
          <span className="dot red-dot" /><span className="dot yellow-dot" /><span className="dot green-dot" />
          <span className="item-kind">{TYPE_LABEL.commit}</span>
        </div>
        <div className="item-body mono">
          <div className="muted">$ git log --oneline -1</div>
          <div>
            <span className="commit-hash">{h.toString(16).padStart(8, '0').slice(0, 7)}</span> {item.text}
          </div>
        </div>
      </div>
    );
  }

  const line = 20 + (h % 380);
  const text = isComment(item.text) ? item.text : `// ${item.text}`;
  return (
    <div className={cls}>
      <div className="item-bar">
        <span className="dot red-dot" /><span className="dot yellow-dot" /><span className="dot green-dot" />
        <span className="item-kind">{TYPE_LABEL.comment}</span>
      </div>
      <div className="item-body mono code">
        <span className="gutter">{line}</span>
        <span className="code-comment">{text}</span>
      </div>
    </div>
  );
}
