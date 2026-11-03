// Free test engine: stands in for the paid AI while Test Mode is on.
// Makes a real, playable placeholder (chords, bass, drums and a sung-style lead line)
// so every button in the studio can be tried end to end without spending credit.
// Results are stored as strings like "test:mix:1234:40.wav" and turned into audio here.

const RATE = 44100;

function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

const midiHz = (n) => 440 * Math.pow(2, (n - 69) / 12);

// part: mix | vocals | drums | bass | other
export function testWav(part = 'mix', seed = 1, seconds = 40) {
  const rand = rng(seed);
  const n = Math.floor(RATE * seconds);
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  const bpm = 84 + Math.floor(rand() * 20);
  const beat = 60 / bpm;
  const key = 57 + Math.floor(rand() * 7); // A3..D#4
  const prog = [0, 9, 5, 7]; // I vi IV V
  const want = (p) => part === 'mix' || part === p;

  const add = (buf, i, v) => {
    if (i >= 0 && i < n) buf[i] += v;
  };
  const tone = (start, dur, hz, amp, pan = 0, vib = 0, shape = 'sine') => {
    const a = Math.floor(start * RATE);
    const len = Math.floor(dur * RATE);
    const gl = amp * (1 - pan) * 0.5;
    const gr = amp * (1 + pan) * 0.5;
    let ph = 0;
    for (let i = 0; i < len; i++) {
      const t = i / RATE;
      const env = Math.min(1, t / 0.02) * Math.min(1, (dur - t) / 0.08);
      const f = hz * (1 + vib * Math.sin(2 * Math.PI * 5.5 * t));
      ph += (2 * Math.PI * f) / RATE;
      let v = Math.sin(ph);
      if (shape === 'warm') v = 0.7 * v + 0.2 * Math.sin(2 * ph) + 0.1 * Math.sin(3 * ph);
      v *= env;
      add(L, a + i, v * gl);
      add(R, a + i, v * gr);
    }
  };
  const noise = (start, dur, amp, decay) => {
    const a = Math.floor(start * RATE);
    const len = Math.floor(dur * RATE);
    for (let i = 0; i < len; i++) {
      const v = (rand() * 2 - 1) * amp * Math.exp(-i / (decay * RATE));
      add(L, a + i, v);
      add(R, a + i, v);
    }
  };
  const kick = (start) => {
    const a = Math.floor(start * RATE);
    let ph = 0;
    for (let i = 0; i < RATE * 0.35; i++) {
      const t = i / RATE;
      ph += (2 * Math.PI * (50 + 90 * Math.exp(-t * 30))) / RATE;
      const v = Math.sin(ph) * Math.exp(-t * 9) * 0.9;
      add(L, a + i, v);
      add(R, a + i, v);
    }
  };

  const bars = Math.ceil(seconds / (beat * 4));
  for (let bar = 0; bar < bars; bar++) {
    const t0 = bar * beat * 4;
    const root = key + prog[bar % 4];
    const minor = prog[bar % 4] === 9;
    if (want('other')) {
      for (const iv of [0, minor ? 3 : 4, 7]) tone(t0, beat * 4, midiHz(root + iv), 0.09, iv === 0 ? -0.4 : 0.4, 0, 'warm');
    }
    if (want('bass')) {
      for (let b = 0; b < 4; b++) tone(t0 + b * beat, beat * 0.9, midiHz(root - 24 + (b === 3 ? 7 : 0)), 0.32, 0, 0, 'warm');
    }
    if (want('drums')) {
      for (let b = 0; b < 4; b++) {
        if (b % 2 === 0) kick(t0 + b * beat);
        else noise(t0 + b * beat, 0.25, 0.35, 0.06);
        noise(t0 + b * beat, 0.05, 0.08, 0.01);
        noise(t0 + (b + 0.5) * beat, 0.05, 0.06, 0.01);
      }
    }
    // Lead line that moves like a singer (only in the middle of the song)
    if (want('vocals') && bar >= 1 && bar < bars - 1) {
      const scale = minor ? [0, 3, 7, 10, 12] : [0, 4, 7, 9, 12];
      for (let b = 0; b < 4; b++) {
        const note = root + 12 + scale[Math.floor(rand() * scale.length)];
        tone(t0 + b * beat, beat * (rand() > 0.6 ? 1.8 : 0.9), midiHz(note), 0.16, 0, 0.012, 'warm');
      }
    }
  }

  // Normalize gently and write 16-bit stereo WAV
  let peak = 1e-6;
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
  const g = 0.89 / peak;
  const out = new Uint8Array(44 + n * 4);
  const dv = new DataView(out.buffer);
  const str = (o, s) => [...s].forEach((c, i) => dv.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF');
  dv.setUint32(4, 36 + n * 4, true);
  str(8, 'WAVE');
  str(12, 'fmt ');
  dv.setUint32(16, 16, true);
  dv.setUint16(20, 1, true);
  dv.setUint16(22, 2, true);
  dv.setUint32(24, RATE, true);
  dv.setUint32(28, RATE * 4, true);
  dv.setUint16(32, 4, true);
  dv.setUint16(34, 16, true);
  str(36, 'data');
  dv.setUint32(40, n * 4, true);
  for (let i = 0; i < n; i++) {
    dv.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i] * g)) * 32767, true);
    dv.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i] * g)) * 32767, true);
  }
  return out;
}

