// Retro 8-bit Audio System using Web Audio API
let audioContext = null;
let masterGain = null;
let soundEnabled = true;
let musicEnabled = true;
let currentMusic = null;

// Initialize audio context on first user interaction
export const initAudio = () => {
  if (audioContext) return;
  audioContext = new (window.AudioContext || window.webkitAudioContext)();
  masterGain = audioContext.createGain();
  masterGain.connect(audioContext.destination);
  masterGain.gain.value = 0.3;
};

// Resume audio context if suspended (required for mobile)
export const resumeAudio = () => {
  if (audioContext && audioContext.state === 'suspended') {
    audioContext.resume();
  }
};

// Toggle sound effects
export const toggleSound = () => {
  soundEnabled = !soundEnabled;
  return soundEnabled;
};

// Toggle music
export const toggleMusic = () => {
  musicEnabled = !musicEnabled;
  if (!musicEnabled && currentMusic) {
    stopMusic();
  }
  return musicEnabled;
};

// Get current states
export const isSoundEnabled = () => soundEnabled;
export const isMusicEnabled = () => musicEnabled;

// Generate a simple beep/tone
const playTone = (frequency, duration, type = 'square', volume = 0.3) => {
  if (!soundEnabled || !audioContext) return;
  resumeAudio();

  const osc = audioContext.createOscillator();
  const gain = audioContext.createGain();

  osc.type = type;
  osc.frequency.value = frequency;

  gain.gain.setValueAtTime(volume, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);

  osc.connect(gain);
  gain.connect(masterGain);

  osc.start();
  osc.stop(audioContext.currentTime + duration);
};

// Play noise (for explosions, etc)
const playNoise = (duration, volume = 0.2) => {
  if (!soundEnabled || !audioContext) return;
  resumeAudio();

  const bufferSize = audioContext.sampleRate * duration;
  const buffer = audioContext.createBuffer(1, bufferSize, audioContext.sampleRate);
  const data = buffer.getChannelData(0);

  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }

  const source = audioContext.createBufferSource();
  const gain = audioContext.createGain();

  source.buffer = buffer;
  gain.gain.setValueAtTime(volume, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);

  source.connect(gain);
  gain.connect(masterGain);

  source.start();
};

// Sound Effects Library
export const sounds = {
  // UI sounds
  tap: () => playTone(800, 0.05, 'square', 0.2),
  select: () => playTone(600, 0.08, 'square', 0.2),
  back: () => playTone(400, 0.1, 'square', 0.15),

  // Game sounds
  jump: () => {
    playTone(200, 0.1, 'square', 0.25);
    setTimeout(() => playTone(400, 0.1, 'square', 0.2), 50);
  },

  land: () => playTone(150, 0.08, 'square', 0.2),

  collect: () => {
    playTone(523, 0.06, 'square', 0.25);
    setTimeout(() => playTone(659, 0.06, 'square', 0.25), 60);
  },

  point: () => playTone(880, 0.08, 'square', 0.2),

  hit: () => playNoise(0.1, 0.3),

  explosion: () => {
    playNoise(0.3, 0.4);
    playTone(100, 0.2, 'sawtooth', 0.2);
  },

  shoot: () => {
    playTone(200, 0.05, 'square', 0.2);
    playTone(150, 0.05, 'square', 0.15);
  },

  powerUp: () => {
    const notes = [523, 659, 784, 1047];
    notes.forEach((n, i) => setTimeout(() => playTone(n, 0.1, 'square', 0.2), i * 50));
  },

  gameOver: () => {
    const notes = [392, 349, 330, 262];
    notes.forEach((n, i) => setTimeout(() => playTone(n, 0.2, 'square', 0.25), i * 150));
  },

  victory: () => {
    const notes = [523, 659, 784, 1047, 784, 1047];
    notes.forEach((n, i) => setTimeout(() => playTone(n, 0.1, 'square', 0.25), i * 80));
  },

  levelUp: () => {
    const notes = [392, 523, 659, 784];
    notes.forEach((n, i) => setTimeout(() => playTone(n, 0.08, 'square', 0.22), i * 60));
  },

  move: () => playTone(300, 0.03, 'square', 0.1),

  rotate: () => playTone(500, 0.05, 'square', 0.15),

  drop: () => playTone(200, 0.1, 'triangle', 0.2),

  clear: () => {
    playTone(523, 0.08, 'square', 0.2);
    setTimeout(() => playTone(784, 0.08, 'square', 0.2), 80);
  },

  wrong: () => {
    playTone(200, 0.15, 'sawtooth', 0.2);
    setTimeout(() => playTone(150, 0.2, 'sawtooth', 0.2), 100);
  },

  correct: () => {
    playTone(523, 0.08, 'square', 0.2);
    setTimeout(() => playTone(659, 0.1, 'square', 0.2), 80);
  },

  flip: () => playTone(600, 0.05, 'square', 0.15),

  match: () => {
    playTone(523, 0.08, 'square', 0.2);
    setTimeout(() => playTone(784, 0.1, 'square', 0.2), 100);
  },

  pop: () => {
    playTone(800, 0.05, 'square', 0.2);
    playNoise(0.05, 0.15);
  },

  whack: () => {
    playNoise(0.08, 0.25);
    playTone(300, 0.05, 'square', 0.2);
  },

  countdown: () => playTone(440, 0.15, 'square', 0.2),

  start: () => {
    playTone(523, 0.1, 'square', 0.25);
    setTimeout(() => playTone(659, 0.1, 'square', 0.25), 100);
    setTimeout(() => playTone(784, 0.15, 'square', 0.25), 200);
  },

  swipe: () => playTone(400, 0.04, 'triangle', 0.15),
};

