import frameTimes from './frameTimes.json';
import { createRenderer, loadFlow } from './interpolation';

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
    first: 7.1,
    last: 8.7,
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

// Time is proportional to the motion actually captured between poses. The
// screen recording sometimes advances by three source poses on one tick.
export function sampleAt(times, progress) {
  const q = progress * 65535;
  let a = 0,
    b = times.length - 1;
  while (b - a > 1) {
    const i = (a + b) >> 1;
    if (times[i] <= q) a = i;
    else b = i;
  }
  return a + (q - times[a]) / (times[b] - times[a]);
}

export function createMotion(canvas) {
  const aborter = new AbortController();
  const loaded = new Map();
  const cache = new Map();
  const decoding = new Set();
  const renderer = createRenderer(canvas, () => {
    drawn = null;
    paint();
  });
  const mobile = matchMedia('(max-width:760px)').matches;
  const limit = mobile ? 10 : 16;
  let current,
    sample = 0,
    direction = 1,
    opacity = 0,
    requested = 0,
    drawn;
  let warm,
    focusSample = 0;

  function preload(shot) {
    if (loaded.has(shot)) return;
    const asset = { times: frameTimes[shot.name] };
    loaded.set(shot, asset);
    loadFrames(shot.name, aborter.signal)
      .then((frames) => {
        if (aborter.signal.aborted) return;
        if (frames.length !== asset.times.length)
          throw Error('Mismatched motion timing');
        asset.frames = frames;
        if (warm) {
          planWindow();
          prepare();
        }
      })
      .catch((error) => {
        if (!aborter.signal.aborted)
          console.warn('Skipped transition', shot.name, error);
      });
    if (renderer.interpolate) {
      loadFlow(shot.name, aborter.signal)
        .then((flow) => {
          if (aborter.signal.aborted || flow.count !== asset.times.length - 1)
            return;
          asset.flow = flow;
          if (shot === current) {
            drawn = null;
            queuePaint();
          }
        })
        .catch(() => {
          // Timing correction also works without motion fields.
        });
    }
  }

  function queuePaint() {
    if (!requested && !document.hidden)
      requested = requestAnimationFrame(() => {
        requested = 0;
        paint();
      });
  }
  function paint() {
    // Fades follow the camera even if the next bitmap is still decoding.
    // Otherwise an old opaque frame can cover the incoming live scene.
    canvas.style.opacity = current && drawn != null ? opacity : 0;
    const asset = loaded.get(current);
    if (!asset?.frames) return;
    const lo = Math.floor(sample);
    const a = cache.get(asset.frames[lo]);
    const b = cache.get(asset.frames[lo + 1]);
    const complete = a && b;
    const fallback = direction > 0 ? a : b || (sample === lo ? a : null);
    if (!complete && !fallback) return;
    const pose = complete ? sample : fallback === a ? lo : lo + 1;
    // Never show a future pose then step backward when its missing partner
    // finishes decoding. Keep the last pose until motion can continue in the
    // current direction; this also works when scrubbing the sequence backward.
    if (drawn != null && direction * (pose - drawn) < 0) return;
    if (drawn !== pose) {
      const frame = complete ? a : fallback;
      if (canvas.width !== frame.width || canvas.height !== frame.height) {
        canvas.width = frame.width;
        canvas.height = frame.height;
      }
      renderer.draw(
        frame,
        complete ? b : null,
        pose - Math.floor(pose),
        asset.flow,
        lo,
      );
      drawn = pose;
    }
    canvas.style.opacity = opacity;
  }

  // The sand and footsteps share a cut. Decode across that file boundary
  // just as we would when passing between adjacent frames of the same shot.
  const offsets = [0, 1, -1, 2, -2, 3, 4, 5, 6, 7, -3, 8].slice(
    0,
    mobile ? 9 : 12,
  );
  const wanted = new Set();
  const failed = new WeakSet();
  function planWindow() {
    wanted.clear();
    const frames = loaded.get(warm)?.frames;
    if (!frames) return;
    const i = shots.indexOf(warm);
    const before = shots[i - 1],
      after = shots[i + 1];
    // Always decode the exact interpolation pair before speculative frames.
    // Rounding and reversing used to let look-ahead work delay the visible pose.
    for (const index of [Math.floor(sample), Math.ceil(sample)]) {
      if (frames[index]) wanted.add(frames[index]);
    }
    for (const offset of offsets) {
      const index = focusSample + direction * offset;
      let blob = frames[index];
      if (index < 0 && before?.end === warm.start)
        blob = loaded.get(before)?.frames?.at(index);
      if (index >= frames.length && after?.start === warm.end)
        blob = loaded.get(after)?.frames?.[index - frames.length];
      if (blob) wanted.add(blob);
    }
  }
  function prepare() {
    if (aborter.signal.aborted || document.hidden) return;
    for (const blob of wanted) {
      if (decoding.size >= 3) break;
      if (cache.has(blob) || decoding.has(blob) || failed.has(blob)) continue;
      decoding.add(blob);
      createImageBitmap(blob)
        .then((bitmap) => {
          if (aborter.signal.aborted) {
            bitmap.close();
            return;
          }
          cache.set(blob, bitmap);
          if (cache.size > limit) {
            for (const [old, image] of cache) {
              if (wanted.has(old)) continue;
              image.close();
              cache.delete(old);
              break;
            }
          }
          const frames = loaded.get(current)?.frames;
          if (
            frames &&
            (blob === frames[Math.floor(sample)] ||
              blob === frames[Math.ceil(sample)])
          )
            queuePaint();
        })
        .catch(() => {
          failed.add(blob);
        })
        .finally(() => {
          decoding.delete(blob);
          prepare();
        });
    }
  }

  function visibility() {
    if (document.hidden) {
      cancelAnimationFrame(requested);
      requested = 0;
    } else {
      planWindow();
      prepare();
      queuePaint();
    }
  }
  document.addEventListener('visibilitychange', visibility);
  let previous = 0;
  return {
    update(p) {
      if (p !== previous) direction = p > previous ? 1 : -1;
      previous = p;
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
      // Decode before the first visible tick, including on reverse entry.
      warm =
        shot ||
        shots.find((s) =>
          direction > 0
            ? p >= s.start - 0.62 && p < s.start
            : p > s.end && p <= s.end + 0.48,
        );
      if (!warm) {
        wanted.clear();
        return;
      }
      const first = warm.first ?? warm.start,
        last = warm.last ?? warm.end;
      const amount = Math.min(1, Math.max(0, (p - first) / (last - first)));
      sample = sampleAt(frameTimes[warm.name], amount);
      focusSample = Math.round(sample);
      planWindow();
      prepare();
      if (!shot) return;
      const mix = Math.min(
        1,
        shot.fadeIn ? (p - shot.start) / shot.fadeIn : 1,
        shot.fadeOut ? (shot.end - p) / shot.fadeOut : 1,
      );
      opacity = mix * mix * (3 - 2 * mix);
      canvas.style.objectPosition = focus(shot.track, amount) + '% center';
      paint();
    },
    destroy() {
      aborter.abort();
      document.removeEventListener('visibilitychange', visibility);
      cancelAnimationFrame(requested);
      renderer.destroy();
      for (const image of cache.values()) image.close();
      cache.clear();
      loaded.clear();
    },
  };
}
