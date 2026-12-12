// Web Audio Music Box Synthesizer ("We Wish You a Merry Christmas")
const NOTE_FREQ = {
  G3: 196.0,
  A3: 220.0,
  B3: 246.94,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  Fs4: 369.99,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  Fs5: 739.99,
  G5: 783.99,
  REST: 0
};

// [note, beats] — 3/4 waltz tempo
const MELODY = [
  ['D4', 1], ['G4', 1], ['G4', 0.5], ['A4', 0.5], ['G4', 0.5], ['Fs4', 0.5],
  ['E4', 1], ['E4', 1], ['E4', 1],
  ['A4', 1], ['A4', 0.5], ['B4', 0.5], ['A4', 0.5], ['G4', 0.5],
  ['Fs4', 1], ['D4', 1], ['D4', 1],
  ['B4', 1], ['B4', 0.5], ['C5', 0.5], ['B4', 0.5], ['A4', 0.5],
  ['G4', 1], ['E4', 1], ['D4', 0.5], ['D4', 0.5],
  ['E4', 1], ['A4', 1], ['Fs4', 1],
  ['G4', 2], ['REST', 1],

  ['D4', 1], ['G4', 1], ['G4', 1], ['G4', 1],
  ['Fs4', 2], ['Fs4', 1],
  ['G4', 1], ['Fs4', 1], ['E4', 1],
  ['D4', 2], ['A4', 1],
  ['B4', 1], ['A4', 0.5], ['G4', 0.5], ['D5', 1],
  ['D4', 1], ['D4', 0.5], ['D4', 0.5], ['E4', 1],
  ['A4', 1], ['Fs4', 1], ['G4', 2],
  ['REST', 1.5]
];

export class MusicBoxAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.isMuted = false;
    this.isPlaying = false;
    this.noteIndex = 0;
    this.timerId = null;
    this.beatMs = 460;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : 0.35;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  playBellNote(freq, durationSec = 0.9, volume = 0.25) {
    if (!this.ctx || !freq || this.isMuted) return;

    const now = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    // Subtle music-box overtone
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);

    const overtoneGain = this.ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.18, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc1.connect(gain);
    osc2.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(this.masterGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + durationSec + 0.05);
    osc2.stop(now + durationSec + 0.05);
  }

  startMelody() {
    this.ensureContext();
    if (this.isPlaying) return;
    this.isPlaying = true;
    this.scheduleNext();
  }

  scheduleNext() {
    if (!this.isPlaying) return;

    const [noteName, beats] = MELODY[this.noteIndex];
    const freq = NOTE_FREQ[noteName];
    if (freq > 0) {
      this.playBellNote(freq, Math.max(0.7, beats * 0.65), 0.24);
      // Soft bass accompaniment on downbeats
      if (this.noteIndex % 4 === 0) {
        this.playBellNote(freq * 0.5, 1.1, 0.08);
      }
    }

    this.noteIndex = (this.noteIndex + 1) % MELODY.length;
    this.timerId = window.setTimeout(() => this.scheduleNext(), beats * this.beatMs);
  }

  playOpenChime() {
    this.ensureContext();
    const chord = [NOTE_FREQ.G4, NOTE_FREQ.B4, NOTE_FREQ.D5, NOTE_FREQ.G5];
    chord.forEach((f, idx) => {
      window.setTimeout(() => this.playBellNote(f, 1.4, 0.22), idx * 90);
    });
  }

  playSparkle() {
    if (this.isMuted) return;
    this.ensureContext();
    const notes = [NOTE_FREQ.D5, NOTE_FREQ.Fs5, NOTE_FREQ.G5];
    const pick = notes[Math.floor(Math.random() * notes.length)];
    this.playBellNote(pick * (1 + Math.random() * 0.08), 0.55, 0.14);
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.isMuted ? 0 : 0.35, this.ctx.currentTime, 0.05);
    }
    return this.isMuted;
  }
}
