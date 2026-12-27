import { useRef, useState } from 'react';
import { ArrowUpRight, ArrowRight, Play, Square, X } from 'lucide-react';
import { projects } from '../data';
import Crystal from './Crystal';
import Guide from './Guide';
import useJourney, { anchors } from './useJourney';
import ProjectArt from './ProjectArt';
import Sky from './Sky';
import './journey.css';

const titles = projects.map((p) => p.title.split(' - ')[0]);
const categories = [
  'Multi-agent research',
  'Financial analytics',
  'Edge computer vision',
];
const descriptions = [
  'Four AI agents turn a question into a researched report.',
  'Trend signals, news sentiment, and strategy backtesting.',
  'Measure fish and monitor ponds, even without a connection.',
];
function CaseStudy({ index, dialog }) {
  const p = projects[index];
  return (
    <dialog
      ref={dialog}
      className="case"
      aria-labelledby="case-title"
      onClick={(e) => {
        if (e.target === dialog.current) dialog.current.close();
      }}
    >
      <article>
        <div className="case-head">
          <small>{categories[index]}</small>
          <button
            onClick={() => dialog.current.close()}
            aria-label="Close project"
          >
            <X />
          </button>
        </div>
        <h2 id="case-title">{titles[index]}</h2>
        <p>{p.summary}</p>
        <ul>
          {p.points.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
        <div className="tags">
          {p.stack.map((tag) => (
            <span key={tag}>{tag}</span>
          ))}
        </div>
        <div className="links">
          {p.link.startsWith('https') ? (
            <a href={p.link} target="_blank" rel="noreferrer">
              Source code <ArrowUpRight />
            </a>
          ) : (
            <p>Industry-sponsored final year project · Private repository</p>
          )}
          {p.live && (
            <a href={p.live} target="_blank" rel="noreferrer">
              Live demo <ArrowUpRight />
            </a>
          )}
        </div>
      </article>
    </dialog>
  );
}

function Portal({ scene, index, position, paused, cue }) {
  const dialog = useRef(null);
  const active = scene === 'show';
  return (
    <div className="portal">
      <div className="showroom" aria-hidden="true" data-index={index}>
        <div className="hologram">
          <ProjectArt
            index={index}
            position={position}
            paused={paused || (!active && scene !== 'gate')}
          />
        </div>
      </div>
      <div className="hall" aria-hidden="true">
        <div className="hall-frame" />
        <div className="door door-left" />
        <div className="door door-right" />
        <div className="light-seam" />
        <div className="embers">
          {Array.from({ length: 36 }, (_, i) => (
            <i
              key={i}
              style={{
                '--dx': Math.sin(79 * i) * 23 + 'vw',
                '--dy': ((i * 61) % 73) + 11 + '%',
                '--delay': -i * 0.37 + 's',
                '--size': ((i % 5) + 1) ** 2 + 'px',
              }}
            />
          ))}
        </div>
      </div>
      <div
        className="door-intro"
        inert={scene !== 'gate'}
        aria-hidden={scene !== 'gate'}
      >
        <div>
          <small>Selected projects</small>
          <h2>
            Intelligence,
            <br />
            put to work.
          </h2>
          <p>
            Research agents. Market analytics. Edge vision.
            Three systems I designed and built.
          </p>
        </div>
        <a className="outline" href="#work-1">
          Open the doors
        </a>
      </div>
      <div className="show-ui" inert={!active} aria-hidden={!active}>
        <div className="project-info">
          <small>{categories[index]}</small>
          <h2>{titles[index]}</h2>
          <p>{descriptions[index]}</p>
          <p className="project-outcome">{projects[index].outcome}</p>
          <ul className="project-stack" aria-label="Built with">
            {projects[index].previewStack.map((tool) => <li key={tool}>{tool}</li>)}
          </ul>
          <div className="project-actions">
            <button
              className="outline"
              onClick={() => {
                cue('menu');
                dialog.current.showModal();
                dialog.current.scrollTop = 0;
              }}
            >
              View case study
            </button>
            <a
              className="outline"
              href={index < 2 ? '#work-' + (index + 2) : '#about'}
            >
              {index < 2 ? 'Next project' : 'About me'} <ArrowRight size={18} />
            </a>
          </div>
        </div>
        <div className="reel" aria-label="Select a project">
          {titles.map((name, i) => (
            <a
              key={name}
              aria-current={i === index ? 'step' : undefined}
              href={'#work-' + (i + 1)}
            >
              {name}
            </a>
          ))}
        </div>
      </div>
      <CaseStudy dialog={dialog} index={index} />
    </div>
  );
}

export default function Journey({ paused, cue, entered, children }) {
  const stage = useRef(null);
  const screen = useRef(null);
  const { scene, index, project, rings, earth, touring, toggleTour } =
    useJourney(stage, screen, paused, cue);
  const [holding, setHolding] = useState(false);
  const busy = !entered || paused;
  const idle = scene !== 'home';
  return (
    <div
      className="journey"
      id="home"
      style={{ height: 'calc(var(--screen) * ' + (anchors.contact + 1) + ')' }}
    >
      {Object.entries(anchors)
        .slice(1)
        .map(([id, offset]) => (
          <div
            key={id}
            className="mark"
            id={id}
            style={{ top: offset + 'em' }}
          />
        ))}
      <div className="stage" ref={stage}>
        <div
          className={'desert' + (holding ? ' charging' : '')}
          inert={idle}
          aria-hidden={idle}
        >
          <div className="landscape" />
          <div className="sunrise" />
          <div className="sky-layer">
            {entered && <Sky paused={paused || idle} cue={cue} />}
          </div>
          <div className="mist" aria-hidden="true" />
          <div className="reflection" aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
          <Crystal
            paused={busy || idle}
            onHold={(pressed) => {
              setHolding(pressed);
              if (pressed) cue('crystal');
            }}
          />
          <div className="intro">
            <span className="intro-eyebrow">AI Solutions & Automation Engineer</span>
            <h1>
              AI agents and
              <br />
              computer vision.
            </h1>
            <p>
              I’m Sandesh Yesane, based in Mumbai.
              <br />Building agent workflows at Singhania Enterprises.
              <br />From language models to real-time edge intelligence.
            </p>
            <div className="actions">
              <a href="#projects">View work</a>
              <a href="/Sandesh-Yesane-Resume.pdf" target="_blank" rel="noreferrer">View résumé</a>
            </div>
            <div className="intro-proof" aria-label="Selected project outcomes">
              <span><strong>4</strong> research agents</span>
              <span><strong>70%</strong> less calibration time</span>
            </div>
          </div>
          <Guide cue={cue} paused={busy || idle} />
        </div>

        <Portal
          scene={scene}
          index={index}
          position={project}
          paused={busy}
          cue={cue}
        />
        {children({ scene, rings, earth })}
        <canvas ref={screen} className="motion" aria-hidden="true" />
        {!busy &&
          (touring || !idle) &&
          window.createImageBitmap &&
          !navigator.connection?.saveData && (
            <button
              className="tour"
              type="button"
              onClick={() => toggleTour.current?.()}
            >
              {touring ? (
                <Square size={10} fill="currentColor" />
              ) : (
                <Play size={12} fill="currentColor" />
              )}
              {touring ? 'Stop tour' : 'Play tour'}
            </button>
          )}
      </div>
    </div>
  );
}
