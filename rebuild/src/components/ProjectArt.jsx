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
    const p = { x, y, z, light, seed: rand() };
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
    p.X = 300 + dx * scale;
    p.Y = 300 + (y * cp - dz * sp + drift) * scale;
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

function draw(ctx, current, previous, progress, t) {
  const { dots, edges, nodes, index } = current;
  const [color, white, accent] = palette[index];
  project(current, t);
  if (previous) {
    project(previous, t);
    const from = previous.dots,
      spread = sin(progress * PI);
    dots.forEach((p, i) => {
      const q = from[Math.floor((i * from.length) / dots.length)];
      p.X += (q.X - p.X) * (1 - progress) + spread * (p.seed - 0.5) * 105;
      p.Y += (q.Y - p.Y) * (1 - progress) + spread * sin(70 * p.seed) * 73;
    });
  }
  ctx.clearRect(0, 0, 600, 600);
  ctx.globalCompositeOperation = 'lighter';
  glow(ctx, 300, 300, 300, accent, 0.28);
  glow(ctx, 308, 310, 172, color, 0.14);

  // Batch by depth and stroke type to preserve translucency without a draw call per edge.
  for (let layer = 0; layer < 4; layer++) {
    ctx.beginPath();
    for (const { a, b, weight } of edges) {
      const isLit =
        a.depth + b.depth > 0 && (index !== 0 || a.light + b.light > 1.55);
      if ((weight ? weight + 1 : isLit ? 1 : 0) !== layer) continue;
      ctx.moveTo(a.X, a.Y);
      ctx.lineTo(b.X, b.Y);
    }
    ctx.lineWidth = [0.62, 0.74, 1, 1.34][layer];
    ctx.strokeStyle = layer === 3 ? white : color;
    ctx.globalAlpha = [0.11, 0.31, 0.55, 0.72][layer] * progress ** 4;
    ctx.stroke();
  }
  const sweep = sin(t * 1.55);
  ctx.fillStyle = white;
  for (const p of dots) {
    const shimmer = 0.32 + 0.48 * p.seed + 0.28 * cos(t * 2.1 + p.seed * 53);
    const pulse = Math.max(0, 1 - abs(sweep - p.x) * 4);
    const light = (shimmer + 0.47 * pulse) * p.light;
    const size = 0.95 + light;
    ctx.globalAlpha = Math.max(0, Math.min(1, light * (0.61 + p.depth * 0.64)));
    ctx.fillRect(p.X - size * 0.5, p.Y - size * 0.5, size, size);
    if (p.seed > 0.986) {
      glow(ctx, p.X, p.Y, 11, color, Math.min(1, light * 0.5));
      ctx.fillStyle = white;
    }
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

export default function ProjectArt({ index, paused }) {
  const ref = useRef(null),
    render = useRef(null);
  useEffect(() => {
    const canvas = ref.current,
      ctx = canvas.getContext('2d');
    const models = [];
    let current,
      previous,
      progress = 1,
      time = 0,
      last = 0,
      frame,
      visible = false,
      still = true;
    function paint() {
      if (current)
        draw(
          ctx,
          current,
          previous,
          progress * progress * (3 - 2 * progress),
          time,
        );
    }
    function animate(now) {
      frame = requestAnimationFrame(animate);
      if (now - last < 30) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      time += dt;
      progress = Math.min(1, progress + dt * 1.2);
      if (progress === 1) previous = null;
      paint();
    }
    function schedule() {
      cancelAnimationFrame(frame);
      if (visible && !still) frame = requestAnimationFrame(animate);
    }
    render.current = (i, paused) => {
      still = paused;
      if (current?.index !== i) {
        previous = still ? null : current;
        current = models[i] ??= model(i);
        progress = previous ? 0 : 1;
      }
      paint();
      schedule();
    };
    const size = new ResizeObserver(() => {
      const width = Math.round(
        canvas.clientWidth * Math.min(devicePixelRatio, 2),
      );
      if (!width) return;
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
      cancelAnimationFrame(frame);
      render.current = null;
    };
  }, []);
  useEffect(() => {
    render.current?.(index, paused);
  }, [index, paused]);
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
