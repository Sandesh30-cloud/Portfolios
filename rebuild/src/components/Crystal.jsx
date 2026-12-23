import { useEffect, useRef } from 'react';
import { Euler, Quaternion, Vector3 } from 'three';

const TAU = Math.PI * 2;
const WIDTH = 0.645;
const duration = 3;
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// Keep the galaxy and fracture lines in the same place on every reassembly.
function randomSequence(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function glow(ctx, x, y, r, color, intensity = 1) {
  if (intensity <= 0 || r <= 0) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.065, color);
  g.addColorStop(0.25, color + '65');
  g.addColorStop(0.62, color + '18');
  g.addColorStop(1, color + '00');
  ctx.globalAlpha = intensity;
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = 1;
}

function stroke(ctx, a, b, color, width) {
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function triangle(ctx, [a, b, c]) {
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.lineTo(c.x, c.y);
  ctx.closePath();
}

// Texture coordinates start at the center of the diamond and run along its
// horizontal and vertical edges. Bake the cloudy glass and fine dust once.
function galaxy(left, lower) {
  const random = randomSequence((left ? 113 : 719) + (lower ? 457 : 0));
  const canvas = document.createElement('canvas');
  const w = (canvas.width = 320),
    h = (canvas.height = 500);
  const ctx = canvas.getContext('2d');
  const pixels = ctx.createImageData(w, h);
  const grain = Float32Array.from({ length: 256 * 256 }, random);
  const sample = (x, y) => grain[(x & 255) + ((y & 255) << 8)];
  function noise(x, y) {
    const i = Math.floor(x),
      j = Math.floor(y);
    const a = x - i,
      b = y - j;
    return (
      (1 - b) * ((1 - a) * sample(i, j) + a * sample(i + 1, j)) +
      b * ((1 - a) * sample(i, j + 1) + a * sample(i + 1, j + 1))
    );
  }
  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w * (1 - v); x++) {
      const u = x / w,
        i = 4 * (y * w + x);
      const n =
        noise(x * 0.018, y * 0.018) * 0.42 +
        noise(x * 0.055, y * 0.055) * 0.28 +
        noise(x * 0.14, y * 0.14) * 0.18 +
        noise(x * 0.36, y * 0.36) * 0.12;
      const dust = random();
      const distance =
        v +
        u * (lower ? 0.78 : 0.52) -
        (lower ? 0.64 : 0.43) +
        0.36 * (n - 0.5);
      const band =
        Math.exp(-distance * distance * 38) * (left !== lower ? 1 : 0.42);
      const rim =
        Math.pow(u + v, 12) * 0.36 +
        Math.exp(-u * 30) * 0.29 +
        Math.exp(-v * 56) * 0.18;
      const l =
        (0.28 + 0.85 * band) * n * n * (0.15 + 1.5 * dust) +
        rim * (0.6 * dust + n);
      const warm =
        lower && !left
          ? Math.max(0, 1 - 8 * ((u - 0.12) ** 2 + (v - 0.55) ** 2)) ** 3
          : 0;
      const fleck =
        dust > 0.974 ? Math.pow(random(), 4) * (90 + 155 * band) : 0;
      pixels.data[i] =
        (left ? 13 : 7) + (left ? 122 : 85) * l + warm * 90 + fleck;
      pixels.data[i + 1] =
        (left ? 26 : 5) + (left ? 152 : 63) * l + warm * 43 + fleck;
      pixels.data[i + 2] =
        (left ? 47 : 24) + (left ? 181 : 161) * l + warm * 25 + fleck;
      pixels.data[i + 3] = 235;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 1800; i++) {
    const u = random(),
      v = random();
    if (u + v > 1) continue;
    const size = 0.65 + 3 * random() ** 6;
    ctx.globalAlpha = 0.12 + random() ** 3 * 0.88;
    ctx.fillStyle = i % 4 ? '#c7e1ff' : '#fff1ce';
    ctx.fillRect(u * w, v * h, size, size);
  }
  return canvas;
}

