import { useEffect, useRef, useState } from 'react';
import './sky.css';

// A stable surface lets the eclipse reverse without changing the craters.
function rng(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function paintMoon(surface, clouds) {
  const random = rng(3281);
  const tiles = Float32Array.from({ length: 256 * 256 }, random);
  const sample = (x, y) => tiles[(x & 255) + ((y & 255) << 8)];
  function noise(x, y) {
    const i = Math.floor(x),
      j = Math.floor(y);
    const u = x - i,
      v = y - j;
    const a = u * u * (3 - 2 * u),
      b = v * v * (3 - 2 * v);
    return (
      (1 - b) * ((1 - a) * sample(i, j) + a * sample(i + 1, j)) +
      b * ((1 - a) * sample(i, j + 1) + a * sample(i + 1, j + 1))
    );
  }
  const n = 480;
  const ctx = surface.getContext('2d');
  const terrain = ctx.createImageData(n, n);
  const air = clouds.getContext('2d');
  const veil = air.createImageData(n, n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const k = 4 * (x + n * y);
      const u = (2 * x) / n - 1,
        v = (2 * y) / n - 1;
      const warp = noise(6 * u, 6 * v) * 0.9;
      const mist =
        noise(4 * u, 10 * v + warp) * 0.55 +
        noise(9 * u, 22 * v + warp) * 0.3 +
        noise(33 * u, 65 * v) * 0.15;
      veil.data[k] = 129;
      veil.data[k + 1] = 151;
      veil.data[k + 2] = 205;
      veil.data[k + 3] = (mist - 0.34) * 235;

      const depth = 1 - u * u - v * v;
      if (depth < 0) continue;
      const z = Math.sqrt(depth);
      const a = u * (2 - z) + warp * 0.16,
        b = v * (2 - z);
      const tone =
        noise(3 * a, 3 * b) * 0.49 +
        noise(8 * a, 8 * b) * 0.22 +
        noise(22 * a, 22 * b) * 0.15 +
        noise(52 * a, 52 * b) * 0.09 +
        random() * 0.05;
      const shade = (78 + tone * 158) * (0.57 + 0.5 * z + u * 0.13 - v * 0.08);
      terrain.data[k] = shade * 0.83;
      terrain.data[k + 1] = shade * 0.93;
      terrain.data[k + 2] = shade * 1.15;
      terrain.data[k + 3] = 255;
    }
  }
  ctx.putImageData(terrain, 0, 0);
  air.putImageData(veil, 0, 0);
  // Foreshorten craters near the limb of the sphere.
  for (let i = 0; i < 1400; i++) {
    const angle = random() * Math.PI * 2;
    const r = Math.sqrt(random());
    const size = 0.45 + 12 * random() ** 9;
    ctx.save();
    ctx.translate(n / 2, n / 2);
    ctx.rotate(angle);
    ctx.translate((r * n) / 2, 0);
    ctx.scale(Math.sqrt(1 - r * r), 1);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, size);
    g.addColorStop(0, '#31354424');
    g.addColorStop(0.63, '#2e355326');
    g.addColorStop(0.8, '#f2f6ff28');
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.fillRect(-size, -size, size * 2, size * 2);
    ctx.restore();
  }
}

const random = rng(2026);
const points = Array.from({ length: 62 }, () => ({
  left: 29 + random() * 70 + '%',
  top: random() * 46 + '%',
  animationDelay: random() * -9 + 's',
  animationDuration: 3 + random() * 5 + 's',
  width: 0.6 + random() ** 4 * 1.4 + 'px',
}));

export default function Sky({ paused, cue }) {
  const [lit, setLit] = useState(false);
  const [meteor, setMeteor] = useState(0);
  const moon = useRef(null),
    clouds = useRef(null),
    painted = useRef(false);
  const sky = useRef(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const watcher = new IntersectionObserver(([entry]) =>
      setVisible(entry.isIntersecting),
    );
    watcher.observe(sky.current);
    return () => watcher.disconnect();
  }, []);
  useEffect(() => {
    if (lit && !painted.current) {
      paintMoon(moon.current, clouds.current);
      painted.current = true;
    }
  }, [lit]);

  function shoot() {
    setMeteor((n) => n + 1);
    cue('comet');
  }
  useEffect(() => {
    if (paused || !visible) return;
    const timer = setTimeout(
      () => {
        const el = sky.current;
        if (
          el &&
          !el.closest('[inert]') &&
          !document.hidden &&
          !document.querySelector('dialog[open]')
        ) {
          cue('comet');
        }
        setMeteor((n) => n + 1);
      },
      meteor ? 16500 + Math.random() * 8500 : 1100,
    );
    return () => clearTimeout(timer);
  }, [paused, visible, meteor, cue]);

  return (
    <div
      ref={sky}
      className="sky-effects"
      data-lit={lit}
      data-still={paused || !visible}
    >
      <div className="sky-stars" aria-hidden="true">
        {points.map((style, i) => (
          <i key={i} style={style} />
        ))}
      </div>
      <div className="sky-moonlight" aria-hidden="true" />
      <button
        type="button"
        className="sky-moon"
        aria-label={lit ? 'Call the eclipse' : 'Touch the moon'}
        aria-pressed={lit}
        onClick={() => {
          setLit(!lit);
          cue('moon');
        }}
      >
        <canvas ref={moon} width="480" height="480" />
        <canvas ref={clouds} width="480" height="480" />
        <span>{lit ? 'Call the eclipse' : 'Touch the moon'}</span>
      </button>
      <button
        type="button"
        className="sky-beacon"
        aria-label="Call a comet"
        onClick={shoot}
      >
        <i />
        <span>Call a comet</span>
      </button>
      {meteor > 0 && (
        <div className="sky-flight" key={meteor} aria-hidden="true">
          <div className="sky-fireball">
            {Array.from({ length: 14 }, (_, i) => (
              <i key={i} style={{ '--ray': i - 6.5 }} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
