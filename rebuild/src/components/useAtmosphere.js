import { useCallback, useEffect, useRef, useState } from 'react';

// Build the graph only after a sound-enabled gesture. All modulation and
// one-shot envelopes run on the audio clock, independently of render frames.
function createAtmosphere(ctx) {
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  const bus = ctx.createGain();
  bus.connect(master);

  const noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  // A diffuse stereo tail shared by the wind, distant chords and glass tones.
  const reverb = ctx.createConvolver();
  const impulse = ctx.createBuffer(2, ctx.sampleRate * 2, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = impulse.getChannelData(channel);
    for (let i = Math.floor(ctx.sampleRate * 0.02); i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 4;
    }
  }
  reverb.buffer = impulse;
  const wet = ctx.createGain();
  wet.gain.value = 0.55;
  bus.connect(reverb).connect(wet).connect(master);

  function modulate(param, rate, depth) {
    const lfo = ctx.createOscillator();
    const gain = ctx.createGain();
    lfo.frequency.value = rate;
    gain.gain.value = depth;
    lfo.connect(gain).connect(param);
    lfo.start();
  }

  function voice(hz, pan, wind = false) {
    const source = wind ? ctx.createBufferSource() : ctx.createOscillator();
    const gain = ctx.createGain();
    const stereo = ctx.createStereoPanner();
    stereo.pan.value = pan;
    gain.connect(stereo).connect(bus);
    let pitch = source.frequency;
    if (wind) {
      source.buffer = noise;
      source.loop = true;
      source.playbackRate.value = 0.75 + Math.random() * 0.4;
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.Q.value = 0.85;
      source.connect(band).connect(gain);
      pitch = band.frequency;
    } else {
      source.connect(gain);
    }
    pitch.value = hz;
    return { source, volume: gain.gain, pan: stereo.pan, pitch };
  }

  // Open fifths and a suspended ninth fade in and out on different cycles.
  const pad = [73.42, 110, 146.85, 220.18, 293.66, 329.63, 440];
  pad.forEach((hz, i) => {
    const v = voice(hz, Math.sin(i * 2.5) * 0.55);
    const level = 0.036 / (1 + i);
    v.volume.value = level;
    modulate(v.volume, 0.023 + i * 0.007, level * 0.8);
    v.source.start();
  });
  for (const [hz, level, side] of [
    [220, 0.11, -0.4],
    [1120, 0.024, 0.5],
  ]) {
    const v = voice(hz, side, true);
    v.volume.value = level;
    modulate(v.pitch, 0.052 + side * 0.02, hz * 0.55);
    modulate(v.volume, 0.071 - side * 0.04, level * 0.7);
    v.source.start();
  }

  const last = new Map();
  function cue(name) {
    const now = ctx.currentTime;
    if (now - (last.get(name) ?? -1) < (name === 'scene' ? 0.7 : 0.15)) return;
    last.set(name, now);

    function strike(v, when, peak, attack, duration) {
      v.volume.setValueAtTime(0, when);
      v.volume.linearRampToValueAtTime(peak, when + attack);
      v.volume.exponentialRampToValueAtTime(0.00001, when + duration);
      v.source.start(when);
      v.source.stop(when + duration);
    }
    function ring(hz, level, duration, pan, delay = 0) {
      strike(voice(hz, pan), now + delay, level, 0.026, duration);
    }
    function sweep(start, end, duration, level, pan) {
      const v = voice(start, pan, true);
      v.pitch.setValueAtTime(start, now);
      v.pitch.exponentialRampToValueAtTime(end, now + duration);
      v.pan.setValueAtTime(pan, now);
      v.pan.linearRampToValueAtTime(-pan, now + duration);
      strike(v, now, level, duration * 0.36, duration);
    }
    switch (name) {
      case 'enter':
        sweep(110, 940, 3.6, 0.2, -0.45);
        ring(146.83, 0.06, 4, 0, 0.23);
        ring(440, 0.023, 3, 0.38, 0.65);
        break;
      case 'crystal':
        [587.33, 880, 1174.66, 1318.51].forEach((hz, i) =>
          ring(hz, 0.046 / (1 + i), 2.6, i * 0.32 - 0.45, i * 0.085),
        );
        break;
      case 'comet':
        sweep(3300, 130, 1.35, 0.24, 0.93);
        break;
      case 'moon':
        ring(110, 0.064, 3.8, -0.45);
        ring(329.63, 0.026, 2.9, -0.2, 0.22);
        break;
      case 'menu':
        ring(440, 0.032, 0.5, 0.32);
        break;
      case 'scene':
        sweep(140, 1350, 1.9, 0.17, -0.5);
        break;
      case 'close':
        ring(293.66, 0.03, 0.7, 0.15);
        break;
    }
  }
  return { ctx, master, cue, enabled: false };
}

export default function useAtmosphere() {
  const engine = useRef(null);
  const [enabled, setEnabled] = useState(false);

  const sync = useCallback(() => {
    const audio = engine.current;
    if (!audio) return;
    const { ctx, master } = audio;
    clearTimeout(audio.timer);
    const audible = audio.enabled && !document.hidden;
    master.gain.setTargetAtTime(
      audible ? 0.75 : 0,
      ctx.currentTime,
      audible ? 0.2 : 0.04,
    );
    if (audible) {
      ctx.resume().catch(() => {
        if (audio === engine.current) {
          audio.enabled = false;
          setEnabled(false);
        }
      });
    } else {
      // Let the fade finish before suspending the whole graph.
      audio.timer = setTimeout(() => ctx.suspend().catch(() => {}), 320);
    }
  }, []);

  useEffect(() => {
    document.addEventListener('visibilitychange', sync);
    return () => {
      document.removeEventListener('visibilitychange', sync);
      const audio = engine.current;
      engine.current = null;
      if (audio) {
        clearTimeout(audio.timer);
        audio.ctx.close().catch(() => {});
      }
    };
  }, [sync]);

  const play = useCallback(() => {
    if (!engine.current) {
      let ctx;
      try {
        const Context = window.AudioContext || window.webkitAudioContext;
        ctx = new Context();
        engine.current = createAtmosphere(ctx);
      } catch {
        ctx?.close().catch(() => {});
        return;
      }
    }
    engine.current.enabled = true;
    setEnabled(true);
    sync();
  }, [sync]);

  const toggle = useCallback(() => {
    if (!engine.current?.enabled) return play();
    engine.current.enabled = false;
    setEnabled(false);
    sync();
  }, [play, sync]);

  const cue = useCallback((name) => {
    if (engine.current?.enabled && !document.hidden) engine.current.cue(name);
  }, []);

  return { enabled, play, toggle, cue };
}
