// Sound from thin air: a little engine that climbs with speed, item
// jingles, a bell that means it. No files, no network — WebAudio only,
// and it stays silent until the player first touches something.

export function makeAudio() {
  let ctx = null, engine = null, engineGain = null;
  const ensure = () => {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      engine = ctx.createOscillator();
      engine.type = 'sawtooth';
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass'; filter.frequency.value = 900;
      engine.connect(filter); filter.connect(engineGain); engineGain.connect(ctx.destination);
      engine.start();
      return true;
    } catch { return false; }
  };
  const tone = (freq, dur, type = 'sine', vol = 0.16, slide = 0, delay = 0) => {
    if (!ensure()) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t0);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  };
  const noise = (dur, vol = 0.12, freq = 1200) => {
    if (!ensure()) return;
    const t0 = ctx.currentTime;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const src = ctx.createBufferSource(); src.buffer = buffer;
    const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq;
    const gain = ctx.createGain(); gain.gain.value = vol;
    src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
    src.start(t0);
  };
  return {
    unlock: ensure,
    engine(speedPct, racing) {
      if (!ctx || !engine) return;
      engine.frequency.value = 55 + speedPct * 165;
      engineGain.gain.value += ((racing ? 0.028 + speedPct * 0.03 : 0) - engineGain.gain.value) * 0.12;
    },
    play(kind) {
      if (kind === 'itembox') { tone(880, 0.12, 'square', 0.08); tone(1320, 0.16, 'square', 0.08, 0, 0.09); }
      else if (kind === 'itemget') [660, 880, 1100].forEach((f, i) => tone(f, 0.14, 'triangle', 0.14, 0, i * 0.07));
      else if (kind === 'spark') tone(1560, 0.09, 'sine', 0.07, 500);
      else if (kind === 'boost' || kind === 'pad' || kind === 'miniturbo') { noise(0.45, 0.10, 700); tone(220, 0.45, 'sawtooth', 0.07, 660); }
      else if (kind === 'spin') tone(700, 0.7, 'square', 0.10, -560);
      else if (kind === 'pop') { noise(0.16, 0.16, 1800); tone(520, 0.18, 'sine', 0.12, -260); }
      else if (kind === 'bell') { tone(1180, 1.1, 'sine', 0.20); tone(1770, 0.8, 'sine', 0.10); tone(590, 1.3, 'sine', 0.12); }
      else if (kind === 'star') [880, 1108, 1318, 1760].forEach((f, i) => tone(f, 0.22, 'triangle', 0.13, 0, i * 0.09));
      else if (kind === 'shield') tone(520, 0.3, 'sine', 0.12, 380);
      else if (kind === 'magnet') tone(340, 0.4, 'sine', 0.12, 520);
      else if (kind === 'slick') tone(300, 0.25, 'sine', 0.10, -160);
      else if (kind === 'go') { tone(880, 0.5, 'square', 0.14); tone(1320, 0.5, 'square', 0.10, 0, 0.02); }
      else if (kind === 'finallap') [784, 988, 1175].forEach((f, i) => tone(f, 0.3, 'triangle', 0.15, 0, i * 0.12));
      else if (kind === 'podium') [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, 0.34, 'triangle', 0.15, 0, i * 0.16));
      else if (kind === 'shrugged') tone(980, 0.12, 'sine', 0.08, 240);
    },
  };
}
