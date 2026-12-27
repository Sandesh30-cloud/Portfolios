import { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Pause,
  Play,
  ArrowUp,
  FileText,
  Copy,
  Check,
} from 'lucide-react';
import Letter from './components/Letter';
import Journey from './components/Journey';
import Gyroscope from './components/Gyroscope';
import Earth from './components/Earth';
import useAtmosphere from './components/useAtmosphere';
import {
  projects,
  skills,
  profiles,
  githubRepos,
  certifications,
  experienceHistory,
} from './data';

const email = 'sandeshyesane996@gmail.com';
const resume = '/Sandesh-Yesane-Resume.pdf';
const external = { target: '_blank', rel: 'noopener noreferrer' };

function Wave({ active }) {
  return (
    <span aria-hidden="true" className={'wave' + (active ? ' active' : '')}>
      {[4, 9, 14, 10, 13, 5].map((h, i) => (
        <i key={i} style={{ height: h, animationDelay: i * -0.17 + 's' }} />
      ))}
    </span>
  );
}

function Entry({ onSelect, onFinish, paused }) {
  const [leaving, setLeaving] = useState(false);
  const exit = useRef();
  useEffect(() => () => clearTimeout(exit.current), []);
  function begin(sound) {
    if (leaving) return;
    onSelect(sound);
    setLeaving(true);
    exit.current = setTimeout(onFinish, paused ? 0 : 520);
  }
  return (
    <div
      className={leaving ? 'entry leaving' : 'entry'}
      role="dialog"
      aria-labelledby="welcome"
      aria-modal="true"
    >
      <div className="entry-card">
        <h2 id="welcome">Sandesh Yesane</h2>
        <div className="load-line" />
        <div className="entry-buttons">
          <button onClick={() => begin(true)}>
            <Wave active />
            Enter with sound
          </button>
          <button onClick={() => begin(false)}>Enter without sound</button>
        </div>
        <p>You can change the sound in the header.</p>
      </div>
    </div>
  );
}

function Header({ paused, toggle, audio, replay }) {
  const dialog = useRef(null);
  const links = [
    ['Projects', 'Case studies'],
    ['About', 'Background and education'],
    ['Skills', 'Tools and technologies'],
    ['Experience', 'Career and certifications'],
  ];
  function close() {
    audio.cue('close');
    dialog.current.close();
  }
  return (
    <header>
      <a className="logo" href="#home" aria-label="Sandesh Yesane home">
        SANDESH YESANE
      </a>
      <button
        className="menu"
        aria-haspopup="dialog"
        onClick={() => {
          dialog.current.showModal();
          audio.cue('menu');
        }}
      >
        Menu
      </button>
      <button
        aria-label="Ambient sound"
        aria-pressed={audio.enabled}
        onClick={audio.toggle}
      >
        <Wave active={audio.enabled} />
        Sound
      </button>
      <a className="resume" href={resume} {...external}>
        Résumé <ArrowUpRight size={14} />
      </a>
      <button
        className="pause"
        aria-label={paused ? 'Play animation' : 'Pause animation'}
        onClick={toggle}
      >
        {paused ? <Play size={15} /> : <Pause size={15} />}
      </button>
      <dialog
        className="menu-panel"
        ref={dialog}
        aria-label="Site sections"
        onClick={(e) => {
          if (e.target.closest('a')) close();
        }}
      >
        <div className="menu-head">
          <small>Site sections</small>
          <button className="outline" onClick={close}>
            Close
          </button>
        </div>
        <nav>
          {links.map(([title, sub], i) => (
            <div className="menu-row" key={title}>
              <small>0{i + 1}</small>
              <a href={'#' + title.toLowerCase()}>{title}</a>
              <div>
                {i === 0 ? (
                  projects.map((p, n) => (
                    <a key={p.title} href={'#work-' + (n + 1)}>
                      {p.title.split(' - ')[0]}
                    </a>
                  ))
                ) : i === 1 ? (
                  <a href={resume} {...external}>
                    View résumé ↗
                  </a>
                ) : (
                  sub
                )}
              </div>
            </div>
          ))}
        </nav>
        <div className="menu-bottom">
          <a href="#home">Top</a>
          <a href="#letter">Write</a>
          <a href="#contact">Contact</a>
          <button
            onClick={() => {
              close();
              replay();
            }}
          >
            Replay intro
          </button>
        </div>
      </dialog>
    </header>
  );
}
function Contact({ paused, progress, active }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      window.location.href = 'mailto:' + email;
    }
  }
  return (
    <section className="chapter contact" inert={!active} aria-label="Contact">
      <Earth progress={progress} paused={paused || !active} />
      <div className="contact-content">
        <span className="status">AI solutions & automation · Mumbai</span>
        <h2>
          Let's talk<span>.</span>
        </h2>
        <div className="email">
          <a href={'mailto:' + email}>{email}</a>
          <button aria-label="Copy email" onClick={copy}>
            {copied ? <Check /> : <Copy />}
          </button>
        </div>
        <div className="links">
          {profiles.map((p) => (
            <a key={p.label} {...external} href={p.url}>
              {p.label}
              <ArrowUpRight />
            </a>
          ))}
        </div>
        <a className="write-link" href="#letter">
          Write a message <ArrowUpRight size={16} />
        </a>
      </div>
      <footer>
        © {new Date().getFullYear()} Sandesh Yesane{' '}
        <a href="#home">
          Back to top <ArrowUp size={16} />
        </a>
      </footer>
    </section>
  );
}