// A short MIDI file (one chord per bar) so the MIDI button can be tested
export function testMidi() {
  const ev = [];
  const prog = [57, 66, 62, 64];
  for (const root of prog) {
    for (const iv of [0, 4, 7]) ev.push([0, 0x90, root + iv, 90]);
    ev.push([1920, 0x80, root, 0], [0, 0x80, root + 4, 0], [0, 0x80, root + 7, 0]);
  }
  const vlq = (v) => {
    const b = [v & 0x7f];
    while ((v >>= 7)) b.unshift((v & 0x7f) | 0x80);
    return b;
  };
  const track = [];
  for (const [d, s, a, b] of ev) track.push(...vlq(d), s, a, b);
  track.push(0, 0xff, 0x2f, 0);
  const head = [0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 0, 0, 1, 1, 0xe0];
  const len = track.length;
  return new Uint8Array([...head, 0x4d, 0x54, 0x72, 0x6b, (len >>> 24) & 255, (len >>> 16) & 255, (len >>> 8) & 255, len & 255, ...track]);
}

// "test:<part>:<seed>:<seconds>.wav" or "test:midi.mid" -> { bytes, type }
export function testFile(ref) {
  if (ref.startsWith('test:midi')) return { bytes: testMidi(), type: 'audio/midi' };
  const [, part, seed, secs] = ref.replace(/\.wav$/, '').split(':');
  return { bytes: testWav(part, Number(seed) || 1, Math.min(60, Number(secs) || 40)), type: 'audio/wav' };
}

export const isTestId = (id) => String(id || '').startsWith('test-');

// A finished "prediction" for a test job, a few seconds after it started (so progress shows like the real thing)
export function testPrediction(gen) {
  const age = (Date.now() - new Date(gen.created_at).getTime()) / 1000;
  if (age < 6) return { id: gen.id, status: 'processing' };
  const kind = gen.kind || gen.mode || 'song';
  const seed = [...gen.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  let output;
  if (kind === 'stems') output = Object.fromEntries(['vocals', 'drums', 'bass', 'other'].map((p) => [p, `test:${p}:${seed}:40.wav`]));
  else if (kind === 'midi') output = 'test:midi.mid';
  else if (kind === 'extend' || kind === 'replace') output = `test:mix:${seed}:20.wav`;
  else output = `test:mix:${seed}:${kind === 'instrumental' || kind === 'sample' ? 30 : 40}.wav`;
  return { id: gen.id, status: 'succeeded', output };
}
