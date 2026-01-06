import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Pause, Volume2, VolumeX, Settings, Info, RotateCcw, Star, Timer, BookOpen, Zap, X, Music, Sliders } from 'lucide-react';
import { useSwipeable } from 'react-swipeable';

// ============================================
// MUSICAL CONSTANTS & TYPES
// ============================================

interface ChordDefinition {
  name: string;
  intervals: number[];
  symbol: string;
  category: string;
}

const CHORD_THEORY: ChordDefinition[] = [
  { name: "Major", intervals: [0, 4, 7], symbol: "", category: "Basic" },
  { name: "Minor", intervals: [0, 3, 7], symbol: "m", category: "Basic" },
  { name: "Diminished", intervals: [0, 3, 6], symbol: "°", category: "Basic" },
  { name: "Augmented", intervals: [0, 4, 8], symbol: "+", category: "Basic" },
  { name: "Major 7th", intervals: [0, 4, 7, 11], symbol: "maj7", category: "Seventh" },
  { name: "Dominant 7th", intervals: [0, 4, 7, 10], symbol: "7", category: "Seventh" },
  { name: "Minor 7th", intervals: [0, 3, 7, 10], symbol: "m7", category: "Seventh" },
  { name: "Suspended 4th", intervals: [0, 5, 7], symbol: "sus4", category: "Suspended" },
];

interface GuitarString {
  note: string;
  openFreq: number;
  frets: { note: string; frequency: number }[];
}

interface Chord {
  name: string;
  positions: { string: number; fret: number }[];
}

interface ChordProgression {
  name: string;
  chords: number[]; // Indices of chords in the main chord array
  tempoMultiplier: number;
}

const COMMON_PROGRESSIONS: ChordProgression[] = [
  { name: "I-IV-V-I (Classic)", chords: [0, 1, 2, 0], tempoMultiplier: 1 }, // G-C-D-G
  { name: "I-V-vi-IV (Pop)", chords: [0, 2, 3, 1], tempoMultiplier: 1 },    // G-D-Em-C
  { name: "ii-V-I (Jazz)", chords: [4, 2, 0], tempoMultiplier: 1 },         // Am-D-G
  { name: "I-vi-IV-V (50s)", chords: [0, 3, 1, 2], tempoMultiplier: 1 }     // G-Em-C-D
];

interface AudioState {
  context: AudioContext | null;
  gainNode: GainNode | null;
  compressor: DynamicsCompressorNode | null;
  reverb: ConvolverNode | null;
  reverbGain: GainNode | null;
}

// ============================================
// COMPONENT
// ============================================

