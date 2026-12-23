import { useState, useRef } from 'react';
import { ArrowUpRight, Undo2 } from 'lucide-react';
import './letter.css';

export default function Letter({ email, cue }) {
  const [text, setText] = useState('');
  const [printed, setPrinted] = useState(false);
  const field = useRef(null);
  const preview = useRef(null);
  function print(e) {
    e.preventDefault();
    if (!text.trim()) return;
    setPrinted(true);
    cue('menu');
    requestAnimationFrame(() =>
      preview.current?.focus({ preventScroll: true }),
    );
  }
  return (
    <form className="letter" onSubmit={print}>
      {printed ? (
        <>
          <div className="paper-slot" />
          <div className="printer">
            <div className="paper">
              <div>To Sandesh Yesane</div>
              <p>{text.trim()}</p>
            </div>
          </div>
          <div className="letter-row">
            <button
              type="button"
              onClick={() => {
                setPrinted(false);
                requestAnimationFrame(() => field.current?.focus());
              }}
            >
              <Undo2 size={15} /> Edit
            </button>
            <a
              className="outline"
              ref={preview}
              href={
                'mailto:' +
                email +
                '?subject=Portfolio%20inquiry&body=' +
                encodeURIComponent(text.trim())
              }
            >
              Open email app <ArrowUpRight size={15} />
            </a>
          </div>
        </>
      ) : (
        <>
          <label htmlFor="message">Write to Sandesh</label>
          <textarea
            id="message"
            ref={field}
            rows={3}
            value={text}
            maxLength={700}
            placeholder="What would you like to build?"
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (
                e.key === 'Enter' &&
                !e.shiftKey &&
                !e.nativeEvent.isComposing
              )
                print(e);
            }}
          />
          <div className="letter-row">
            <p>Print a preview, then open it in your email app.</p>
            <button className="outline" type="submit" disabled={!text.trim()}>
              Print
            </button>
          </div>
        </>
      )}
    </form>
  );
}