function skipEntry() {
  try {
    return (
      (location.hash && location.hash !== '#home') ||
      sessionStorage.getItem('entered') === 'yes'
    );
  } catch {
    return false;
  }
}

export default function App() {
  const [paused, setPaused] = useState(
    () => matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const [entered, setEntered] = useState(skipEntry);
  const audio = useAtmosphere();
  function enter(withSound) {
    if (withSound) {
      audio.play();
      audio.cue('enter');
    }
  }
  function finishEntry() {
    setEntered(true);
    try {
      sessionStorage.setItem('entered', 'yes');
    } catch {}
  }
  function replay() {
    if (audio.enabled) audio.toggle();
    history.replaceState(null, '', '#home');
    window.scrollTo({ top: 0, behavior: 'instant' });
    setEntered(false);
  }
  useEffect(() => {
    // Fragment navigation may run before React has mounted the scene anchors.
    const initial = document.getElementById(location.hash.slice(1));
    if (initial && window.scrollY === 0) {
      initial.scrollIntoView({ behavior: 'instant' });
    }
  }, []);
  return (
    <div className={paused ? 'paused' : ''}>
      {!entered && (
        <Entry onSelect={enter} onFinish={finishEntry} paused={paused} />
      )}
      <div className={entered ? 'started' : 'waiting'} inert={!entered}>
        <Header
          paused={paused}
          toggle={() => setPaused(!paused)}
          audio={audio}
          replay={replay}
        />
        <main>
          <Journey paused={paused} cue={audio.cue} entered={entered}>
            {({ scene, rings, earth }) => (
              <>
                <section
                  className="chapter about"
                  inert={scene !== 'about'}
                  aria-label="About me"
                >
                  <div className="bio">
                    <span className="section-kicker">Mumbai, India · AI engineer</span>
                    <h2>Behind the work.</h2>
                    <p>
                      I’m an AI Solutions & Automation Engineer at Singhania
                      Enterprises. I turn repetitive processes into agent
                      workflows connected to internal tools, APIs, and data.
                    </p>
                    <p>
                      My work brings language models, machine learning, and
                      computer vision into practical applications — from
                      research reports to analytics and aquaculture monitoring.
                    </p>
                    <dl className="impact-stats">
                      <div><dt>4</dt><dd>Coordinated research agents</dd></div>
                      <div><dt>70%</dt><dd>Less calibration time with AprilTag</dd></div>
                      <div><dt>5+</dt><dd>Aquaculture parameters monitored</dd></div>
                    </dl>
                    <div className="education-note">
                      <h3>B.E. Computer Engineering</h3>
                      <p>Vidyavardhini’s College of Engineering and Technology</p>
                      <span>May 2026 · CGPA 7.47/10</span>
                    </div>
                    <div className="links">
                      <a href={resume} {...external}>
                        <FileText size={18} /> View résumé
                      </a>
                      <a href="#contact">
                        Contact me <ArrowUpRight />
                      </a>
                    </div>
                  </div>
                </section>
                <section
                  className="chapter skills"
                  inert={scene !== 'skills'}
                  aria-label="Skills"
                >
                  <Gyroscope
                    progress={rings}
                    paused={paused || !entered || scene !== 'skills'}
                  />
                  <div className="skill-list">
                    <span className="section-kicker">What I bring to a project</span>
                    <h2>Models to systems.</h2>
                    <div className="capability-list">
                      <article>
                        <h3>AI agents & retrieval</h3>
                        <p>Multi-agent workflows, RAG, and tools that connect models to data.</p>
                        <span>LangChain · LlamaIndex · ChromaDB</span>
                      </article>
                      <article>
                        <h3>Machine learning & vision</h3>
                        <p>Feature engineering, model evaluation, and inference at the edge.</p>
                        <span>PyTorch · TensorFlow · scikit-learn · AprilTag</span>
                      </article>
                      <article>
                        <h3>Full-stack applications</h3>
                        <p>APIs, interactive dashboards, and the infrastructure around them.</p>
                        <span>Python · FastAPI · Next.js · SQL · Docker · AWS</span>
                      </article>
                    </div>
                    <details className="complete-toolkit">
                      <summary>Explore the full toolkit</summary>
                      {Object.entries(skills).map(([name, items]) => (
                        <div className="toolkit-group" key={name}>
                          <h3>{name}</h3>
                          <Tags items={items} />
                        </div>
                      ))}
                    </details>
                    <div className="links">
                      {githubRepos.map((r) => (
                        <a key={r.name} {...external} href={r.url}>
                          {r.name}
                          <ArrowUpRight />
                        </a>
                      ))}
                    </div>
                  </div>
                </section>
                <section
                  className="chapter experience"
                  inert={scene !== 'experience'}
                  aria-label="Experience"
                >
                  <div className="history">
                    <h2>
                      Experience<span>.</span>
                    </h2>
                    <div className="career-list">
                      {experienceHistory.map((job) => (
                        <article key={job.org}>
                          <div className="career-meta">
                            <span>{job.org}</span>
                            <small>{job.period}</small>
                          </div>
                          <h3>{job.role}</h3>
                          <p>{job.summary}</p>
                        </article>
                      ))}
                    </div>
                    <details className="credentials">
                      <summary>Certifications <span>AWS · IBM · Udemy</span></summary>
                      <div className="links">
                        {certifications.map((c) => (
                          <a key={c.title} {...external} href={c.url}>
                            {c.title}
                            <ArrowUpRight />
                          </a>
                        ))}
                      </div>
                    </details>
                  </div>
                </section>
                <section
                  className="chapter tuner"
                  inert={scene !== 'letter'}
                  aria-label="Write a message"
                >
                  <div className="tuner-face" aria-hidden="true">
                    <div className="frequencies">
                      <span>Agents</span>
                      <span>Vision</span>
                      <span>Data</span>
                      <span>Web</span>
                    </div>
                    <div className="tuner-needle" />
                  </div>
                  <Letter email={email} cue={audio.cue} />
                  <a className="contact-link" href="#contact">
                    Contact details <ArrowUpRight size={16} />
                  </a>
                </section>
                <Contact
                  paused={paused || !entered}
                  progress={earth}
                  active={scene === 'contact'}
                />
              </>
            )}
          </Journey>
        </main>
      </div>
    </div>
  );
}
function Tags({ items }) {
  return (
    <div className="tags">
      {items.map((item) => (
        <span key={item}>{item}</span>
      ))}
    </div>
  );
}