function makeCrystal() {
  const random = randomSequence(748);
  const planes = [],
    shards = [];
  for (const lower of [false, true]) {
    for (const left of [false, true]) {
      const texture = galaxy(left, lower);
      for (const front of [false, true]) {
        const signX = left ? -1 : 1,
          signY = lower ? 1 : -1;
        const mid = new Vector3(0, 0, front ? WIDTH : -WIDTH);
        const across = new Vector3(WIDTH * signX, 0, 0);
        const pole = new Vector3(0, signY, 0);
        const face = [mid, across, pole];
        planes.push({
          face,
          front,
          projected: { texture, front, face: face.map(() => new Vector3()) },
        });
        // Six unequal splinters on each of the eight planes. The texture
        // follows the parent plane even when the individual pieces tumble.
        const point = (u, v) =>
          mid
            .clone()
            .multiplyScalar(1 - u - v)
            .addScaledVector(across, u)
            .addScaledVector(pole, v);
        const split = 0.16 + random() * 0.66;
        const edge = [
          mid,
          point(0.22 + random() * 0.56, 0),
          across,
          point(split, 1 - split),
          pole,
          point(0, 0.14 + random() * 0.65),
        ];
        const fracture = point(0.1 + random() * 0.34, 0.18 + random() * 0.34);
        for (let i = 0; i < edge.length; i++) {
          const tri = [edge[i], edge[(i + 1) % edge.length], fracture];
          const center = tri
            .reduce((p, v) => p.add(v), new Vector3())
            .divideScalar(3);
          const offset = new Vector3(
            signX * (0.18 + 0.22 * random()),
            signY * (0.085 + 0.15 * random()),
            (front ? 1 : -1) * (0.1 + random() * 0.24),
          );
          const spin = new Vector3(
            random() - 0.5,
            random() - 0.5,
            random() - 0.5,
          ).multiplyScalar(1.76);
          shards.push({
            face,
            tri,
            front,
            center,
            offset,
            spin,
            lag: random() * 0.11,
            projected: {
              texture,
              front,
              face: face.map(() => new Vector3()),
              tri: tri.map(() => new Vector3()),
              inset: new Vector3(),
              depth: 0,
            },
          });
        }
      }
    }
  }
  const rays = Array.from({ length: 78 }, () => ({
    angle: random() * TAU,
    width: 0.006 + random() ** 2 * 0.095,
    length: 0.55 + random() * 0.71,
    strength: 0.038 + random() ** 4 * 0.32,
  }));
  const stars = Array.from({ length: 145 }, () => {
    const { face, front } = planes[Math.floor(random() * planes.length)];
    const u = random(),
      v = random() * (1 - u);
    return {
      position: face[0]
        .clone()
        .multiplyScalar(1 - u - v)
        .addScaledVector(face[1], u)
        .addScaledVector(face[2], v),
      phase: random() * TAU,
      front,
      size: 0.005 + random() ** 6 * 0.036,
    };
  });
  // The star profile is identical for every point, only its size and alpha vary.
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 64;
  glow(sprite.getContext('2d'), 32, 32, 32, '#cfeaff');
  return { planes, shards, rays, stars, sprite };
}

function projectShard(shard, progress, tilt, t, rotation, angles) {
  const { center, spin, offset, projected } = shard;
  const amount = smooth(0.52 + shard.lag, 0.91 + shard.lag, progress);
  const spinAngle = amount * (1 + 0.065 * Math.sin(t * 1.7 + shard.lag * 100));
  rotation.setFromEuler(
    angles.set(spin.x * spinAngle, spin.y * spinAngle, spin.z * spinAngle),
  );
  const project = (p) =>
    p
      .sub(center)
      .multiplyScalar(1 - 0.31 * amount)
      .applyQuaternion(rotation)
      .add(center)
      .addScaledVector(offset, amount)
      .applyQuaternion(tilt);
  projected.depth = 0;
  for (let i = 0; i < 3; i++) {
    project(projected.face[i].copy(shard.face[i]));
    projected.depth += project(projected.tri[i].copy(shard.tri[i])).z;
  }
  project(projected.inset.copy(center).multiplyScalar(1 - 0.27 * amount));
}

