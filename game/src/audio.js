// Tiny WebAudio synth: no audio files, all sounds generated at runtime.
// Snap on break, thud on hard impact, chime on win. Silent until first input.
let ctx = null;
function audio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  return ctx;
}
function blip(freq, dur, type, gain) {
  const ac = audio();
  if (!ac) return;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(gain, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  o.connect(g); g.connect(ac.destination);
  o.start(); o.stop(ac.currentTime + dur);
}
export const sfx = {
  snap() { blip(180, 0.12, 'sawtooth', 0.12); },
  thud() { blip(70, 0.15, 'sine', 0.2); },
  place() { blip(520, 0.06, 'triangle', 0.08); },
  win() { [523, 659, 784].forEach((f, i) => setTimeout(() => blip(f, 0.25, 'triangle', 0.15), i * 120)); },
  lose() { [330, 262, 196].forEach((f, i) => setTimeout(() => blip(f, 0.25, 'sine', 0.12), i * 130)); },
};
