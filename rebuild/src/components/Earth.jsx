import { useEffect, useRef } from 'react';
import './earth.css';

function ease(a, b, value) {
  const t = Math.min(1, Math.max(0, (value - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

// The dial needle becomes the highlight on this cubic as the camera pulls back.
const route = 'M212 617 C430 331 1020 331 1245 610';

export default function Earth({ paused, progress }) {
  const field = useRef(null);
  const globe = useRef(null);
  const line = useRef(null);
  const pulse = useRef(null);
  const elapsed = useRef(0);

  useEffect(() => {
    const layer = field.current;
    let visible = false,
      frame,
      last,
      previous;
    function draw(now) {
      const p = paused ? 1 : progress.current;
      // Timing from 43.5s to 46s. The horizon comes into view before the
      // camera settles and the light reaches the second city.
      const settled = p >= 0.15;
      const position = Math.min(p, 0.21);
      if (previous !== position) {
        previous = position;
        const zoom = 1 - ease(0.043, 0.14, p);
        const shift = 1 - ease(0.022, 0.08, p);
        const scale = `scale(${1 + 1.24 * zoom}, ${1 + 1.14 * zoom})`;
        globe.current.style.transform = `translateY(${5.5 * zoom}%) ${scale}`;
        globe.current.style.opacity = ease(0.045, 0.1, p);
        globe.current.style.setProperty('--labels', ease(0.134, 0.21, p));
        line.current.style.transform = `translate(${shift * 28}%, ${zoom * 3.5}%) ${scale} scaleX(${1 + shift * 0.6})`;
      }
      if (!settled) elapsed.current = 0;
      else if (!paused) {
        elapsed.current += Math.min(50, now - (last ?? now)) / 1000;
      }
      last = now;
      const t = settled
        ? 0.5 + 0.5 * Math.cos((elapsed.current * Math.PI) / 5.4)
        : 0.31 + 0.69 * ease(0, 0.15, p);
      const u = 1 - t;
      const x =
        212 * u ** 3 + 1290 * u * u * t + 3060 * u * t * t + 1245 * t ** 3;
      const y = 617 * u ** 3 + 993 * u * t + 610 * t ** 3;
      pulse.current.setAttribute('transform', `translate(${x} ${y})`);
      pulse.current.style.opacity = settled
        ? 0.35 + 0.65 * (2 * t - 1) ** 2
        : 1;
      if (!paused) frame = requestAnimationFrame(draw);
    }
    function update() {
      cancelAnimationFrame(frame);
      last = undefined;
      const active = visible && !document.hidden;
      layer.dataset.moving = active && !paused;
      if (active) frame = requestAnimationFrame(draw);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    observer.observe(layer);
    document.addEventListener('visibilitychange', update);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', update);
      cancelAnimationFrame(frame);
    };
  }, [paused, progress]);

  return (
    <div className="earth" ref={field} aria-hidden="true">
      <div className="earth-frame">
        <div className="earth-globe" ref={globe}>
          <div className="earth-lights" />
          <div className="earth-ground" />
          <span>Worldwide</span>
          <span>Mumbai</span>
        </div>
        <svg
          ref={line}
          viewBox="0 0 1500 854"
          preserveAspectRatio="none"
          fill="none"
        >
          <defs>
            <radialGradient id="earth-flare">
              <stop stopColor="#fff" />
              <stop offset=".09" stopColor="#fff7cd" />
              <stop offset=".22" stopColor="#ffca72" stopOpacity=".55" />
              <stop offset="1" stopColor="#ffa54d" stopOpacity="0" />
            </radialGradient>
          </defs>
          <path d={route} strokeWidth="13" stroke="#ffb857" opacity=".06" />
          <path d={route} strokeWidth="7" stroke="#ffca81" opacity=".22" />
          <path d={route} strokeWidth="2.2" stroke="#fff4db" />
          <g ref={pulse}>
            <circle r="19" fill="url(#earth-flare)" />
            <circle r="2.6" fill="#fff" />
          </g>
        </svg>
      </div>
    </div>
  );
}
