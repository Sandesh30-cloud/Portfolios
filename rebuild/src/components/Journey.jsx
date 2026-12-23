import { useLayoutEffect, useRef, useState } from 'react';
import { ArrowUpRight, ArrowRight, X } from 'lucide-react';
import { projects } from '../data';
import Crystal from './Crystal';
import Guide from './Guide';
import Filmstrip from './Filmstrip';
import ProjectArt from './ProjectArt';
import Sky from './Sky';
import './journey.css';

const clamp = (n) => Math.min(1, Math.max(0, n));
const titles = projects.map((p) => p.title.split(' - ')[0]);
const categories = [
  'Multi-agent research',
  'Financial analytics',
  'Edge computer vision',
];
const descriptions = [
  'Four AI agents turn a question into a researched report.',
  'Compare companies through live prices and financial statements.',
  'Measure fish and monitor ponds, even without a connection.',
];
const stops = [3.15, 4.05, 4.95];

// Distances are in viewport heights. Anchor links and manual scrubbing share a timeline.
function useJourney(stage, film, paused, cue) {
  const [scene, setScene] = useState('home');
  const [index, setIndex] = useState(0);
  useLayoutEffect(() => {
    const node = stage.current;
    const about = node.parentElement.nextElementSibling;
    let frame = 0,
      previous = 0,
      y,
      destination,
      phase;
    function render() {
      const p = y,
        style = node.style;
      const ease = (a, b) => {
        const u = clamp((p - a) / (b - a));
        return u * u * (3 - 2 * u);
      };
      function put(name, value) {
        style.setProperty('--' + name, value.toFixed(5));
      }
      const section =
        p < 0.37
          ? 'home'
          : p < 0.91
            ? 'film'
            : p < 2.36
              ? 'gate'
              : p < 5.62
                ? 'show'
                : 'exit';
      if (section !== phase) {
        if (phase && section !== 'home') cue('scene');
        phase = section;
        setScene(section);
      }
      setIndex(p < 3.6 ? 0 : p < 4.5 ? 1 : 2);
      film.current = clamp((p - 0.15) / 0.82);
      put('words', ease(0.015, 0.31));
      put('fly', ease(0.02, 0.61));
      put('sun', ease(0.16, 0.5));
      put('night', 1 - ease(0.63, 0.95));
      put('tape', ease(0.14, 0.35) * (1 - ease(0.9, 1.08)));
      put('hall', ease(0.88, 1.07));
      put('approach', ease(0.95, 1.8));
      put('unlock', ease(1.76, 2.87));
      put('cracks', Math.sin(ease(1.15, 2.44) * Math.PI));
      put('caption', ease(0.98, 1.2) * (1 - ease(1.82, 2.2)));
      put('inside', ease(2.38, 2.76));
      const arrival = ease(5.25, 5.87);
      put('depart', arrival);
      about.style.opacity = arrival;
      about.inert = arrival < 0.5;
      about.style.pointerEvents = arrival < 0.5 ? 'none' : '';
      put('cursor', clamp((p - stops[0]) / 1.8));
      node.dataset.phase = section;
    }
    function tick(now) {
      frame = 0;
      const delta = Math.max(1, Math.min(50, now - previous));
      previous = now;
      y += (destination - y) * (1 - Math.exp(-delta / 75));
      if (Math.abs(destination - y) < 0.0005) y = destination;
      render();
      if (y !== destination) frame = requestAnimationFrame(tick);
    }
    function update() {
      const h = node.offsetHeight;
      destination =
        clamp(-node.parentElement.getBoundingClientRect().top / (h * 5.9)) *
        5.9;
      if (y === undefined || paused) {
        y = destination;
        render();
      } else if (!frame && y !== destination)
        frame = requestAnimationFrame(tick);
    }
    const ro = new ResizeObserver(update);
    ro.observe(node);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => {
      ro.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', update);
    };
  }, [stage, film, paused, cue]);
  return { scene, index };
}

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

function Portal({ scene, index, paused, cue }) {
  const dialog = useRef(null);
  const active = scene === 'show';
  return (
    <div className="portal">
      <div className="showroom" aria-hidden="true" data-index={index}>
        <div className="hologram">
          <ProjectArt index={index} paused={paused || !active} />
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
            Three projects.
            <br />
            Three worlds.
          </h2>
          <p>
            Explore my work in AI research, financial analytics, and computer
            vision.
          </p>
        </div>
        <a className="outline" href="#work-1">
          Open the doors
        </a>
      </div>
      <div className="show-ui" inert={!active} aria-hidden={!active}>
        <div className="project-info" key={index}>
          <small>{categories[index]}</small>
          <h2>{titles[index]}</h2>
          <p>{descriptions[index]}</p>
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

export default function Journey({ paused, cue, entered }) {
  const stage = useRef(null);
  const film = useRef(0);
  const { scene, index } = useJourney(stage, film, paused, cue);
  const [holding, setHolding] = useState(false);
  const busy = !entered || paused;
  const idle = scene !== 'home';
  return (
    <div className="journey" id="home">
      <div id="projects" className="mark" style={{ top: '1.4em' }} />
      {stops.map((p, i) => (
        <div
          key={i}
          className="mark"
          id={'work-' + (i + 1)}
          style={{ top: p + 'em' }}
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
            paused={busy || !['home', 'film'].includes(scene)}
            onHold={(pressed) => {
              setHolding(pressed);
              if (pressed) cue('crystal');
            }}
          />
          <div className="intro">
            <h1>
              AI agents and
              <br />
              computer vision.
            </h1>
            <p>
              I’m Sandesh Yesane, an AI engineer in Mumbai.
              <br />I build research agents and on-device vision systems.
            </p>
            <div className="actions">
              <a href="#projects">View work</a>
              <a href="#contact">Get in touch</a>
            </div>
          </div>
          <Guide cue={cue} paused={busy || idle} />
        </div>
        <div className="film" aria-hidden="true">
          <Filmstrip progress={film} paused={busy || scene !== 'film'} />
        </div>
        <Portal scene={scene} index={index} paused={busy} cue={cue} />
      </div>
    </div>
  );
}