// Give the splinters thickness where a tilted face would be nearly invisible.
function drawBevels(ctx, { tri, inset, front }, fracture) {
  const side = (a, b, p) =>
    (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
  ctx.save();
  ctx.globalAlpha = fracture * (front ? 0.9 : 0.43);
  for (let i = 0; i < 3; i++) {
    const a = tri[i],
      b = tri[(i + 1) % 3],
      other = tri[(i + 2) % 3];
    if (side(a, b, inset) * side(a, b, other) >= 0) continue;
    const g = ctx.createLinearGradient(
      (a.x + b.x) / 2,
      (a.y + b.y) / 2,
      inset.x,
      inset.y,
    );
    g.addColorStop(0, '#6682a8');
    g.addColorStop(0.26, '#172b4a');
    g.addColorStop(0.68, '#10122d');
    g.addColorStop(1, '#9996b8');
    ctx.fillStyle = g;
    triangle(ctx, [a, b, inset]);
    ctx.fill();
    stroke(ctx, a, inset, '#d6e3ff88', 0.003);
    stroke(ctx, b, inset, '#d6e3ff88', 0.003);
  }
  ctx.restore();
}

function drawFacet(ctx, facet, fracture) {
  const {
    face: [mid, x, y],
    tri,
    front,
    texture,
  } = facet;
  const shape = tri || facet.face;
  if (tri) drawBevels(ctx, facet, fracture);
  ctx.save();
  triangle(ctx, shape);
  ctx.clip();
  ctx.globalAlpha = front ? 1 : 0.46 * fracture;
  // Map the texture basis to the orthographic projection of each 3D plane.
  ctx.transform(
    x.x - mid.x,
    x.y - mid.y,
    y.x - mid.x,
    y.y - mid.y,
    mid.x,
    mid.y,
  );
  ctx.drawImage(texture, 0, 0, 1, 1);
  ctx.restore();
  if (tri) {
    ctx.save();
    ctx.globalAlpha = smooth(0, 0.065, fracture) * (front ? 1 : 0.7);
    triangle(ctx, tri);
    ctx.lineWidth = 0.004;
    ctx.strokeStyle = front ? '#afceff9c' : '#9bafe455';
    ctx.stroke();
    stroke(ctx, tri[0], tri[1], front ? '#e9f2ffba' : '#9ab1e680', 0.007);
    ctx.restore();
  }
}

function sunburst(ctx, rays, t, amount) {
  if (amount <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.rotate(0.032 * t);
  const glowRadius = 0.39 + 0.54 * amount;
  glow(ctx, 0, 0, glowRadius, '#ffbd67', amount);
  for (const ray of rays) {
    const angle = ray.angle + 0.024 * Math.sin(t + ray.angle);
    const len = ray.length * amount;
    const x = len * Math.cos(angle),
      y = len * Math.sin(angle);
    const beam = ctx.createLinearGradient(0, 0, x, y);
    beam.addColorStop(0, '#ffffeb');
    beam.addColorStop(0.34, '#ffcc80ae');
    beam.addColorStop(1, '#ffd09200');
    ctx.globalAlpha = ray.strength * amount;
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(x - ray.width * y, y + ray.width * x);
    ctx.lineTo(x + ray.width * y, y - ray.width * x);
    ctx.fill();
  }
  ctx.restore();
}

function drawCrystal(ctx, model, t, yaw, pitch, progress) {
  const angles = new Euler(
    pitch + 0.006 * Math.sin(0.6 * t),
    yaw + 0.013 * Math.sin(0.42 * t),
    0,
  );
  const tilt = new Quaternion().setFromEuler(angles);
  const rotation = new Quaternion();
  const fracture = smooth(0.52, 0.98, progress);
  const charge = smooth(0, 0.62, progress);
  const intact = 1 - smooth(0.5, 0.78, progress);
  ctx.clearRect(-1.3, -1.3, 2.6, 2.6);
  ctx.save();
  ctx.translate(0, 0.006 * Math.sin(0.91 * t));
  if (fracture > 0) {
    const pieces = model.shards;
    for (const piece of pieces)
      projectShard(piece, progress, tilt, t, rotation, angles);
    pieces.sort((a, b) => a.projected.depth - b.projected.depth);
    for (const piece of pieces)
      if (!piece.front) drawFacet(ctx, piece.projected, fracture);
    sunburst(ctx, model.rays, t, fracture);
    for (const piece of pieces)
      if (piece.front) drawFacet(ctx, piece.projected, fracture);
  }
  // Keep the outer edge while the individual splinters catch the light.
  const rim = 1 - smooth(0, 0.065, fracture);
  if (rim > 0) {
    for (const plane of model.planes) {
      if (!plane.front) continue;
      const face = plane.projected.face;
      for (let i = 0; i < 3; i++)
        face[i].copy(plane.face[i]).applyQuaternion(tilt);
      if (fracture === 0) drawFacet(ctx, plane.projected, 0);
      ctx.globalAlpha = rim;
      stroke(ctx, face[1], face[2], '#bfd9ffb7', 0.006);
      stroke(ctx, face[1], face[0], '#b1c6f268', 0.004);
    }
  }
  ctx.globalCompositeOperation = 'lighter';
  const p = new Vector3();
  for (const { position, phase, size, front } of model.stars) {
    if (!front && fracture === 0) continue;
    p.copy(position);
    if (fracture) {
      p.multiplyScalar(1 + fracture * (0.4 + 0.42 * Math.cos(phase)));
      p.applyEuler(
        angles.set(0, fracture * (phase + 0.47 * Math.sin(t * 0.6 + phase)), 0),
      );
    }
    p.applyQuaternion(tilt);
    const strength = (0.5 + 0.5 * Math.sin(t * 2 + phase)) ** 4;
    ctx.globalAlpha = strength * (front ? 0.94 : fracture);
    ctx.drawImage(model.sprite, p.x - size, p.y - size, size * 2, size * 2);
  }
  const center = new Vector3(0, 0, WIDTH)
    .applyQuaternion(tilt)
    .multiplyScalar(intact);
  const top = new Vector3(0, -1, 0).applyQuaternion(tilt);
  const bottom = new Vector3(0, 1, 0).applyQuaternion(tilt);
  ctx.globalAlpha = intact;
  for (const end of [top, bottom]) {
    stroke(ctx, center, end, '#ffbd6d1a', 0.067);
    stroke(ctx, center, end, '#ffba6b41', 0.022);
    stroke(ctx, center, end, '#ffc06bce', 0.005);
  }
  if (intact > 0) {
    const travel = (t * 0.19) % 1;
    const spark =
      travel < 0.5
        ? top.clone().lerp(center, travel * 2)
        : center.clone().lerp(bottom, travel * 2 - 1);
    glow(ctx, spark.x, spark.y, 0.063, '#ffcf8e', intact);
    glow(ctx, 0.085, 0.555, 0.19, '#ffa450', intact * 0.77);
    glow(ctx, 0.085, 0.555, 0.039, '#fff1ce', intact);
    glow(ctx, bottom.x, bottom.y, 0.098, '#ffbc69', intact);
  }
  const power = 0.82 + 0.08 * Math.cos(t * 2.4);
  glow(ctx, center.x, center.y, 0.24 + charge * 0.28, '#ffab50', power);
  glow(
    ctx,
    center.x,
    center.y,
    0.044 + charge * 0.12 + fracture * 0.14,
    '#ffe9bc',
  );
  const span = 0.29 + 0.3 * charge;
  const flare = ctx.createLinearGradient(
    center.x - span,
    0,
    center.x + span,
    0,
  );
  flare.addColorStop(0, '#ffc88200');
  flare.addColorStop(0.5, '#ffe2aa');
  flare.addColorStop(1, '#ffc88200');
  ctx.fillStyle = flare;
  ctx.fillRect(center.x - span, center.y - 0.002, span * 2, 0.004);
  ctx.restore();
}

let sharedModel;

export default function Crystal({ paused, onHold }) {
  const buttonRef = useRef(null);
  const runtime = useRef({});
  useEffect(() => {
    runtime.current.paused = paused;
    runtime.current.onHold = onHold;
    runtime.current.request?.();
  }, [paused, onHold]);
  useEffect(() => {
    const button = buttonRef.current;
    const canvas = button.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    const hero = button.closest('#home');
    const state = runtime.current;
    const model = (sharedModel ??= makeCrystal());
    let time = 0,
      progress = 0,
      lastProgress = -1,
      held = false,
      visible = false,
      frame = null,
      last = 0;
    let yaw = 0,
      pitch = 0,
      aimX = 0,
      aimY = 0,
      pointer = null,
      speed = 0;
    function request() {
      if (frame === null && visible) frame = requestAnimationFrame(draw);
    }
    state.request = request;
    function draw(now) {
      frame = null;
      const dt = last ? Math.min(0.06, (now - last) / 1000) : 0;
      last = state.paused ? 0 : now;
      if (!state.paused) {
        if (pointer) {
          const r = button.getBoundingClientRect();
          if (r.width && r.height) {
            aimX =
              Math.tanh((pointer.clientX - r.left) / r.width - 0.5) * 0.071;
            aimY =
              Math.tanh((pointer.clientY - r.top) / r.height - 0.5) * 0.058;
          }
          pointer = null;
        }
        time += dt;
        const ease = 1 - Math.exp(-dt * 4.4);
        yaw += (aimX - yaw) * ease;
        pitch += (aimY - pitch) * ease;
        const nextSpeed = held ? 1 / duration : -1 / 1.35;
        // Soften a reversal in mid-flight without delaying a fresh press.
        if (progress === 0 || progress === 1) speed = nextSpeed;
        else speed += (nextSpeed - speed) * (1 - Math.exp(-dt * 16));
        progress = Math.max(0, Math.min(1, progress + dt * speed));
      }
      if (progress !== lastProgress) {
        button.style.setProperty('--fracture', progress.toFixed(4));
        lastProgress = progress;
      }
      if (held && progress === 1 && button.dataset.hold !== 'open') {
        button.dataset.hold = 'open';
      }
      drawCrystal(ctx, model, time, yaw, pitch, progress);
      if (!state.paused) request();
    }
    function resize() {
      const size = Math.min(
        1500,
        Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2)),
      );
      if (!size || (canvas.width === size && canvas.height === size)) return;
      canvas.width = canvas.height = size;
      ctx.setTransform(size / 2.6, 0, 0, size / 2.6, size / 2, size / 2);
      drawCrystal(ctx, model, time, yaw, pitch, progress);
    }
    function setHeld(next) {
      if (next === held) return;
      held = next;
      if (state.paused) progress = held ? 1 : 0;
      button.setAttribute('aria-pressed', String(next));
      button.dataset.hold = next ? 'holding' : '';
      state.onHold?.(next);
      request();
    }
    function start(e) {
      if (!e.isPrimary || e.button !== 0) return;
      button.setPointerCapture(e.pointerId);
      setHeld(true);
    }
    function release() {
      setHeld(false);
    }
    function key(e) {
      if (e.key !== ' ' && e.key !== 'Enter') return;
      e.preventDefault();
      setHeld(e.type === 'keydown');
    }
    function aim(e) {
      if (!visible || state.paused || e.pointerType === 'touch') return;
      pointer = e;
    }
    function reset() {
      pointer = null;
      aimX = aimY = 0;
    }
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) {
        last = 0;
        request();
      } else {
        reset();
        release();
        cancelAnimationFrame(frame);
        frame = null;
      }
    });
    const ro = new ResizeObserver(resize);
    resize();
    ro.observe(canvas);
    io.observe(button);
    const events = new AbortController();
    const options = { signal: events.signal };
    button.addEventListener('pointerdown', start, options);
    for (const event of [
      'pointerup',
      'pointercancel',
      'lostpointercapture',
      'blur',
    ])
      button.addEventListener(event, release, options);
    button.addEventListener('keydown', key, options);
    button.addEventListener('keyup', key, options);
    button.addEventListener('contextmenu', (e) => e.preventDefault(), options);
    window.addEventListener('blur', release, options);
    hero.addEventListener('pointermove', aim, options);
    hero.addEventListener('pointerleave', reset, options);
    return () => {
      state.request = null;
      events.abort();
      io.disconnect();
      ro.disconnect();
      cancelAnimationFrame(frame);
      if (held) state.onHold?.(false);
    };
  }, []);
  return (
    <button
      ref={buttonRef}
      className="crystal"
      type="button"
      data-hold=""
      aria-label="Hold Space or Enter to open the crystal. Release to reassemble."
      aria-pressed="false"
      style={{
        touchAction: 'none',
        WebkitTouchCallout: 'none',
        userSelect: 'none',
      }}
    >
      <canvas aria-hidden="true" />
    </button>
  );
}
