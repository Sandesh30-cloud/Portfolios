// Each file is a sequence of independently decodable WebP frames. Keeping the
// compressed frames together avoids hundreds of requests and video seek delays.
const shots = [
  {
    name: 'flight',
    start: 0.18,
    end: 2.74,
    fadeIn: 0.07,
    fadeOut: 0.09,
    track: [
      [0, 53],
      [0.2, 48],
      [0.34, 30],
      [0.55, 52],
      [1, 50],
    ],
  },
  {
    name: 'clouds',
    start: 7,
    first: 7.17,
    last: 8.66,
    end: 8.77,
    fadeIn: 0.17,
    fadeOut: 0.11,
    track: [
      [0, 60],
      [0.24, 40],
      [0.56, 22],
      [1, 16],
    ],
  },
  {
    name: 'crossing',
    start: 9.91,
    end: 12.98,
    fadeIn: 0.18,
    fadeOut: 0.16,
    track: [
      [0, 18],
      [0.1, 25],
      [0.25, 57],
      [0.5, 61],
      [0.66, 43],
      [0.78, 55],
      [1, 68],
    ],
  },
  {
    name: 'sand',
    start: 14.26,
    end: 15.56,
    fadeIn: 0.21,
    fadeOut: 0,
    track: [
      [0, 55],
      [1, 58],
    ],
  },
  {
    name: 'steps',
    start: 15.56,
    end: 16.94,
    fadeIn: 0,
    fadeOut: 0.08,
    track: [
      [0, 58],
      [0.4, 50],
      [0.8, 65],
      [1, 60],
    ],
  },
  {
    name: 'radio',
    start: 17.99,
    end: 19.15,
    fadeIn: 0.08,
    fadeOut: 0.08,
    track: [
      [0, 60],
      [0.5, 66],
      [1, 52],
    ],
  },
];

function focus(track, t) {
  for (let i = 1; i < track.length; i++) {
    const [b, x2] = track[i];
    if (t <= b) {
      const [a, x1] = track[i - 1];
      const f = (t - a) / (b - a);
      return x1 + (x2 - x1) * f * f * (3 - 2 * f);
    }
  }
}

async function loadFrames(name, signal) {
  const response = await fetch('/motion/' + name + '.bin', { signal });
  if (!response.ok) throw Error(response.statusText);
  const data = await response.arrayBuffer();
  const view = new DataView(data);
  const frames = [];
  for (let offset = 0; offset < data.byteLength;) {
    if (view.getUint32(offset) !== 0x52494646)
      throw Error('Invalid WebP sequence');
    const length = 8 + view.getUint32(offset + 4, true);
    frames.push(
      new Blob([new Uint8Array(data, offset, length)], { type: 'image/webp' }),
    );
    offset += length;
  }
  return frames;
}

export function createMotion(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const aborter = new AbortController();
  const loaded = new Map();
  const cache = new Map();
  const decoding = new Set();
  let current,
    position = 0,
    direction = 1,
    opacity = 0,
    requested = 0,
    drawn;
  const limit = matchMedia('(max-width: 760px)').matches ? 7 : 12;

  function preload(shot) {
    if (loaded.has(shot)) return;
    loaded.set(shot, null);
    loadFrames(shot.name, aborter.signal)
      .then((frames) => {
        if (aborter.signal.aborted) return;
        loaded.set(shot, frames);
        if (shot === current) prepare();
      })
      .catch((error) => {
        // Slow connections and unavailable files still have the live scene underneath.
        if (!aborter.signal.aborted)
          console.warn('Skipped transition', shot.name, error);
      });
  }
  function paint() {
    const frames = loaded.get(current);
    if (!frames) return;
    const x = position * (frames.length - 1);
    const lo = Math.floor(x);
    const a = cache.get(frames[lo]),
      b = cache.get(frames[lo + 1]);
    if (!a && !b) return;
    const key = current.name + ':' + (a && b ? x : a ? lo : lo + 1);
    if (drawn !== key) {
      const frame = a || b;
      if (canvas.width !== frame.width || canvas.height !== frame.height) {
        canvas.width = frame.width;
        canvas.height = frame.height;
      }
      ctx.drawImage(frame, 0, 0);
      if (a && b && x > lo) {
        ctx.globalAlpha = x - lo;
        ctx.drawImage(b, 0, 0);
        ctx.globalAlpha = 1;
      }
      drawn = key;
    }
    canvas.style.opacity = opacity;
  }
  function prepare() {
    const shot = current;
    const frames = loaded.get(shot);
    if (!frames || aborter.signal.aborted) return;
    const center = Math.round(position * (frames.length - 1));
    // Decode the nearest samples first, then look ahead in the direction of travel.
    const order = [
      0,
      direction,
      -direction,
      2 * direction,
      -2 * direction,
      3 * direction,
      4 * direction,
      5 * direction,
    ].slice(0, limit);
    for (const offset of order) {
      if (decoding.size >= 3) break;
      const blob = frames[center + offset];
      if (!blob || cache.has(blob) || decoding.has(blob)) continue;
      decoding.add(blob);
      createImageBitmap(blob)
        .then((bitmap) => {
          if (aborter.signal.aborted) {
            bitmap.close();
            return;
          }
          cache.set(blob, bitmap);
          if (cache.size > limit) {
            // A pending decode can finish after the user has reversed direction.
            // Evict the sample furthest from the *current* camera position.
            const live = loaded.get(current);
            let candidate,
              furthest = -1;
            for (const old of cache.keys()) {
              const i = live?.indexOf(old) ?? -1;
              const distance =
                i === -1
                  ? Infinity
                  : Math.abs(
                      i - Math.round(position * (live.length - 1)) - direction,
                    );
              if (distance > furthest) {
                candidate = old;
                furthest = distance;
              }
            }
            cache.get(candidate).close();
            cache.delete(candidate);
          }
          if (!requested && current === shot)
            requested = requestAnimationFrame(() => {
              requested = 0;
              paint();
            });
        })
        .catch(() => {
          loaded.set(shot, null);
          if (current === shot) canvas.style.opacity = 0;
        })
        .finally(() => {
          decoding.delete(blob);
          prepare();
        });
    }
  }
  return {
    update(p) {
      const shot = shots.find((s) => p >= s.start && p < s.end);
      if (shot !== current) {
        if (
          !shot ||
          (current?.end !== shot.start && shot.end !== current?.start)
        )
          canvas.style.opacity = 0;
        current = shot;
        drawn = null;
      }
      for (const s of shots) {
        if (p >= s.start - 2.25 && p < s.end + 0.9) preload(s);
      }
      if (!shot) return;
      const first = shot.first ?? shot.start;
      const last = shot.last ?? shot.end;
      const next = Math.min(1, Math.max(0, (p - first) / (last - first)));
      direction = next >= position ? 1 : -1;
      position = next;
      const mix = Math.min(
        1,
        shot.fadeIn ? (p - shot.start) / shot.fadeIn : 1,
        shot.fadeOut ? (shot.end - p) / shot.fadeOut : 1,
      );
      opacity = mix * mix * (3 - 2 * mix);
      canvas.style.objectPosition = focus(shot.track, next) + '% center';
      prepare();
      paint();
    },
    destroy() {
      aborter.abort();
      cancelAnimationFrame(requested);
      for (const image of cache.values()) image.close();
      cache.clear();
      loaded.clear();
    },
  };
}