// Background music patterns
const musicPatterns = {
  arcade: {
    tempo: 140,
    notes: [
      { n: 262, d: 0.5 }, { n: 330, d: 0.5 }, { n: 392, d: 0.5 }, { n: 523, d: 0.5 },
      { n: 392, d: 0.5 }, { n: 330, d: 0.5 }, { n: 262, d: 1 },
      { n: 294, d: 0.5 }, { n: 349, d: 0.5 }, { n: 440, d: 0.5 }, { n: 587, d: 0.5 },
      { n: 440, d: 0.5 }, { n: 349, d: 0.5 }, { n: 294, d: 1 },
    ]
  },
  chill: {
    tempo: 100,
    notes: [
      { n: 262, d: 1 }, { n: 330, d: 1 }, { n: 392, d: 1 }, { n: 330, d: 1 },
      { n: 349, d: 1 }, { n: 294, d: 1 }, { n: 262, d: 2 },
    ]
  },
  intense: {
    tempo: 160,
    notes: [
      { n: 196, d: 0.25 }, { n: 196, d: 0.25 }, { n: 392, d: 0.5 }, { n: 370, d: 0.5 },
      { n: 349, d: 0.25 }, { n: 349, d: 0.25 }, { n: 330, d: 0.5 }, { n: 294, d: 0.5 },
      { n: 262, d: 0.25 }, { n: 262, d: 0.25 }, { n: 294, d: 0.5 }, { n: 330, d: 0.5 },
      { n: 349, d: 0.5 }, { n: 392, d: 0.5 }, { n: 330, d: 1 },
    ]
  },
  puzzle: {
    tempo: 90,
    notes: [
      { n: 523, d: 0.5 }, { n: 494, d: 0.5 }, { n: 440, d: 0.5 }, { n: 392, d: 0.5 },
      { n: 440, d: 1 }, { n: 494, d: 0.5 }, { n: 523, d: 0.5 },
      { n: 587, d: 0.5 }, { n: 523, d: 0.5 }, { n: 494, d: 0.5 }, { n: 440, d: 0.5 },
      { n: 392, d: 2 },
    ]
  }
};

let musicTimeout = null;

// Play background music loop
export const playMusic = (pattern = 'arcade') => {
  if (!musicEnabled || !audioContext) return;
  stopMusic();

  const music = musicPatterns[pattern] || musicPatterns.arcade;
  const beatDuration = 60 / music.tempo;
  let noteIndex = 0;

  const playNext = () => {
    if (!musicEnabled) return;

    const note = music.notes[noteIndex];
    playTone(note.n, note.d * beatDuration * 0.9, 'square', 0.12);

    noteIndex = (noteIndex + 1) % music.notes.length;
    musicTimeout = setTimeout(playNext, note.d * beatDuration * 1000);
  };

  currentMusic = pattern;
  playNext();
};

// Stop background music
export const stopMusic = () => {
  if (musicTimeout) {
    clearTimeout(musicTimeout);
    musicTimeout = null;
  }
  currentMusic = null;
};

export default { initAudio, sounds, playMusic, stopMusic, toggleSound, toggleMusic, isSoundEnabled, isMusicEnabled };
