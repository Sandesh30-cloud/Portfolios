import { useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { projects, profiles, skills, experience } from '../data';
import './guide.css';

const prompts = [
  'What has he built?',
  'How do his agents work?',
  'What tools does he use?',
];
const welcome =
  'Ask me about Sandesh’s work in AI, his projects, or how to reach him.';

// A small, local guide. Questions stay in the browser.
function lookup(question) {
  const query = question.toLowerCase().replaceAll('é', 'e');
  const [research, stocks] = projects;
  const profile = profiles.find(({ label }) =>
    query.includes(label.toLowerCase()),
  );
  if (profile)
    return [
      `Find Sandesh on ${profile.label} as ${profile.handle}.`,
      profile.label,
      profile.url,
    ];
  if (
    /contact|email|reach|available|availability|collaborat|hire|hiring|connect|work together|in touch|talk to/.test(
      query,
    )
  )
    return [
      'Sandesh works in AI solutions and automation at Singhania Enterprises. Send him a note to discuss your project.',
      'Contact Sandesh',
      '#contact',
    ];
  if (/agent|research|gemini|langchain|langgraph|llm|rag\b/.test(query))
    return [
      'In AgenticResearch, four agents search the web, read sources, write a report, and review it. Sandesh built them with LangChain and Google Gemini.',
      research.title,
      research.link,
    ];
  if (/stock|market|invest|financ/.test(query))
    return [
      'StockAnalyzer uses FastAPI and Next.js for multi-stock dashboards, SMA20/50 signals, NLP news sentiment, and SMA/RSI backtesting.',
      'Open StockAnalyzer',
      stocks.live,
    ];
  if (
    /aquasense|matsya|aquaculture|fish|raspberry|opencv|vision|iot|device|edge/.test(
      query,
    )
  )
    return [
      'AquaSense Edge monitors 5+ aquaculture parameters using ESP32 and Raspberry Pi. AprilTag measurement cut calibration time by 70%, with an RNN pipeline for anomaly detection.',
      'See projects',
      '#projects',
    ];
  if (
    /skill|tech|stack|tool|language|framework|python|tensorflow|data science|machine learning/.test(
      query,
    )
  )
    return [
      `Sandesh codes in ${skills.Languages.join(', ')}. He uses LangChain for AI agents, TensorFlow for machine learning, and OpenCV for vision.`,
      'Browse skills',
      '#skills',
    ];
  if (/job|experien|intern|career|certif/.test(query))
    return [
      `Since November 2026, Sandesh works as ${experience.role} at ${experience.org}, building agent workflows and integrating tools, APIs, and databases. Previously he interned at FlyRank AI and Prodigy Infotech.`,
      'View experience',
      '#experience',
    ];
  if (/build|built|project|portfolio|work|made|create/.test(query))
    return [
      'Sandesh built a multi-agent research assistant, a stock comparison dashboard, and an offline monitoring system for fish farms.',
      'Explore projects',
      '#projects',
    ];
  if (
    /about|who|sandesh|mumbai|where|based|education|degree|studied|university|resume|\bcv\b/.test(
      query,
    )
  )
    return [
      'Sandesh is an AI engineer based in Mumbai. He studied computer engineering at Vidyavardhini’s College of Engineering and Technology and builds AI agents and computer vision systems.',
      'About Sandesh',
      '#about',
    ];
  if (/^(hi|hey|hello)\b/.test(query)) return [welcome];
  return [
    'I don’t have that detail in this portfolio. Try asking about a project, a skill, or Sandesh’s experience.',
    'Ask Sandesh directly',
    '#contact',
  ];
}

export default function Guide({ cue, paused }) {
  const dialog = useRef(null);
  const field = useRef(null);
  const [closing, setClosing] = useState(false);
  const [query, setQuery] = useState('');
  const [[text, label, link], setAnswer] = useState([welcome]);
  const external = link?.startsWith('https://');

  function show() {
    setQuery('');
    setAnswer([welcome]);
    setClosing(false);
    dialog.current.showModal();
    if (matchMedia('(pointer: fine)').matches)
      field.current.focus({ preventScroll: true });
    cue('enter');
  }
  function dismiss(immediate = false) {
    if (closing && !immediate) return;
    cue('close');
    if (
      immediate ||
      paused ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      dialog.current.close();
    else setClosing(true);
  }
  function ask(value) {
    if (!value.trim()) return;
    setAnswer(lookup(value));
    setQuery('');
    if (matchMedia('(pointer: fine)').matches)
      field.current.focus({ preventScroll: true });
    else field.current.blur();
  }
  return (
    <>
      <button
        type="button"
        className="guide-light"
        aria-haspopup="dialog"
        aria-label="Ask the guide"
        onClick={show}
      >
        <span>Ask the guide</span>
      </button>
      <dialog
        ref={dialog}
        className="guide-dialog"
        aria-label="Sandesh’s portfolio guide"
        data-paused={paused}
        data-closing={closing}
        onClose={() => setClosing(false)}
        onCancel={(event) => {
          event.preventDefault();
          dismiss();
        }}
        onClick={(event) => {
          if (event.target === dialog.current) dismiss();
        }}
        onAnimationEnd={(event) => {
          if (event.animationName === 'guide-depart') dialog.current.close();
        }}
      >
        <div className="guide-flight" aria-hidden="true">
          <div className="guide-robot">
            <img
              src="/guide.webp"
              decoding="async"
              fetchPriority="low"
              alt=""
            />
            <div className="guide-hand" />
          </div>
        </div>
        <form
          className="guide-panel"
          onSubmit={(event) => {
            event.preventDefault();
            ask(query);
          }}
        >
          <div role="status" aria-atomic="true" className="guide-answer">
            <p key={text}>{text}</p>
          </div>
          <div className="guide-prompts">
            {prompts.map((prompt) => (
              <button key={prompt} type="button" onClick={() => ask(prompt)}>
                {prompt}
              </button>
            ))}
          </div>
          <div className="guide-question">
            <input
              ref={field}
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Your question"
              aria-label="Your question"
              maxLength={250}
              autoComplete="off"
            />
            <button type="submit" disabled={!query.trim()}>
              Send
            </button>
          </div>
          <div className="guide-bottom">
            <a
              href={link || '#contact'}
              target={external ? '_blank' : undefined}
              rel={external ? 'noopener noreferrer' : undefined}
              onClick={() => {
                if (!external) dismiss(true);
              }}
            >
              {label || 'Talk to Sandesh'} <ArrowUpRight size={16} />
            </a>
            <button type="button" onClick={() => dismiss()}>
              Close
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
