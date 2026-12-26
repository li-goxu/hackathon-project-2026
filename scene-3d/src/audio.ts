let ctx: AudioContext, master: GainNode, noise: AudioBuffer, rain: GainNode;
export function start() {
  if (ctx) {
    void ctx.resume();
    return;
  }
  ctx = new AudioContext();
  master = ctx.createGain();
  master.connect(ctx.destination);
  noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  rain = ctx.createGain();
  rain.gain.value = 0.065;
  rain.connect(master);
  const source = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter();
  source.buffer = noise;
  source.loop = true;
  filter.frequency.value = 1550;
  source.connect(filter).connect(rain);
  source.start();
}
export function mix(muted: boolean, frozen: boolean, mode: number) {
  master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.03);
  rain.gain.setTargetAtTime(
    mode === 2 ? 0 : frozen ? 0.004 : mode === 1 ? 0.022 : 0.096,
    ctx.currentTime,
    0.16,
  );
}
export function sound(type: "wood" | "stone" | "mode") {
  if (!ctx) return;
  const t = ctx.currentTime,
    g = ctx.createGain(),
    tone = ctx.createOscillator();
  const ping = type === "mode",
    wood = type === "wood";
  tone.frequency.setValueAtTime(ping ? 880 : wood ? 143 : 97, t);
  tone.frequency.exponentialRampToValueAtTime(ping ? 1320 : 51, t + 0.08);
  g.gain.setValueAtTime(0.001, t);
  g.gain.linearRampToValueAtTime(
    ping ? 0.045 : 0.12 / (1 + layer * 0.4),
    t + 0.008,
  );
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.27);
  tone.connect(g).connect(master);
  tone.start();
  tone.stop(t + 0.3);
  if (!ping) {
    const src = ctx.createBufferSource(),
      f = ctx.createBiquadFilter();
    f.frequency.value = wood ? 520 : 1850;
    src.buffer = noise;
    src.connect(f).connect(g);
    src.start(t, Math.random() * 3);
    src.stop(t + 0.23);
  }
}

let layer = 0,
  beat = 0,
  timer = 0;
const voices = new Set<OscillatorNode>();
function note(hz: number, delay = 0, len = 1, volume = 0.05, end = hz) {
  const t = ctx.currentTime + delay,
    o = ctx.createOscillator(),
    g = ctx.createGain();
  o.frequency.setValueAtTime(hz, t);
  o.frequency.exponentialRampToValueAtTime(end, t + len * 0.65);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(volume, t + 0.014);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(master);
  voices.add(o);
  o.onended = () => voices.delete(o);
  o.start(t);
  o.stop(t + len);
}
function piano(n: number, d = 0, v = 0.065) {
  const f = 220 * 2 ** (n / 12);
  note(f, d, 3, v);
  note(f * 2.001, d, 1.5, v * 0.29);
  note(f * 3, d, 0.48, v * 0.1);
}
export function score(next: number) {
  if (next === layer) return;
  clearInterval(timer);
  layer = next;
  beat = 0;
  if (!layer) {
    voices.forEach((o) => o.stop());
    return;
  }
  function play() {
    const i = beat++ % 16;
    piano([3, 10, 15, 17, 19, 15, 10, 7, 12, 19, 22, 19, 15, 10, 7, 5][i]);
    if (layer >= 2 && i % 2 === 0) piano([3, 0, -2, -5][i >> 2], 0.02, 0.044);
    if (layer >= 3 && i % 4 === 0) {
      piano([-9, -12, -14, -17][i >> 2]);
      piano([7, 3, 5, 2][i >> 2], 0.12);
    }
  }
  play();
  timer = window.setInterval(play, layer === 4 ? 520 : 810);
}
export function cue(id: number) {
  if (id === 0) {
    [697, 770, 852].forEach((f, i) => {
      note(f, i * 0.17, 0.14);
      note(1209, i * 0.17, 0.14);
    });
    note(440, 0.65, 0.55);
  }
  if (id === 1) {
    note(784);
    note(1046, 0.17);
  }
  if (id === 2) {
    note(620, 0, 0.085, 0.13, 160);
    note(240, 0.23, 0.18, 0.22, 65);
    note(1380, 0.25, 0.17);
  }
  if (id === 3) {
    note(530, 0.25, 0.21, 0.09, 910);
    note(910, 0.44, 0.55, 0.11, 490);
    note(1820, 0.44, 0.4, 0.03, 980);
  }
  if (id === 4) note(94, 0, 2, 0.24, 42);
  if (id === 5)
    [-9, 3, 10, 15, 19, 22, 27].forEach((n, i) => piano(n, i * 0.14));
}
