import { useEffect, useRef } from 'react';

const { sin, cos, PI, abs, exp, pow } = Math;
const tau = PI * 2;
const palette = [
  ['#ffc068', '#fff3c6', '#e77826'],
  ['#69ffd7', '#c0fff0', '#13bfbb'],
  ['#57ceff', '#e0ffff', '#246ffe'],
];

// Each surface retains its edges but shares a common particle order for morphing.
function model(index) {
  let seed = 3457;
  const rand = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const dots = [],
    edges = [],
    nodes = [];
  function dot(x, y, z, light = 1) {
    const seed = rand();
    const p = {
      x,
      y,
      z,
      light,
      seed,
      scatter: sin(70 * seed) * 73,
      flickerX: cos(seed * 53),
      flickerY: sin(seed * 53),
    };
    dots.push(p);
    return p;
  }
  function link(a, b, weight = 0) {
    edges.push({ a, b, weight });
  }
  function surface(rows, cols, sample, closed = false, weight = 0) {
    let prev;
    for (let i = 0; i <= rows; i++) {
      const row = [];
      for (let j = 0; j < (closed ? cols : cols + 1); j++)
        row.push(dot(...sample(i / rows, j / cols, i, j)));
      row.forEach((p, j) => {
        const k = (j + 1) % row.length;
        if (k || closed) link(p, row[k], weight);
        if (prev) {
          link(p, prev[j], weight);
          if ((k || closed) && rand() > 0.32) link(p, prev[k], weight);
        }
      });
      prev = row;
    }
  }
  if (index === 0) {
    // Paired cerebral hemispheres, grooves, cerebellum and tapering brainstem.
    for (const side of [-1, 1]) {
      surface(
        25,
        76,
        (u, v) => {
          const a = tau * v + 0.03 * rand(),
            b = u * 1.52 + 0.025 * rand();
          const x = cos(a) * cos(b),
            y = sin(a) * cos(b),
            z = sin(b);
          const fold =
            sin(x * 14 + 2 * sin(8 * y + z * 4)) +
            cos(z * 13 + 1.5 * sin(7 * x - y * 6)) +
            sin(y * 16 - z * 5);
          const valley = exp(-5 * fold * fold);
          const groove =
            exp(-85 * (y - 0.19 + 0.35 * x + 0.09 * sin(x * 4)) ** 2) *
            exp(-2 * (x + 0.28) ** 2);
          const r = 1 - 0.15 * valley - 0.18 * groove + 0.015 * sin(16 * a);
          return [
            1.01 * x * r,
            -0.14 + 0.684 * y * r + 0.09 * x + Math.max(0, -x - 0.4) * 0.15,
            side * (0.025 + 0.68 * z * r),
            Math.max(0.12, 1.22 - 1.48 * valley - 0.97 * groove),
          ];
        },
        true,
      );
    }
    surface(
      14,
      32,
      (u, v) => {
        const r = sin(PI * u) * (0.97 + 0.04 * cos(v * 37));
        return [
          0.36 + 0.396 * r * cos(tau * v),
          0.36 + 0.28 * cos(u * PI),
          0.45 * r * sin(tau * v),
          0.85,
        ];
      },
      true,
    );
    surface(
      10,
      13,
      (u, v) => [
        0.115 + 0.12 * u + (0.16 - 0.09 * u) * cos(v * tau),
        0.35 + 0.5 * u,
        (0.13 - 0.05 * u) * sin(v * tau),
        0.72,
      ],
      true,
    );
    for (let i = 0; i < 18; i++) {
      const a = i * 2.4,
        r = 0.21 + 0.66 * rand();
      const p = dot(
        r * cos(a),
        -0.13 + 0.6 * r * sin(a),
        0.25 + 0.18 * rand(),
        2,
      );
      nodes.push(p);
      for (const q of nodes)
        if (q !== p && Math.hypot(p.x - q.x, p.y - q.y) < 0.48) link(p, q, 2);
    }
  }
  if (index === 1) {
    // Holographic floor and individual solid candles including high/low wicks.
    surface(14, 32, (u, v) => [(v - 0.5) * 2, 0.54, (u - 0.5) * 1.05, 0.4]);
    const values = [
      0.36, 0.16, 0.24, 0.09, -0.15, -0.04, 0.07, -0.14, -0.36, -0.29, -0.12,
      -0.34, -0.48, -0.63,
    ];
    const corners = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ];
    values.slice(1).forEach((close, i) => {
      const x = (i - 6) * 0.145,
        open = values[i],
        low = Math.max(open, close) + 0.07 + rand() * 0.05,
        high = Math.min(open, close) - 0.07 - rand() * 0.05;
      const light = open > close ? 1.08 : 0.54;
      surface(
        10,
        16,
        (u, v) => {
          const k = Math.floor(4 * v),
            f = 4 * v - k;
          const d = (axis) =>
            (1 - f) * corners[k][axis] + f * corners[(k + 1) % 4][axis];
          return [
            x + 0.042 * d(0),
            open * (1 - u) + close * u,
            0.058 * d(1),
            light,
          ];
        },
        true,
      );
      link(dot(x, low, 0), dot(x, high, 0), 2);
      for (let j = 0; j < 4; j++) {
        const a = corners[j],
          b = corners[(j + 1) % 4];
        const corner = (p, y) => dot(x + p[0] * 0.042, y, p[1] * 0.058, 1.3);
        link(corner(a, open), corner(a, close), 1);
        for (const y of [open, close]) link(corner(a, y), corner(b, y), 1);
      }
      const point = dot(x, close, 0.113, 1.6);
      if (i) link(nodes.at(-1), point, 2);
      nodes.push(point);
    });
  }
  if (index === 2) {
    // Spindle-shaped trunk, forked caudal fin, dorsal, pelvic and pectoral fins.
    const radius = (u) =>
      0.055 * u ** 6 +
      0.42 * pow(Math.max(0, sin(PI * u)), 0.74) * (1.17 - 0.89 * u);
    surface(
      65,
      40,
      (u, v, i) => {
        const angle = tau * v + (i % 2) * 0.07,
          r = radius(u);
        return [
          -1 + 1.53 * u,
          0.055 * u + r * cos(angle),
          r * 0.62 * sin(angle),
          0.73 + 0.45 * rand(),
        ];
      },
      true,
    );
    surface(24, 27, (u, v) => {
      const h = 2 * v - 1;
      return [
        0.525 + u * (0.25 + 0.24 * abs(h) ** 1.7),
        0.055 + h * (0.05 + 0.304 * u),
        0.05 * u * sin(9 * h),
        0.95,
      ];
    });
    for (const side of [-1, 1]) {
      surface(13, 18, (u, v) => {
        const x = 0.275 + 0.366 * v;
        return [
          -1 + 1.53 * x + 0.26 * u,
          side * (radius(x) * 0.93 + 0.245 * u * (1 - v) ** 1.3),
          0.02 * sin(v * 9) * u,
          0.83,
        ];
      });
      surface(8, 15, (u, v) => [
        -0.53 + 0.38 * u,
        0.04 + (0.075 + 0.27 * v) * u,
        0.21 * side * (1 + 0.55 * u),
        1,
      ]);
      if (side < 0) continue;
      const eye = dot(-0.762, -0.04, 0.155, 2);
      nodes.push(eye);
      surface(
        1,
        30,
        (u, v) => [
          eye.x + (0.042 + 0.014 * u) * cos(tau * v),
          eye.y + (0.042 + 0.014 * u) * sin(tau * v),
          eye.z,
          1.65,
        ],
        true,
        1,
      );
      let last;
      for (let j = 0; j <= 22; j++) {
        const a = (PI * j) / 22,
          p = dot(
            -0.56 + 0.12 * sin(a),
            0.31 * cos(a),
            side * 0.219 * sin(a),
            1.1,
          );
        if (last) link(last, p, 1);
        last = p;
      }
    }
  }
  dots.sort((a, b) => a.x - b.x);
  return { index, dots, edges, nodes };
}