const InteractiveGuitar: React.FC = () => {
  // --- STATE ---
  const [activeNotes, setActiveNotes] = useState<Set<string>>(new Set());
  const [volume, setVolume] = useState(0.5);
  const [isMuted, setIsMuted] = useState(false);
  const [panelPosition, setPanelPosition] = useState<'left' | 'right' | null>(null);

  // Playback State
  const [isPlayingDemo, setIsPlayingDemo] = useState(false);
  const [currentProgressionIndex, setCurrentProgressionIndex] = useState(0); // Index in COMMON_PROGRESSIONS
  const [currentChordIndex, setCurrentChordIndex] = useState(-1); // Index in the specific progression sequence
  const [tempo, setTempo] = useState(100);
  const [metronomeActive, setMetronomeActive] = useState(false);

  // Guitar Configuration
  const [heldChord, setHeldChord] = useState<number | null>(null);
  const [currentChord, setCurrentChord] = useState({ name: "", notes: [] as string[], intervals: [] as string[] });
  const [waveform, setWaveform] = useState<OscillatorType>('sawtooth');
  const [reverbLevel, setReverbLevel] = useState(0.3);
  const [isDistortion, setIsDistortion] = useState(false);

  // Visual Feedback
  const [strumDirection, setStrumDirection] = useState<'down' | 'up' | null>(null);
  const [highlightedNotes, setHighlightedNotes] = useState<string[]>([]);
  const [showPick, setShowPick] = useState(false);
  const [pickPosition, setPickPosition] = useState(0);

  // Refs
  const audioState = useRef<AudioState>({ context: null, gainNode: null, compressor: null, reverb: null, reverbGain: null });
  const oscillators = useRef<Map<string, OscillatorNode>>(new Map());
  const activeNoteKeysByString = useRef<Map<number, string>>(new Map());
  const guitarRef = useRef<HTMLDivElement>(null);
  const demoTimeouts = useRef<NodeJS.Timeout[]>([]);
  const metronomeInterval = useRef<NodeJS.Timeout | null>(null);

  // --- DATA DEFINITIONS ---

  // Fret Calculation (Logarithmic)
  // fn = f0 * 2^(n/12)
  const generateFrets = (baseFreq: number, count: number = 20) => {
    return Array.from({ length: count }, (_, i) => {
      const freq = baseFreq * Math.pow(2, i / 12);
      const notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
      // Determine note index based on frequency (approximate)
      const midiNum = Math.round(12 * Math.log2(freq / 440) + 69);
      const note = notes[midiNum % 12];
      return { note, frequency: freq };
    });
  };

  const strings: GuitarString[] = [
    { note: 'E', openFreq: 82.41, frets: generateFrets(82.41) }, // Low E
    { note: 'A', openFreq: 110.00, frets: generateFrets(110.00) },
    { note: 'D', openFreq: 146.83, frets: generateFrets(146.83) },
    { note: 'G', openFreq: 196.00, frets: generateFrets(196.00) },
    { note: 'B', openFreq: 246.94, frets: generateFrets(246.94) },
    { note: 'E', openFreq: 329.63, frets: generateFrets(329.63) }  // High E
  ];

  const chords: Chord[] = [
    { name: "G", positions: [{ string: 0, fret: 3 }, { string: 1, fret: 2 }, { string: 5, fret: 3 }] },
    { name: "C", positions: [{ string: 1, fret: 3 }, { string: 2, fret: 2 }, { string: 4, fret: 1 }] },
    { name: "D", positions: [{ string: 1, fret: 2 }, { string: 2, fret: 2 }, { string: 3, fret: 3 }, { string: 4, fret: 3 }] },
    { name: "Em", positions: [{ string: 1, fret: 2 }, { string: 2, fret: 2 }] },
    { name: "Am", positions: [{ string: 1, fret: 2 }, { string: 2, fret: 2 }, { string: 3, fret: 2 }] },
    { name: "F", positions: [{ string: 0, fret: 1 }, { string: 1, fret: 1 }, { string: 2, fret: 3 }, { string: 3, fret: 3 }, { string: 4, fret: 2 }, { string: 5, fret: 1 }] },
    { name: "A", positions: [{ string: 2, fret: 2 }, { string: 3, fret: 2 }, { string: 4, fret: 2 }] },
    { name: "E", positions: [{ string: 1, fret: 2 }, { string: 2, fret: 2 }, { string: 3, fret: 1 }] }
  ];

  // Visual Fret Spacing
  // distance from nut = scale * (1 - (1/2)^(fret/12))
  const calculateFretPositions = (numFrets: number = 20) => {
    const scaleLength = 1; // Normalized to 1
    const positions: number[] = [0];
    for (let i = 1; i <= numFrets; i++) {
      // Correct formula: d = s - (s / 2^(n/12))
      // position = d / s = 1 - 1/2^(n/12)
      const pos = 1 - (1 / Math.pow(2, i / 12));
      positions.push(pos);
    }
    return positions;
  };
  const fretPositions = calculateFretPositions(15); // Show first 15 frets

  // --- AUDIO ENGINE ---

  useEffect(() => {
    const initAudio = async () => {
      try {
        const Ctx = (window.AudioContext || (window as any).webkitAudioContext);
        const context = new Ctx();
        const gainNode = context.createGain();
        const compressor = context.createDynamicsCompressor();
        const reverb = context.createConvolver();
        const reverbGain = context.createGain();

        // Create impulse response for reverb
        const sampleRate = context.sampleRate;
        const length = sampleRate * 2.0; // 2 seconds
        const impulse = context.createBuffer(2, length, sampleRate);
        for (let channel = 0; channel < 2; channel++) {
          const channelData = impulse.getChannelData(channel);
          for (let i = 0; i < length; i++) {
            channelData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 2);
          }
        }
        reverb.buffer = impulse;

        // Connect nodes
        // Source -> Gain -> Compressor -> Destination
        //        -> ReverbGain -> Reverb -> Destination
        gainNode.connect(compressor);
        compressor.connect(context.destination);

        gainNode.connect(reverbGain);
        reverbGain.connect(reverb);
        reverb.connect(context.destination);

        gainNode.gain.value = volume;
        reverbGain.gain.value = reverbLevel;

        audioState.current = { context, gainNode, compressor, reverb, reverbGain };

        // Resume on interaction
        const resume = () => { if (context.state === 'suspended') context.resume(); };
        document.addEventListener('click', resume, { once: true });
        document.addEventListener('touchstart', resume, { once: true });

      } catch (e) { console.error("Audio init failed", e); }
    };
    initAudio();
    return () => { audioState.current.context?.close(); };
  }, []);

  useEffect(() => {
    if (audioState.current.gainNode) audioState.current.gainNode.gain.value = isMuted ? 0 : volume;
  }, [volume, isMuted]);

  useEffect(() => {
    if (audioState.current.reverbGain && audioState.current.context)
      audioState.current.reverbGain.gain.setValueAtTime(reverbLevel, audioState.current.context.currentTime);
  }, [reverbLevel]);

  // Metronome
  useEffect(() => {
    if (metronomeActive) {
      const intervalMs = 60000 / tempo;
      metronomeInterval.current = setInterval(playClick, intervalMs);
    } else {
      if (metronomeInterval.current) clearInterval(metronomeInterval.current);
    }
    return () => { if (metronomeInterval.current) clearInterval(metronomeInterval.current); };
  }, [metronomeActive, tempo]);

  const playClick = () => {
    if (!audioState.current.context) return;
    const ctx = audioState.current.context;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.setValueAtTime(1000, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1, ctx.currentTime + 0.1);
    gain.gain.setValueAtTime(0.5, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
    osc.start();
    osc.stop(ctx.currentTime + 0.1);
  };

  const playNote = useCallback((freq: number, stringIdx: number, fretIdx: number, type: 'pluck' | 'strum' = 'pluck', velocity: number = 1.0) => {
    if (!audioState.current.context || !audioState.current.gainNode) return;

    // Resume context if suspended
    if (audioState.current.context.state === 'suspended') audioState.current.context.resume();

    const ctx = audioState.current.context;
    const now = ctx.currentTime;
    const noteKey = `${stringIdx}-${fretIdx}`;

    // Stop existing note on this string
    const existingKey = activeNoteKeysByString.current.get(stringIdx);
    if (existingKey) {
      const osc = oscillators.current.get(existingKey);
      if (osc) try { osc.stop(); } catch (e) { }
      oscillators.current.delete(existingKey);
      activeNoteKeysByString.current.delete(stringIdx);
      setActiveNotes(prev => {
        const next = new Set(prev);
        next.delete(existingKey);
        return next;
      });
    }

    // Oscillators
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = waveform;
    osc.frequency.value = freq;

    // Filter - brighter for harder velocity/lower strings
    filter.type = 'lowpass';
    const brightness = 2000 + (velocity * 3000);
    filter.frequency.setValueAtTime(brightness, now);
    filter.frequency.exponentialRampToValueAtTime(freq * 2, now + 1.5);

    // Distortion node (soft clipping) if enabled
    let dest: AudioNode = audioState.current.gainNode;
    if (isDistortion) {
      const dist = ctx.createWaveShaper();
      dist.curve = makeDistortionCurve(400); // Amount
      dist.oversample = '4x';
      dist.connect(audioState.current.gainNode);
      dest = dist;
    }

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    // Envelope
    const attack = type === 'strum' ? 0.005 + (Math.random() * 0.01) : 0.01;
    const decay = 0.3;
    const sustain = 0.5;
    const release = 1.5;

    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(velocity * (isDistortion ? 0.4 : 1.0), now + attack);
    gain.gain.exponentialRampToValueAtTime(velocity * sustain, now + attack + decay);
    gain.gain.exponentialRampToValueAtTime(0.001, now + attack + decay + release);

    osc.start(now);
    osc.stop(now + attack + decay + release);

    // Track active note
    oscillators.current.set(noteKey, osc);
    activeNoteKeysByString.current.set(stringIdx, noteKey);
    setActiveNotes(prev => new Set(prev).add(noteKey));

    setTimeout(() => {
      setActiveNotes(prev => {
        const next = new Set(prev);
        next.delete(noteKey);
        return next;
      });
    }, (attack + decay + release) * 1000);

  }, [waveform, isDistortion]);

  // Distortion Curve Generator
  const makeDistortionCurve = (amount: number) => {
    const k = typeof amount === 'number' ? amount : 50;
    const n_samples = 44100;
    const curve = new Float32Array(n_samples);
    const deg = Math.PI / 180;
    for (let i = 0; i < n_samples; ++i) {
      const x = i * 2 / n_samples - 1;
      curve[i] = (3 + k) * x * 20 * deg / (Math.PI + k * Math.abs(x));
    }
    return curve;
  };

  const handleStrum = useCallback((direction: 'down' | 'up' = 'down') => {
    setStrumDirection(direction);
    setShowPick(true);
    setTimeout(() => setShowPick(false), 300);

    const stringOrder = direction === 'down' ? [0, 1, 2, 3, 4, 5] : [5, 4, 3, 2, 1, 0];
    const baseDelay = 30; // ms

    stringOrder.forEach((stringIdx, i) => {
      setTimeout(() => {
        // Determine note frequency
        // 1. Check if held in chord
        let fretIdx = 0;
        if (activeNoteKeysByString.current.has(stringIdx)) {
          // If explicitly held by "Apply Chord", get that fret
          const key = activeNoteKeysByString.current.get(stringIdx)!;
          fretIdx = parseInt(key.split('-')[1]);
        } else if (heldChord !== null) {
          // Fallback: check chord definitions
          const pos = chords[heldChord].positions.find(p => p.string === stringIdx);
          if (pos) fretIdx = pos.fret;
        }

        // Mute strings not in chord if strict? No, usually open strings ring. 
        // Check if string should be muted (e.g. X in tabs). For now assume open.

        const freq = strings[stringIdx].frets[fretIdx].frequency;
        // Velocity variation
        const velocity = 0.7 + (Math.random() * 0.3); // Humanize
        playNote(freq, stringIdx, fretIdx, 'strum', velocity);
      }, baseDelay * i);
    });
  }, [heldChord, playNote]);

  // --- LOGIC ---

  const applyChord = (index: number) => {
    // Clear previous
    activeNoteKeysByString.current.clear();
    oscillators.current.forEach(o => o.stop());
    oscillators.current.clear();
    setActiveNotes(new Set());

    setHeldChord(index);
    const chord = chords[index];

    // Set active positions
    chord.positions.forEach(pos => {
      const key = `${pos.string}-${pos.fret}`;
      activeNoteKeysByString.current.set(pos.string, key);
      setActiveNotes(prev => new Set(prev).add(key));
    });

    // Update display
    setCurrentChord({
      name: chord.name,
      notes: [], // TODO: calculate notes
      intervals: []
    });
  };

  const toggleProgression = useCallback(() => {
    if (isPlayingDemo) {
      setIsPlayingDemo(false);
      demoTimeouts.current.forEach(t => clearTimeout(t));
      demoTimeouts.current = [];
      return;
    }

    setIsPlayingDemo(true);
    const progression = COMMON_PROGRESSIONS[currentProgressionIndex];
    let step = 0;

    const playStep = () => {
      if (step >= progression.chords.length) step = 0;
      const chordIdx = progression.chords[step];
      applyChord(chordIdx);
      handleStrum('down');

      // Schedule next
      const duration = (60000 / tempo) * 2; // 2 beats per chord
      const timeout = setTimeout(() => {
        step++;
        if (isPlayingDemo) playStep(); // Check flag? Closure might capture old state.
        // Better to use ref for isPlaying or check state in effect
        playStep();
      }, duration);
      demoTimeouts.current.push(timeout);
    };

    // Need to handle loop in a way that respects the stop flag
    // Re-implementing with useEffect might be cleaner for loop
  }, [isPlayingDemo, currentProgressionIndex, tempo, handleStrum]);

  // Better loop for progression
  useEffect(() => {
    if (!isPlayingDemo) {
      demoTimeouts.current.forEach(clearTimeout);
      return;
    }

    const progression = COMMON_PROGRESSIONS[currentProgressionIndex];
    let step = 0;

    const loop = () => {
      const chordIdx = progression.chords[step];
      setCurrentChordIndex(chordIdx); // For visual feedback
      applyChord(chordIdx);
      handleStrum('down');

      const duration = (60000 / tempo) * 2; // Simple 2-beat duration
      const id = setTimeout(() => {
        step = (step + 1) % progression.chords.length;
        loop();
      }, duration);
      demoTimeouts.current.push(id);
    };

    loop();

    return () => demoTimeouts.current.forEach(clearTimeout);
  }, [isPlayingDemo, currentProgressionIndex, tempo]);


  // Swipe Gestures
  const handlers = useSwipeable({
    onSwipedDown: () => handleStrum('down'),
    onSwipedUp: () => handleStrum('up'),
    trackMouse: true
  });

  // --- RENDER ---
  return (
    <div className="relative w-full max-w-6xl mx-auto p-2 sm:p-4 select-none">

      {/* HEADER CONTROLS */}
      <div className="flex flex-wrap items-center justify-between mb-4 gap-4 bg-black/40 p-3 rounded-xl border border-amber-900/30 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <Settings
            className="text-amber-400 cursor-pointer hover:text-white transition-colors"
            onClick={() => setPanelPosition('left')}
          />
          <div className="flex flex-col">
            <h2 className="text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-orange-500">
              Studio Guitar
            </h2>
            <div className="flex items-center gap-2 text-xs text-amber-200/60">
              <span>{volume > 0 ? 'Stereo Output' : 'Muted'}</span>
              <span>•</span>
              <span>{waveform.charAt(0).toUpperCase() + waveform.slice(1)}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsPlayingDemo(!isPlayingDemo)}
            className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold transition-all ${isPlayingDemo
              ? 'bg-red-500 hover:bg-red-600 text-white shadow-[0_0_15px_rgba(239,68,68,0.5)]'
              : 'bg-amber-500 hover:bg-amber-400 text-black shadow-[0_0_15px_rgba(245,158,11,0.5)]'
              }`}
          >
            {isPlayingDemo ? <Pause size={16} /> : <Play size={16} />}
            {isPlayingDemo ? 'Stop Loop' : 'Play Loop'}
          </button>
          <div className="h-8 w-[1px] bg-white/20 mx-2" />
          <Volume2
            className={`cursor-pointer transition-colors ${isMuted ? 'text-red-400' : 'text-amber-400'}`}
            onClick={() => setIsMuted(!isMuted)}
          />
        </div>
      </div>

      {/* SETTINGS PANEL (Drawer) */}
      <AnimatePresence>
        {panelPosition === 'left' && (
          <motion.div
            initial={{ x: -300, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -300, opacity: 0 }}
            className="absolute top-0 left-0 z-50 h-full w-[280px] bg-zinc-900/95 border-r border-amber-500/30 p-6 shadow-2xl backdrop-blur-xl"
          >
            <div className="flex justify-between items-center mb-6 border-b border-white/10 pb-4">
              <h3 className="text-amber-400 font-bold flex items-center gap-2">
                <Sliders size={18} /> Configuration
              </h3>
              <X className="text-white/50 cursor-pointer hover:text-white" onClick={() => setPanelPosition(null)} />
            </div>

            <div className="space-y-6">
              {/* Tempo */}
              <div>
                <div className="flex justify-between text-xs text-amber-200 mb-2">
                  <span>Tempo</span>
                  <span>{tempo} BPM</span>
                </div>
                <input
                  type="range" min="60" max="200" value={tempo}
                  onChange={(e) => setTempo(Number(e.target.value))}
                  className="w-full accent-amber-500 h-1 bg-white/10 rounded-full"
                />
              </div>

              {/* Reverb */}
              <div>
                <div className="flex justify-between text-xs text-amber-200 mb-2">
                  <span>Reverb (Space)</span>
                  <span>{Math.round(reverbLevel * 100)}%</span>
                </div>
                <input
                  type="range" min="0" max="1" step="0.01" value={reverbLevel}
                  onChange={(e) => setReverbLevel(Number(e.target.value))}
                  className="w-full accent-blue-500 h-1 bg-white/10 rounded-full"
                />
              </div>

              {/* Tone */}
              <div>
                <label className="text-xs text-amber-200 mb-2 block">Pickup Tone</label>
                <div className="grid grid-cols-2 gap-2">
                  {['sine', 'square', 'sawtooth', 'triangle'].map(w => (
                    <button
                      key={w}
                      onClick={() => setWaveform(w as OscillatorType)}
                      className={`text-xs py-2 rounded-md border ${waveform === w
                        ? 'border-amber-500 bg-amber-500/20 text-white'
                        : 'border-white/10 text-white/50 hover:border-white/30'
                        }`}
                    >
                      {w.charAt(0).toUpperCase() + w.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Distortion Switch */}
              <div className="flex items-center justify-between">
                <span className="text-xs text-amber-200">Overdrive / Distortion</span>
                <button
                  onClick={() => setIsDistortion(!isDistortion)}
                  className={`w-10 h-5 rounded-full relative transition-colors ${isDistortion ? 'bg-red-500' : 'bg-white/20'}`}
                >
                  <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${isDistortion ? 'left-6' : 'left-1'}`} />
                </button>
              </div>

              {/* Progression Selector */}
              <div>
                <label className="text-xs text-amber-200 mb-2 block">Auto-Play Style</label>
                <select
                  value={currentProgressionIndex}
                  onChange={(e) => setCurrentProgressionIndex(Number(e.target.value))}
                  className="w-full bg-black/50 border border-amber-900/50 rounded-md text-amber-100 text-sm p-2 outline-none focus:border-amber-500"
                >
                  {COMMON_PROGRESSIONS.map((p, i) => (
                    <option key={i} value={i}>{p.name}</option>
                  ))}
                </select>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* GUITAR VISUAL CONTAINER */}
      <div
        {...handlers}
        ref={guitarRef}
        className="relative h-[320px] sm:h-[400px] w-full bg-[#1a1510] rounded-2xl shadow-2xl overflow-hidden border border-[#3d2c1e]"
      >
        {/* Wood Texture Background */}
        <div className="absolute inset-0 opacity-40 bg-[url('https://www.transparenttextures.com/patterns/wood-pattern.png')] grayscale mix-blend-overlay pointer-events-none" />

        {/* 1. GUITAR BODY (Right side) */}
        <div className="absolute top-1/2 right-[-10%] translate-y-[-50%] w-[55%] h-[120%] z-10 pointer-events-none">
          {/* Main Body Shape - Curved gradients for depth */}
          <div className="w-full h-full bg-gradient-to-l from-[#5D4037] via-[#8D6E63] to-[#3E2723] rounded-[40%] shadow-[inset_10px_0_50px_rgba(0,0,0,0.8)] border-l-4 border-[#251810]" />

          {/* Sound Hole */}
          <div className="absolute top-1/2 left-[15%] translate-y-[-50%] w-[180px] h-[180px] bg-[#1a0f0a] rounded-full shadow-[inset_5px_5px_20px_rgba(0,0,0,0.9)] border-[8px] border-[#3E2723] z-20">
            <div className="absolute inset-0 border-[2px] border-[#D7CCC8]/20 rounded-full" />
            <div className="absolute inset-[-15px] border-[5px] border-[#5D4037]/50 rounded-full z-[-1]" />
          </div>

          {/* Bridge */}
          <div className="absolute top-1/2 right-[25%] translate-y-[-50%] w-[40px] h-[160px] bg-[#281812] rounded-md shadow-lg z-30 flex flex-col justify-evenly py-4 border-r-2 border-[#150d09]">
            {strings.map((_, i) => (
              <div key={i} className="w-full h-2 bg-white/10 rounded-full mx-auto" />
            ))}
          </div>
        </div>

        {/* 2. NECK (Left to Center) */}
        <div className="absolute top-1/2 left-0 translate-y-[-50%] w-[85%] h-[120px] z-20">
          {/* Fretboard Wood */}
          <div className="absolute inset-0 bg-[#2b211b] shadow-xl border-y-[6px] border-[#1a120e]">
            {/* Wood grain overlay */}
            <div className="absolute inset-0 opacity-10 bg-repeat-x bg-[length:20px_100%]" style={{ backgroundImage: 'linear-gradient(90deg, #000 1px, transparent 1px)' }} />
          </div>

          {/* Frets */}
          {fretPositions.map((pos, i) => (
            <div
              key={i}
              className="absolute top-0 bottom-0 w-[4px] bg-gradient-to-b from-[#cfd8dc] via-[#90a4ae] to-[#607d8b] shadow-md z-30"
              style={{ left: `${pos * 100}%` }}
            >
              {/* Fret Markers (Dots) */}
              {[3, 5, 7, 9, 15, 17, 19, 21].includes(i + 1) && (
                <div className="absolute top-1/2 left-1/2 translate-x-[-50%] translate-y-[-50%] w-4 h-4 bg-[#e0e0e0] rounded-full shadow-inner opacity-80" />
              )}
              {(i + 1) === 12 && (
                <>
                  <div className="absolute top-[30%] left-1/2 translate-x-[-50%] translate-y-[-50%] w-4 h-4 bg-[#e0e0e0] rounded-full shadow-inner opacity-80" />
                  <div className="absolute bottom-[30%] left-1/2 translate-x-[-50%] translate-y-[50%] w-4 h-4 bg-[#e0e0e0] rounded-full shadow-inner opacity-80" />
                </>
              )}
            </div>
          ))}

          {/* Nut (Leftmost) */}
          <div className="absolute left-0 top-0 bottom-0 w-6 bg-[#fff9c4] shadow-lg z-30 border-r border-[#cbc26d]" />
        </div>

        {/* 3. STRINGS LAYER (Topmost) */}
        <div className="absolute inset-0 z-40 flex flex-col justify-center gap-[18px] pl-[5px]">
          {strings.map((string, sIdx) => {
            // Determine thickness and visual
            const thickness = sIdx < 3 ? (4 - sIdx) : (3 - (sIdx - 3) * 0.5); // 4,3,2 for bass, thin for treble
            const color = sIdx < 3 ? 'from-[#b87333] to-[#8d6e63]' : 'from-[#e0e0e0] to-[#9e9e9e]'; // Copper vs Steel

            // Check active state for vibration effect
            const isActive = activeNoteKeysByString.current.has(sIdx);

            return (
              <div key={sIdx} className="relative w-full h-[20px] flex items-center">
                {/* The String Line */}
                <div
                  className={`w-full bg-gradient-to-b ${color} shadow-sm transition-transform duration-75`}
                  style={{
                    height: `${thickness}px`,
                    transform: isActive ? 'translateY(1px)' : 'translateY(0)',
                    opacity: isActive ? 1 : 0.9
                  }}
                />

                {/* Vibration Blur (only when active) */}
                {isActive && (
                  <motion.div
                    initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: 0.5 }}
                    className={`absolute w-full top-1/2 translate-y-[-50%] bg-${sIdx < 3 ? 'amber-500' : 'blue-200'} blur-[2px]`}
                    style={{ height: `${thickness * 3}px` }}
                  />
                )}

                {/* Interactive Fret Zones (Invisible overlay on top of string) */}
                <div className="absolute inset-0 flex h-[40px] -top-[10px]">
                  {/* Open String Zone */}
                  <div
                    className="h-full cursor-pointer hover:bg-white/5 active:bg-white/10 transition-colors"
                    style={{ width: `${fretPositions[0] * 100}%` }}
                    onClick={() => playNote(string.openFreq, sIdx, 0)}
                  />
                  {/* Frets Zones */}
                  {fretPositions.map((pos, fIdx) => {
                    if (fIdx === 0) return null; // handled above (open is 0, frets start at 1 in visual array logic?) 
                    // Actually fretPositions has [0] as nut? No, 0 is nut usually. Logic above added 0.
                    // Let's correct loop. Arrays. Note logic: 
                    // strings[s].frets has 20 items. 
                    // fretPositions has 16 items (0 to 15).
                    // We map positions. pos[i] is right edge of fret i. pos[i-1] is left edge.

                    const left = fretPositions[fIdx - 1];
                    const width = pos - left;
                    const noteInfo = string.frets[fIdx];

                    const isHeld = activeNoteKeysByString.current.get(sIdx) === `${sIdx}-${fIdx}`;

                    return (
                      <div
                        key={fIdx}
                        className="h-full absolute top-0 cursor-pointer group"
                        style={{ left: `${left * 100}%`, width: `${width * 100}%` }}
                        onClick={() => playNote(noteInfo?.frequency || 0, sIdx, fIdx)}
                      >
                        {/* Hover Highlight */}
                        <div className="w-full h-full group-hover:bg-amber-400/10 transition-colors" />

                        {/* Finger Position Marker (if active) */}
                        {isHeld && (
                          <motion.div
                            layoutId={`finger-${sIdx}`}
                            initial={{ scale: 0 }} animate={{ scale: 1 }}
                            className="absolute top-1/2 left-1/2 translate-x-[-50%] translate-y-[-50%] w-4 h-4 bg-amber-500 rounded-full border-2 border-white shadow-lg z-50 pointer-events-none"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

      </div>

      {/* CHORD BUTTONS */}
      <div className="mt-8">
        <div className="flex flex-wrap gap-2 justify-center">
          {chords.map((chord, i) => (
            <button
              key={i}
              onClick={() => { applyChord(i); handleStrum('down'); }}
              className={`
                        px-6 py-3 rounded-xl font-bold text-lg transition-all transform hover:scale-105 active:scale-95
                        ${heldChord === i
                  ? 'bg-gradient-to-br from-amber-400 to-orange-600 text-white shadow-[0_0_20px_rgba(245,158,11,0.6)] border-2 border-white/20'
                  : 'bg-[#2a2a2a] text-gray-300 border border-white/5 hover:border-amber-500/50 hover:text-amber-400'
                }
                    `}
            >
              {chord.name}
              <span className="block text-[10px] font-normal opacity-50 uppercase tracking-widest">
                {/* Show interval or category? */}
                Chord
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* INFO FOOTER */}
      <div className="mt-8 text-center text-white/30 text-xs flex justify-center gap-6">
        <span className="flex items-center gap-1"><Zap size={12} /> Velocity Sensitive</span>
        <span className="flex items-center gap-1"><Music size={12} /> Accurate Physics</span>
        <span className="flex items-center gap-1"><BookOpen size={12} /> Interactive</span>
      </div>

    </div>
  );
};

export default InteractiveGuitar;
