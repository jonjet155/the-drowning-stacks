// Tiny WebAudio feedback: clicks, a brass clunk, a wrong-code buzz. No audio files.

let audioContext = null;

function tone(frequency, seconds, type = 'sine', gainValue = 0.05) {
  try {
    audioContext ??= new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    osc.type = type;
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(gainValue, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + seconds);
    osc.connect(gain).connect(audioContext.destination);
    osc.start();
    osc.stop(audioContext.currentTime + seconds);
  } catch { /* sound is optional */ }
}

export const playClick = () => tone(660, 0.07, 'triangle');
export const playUnlock = () => { tone(392, 0.12, 'triangle'); setTimeout(() => tone(587, 0.18, 'triangle'), 90); };
export const playBuzz = () => tone(140, 0.28, 'sawtooth', 0.04);
export const playSplash = () => tone(220, 0.3, 'sine', 0.03);
