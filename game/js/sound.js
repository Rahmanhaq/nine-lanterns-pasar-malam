// Procedural WebAudio sounds — deal, snap, combo chime, win flourish. No audio files.

let ctx = null;
function audio() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, at, dur, type = 'sine', gain = 0.12) {
  const ac = audio(); if (!ac) return;
  const osc = ac.createOscillator(); const g = ac.createGain();
  osc.type = type; osc.frequency.value = freq;
  g.gain.setValueAtTime(gain, ac.currentTime + at);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + at + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(ac.currentTime + at); osc.stop(ac.currentTime + at + dur + 0.02);
}

export const sound = {
  deal() { tone(660, 0, 0.09, 'triangle'); tone(880, 0.07, 0.09, 'triangle'); },
  snap() { tone(220, 0, 0.08, 'square', 0.06); tone(440, 0.03, 0.12, 'triangle'); },
  coin() { tone(1320, 0, 0.08, 'sine'); tone(1760, 0.06, 0.12, 'sine'); },
  combo() { [523, 659, 784].forEach((f, i) => tone(f, i * 0.08, 0.16, 'triangle')); },
  hurt() { tone(160, 0, 0.22, 'sawtooth', 0.07); },
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.13, 0.3, 'triangle', 0.14)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.16, 0.3, 'triangle', 0.1)); },
};
