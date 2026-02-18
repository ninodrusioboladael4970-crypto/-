
class AudioService {
  private ctx: AudioContext | null = null;
  private isPlaying: boolean = false;
  private nextNoteTime: number = 0;
  private timerId: number | null = null;
  private bpm = 152; // Slightly faster for more excitement
  private currentStep = 0;
  private masterGain: GainNode | null = null;

  // Patterns: 64 steps (4 bars of 16th notes)
  // Drums: 1: Kick, 2: Snare, 3: Hi-hat, 4: Open Hat
  private drumPattern = [
    1, 3, 2, 3, 1, 3, 2, 4, 1, 3, 2, 3, 1, 1, 2, 4,
    1, 3, 2, 3, 1, 3, 2, 4, 1, 3, 2, 3, 1, 3, 2, 3,
    1, 3, 2, 3, 1, 3, 2, 4, 1, 3, 2, 3, 1, 1, 2, 4,
    1, 3, 2, 3, 1, 3, 2, 4, 1, 3, 2, 4, 1, 4, 2, 2
  ];
  
  // Driving Bass (frequencies in Hz) - Moving between C, Eb, F, G
  private bassPattern = [
    65, 65, 130, 65, 77, 77, 155, 77, 87, 87, 174, 87, 98, 98, 196, 98,
    65, 65, 130, 65, 77, 77, 155, 77, 87, 87, 174, 87, 98, 98, 49, 58,
    65, 65, 130, 65, 77, 77, 155, 77, 87, 87, 174, 87, 98, 98, 196, 98,
    65, 65, 130, 65, 77, 77, 155, 77, 116, 116, 103, 103, 98, 87, 77, 58
  ];

  // Shimmering Arpeggio (High frequency movement)
  private arpPattern = [
    523, 622, 698, 783, 523, 622, 698, 783, 622, 698, 783, 932, 622, 698, 783, 932,
    523, 622, 698, 783, 523, 622, 698, 783, 622, 698, 783, 932, 1046, 0, 0, 0,
    523, 622, 698, 783, 523, 622, 698, 783, 622, 698, 783, 932, 622, 698, 783, 932,
    783, 698, 622, 523, 783, 698, 622, 523, 932, 783, 698, 622, 1046, 0, 0, 0
  ];

  // Lead Melody - Festive & Hooky
  private melodyPattern = [
    523, 0, 0, 523, 622, 0, 698, 0, 783, 0, 932, 0, 783, 0, 0, 0,
    698, 0, 698, 0, 783, 698, 622, 0, 523, 0, 0, 0, 0, 0, 0, 0,
    523, 0, 0, 523, 622, 0, 698, 0, 783, 0, 1046, 0, 932, 0, 0, 0,
    783, 0, 932, 0, 1046, 0, 1244, 0, 1046, 0, 0, 0, 0, 0, 0, 0
  ];

  private init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.25, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }
  }

  private playKick(time: number) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.frequency.setValueAtTime(180, time);
    osc.frequency.exponentialRampToValueAtTime(0.01, time + 0.4);
    gain.gain.setValueAtTime(1, time);
    gain.gain.exponentialRampToValueAtTime(0.01, time + 0.4);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + 0.4);
  }

  private playSnare(time: number) {
    if (!this.ctx || !this.masterGain) return;
    const noise = this.ctx.createBufferSource();
    const bufferSize = this.ctx.sampleRate * 0.15;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1200;
    
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.4, time);
    gain.gain.exponentialRampToValueAtTime(0.01, time + 0.15);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(time);
  }

  private playHiHat(time: number, isOpen: boolean = false) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.value = 10000;
    const gain = this.ctx.createGain();
    const duration = isOpen ? 0.2 : 0.05;
    gain.gain.setValueAtTime(0.08, time);
    gain.gain.exponentialRampToValueAtTime(0.01, time + duration);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + duration);
  }

  private playBass(freq: number, time: number) {
    if (!this.ctx || !this.masterGain || freq === 0) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);
    
    // Acid filter effect
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 15;
    filter.frequency.setValueAtTime(200, time);
    filter.frequency.exponentialRampToValueAtTime(2000, time + 0.1);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.15, time);
    gain.gain.exponentialRampToValueAtTime(0.01, time + 0.2);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + 0.2);
  }

  private playArp(freq: number, time: number) {
    if (!this.ctx || !this.masterGain || freq === 0) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, time);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.05, time);
    gain.gain.exponentialRampToValueAtTime(0.01, time + 0.1);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + 0.1);
  }

  private playLead(freq: number, time: number) {
    if (!this.ctx || !this.masterGain || freq === 0) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    
    // Slight pitch slide for character
    osc.frequency.exponentialRampToValueAtTime(freq * 1.01, time + 0.3);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.2, time);
    gain.gain.exponentialRampToValueAtTime(0.01, time + 0.4);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + 0.4);
  }

  private scheduler() {
    if (!this.ctx) return;
    while (this.nextNoteTime < this.ctx.currentTime + 0.15) {
      const time = this.nextNoteTime;
      
      const drum = this.drumPattern[this.currentStep];
      if (drum === 1) this.playKick(time);
      if (drum === 2) this.playSnare(time);
      if (drum === 3) this.playHiHat(time, false);
      if (drum === 4) this.playHiHat(time, true);
      
      this.playBass(this.bassPattern[this.currentStep], time);
      
      const arpFreq = this.arpPattern[this.currentStep];
      if (arpFreq > 0) this.playArp(arpFreq, time);
      
      const leadFreq = this.melodyPattern[this.currentStep];
      if (leadFreq > 0) this.playLead(leadFreq, time);

      this.advanceStep();
    }
    this.timerId = window.setTimeout(() => this.scheduler(), 25);
  }

  private advanceStep() {
    const secondsPerBeat = 60.0 / this.bpm;
    this.nextNoteTime += 0.25 * secondsPerBeat;
    this.currentStep = (this.currentStep + 1) % 64; // Cycle through 4 full bars
  }

  public toggle() {
    this.init();
    if (!this.ctx) return;

    if (this.isPlaying) {
      if (this.timerId) clearTimeout(this.timerId);
      this.isPlaying = false;
      this.ctx.suspend();
    } else {
      this.ctx.resume();
      this.isPlaying = true;
      this.nextNoteTime = this.ctx.currentTime;
      this.scheduler();
    }
    return this.isPlaying;
  }

  public stop() {
    if (this.timerId) clearTimeout(this.timerId);
    this.isPlaying = false;
  }
}

export const audioService = new AudioService();