function project(shape, t) {
  const { index, dots } = shape;
  const yaw = [
    0.4 + 0.27 * sin(0.48 * t),
    -0.31 + 0.14 * sin(0.57 * t),
    0.11 + 0.15 * sin(0.83 * t),
  ][index];
  const pitch = [0.37 + 0.1 * cos(0.4 * t), 0.32, 0.09 * sin(0.68 * t)][index];
  const cy = cos(yaw),
    sy = sin(yaw),
    cp = cos(pitch),
    sp = sin(pitch);
  const drift = sin(t * 1.16) * 0.031;
  for (const p of dots) {
    let { x, y, z } = p;
    if (index === 2) {
      const u = (x + 1) / 2;
      const wave = sin(4.6 * t - 7 * u);
      z += 0.35 * u * u * wave;
      x -= 0.06 * u * u * wave * wave;
      y += 0.043 * sin(t * 1.45 - 3 * u);
    }
    if (index === 1) y += 0.029 * sin(2.6 * t - 8 * x) * (0.54 - y);
    const dx = x * cy + z * sy,
      dz = z * cy - x * sy;
    p.depth = dz * cp + y * sp;
    const scale = 243 / (1 - 0.16 * p.depth);
    p.px = 300 + dx * scale;
    p.py = 300 + (y * cp - dz * sp + drift) * scale;
  }
}

