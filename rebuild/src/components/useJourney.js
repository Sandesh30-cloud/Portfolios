import { useLayoutEffect, useRef, useState } from 'react';
import { createMotion } from './motion';

// A single camera track in viewport heights. Every named point is also a
// native anchor, so direct links, the browser history and touch use one scale.
export const anchors = {
  home: 0,
  projects: 3.17,
  'work-1': 4.8,
  'work-2': 5.72,
  'work-3': 6.64,
  about: 9.34,
  skills: 13.55,
  experience: 17.48,
  letter: 19.68,
  contact: 21.4,
};
const clamp = (x) => Math.max(0, Math.min(1, x));
const stops = Object.values(anchors);
// Seconds in the supplied recording, then the corresponding camera position.
// A tour follows the same track as hand scrolling. The holds leave the live
// crystal, project models and gyroscope moving while the camera is stationary.
const timing = [
  [0, 0],
  [1.6, 0],
  [2.4, 0.18],
  [7.54, 2.74],
  [7.96, anchors.projects],
  [8.42, 3.42],
  [10.48, anchors['work-1']],
  [11.95, anchors['work-2']],
  [13.4, anchors['work-3']],
  [14.58, 6.93],
  [15.16, 7.17],
  [18.46, 8.66],
  [19.1, anchors.about],
  [20.46, 9.66],
  [20.78, 9.91],
  [28.39, 12.98],
  [29.4, anchors.skills],
  [30.4, 13.87],
  [31.48, 14.26],
  [35.66, 15.56],
  [39.23, 16.94],
  [39.51, anchors.experience],
  [39.8, 17.99],
  [41.43, 19.15],
  [42.24, anchors.letter],
  [43.18, 20],
  [43.5, 20.32],
  [46, anchors.contact],
];
// Ease only the changes in camera speed. Long shots run at a steady pace
// and each shared knot has the same velocity on both sides.
const speeds = timing.slice(1).map(([end, to], i) => {
  const [start, from] = timing[i];
  return (to - from) / (end - start);
});
function knotSpeed(i) {
  const a = speeds[i - 1];
  const b = speeds[i];
  return a && b ? (2 * a * b) / (a + b) : 0;
}
const tourSegments = timing.slice(1).map(([end, to], i) => {
  const [start, from] = timing[i];
  const duration = end - start;
  const ramp = Math.min(0.18, duration / 3);
  const enter = knotSpeed(i);
  const exit = knotSpeed(i + 1);
  // The two ramps cover half their distance at each bordering speed.
  const speed = (to - from - ((enter + exit) * ramp) / 2) / (duration - ramp);
  return { start, end, from, to, enter, exit, speed, ramp };
});
function tourPosition(seconds) {
  const segment = tourSegments.find(({ end }) => seconds <= end);
  if (!segment) return anchors.contact;
  const { start, end, from, to, enter, exit, speed, ramp } = segment;
  // Integral of smoothstep velocity over the first or last part of a shot.
  function advance(time, initial) {
    const t = time / ramp;
    return time * (initial + (speed - initial) * t * t * (1 - t / 2));
  }
  if (seconds - start < ramp) return from + advance(seconds - start, enter);
  if (end - seconds < ramp) return to - advance(end - seconds, exit);
  return from + speed * (seconds - start) + ((enter - speed) * ramp) / 2;
}
function phase(p) {
  if (p < 0.21) return 'home';
  if (p < 2.66) return 'film';
  if (p < 3.87) return 'gate';
  if (p < 7.22) return 'show';
  if (p < 8.62) return 'clouds';
  if (p < 10.04) return 'about';
  if (p < 12.7) return 'crossing';
  if (p < 14.48) return 'skills';
  if (p < 16.79) return 'steps';
  if (p < 18.13) return 'experience';
  if (p < 19.04) return 'tuner';
  if (p < 20.28) return 'letter';
  return 'contact';
}
export default function useJourney(stage, screen, paused, cue) {
  const [scene, setScene] = useState('home');
  const [index, setIndex] = useState(0);
  const [touring, setTouring] = useState(false);
  const toggleTour = useRef(null);
  const project = useRef(0),
    rings = useRef(0),
    earth = useRef(0);
  useLayoutEffect(() => {
    const node = stage.current;
    const canvas = screen.current;
    const motion =
      !paused && window.createImageBitmap && !navigator.connection?.saveData
        ? createMotion(canvas)
        : null;
    const values = {};
    let frame = 0,
      last = 0,
      height = 1,
      origin = 0,
      y,
      velocity = 0,
      fragment = anchors[location.hash.slice(1)],
      target,
      previous,
      activeIndex,
      travel;
    function put(name, value) {
      const next = value.toFixed(4);
      if (next === values[name]) return;
      node.style.setProperty('--' + name, next);
      values[name] = next;
    }
    function draw() {
      const p = !motion
        ? stops.reduce((a, b) => (Math.abs(a - y) <= Math.abs(b - y) ? a : b))
        : y;
      const ease = (a, b) => {
        const t = clamp((p - a) / (b - a));
        return t * t * (3 - 2 * t);
      };
      const span = (a, b, c, d) => ease(a, b) * (1 - ease(c, d));
      const current = phase(p);
      if (previous !== current) {
        if (
          previous &&
          [
            'gate',
            'show',
            'about',
            'skills',
            'experience',
            'letter',
            'contact',
          ].includes(current)
        )
          cue('scene');
        node.dataset.phase = current;
        previous = current;
        setScene(current);
      }
      project.current = ease(5.02, 5.5) + ease(5.94, 6.42);
      const nextIndex = Math.round(project.current);
      if (activeIndex !== nextIndex) {
        activeIndex = nextIndex;
        setIndex(activeIndex);
      }
      // Lift the crystal, then push in toward the explorer.
      put('words', ease(0.035, 0.215));
      put('fly', ease(0.01, 0.16) - 0.72 * ease(0.16, 0.26));
      put('push', ease(0.02, 0.25));
      put('night', 1 - ease(1.84, 2.42));
      put('sun', span(0.52, 0.95, 1.65, 2.4));
      put('hall', ease(1.97, 2.36));
      put('approach', ease(2.49, 2.93));
      put('unlock', ease(3.42, 4.69));
      put('cracks', span(2.26, 2.68, 3.44, 3.86));
      put('caption', span(2.61, 2.99, 3.42, 3.8));
      put('reveal', span(3.59, 4.12, 6.84, 7.06));
      put('inside', span(4.15, 4.63, 6.84, 7.06));
      put('cursor', clamp((p - 4.8) / 1.84));
      put('switch', Math.sin(project.current * Math.PI) ** 2);
      put('depart', ease(6.93, 7.55));
      put('summit', span(7.28, 7.6, 11.18, 12.5));
      put('bio', span(8.62, 9.09, 9.66, 10.02));
      put('orbit', span(11.18, 12.46, 15.13, 15.7));
      put('skills', span(12.85, 13.27, 13.87, 14.12));
      rings.current = clamp((p - 12.84) / 1.59);
      put('threshold', span(15.13, 15.68, 18.45, 18.85));
      put('experience', span(16.81, 17.2, 17.76, 18.04));
      put('tuner', span(18.45, 18.85, 20.18, 20.49));
      put('letter', span(19.08, 19.44, 19.93, 20.14));
      put('zoom', ease(20, 20.45));
      earth.current = clamp((p - 20.32) / 1.08);
      put('earth', ease(20.24, 20.48));
      put('contact', ease(20.48, 20.79));
      motion?.update(p);
    }

    function tick(now) {
      frame = 0;
      if (document.hidden) {
        last = 0;
        return;
      }
      // Use a short first step when waking from idle, including on 120 Hz screens.
      const dt = last ? Math.min(40, Math.max(0, now - last)) : 1000 / 120;
      last = now;
      if (travel) {
        travel.elapsed += dt;
        const t = clamp(travel.elapsed / travel.duration);
        // These paths are already eased. Use their subpixel positions directly
        // so native scroll rounding and the hand-scroll spring can't add lag.
        target = travel.tour
          ? tourPosition(travel.elapsed / 1000)
          : travel.from + (travel.to - travel.from) * t * t * (3 - 2 * t);
        y = target;
        velocity = 0;
        window.scrollTo({ top: origin + target * height, behavior: 'instant' });
        if (t === 1) {
          if (travel.tour) setTouring(false);
          travel = null;
        }
      } else {
        // A critically damped spring follows small trackpad deltas closely.
        // Increase its time constant for coarse wheel ticks and rapid flings.
        const distance = y - target;
        const tau = Math.min(95, 18 + 65 * Math.abs(distance) ** (2 / 3));
        const decay = Math.exp(-dt / tau);
        const slope = velocity + distance / tau;
        y = target + (distance + slope * dt) * decay;
        velocity = (velocity - (slope * dt) / tau) * decay;
        if (distance * (y - target) <= 0 || Math.abs(y - target) < 0.0001) {
          y = target;
          velocity = 0;
        }
      }
      draw();
      if (travel || y !== target) frame = requestAnimationFrame(tick);
      else last = 0;
    }
    function update() {
      if (travel) return;
      const next = Math.max(
        0,
        Math.min(anchors.contact, (window.scrollY - origin) / height),
      );
      // Follow direct fragment navigation immediately, including the initial
      // scrollIntoView after mount. Continuous gestures can cross many scenes.
      const jumped =
        Math.abs(next - target) > 4.4 || Math.abs(next - fragment) * height < 1;
      if (target !== undefined && target !== next) fragment = undefined;
      target = next;
      if (y === undefined || !motion || jumped) {
        y = target;
        velocity = 0;
        draw();
      } else if (!frame && target !== y) frame = requestAnimationFrame(tick);
    }
    function measure() {
      const nextHeight = node.offsetHeight;
      const resized = height !== nextHeight && target !== undefined;
      height = nextHeight;
      origin = node.parentElement.getBoundingClientRect().top + window.scrollY;
      // Keep the same camera position when rotating a phone or resizing a
      // window. Reusing the old pixel offset sends the visitor into another shot.
      if (resized) {
        window.scrollTo({ top: origin + target * height, behavior: 'instant' });
      }
      update();
    }
    function visibility() {
      // Pause the animation clock while the tab is hidden. Resuming should
      // continue the same pose, without a delayed 40 ms camera step.
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
      if (!document.hidden) {
        update();
        if (!frame && (travel || y !== target))
          frame = requestAnimationFrame(tick);
      }
    }
    function stop(event) {
      if (!travel) return;
      if (
        event?.target?.closest?.('.tour') &&
        (event.type === 'pointerdown' ||
          event.type === 'touchstart' ||
          event.key === ' ' ||
          event.key === 'Enter')
      )
        return;
      if (travel.tour) setTouring(false);
      travel = null;
      update();
    }
    toggleTour.current = () => {
      if (travel?.tour) {
        stop();
        return;
      }
      if (!motion) return;
      setTouring(true);
      travel = { tour: true, elapsed: 0, duration: timing.at(-1)[0] * 1000 };
      if (!frame) frame = requestAnimationFrame(tick);
    };
    function follow(event) {
      if (
        event.defaultPrevented ||
        event.button ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const link = event.target.closest('a[href^="#"]');
      if (!link) return;
      stop();
      const hash = link.getAttribute('href');
      const to = anchors[hash.slice(1)];
      if (to === undefined) return;
      event.preventDefault();
      if (location.hash !== hash) history.pushState(null, '', hash);
      const distance = Math.abs(to - y);
      if (!motion || distance > 4.4 || link.closest('header')) {
        window.scrollTo({ top: origin + height * to, behavior: 'instant' });
        y = target = to;
        velocity = 0;
        draw();
        return;
      }
      travel = {
        elapsed: 0,
        from: y,
        to,
        duration: Math.max(500, distance * 1130),
      };
      if (!frame) frame = requestAnimationFrame(tick);
    }
    const events = new AbortController();
    const options = { signal: events.signal, passive: true };
    const resize = new ResizeObserver(measure);
    resize.observe(node);
    measure();
    window.addEventListener('scroll', update, options);
    window.addEventListener(
      'hashchange',
      () => {
        fragment = anchors[location.hash.slice(1)];
        update();
      },
      options,
    );
    for (const name of [
      'wheel',
      'touchstart',
      'touchmove',
      'keydown',
      'pointerdown',
      'popstate',
    ])
      window.addEventListener(name, stop, options);
    document.addEventListener('click', follow, { signal: events.signal });
    document.addEventListener('visibilitychange', visibility, options);
    return () => {
      events.abort();
      resize.disconnect();
      cancelAnimationFrame(frame);
      motion?.destroy();
      canvas.style.removeProperty('opacity');
      toggleTour.current = null;
      if (travel?.tour) setTouring(false);
    };
  }, [stage, screen, paused, cue]);
  return { scene, index, project, rings, earth, touring, toggleTour };
}
