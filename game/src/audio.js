// Procedural Web Audio: zero assets, all synthesis. Context is created only after a
// user gesture (initAudio wires the first keydown/pointerdown); shot staging never
// touches audio, so headless captures stay silent and deterministic.
let audioCtx = null;
let master = null;
let thrustNodes = null;

export function initAudio(input) {
  if (!input) return;
  const arm = () => {
    if (audioCtx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioCtx = new AC();
      master = audioCtx.createGain();
      master.gain.value = 0.14;
      master.connect(audioCtx.destination);
    } catch (err) {
      audioCtx = null;
    }
  };
  input.onFirstGesture = arm;
}

function tone(freq, dur, type, vol, slideTo) {
  if (!audioCtx || !master) return;
  try {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, audioCtx.currentTime + dur);
    gain.gain.setValueAtTime(vol || 0.5, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start();
    osc.stop(audioCtx.currentTime + dur + 0.05);
  } catch (err) {
    // Audio is cosmetic; never let it break the sim.
  }
}

export function setThrustSound(on) {
  if (!audioCtx || !master) return;
  try {
    if (on && !thrustNodes) {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = 52;
      gain.gain.value = 0.0;
      gain.gain.linearRampToValueAtTime(0.25, audioCtx.currentTime + 0.1);
      osc.connect(gain);
      gain.connect(master);
      osc.start();
      thrustNodes = { osc, gain };
    } else if (!on && thrustNodes) {
      const { osc, gain } = thrustNodes;
      gain.gain.linearRampToValueAtTime(0.0, audioCtx.currentTime + 0.08);
      osc.stop(audioCtx.currentTime + 0.12);
      thrustNodes = null;
    }
  } catch (err) {
    thrustNodes = null;
  }
}

export function playScan() {
  tone(320, 0.5, 'sine', 0.5, 920);
}

export function playDiscovery() {
  tone(523, 0.16, 'triangle', 0.6);
  setTimeout(() => tone(784, 0.28, 'triangle', 0.6), 120);
}

export function playDrill() {
  tone(95, 0.3, 'square', 0.35, 70);
}