function glow(ctx, x, y, r, color, alpha) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
  gradient.addColorStop(0, color);
  gradient.addColorStop(0.25, color + '71');
  gradient.addColorStop(1, color + '00');
  ctx.fillStyle = gradient;
  ctx.globalAlpha = alpha;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

const mix = (a, b, t) => a + (b - a) * t;
function blendColor(a, b, t) {
  if (a === b) return a;
  let color = '#';
  for (let i = 1; i < 7; i += 2) {
    const left = parseInt(a.slice(i, i + 2), 16);
    const right = parseInt(b.slice(i, i + 2), 16);
    color += Math.round(mix(left, right, t))
      .toString(16)
      .padStart(2, '0');
  }
  return color;
}

function draw(ctx, from, to, blend, t) {
  project(from, t);
  if (from !== to) project(to, t);
  const [color, white, accent] = palette[from.index].map((c, i) =>
    blendColor(c, palette[to.index][i], blend),
  );
  ctx.clearRect(0, 0, 600, 600);
  ctx.globalCompositeOperation = 'lighter';
  glow(ctx, 300, 300, 300, accent, 0.28);
  glow(ctx, 308, 310, 172, color, 0.14);

  // One trajectory per particle in the denser model. Fade its extra particles
  // at the other end so either direction reaches exactly the same silhouette.
  const left = from.dots,
    right = to.dots;
  const count = Math.max(left.length, right.length);
  const spread = sin(blend * PI);
  const sweep = sin(t * 1.55);
  const cx = 0.28 * cos(t * 2.1),
    cy = 0.28 * sin(t * 2.1);
  ctx.fillStyle = white;
  let lastA, lastB;
  for (let i = 0; i < count; i++) {
    const a = left[Math.floor((i * left.length) / count)];
    const b = right[Math.floor((i * right.length) / count)];
    const p = left.length >= right.length ? a : b;
    const alpha = a === lastA ? blend : b === lastB ? 1 - blend : 1;
    lastA = a;
    lastB = b;
    const x = mix(a.px, b.px, blend) + spread * (p.seed - 0.5) * 105;
    const y = mix(a.py, b.py, blend) + spread * p.scatter;
    a.X = b.X = x;
    a.Y = b.Y = y;
    const seed = mix(a.seed, b.seed, blend);
    const shimmer =
      0.32 +
      0.48 * seed +
      cx * mix(a.flickerX, b.flickerX, blend) -
      cy * mix(a.flickerY, b.flickerY, blend);
    const pulse = Math.max(0, 1 - abs(sweep - mix(a.x, b.x, blend)) * 4);
    const light = (shimmer + 0.47 * pulse) * mix(a.light, b.light, blend);
    const size = 0.95 + light;
    const depth = mix(a.depth, b.depth, blend);
    ctx.globalAlpha =
      alpha * Math.min(1, Math.max(0, light * (0.61 + depth * 0.64)));
    ctx.fillRect(x - size * 0.5, y - size * 0.5, size, size);
    const halo = mix(+(a.seed > 0.986), +(b.seed > 0.986), blend);
    if (halo) {
      glow(ctx, x, y, 11, color, alpha * halo * Math.min(1, light * 0.5));
      ctx.fillStyle = white;
    }
  }

  // Switch mesh topology only when the lines have faded to zero.
  const { index, edges, nodes } = blend < 0.5 ? from : to;
  const progress = (1 - 2 * blend) ** 2;
  const paths = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];
  for (const { a, b, weight } of edges) {
    const isLit =
      a.depth + b.depth > 0 && (index !== 0 || a.light + b.light > 1.55);
    const path = paths[weight ? weight + 1 : isLit ? 1 : 0];
    path.moveTo(a.X, a.Y);
    path.lineTo(b.X, b.Y);
  }
  for (let layer = 0; layer < paths.length; layer++) {
    ctx.lineWidth = [0.62, 0.74, 1, 1.34][layer];
    ctx.strokeStyle = layer === 3 ? white : color;
    ctx.globalAlpha = [0.11, 0.31, 0.55, 0.72][layer] * progress;
    ctx.stroke(paths[layer]);
  }
  for (const p of nodes) {
    const pulse = 0.5 + 0.5 * sin(2.8 * t - p.x * 5);
    glow(ctx, p.X, p.Y, 19 + pulse * 23, color, 0.55 * progress);
    glow(ctx, p.X, p.Y, 6 + pulse * 5, white, progress);
    ctx.fillStyle = 'white';
    ctx.globalAlpha = 0.94 * progress;
    ctx.beginPath();
    ctx.arc(p.X, p.Y, 1.6 + pulse * 1.5, 0, tau);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export default function ProjectArt({ index, paused, position }) {
  const ref = useRef(null),
    render = useRef(null);
  useEffect(() => {
    const canvas = ref.current,
      ctx = canvas.getContext('2d');
    const models = [];
    const getModel = (i) => (models[i] ??= model(i));
    // Build the other meshes outside the first scroll across each boundary.
    const warm = () => {
      for (let i = 0; i < palette.length; i++) getModel(i);
    };
    const idle = window.requestIdleCallback?.(warm);
    let cursor,
      target,
      scroll,
      time = 0,
      last = 0,
      frame = null,
      visible = false,
      still = true;
    function paint() {
      if (cursor === undefined) return;
      const left = Math.floor(cursor);
      const u = cursor - left;
      const blend = scroll ? u : u * u * (3 - 2 * u);
      draw(ctx, getModel(left), getModel(Math.ceil(cursor)), blend, time);
    }
    function animate(now) {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      time += dt;
      if (scroll) {
        cursor = Math.max(0, Math.min(palette.length - 1, scroll.current));
      } else {
        const step = dt * 1.2;
        cursor += Math.max(-step, Math.min(step, target - cursor));
      }
      paint();
      frame = requestAnimationFrame(animate);
    }
    function schedule() {
      if (visible && !still) {
        if (frame === null) frame = requestAnimationFrame(animate);
      } else {
        cancelAnimationFrame(frame);
        frame = null;
        last = 0;
      }
    }
    render.current = (i, paused, position) => {
      still = paused;
      target = i;
      scroll = position;
      if (cursor === undefined || still) {
        cursor = i;
        paint();
      }
      schedule();
    };
    const size = new ResizeObserver(() => {
      const width = Math.round(
        canvas.clientWidth * Math.min(devicePixelRatio, 2),
      );
      if (!width || (width === canvas.width && width === canvas.height)) return;
      canvas.width = canvas.height = width;
      ctx.setTransform(width / 600, 0, 0, width / 600, 0, 0);
      paint();
    });
    size.observe(canvas);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      schedule();
    });
    io.observe(canvas);
    return () => {
      io.disconnect();
      size.disconnect();
      if (idle !== undefined) window.cancelIdleCallback(idle);
      cancelAnimationFrame(frame);
      render.current = null;
    };
  }, []);
  useEffect(() => {
    render.current?.(index, paused, position);
  }, [index, paused, position]);
  return (
    <canvas
      ref={ref}
      style={{
        width: '100%',
        height: 'auto',
        aspectRatio: 1,
        display: 'block',
        pointerEvents: 'none',
      }}
      aria-hidden="true"
    />
  );
}
