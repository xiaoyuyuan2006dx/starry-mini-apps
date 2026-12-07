// Pure Web Audio API interactive music & nocturnal valley synthesizer
// Zero external audio assets, scoped strictly inside createAudioEngine for single-IIFE bundling.

import { clamp, lerp, smoothstep } from './state.js';

export function createAudioEngine(state) {
  const BPM = 75;
  const BEAT_DUR = 60 / BPM; // 0.80s
  const EIGHTH_DUR = BEAT_DUR * 0.5; // 0.40s
  const SIXTEENTH_DUR = BEAT_DUR * 0.25; // 0.20s
  const BAR_DUR = BEAT_DUR * 4; // 3.20s
  const MAX_VOICES = 36;
  const LOOKAHEAD_SEC = 0.20;

  const SONG_BARS = 32;

  // 32-Bar Japanese Royal-Road Summer-Festival Song (102.4s full form at 75 BPM; MIDI 0 = rest/sustain)
  //   Section A (Bars  0-7):  Verse 1 (Slash-bass descent F#add9 -> C#/F -> D#m7 -> C#add9 -> Bmaj7 -> A#m7 -> G#m9 -> C#sus4)
  //   Section B (Bars  8-15): Pre-Chorus Climb (Bmaj7 -> C#add9 -> A#m7 -> D#m7 -> G#m9 -> A#m7 -> Bmaj7 -> C#sus4)
  //   Section C (Bars 16-23): Royal-Road Chorus 4536251 (Bmaj7 -> C#add9 -> A#m7 -> D#m7 -> G#m9 -> C#add9 -> F#add9 -> C#sus4)
  //   Section D (Bars 24-31): Bittersweet Bridge & Return (D#m7 -> Bmaj7 -> F#add9 -> C#add9 -> G#m9 -> Bmaj7 -> C#sus4 -> F#add9)
  const SONG_LEAD_32 = [
    // Section A: Verse 1 (gentle mid-register narrative)
    [70, 0, 73, 0, 75, 0, 73, 70], // 0  F#add9
    [68, 0, 70, 0, 73, 0, 0, 0],   // 1  C#/F
    [70, 0, 73, 0, 75, 0, 78, 75], // 2  D#m7
    [73, 0, 0, 70, 68, 0, 0, 0],   // 3  C#add9
    [66, 0, 68, 0, 71, 0, 75, 73], // 4  Bmaj7
    [73, 0, 70, 0, 68, 0, 0, 0],   // 5  A#m7
    [68, 0, 71, 0, 73, 0, 75, 73], // 6  G#m9
    [70, 0, 68, 0, 66, 0, 0, 0],   // 7  C#sus4
    // Section B: Pre-Chorus Climb (stepwise lift into climax)
    [71, 0, 73, 0, 75, 0, 78, 0],  // 8  Bmaj7
    [77, 0, 75, 0, 73, 0, 0, 0],   // 9  C#add9
    [73, 0, 75, 0, 78, 0, 75, 73], // 10 A#m7
    [75, 0, 0, 73, 70, 0, 0, 0],   // 11 D#m7
    [68, 0, 71, 0, 75, 0, 78, 75], // 12 G#m9
    [73, 0, 75, 0, 78, 0, 82, 0],  // 13 A#m7
    [78, 0, 80, 0, 78, 75, 73, 0], // 14 Bmaj7
    [75, 0, 78, 0, 80, 0, 0, 0],   // 15 C#sus4
    // Section C: Royal-Road Chorus 4536251 (soaring summer-festival bloom)
    [83, 0, 80, 0, 78, 0, 75, 78], // 16 Bmaj7
    [80, 0, 77, 0, 75, 0, 73, 0],  // 17 C#add9
    [78, 0, 82, 0, 80, 0, 78, 75], // 18 A#m7
    [78, 0, 0, 75, 73, 0, 70, 0],  // 19 D#m7
    [71, 0, 75, 0, 78, 0, 80, 78], // 20 G#m9
    [77, 0, 80, 0, 82, 0, 80, 77], // 21 C#add9
    [85, 0, 82, 0, 80, 0, 78, 75], // 22 F#add9
    [78, 0, 75, 0, 73, 0, 0, 0],   // 23 C#sus4
    // Section D: Bittersweet Bridge & Peaceful Homecoming
    [75, 0, 0, 73, 70, 0, 73, 0],  // 24 D#m7
    [71, 0, 0, 73, 75, 0, 0, 0],   // 25 Bmaj7
    [73, 0, 0, 70, 68, 0, 70, 0],  // 26 F#add9
    [68, 0, 0, 73, 77, 0, 75, 73], // 27 C#add9
    [75, 0, 71, 0, 73, 0, 78, 0],  // 28 G#m9
    [75, 0, 73, 0, 71, 0, 68, 0],  // 29 Bmaj7
    [68, 0, 70, 0, 73, 0, 75, 73], // 30 C#sus4
    [70, 0, 68, 0, 66, 0, 0, 0],   // 31 F#add9
  ];

  // 3 consonant F# Major harmonic families (zero m2/M7 semitone pairs inside any bar):
  //   Pentatonic F# {1,3,6,8,10}: F#add9, D#m7, A#m7, C#sus4
  //   Dominant V    {1,3,5,8,10}: C#/F, C#add9 (omits F#6)
  //   Subdominant   {1,3,6,8,11}: Bmaj7, G#m9 (omits A#10 & F5)
  const CHORD_TEMPLATES = {
    'F#add9': {
      name: 'F#add9',
      bass: 42,
      breath: [54, 61],
      voicing: [54, 58, 61, 68],
      arp: [54, 61, 66, 68, 70, 73, 68, 61],
      pad: [54, 61, 66, 68],
      pin: [66, 70, 73, 80],
      pcs: [6, 8, 10, 1, 3],
      safePcs: [6, 10, 1, 3, 8],
    },
    'C#/F': {
      name: 'C#/F',
      bass: 41,
      breath: [53, 56],
      voicing: [53, 56, 61, 68],
      arp: [53, 56, 61, 65, 68, 73, 65, 56],
      pad: [53, 56, 61, 65],
      pin: [61, 65, 68, 75],
      pcs: [1, 3, 5, 8, 10],
      safePcs: [1, 5, 8, 3, 10],
    },
    'D#m7': {
      name: 'D#m7',
      bass: 39,
      breath: [51, 58],
      voicing: [54, 58, 61, 63],
      arp: [51, 58, 61, 63, 66, 70, 63, 58],
      pad: [51, 58, 61, 66],
      pin: [63, 66, 70, 75],
      pcs: [3, 6, 8, 10, 1],
      safePcs: [3, 6, 10, 1, 8],
    },
    'C#add9': {
      name: 'C#add9',
      bass: 37,
      breath: [49, 56],
      voicing: [56, 58, 61, 65],
      arp: [49, 56, 61, 65, 68, 73, 65, 56],
      pad: [49, 56, 61, 65],
      pin: [61, 65, 68, 75],
      pcs: [1, 3, 5, 8, 10],
      safePcs: [1, 5, 8, 3, 10],
    },
    'Bmaj7': {
      name: 'Bmaj7',
      bass: 47,
      breath: [47, 54],
      voicing: [54, 59, 63, 68],
      arp: [47, 54, 59, 63, 66, 68, 63, 54],
      pad: [47, 56, 59, 63],
      pin: [59, 63, 66, 73],
      pcs: [11, 1, 3, 6, 8],
      safePcs: [11, 3, 6, 1, 8],
    },
    'A#m7': {
      name: 'A#m7',
      bass: 46,
      breath: [56, 58],
      voicing: [56, 58, 61, 63],
      arp: [46, 56, 58, 61, 63, 68, 61, 56],
      pad: [46, 56, 58, 61],
      pin: [68, 70, 73, 80],
      pcs: [10, 1, 3, 6, 8],
      safePcs: [10, 1, 8, 3, 6],
    },
    'G#m9': {
      name: 'G#m9',
      bass: 44,
      breath: [51, 56],
      voicing: [56, 59, 63, 66],
      arp: [44, 51, 56, 59, 63, 66, 59, 51],
      pad: [44, 56, 59, 63],
      pin: [68, 71, 75, 80],
      pcs: [8, 11, 1, 3, 6],
      safePcs: [8, 11, 3, 6, 1],
    },
    'C#sus4': {
      name: 'C#sus4',
      bass: 37,
      breath: [49, 56],
      voicing: [54, 56, 61, 66],
      arp: [49, 56, 61, 66, 68, 73, 66, 56],
      pad: [49, 56, 61, 66],
      pin: [61, 66, 68, 75],
      pcs: [1, 3, 6, 8, 10],
      safePcs: [1, 6, 8, 3, 10],
    },
  };

  const SONG_PROGRESSION_32 = [
    'F#add9', 'C#/F', 'D#m7', 'C#add9', 'Bmaj7', 'A#m7', 'G#m9', 'C#sus4',
    'Bmaj7', 'C#add9', 'A#m7', 'D#m7', 'G#m9', 'A#m7', 'Bmaj7', 'C#sus4',
    'Bmaj7', 'C#add9', 'A#m7', 'D#m7', 'G#m9', 'C#add9', 'F#add9', 'C#sus4',
    'D#m7', 'Bmaj7', 'F#add9', 'C#add9', 'G#m9', 'Bmaj7', 'C#sus4', 'F#add9',
  ];

  function buildMovementChords(variant) {
    return SONG_PROGRESSION_32.map((key, idx) => {
      const tpl = CHORD_TEMPLATES[key];
      const arp = tpl.arp.slice();
      if (variant === 1 && idx % 2 === 1) {
        arp[6] = tpl.arp[4];
      } else if (variant === 2) {
        arp[6] = tpl.arp[5];
        arp[7] = tpl.arp[2];
      }
      return {
        name: tpl.name,
        bass: tpl.bass,
        breath: tpl.breath.slice(),
        voicing: tpl.voicing.slice(),
        arp,
        pad: tpl.pad.slice(),
        pin: tpl.pin.slice(),
        pcs: tpl.pcs.slice(),
        safePcs: tpl.safePcs.slice(),
      };
    });
  }

  // 4 Orchestrated Movements sharing the unified 32-bar Japanese Royal-Road F# Major song:
  //   Movement 0 (Scenes 0-1 稻野·浅溪): Felt Piano Solo Lead + Sparse Nylon Guitar
  //   Movement 1 (Scenes 2-3 萤渡·风铃): Bright-Octave Felt Piano + Warm Strings + Rest-Beat Furin
  //   Movement 2 (Scenes 4-5 灯津·星滩): Bamboo Flute Lead + Gentle Felt Piano Block Chords
  //   Movement 3 (Scenes 6-7 古桥·花火): Octave Felt Piano + Flute Call/Response + Lush Strings Ensemble
  const MOVEMENTS = [
    { name: 'Pastoral Dusk (F#)', chords: buildMovementChords(0), lead: SONG_LEAD_32 },
    { name: 'Nocturnal Glow (F#)', chords: buildMovementChords(1), lead: SONG_LEAD_32 },
    { name: 'Festival Breeze (F#)', chords: buildMovementChords(2), lead: SONG_LEAD_32 },
    { name: 'Reunion Anthem (F#)', chords: buildMovementChords(0), lead: SONG_LEAD_32 },
  ];

  // Fixed 5-note F# major pentatonic Edo glass furin pitches (F#5, G#5, A#5, C#6, D#6)
  const CHIME_NOTES = [78, 80, 82, 85, 87];

  // Warm 32-bar octave-down felt counter-line answering the reunion lead in Scenes 6-7
  // Strictly avoids F(5)/F#(6) and A#(10)/B(11) cross-clashes in every bar
  const COUNTER_MOTIF_32 = [
    // Section A (0-7)
    [0, 0, 58, 0, 0, 0, 61, 58],
    [0, 56, 0, 61, 0, 53, 0, 56],
    [0, 58, 0, 0, 61, 0, 54, 0],
    [0, 56, 58, 0, 0, 53, 0, 56],
    [0, 0, 59, 0, 0, 63, 61, 0],
    [0, 61, 0, 58, 0, 56, 0, 58],
    [0, 0, 63, 61, 0, 59, 0, 54],
    [0, 56, 58, 0, 61, 0, 56, 0],
    // Section B (8-15)
    [0, 59, 0, 61, 0, 63, 0, 59],
    [0, 61, 0, 58, 0, 56, 0, 53],
    [0, 58, 0, 61, 0, 54, 0, 58],
    [0, 54, 0, 58, 0, 61, 0, 56],
    [0, 56, 0, 59, 0, 61, 0, 54],
    [0, 58, 0, 61, 0, 63, 0, 58],
    [0, 59, 0, 63, 0, 61, 0, 56],
    [0, 56, 0, 61, 0, 63, 0, 58],
    // Section C (16-23)
    [0, 59, 0, 63, 0, 61, 0, 59],
    [0, 56, 0, 61, 0, 65, 0, 61],
    [0, 58, 0, 61, 0, 63, 0, 58],
    [0, 54, 0, 58, 0, 61, 0, 56],
    [0, 56, 0, 59, 0, 63, 0, 61],
    [0, 53, 0, 56, 0, 61, 0, 58],
    [0, 54, 0, 58, 0, 61, 0, 63],
    [0, 56, 0, 61, 0, 58, 0, 54],
    // Section D (24-31)
    [0, 54, 0, 58, 0, 61, 0, 56],
    [0, 59, 0, 61, 0, 63, 0, 59],
    [0, 54, 0, 58, 0, 61, 0, 56],
    [0, 53, 0, 56, 0, 61, 0, 58],
    [0, 56, 0, 59, 0, 63, 0, 59],
    [0, 59, 0, 61, 0, 56, 0, 54],
    [0, 56, 0, 58, 0, 61, 0, 56],
    [0, 54, 0, 58, 0, 61, 0, 54],
  ];

  function midiToHz(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function buildScalePool(pcs, minMidi, maxMidi) {
    const out = [];
    for (let m = minMidi; m <= maxMidi; m++) {
      if (pcs.indexOf(m % 12) !== -1) out.push(m);
    }
    return out;
  }

  // Precompute chord-locked pitch ladders per movement & bar strictly from safePcs (zero m2/M7 clashes)
  const MOVEMENT_POOLS = MOVEMENTS.map((mov) =>
    mov.chords.map((ch) => ({
      ripple: buildScalePool(ch.safePcs, 72, 85), // C#5..C#6
      harp: buildScalePool(ch.safePcs, 66, 90),   // F#4..F#6
      furin: buildScalePool(ch.safePcs, 75, 89),  // D#5..D#6 (chord-locked Edo glass furin ladder)
      chime: buildScalePool(ch.safePcs, 80, 92),  // G#5..G#6 (silky upper chime below 2.6kHz LPF)
      meteor: buildScalePool(ch.safePcs, 66, 95), // F#4..B6
      climax: buildScalePool(ch.safePcs, 61, 90), // C#4..F#6
    }))
  );

  const bootPerfMs = typeof performance !== 'undefined' ? performance.now() : Date.now();

  let ctx = null;
  let ctxTimeOrigin = 0;
  let masterGain = null;
  let compressor = null;
  let musicBus = null;
  let sfxBus = null;
  let sfxToneLpf = null;
  let sfxWetSend = null;
  let ambBus = null;
  let reverbSend = null;
  let layerGains = null;
  let padFilter = null;
  let padLfoGain = null;
  let noiseBuffer = null;
  let crackleBuffer = null;
  let lowSplitOuts = null;
  let ambTrickleOuts = null;
  let postClimaxTimer = 0;

  // Persistent zero-alloc per-frame charge shimmer & continuous drag glide rigs
  let chargeRig = null;
  let glideRig = null;
  let wasCharging = false;
  let chargeMilestone = 0;

  // Sequencer & voice tracking
  const activeVoices = [];
  const layerShadow = [1, 0, 0, 0, 0, 0, 0, 0];
  let lastTargetStage = -1;
  let lastAfterglow = -1;
  let lastFinaleDuck = 1;
  let sixteenthStep = 0;
  let nextStepTime = 0;
  let cursorInitialized = false;
  let suspendedByBg = false;
  let finaleFanfareStart = -100;
  let finaleFanfareUntil = -100;
  let finaleEventCursor = 0;

  // Interactive throttles & phrase memory
  let lastWaterAt = -10;
  let lastWaterNoteIdx = -1;
  let lastChimeAt = -10;
  let lastPinwheelAt = -10;
  let lastCrackleAt = -10;
  let lastStarHarpAt = -10;
  let lastMeteorAt = -20;
  let starComboStep = 0;
  let lastStarMidi = 73;
  let cricketTimer = 4.2;

  function getEffectiveStage() {
    return typeof state.sceneIndex === 'number'
      ? clamp(state.sceneIndex, 0, 7)
      : clamp(state.phaseIndex || 0, 0, 4) * 1.75;
  }

  function getMovementIdx() {
    const stage = Math.round(getEffectiveStage());
    return clamp(Math.floor(stage / 2), 0, MOVEMENTS.length - 1);
  }

  function nowPerfSec() {
    const p = typeof performance !== 'undefined' ? performance.now() : Date.now();
    return Math.max(0, (p - bootPerfMs) * 0.001);
  }

  function getSongSeconds(atAudioTime) {
    if (ctx && ctx.state !== 'closed') {
      const t = typeof atAudioTime === 'number' ? atAudioTime : ctx.currentTime;
      return Math.max(0, t - ctxTimeOrigin);
    }
    return nowPerfSec();
  }

  function canPlay() {
    return Boolean(ctx && state.audioStarted && !state.muted && !suspendedByBg && ctx.state !== 'closed');
  }

  function getChordIdxAt(atAudioTime, allowAnticipation = true) {
    const sec = getSongSeconds(atAudioTime);
    const barFloat = sec / BAR_DUR;
    const barInt = Math.floor(barFloat);
    const barFrac = barFloat - barInt;
    const idx = allowAnticipation && barFrac >= 0.875 ? barInt + 1 : barInt;
    return ((idx % SONG_BARS) + SONG_BARS) % SONG_BARS;
  }

  function getBeatWarmthValue(atAudioTime) {
    const sec = getSongSeconds(atAudioTime);
    const totalBeats = sec / BEAT_DUR;
    const beatPhase = clamp(totalBeats - Math.floor(totalBeats), 0, 1);
    return 0.5 + 0.5 * Math.cos(beatPhase * Math.PI * 2);
  }

  function getPhraseContour(stepInBar, chordIdx) {
    const beat = stepInBar >> 2;
    const sub = stepInBar & 3;
    // Expressive groove accent: beat 0 & beat 2 anchor, off-beat push, beat 3 breath
    const beatGain = beat === 0 ? 1.06 : beat === 1 ? 0.94 : beat === 2 ? 1.03 : 0.89;
    const subGain = sub === 0 ? 1.0 : sub === 2 ? 0.91 : 0.84;
    const inner = ((chordIdx % 8) + 8) % 8;
    const secIdx = Math.floor((((chordIdx % SONG_BARS) + SONG_BARS) % SONG_BARS) / 8);
    // 4-section macro dynamic arc: Verse 0.94 -> Pre-Chorus 1.00 -> Royal-Road Chorus 1.09 -> Bridge 0.96
    const sectionGain = secIdx === 0 ? 0.94 : secIdx === 1 ? 1.00 : secIdx === 2 ? 1.09 : 0.96;
    const barGain = inner === 0 ? 0.97
      : inner === 1 ? 1.00
      : inner === 2 ? 0.99
      : inner === 3 ? 0.94
      : inner === 4 ? 1.04
      : inner === 5 ? 1.06
      : inner === 6 ? 1.08
      : 0.92;
    return beatGain * subGain * barGain * sectionGain;
  }

  function computeStemTarget(idx, effStage, afterglow) {
    // Scene-focused 3-4 stem band mixing + calm post-finale epilogue fade
    if (idx === 0) {
      // Felt Piano: foreground lead in 0-3, gentle block chords in 4-5, reunion octave piano in 6-7
      const base = 0.96 - 0.44 * smoothstep(3.3, 4.2, effStage) * (1 - smoothstep(5.3, 6.2, effStage));
      return lerp(base, 0.80, afterglow);
    }
    if (idx === 1) {
      // Nylon Acoustic Guitar: sparse lyrical arpeggio in 0-5 (0.50-0.64), tucked in 6-7, intimate in epilogue
      const base = lerp(0.50, 0.64, smoothstep(0.25, 1.15, effStage)) * (1 - 0.38 * smoothstep(5.3, 6.4, effStage));
      return lerp(base, 0.58, afterglow);
    }
    if (idx === 2) {
      // Warm Finger Bass: restrained low-mids (0.52-0.68) so piano lead remains clear
      const base = lerp(0.52, 0.68, smoothstep(0.45, 1.5, effStage));
      return lerp(base, 0.44, afterglow);
    }
    if (idx === 3) {
      // Warm Strings + Scene 2-3 Rest-Beat Furin: blooms in 2-3, fades in 4-5, warms 6-7, fades in epilogue
      const s23 = 0.84 * smoothstep(1.3, 2.1, effStage) * (1 - smoothstep(3.4, 4.3, effStage));
      const s67 = 0.72 * smoothstep(5.3, 6.3, effStage);
      return lerp(Math.max(s23, s67), 0.08, afterglow);
    }
    if (idx === 4) {
      // Soft Acoustic Percussion (shaker/rim/taiko): silent in 0, gentle pulse 1-7 (capped at 0.48)
      const base = lerp(0.0, 0.48, smoothstep(0.65, 2.2, effStage));
      return lerp(base, 0.0, afterglow);
    }
    if (idx === 5) {
      // Bamboo Flute / Ocarina Lead: festival lead in 4-5, counter-voice in 6-7, fades in epilogue
      const s45 = 0.94 * smoothstep(3.2, 4.1, effStage) * (1 - 0.38 * smoothstep(5.4, 6.3, effStage));
      return lerp(s45, 0.0, afterglow);
    }
    if (idx === 6) {
      // Rhodes Chords (Scene 3) & Reunion Counter-Melody (Scenes 6-7)
      const s3 = 0.74 * smoothstep(2.4, 3.1, effStage) * (1 - smoothstep(3.5, 4.3, effStage));
      const s67 = 0.88 * smoothstep(5.2, 6.1, effStage);
      return lerp(Math.max(s3, s67), 0.26, afterglow);
    }
    // Stem 7: Stage 7 Climax Lush Bowed Strings Pad
    const base7 = 0.92 * smoothstep(5.8, 6.8, effStage);
    return lerp(base7, 0.10, afterglow);
  }

  function getRubatoOffset(stepInBar, chordIdx) {
    const beat = stepInBar >> 2;
    const phase = (stepInBar / 16) * Math.PI * 2;
    let offset = Math.sin(phase - 0.5) * 0.008;
    if (beat === 0 && (stepInBar & 3) === 0) offset += 0.005;
    if (beat === 3) offset += 0.005;
    if ((chordIdx % 8 === 3 || chordIdx % 8 === 7) && stepInBar >= 12) offset += 0.004;
    return clamp(offset, -0.010, 0.014);
  }

  function createSpatialNode(normX, targetBus, wetAmount, wetNode) {
    const panVal = clamp(((Number.isFinite(normX) ? normX : 0.5) - 0.5) * 1.6, -0.85, 0.85);
    const nodes = [];
    let inputNode;
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.value = panVal;
      panner.connect(targetBus);
      inputNode = panner;
      nodes.push(panner);
    } else {
      const fallback = ctx.createGain();
      fallback.gain.value = 1.0;
      fallback.connect(targetBus);
      inputNode = fallback;
      nodes.push(fallback);
    }
    if (wetAmount > 0.001 && wetNode && targetBus !== sfxBus) {
      const send = ctx.createGain();
      send.gain.value = wetAmount;
      inputNode.connect(send);
      send.connect(wetNode);
      nodes.push(send);
    }
    return { input: inputNode, nodes };
  }

  function cleanupVoice(rec) {
    if (!rec || rec.cleaned) return;
    rec.cleaned = true;
    const idx = activeVoices.indexOf(rec);
    if (idx !== -1) activeVoices.splice(idx, 1);
    for (let i = 0; i < rec.nodes.length; i++) {
      try {
        rec.nodes[i].disconnect();
      } catch (_) {}
    }
    rec.nodes.length = 0;
  }

  function registerVoice(rec) {
    if (!ctx) return;
    const now = ctx.currentTime;
    // Prune already finished voices first
    for (let i = activeVoices.length - 1; i >= 0; i--) {
      if (activeVoices[i].cleaned || now > activeVoices[i].stopAt + 0.12) {
        cleanupVoice(activeVoices[i]);
      }
    }
    // Steal oldest non-protected voice first if hard polyphony cap is reached
    // (preserves sustained bass roots & breathing pads during dense Grand Climax bursts)
    while (activeVoices.length >= MAX_VOICES) {
      let victimIdx = -1;
      for (let i = 0; i < activeVoices.length; i++) {
        if (!activeVoices[i].protected) {
          victimIdx = i;
          break;
        }
      }
      if (victimIdx === -1) victimIdx = 0;
      const oldest = activeVoices.splice(victimIdx, 1)[0];
      if (!oldest || oldest.cleaned) continue;
      try {
        if (oldest.outGain) {
          oldest.outGain.gain.cancelScheduledValues(now);
          oldest.outGain.gain.setTargetAtTime(0.0001, now, 0.006);
        }
        for (let j = 0; j < oldest.sources.length; j++) {
          try {
            oldest.sources[j].stop(now + 0.03);
          } catch (_) {}
        }
      } catch (_) {}
      oldest.stopAt = Math.min(oldest.stopAt, now + 0.04);
      setTimeout(() => cleanupVoice(oldest), 60);
    }
    activeVoices.push(rec);
    if (rec.primarySource) {
      rec.primarySource.onended = () => cleanupVoice(rec);
    }
  }

  function buildValleyImpulseResponse(sampleRate) {
    const dur = 2.8;
    const len = Math.floor(sampleRate * dur);
    const ir = ctx.createBuffer(2, len, sampleRate);
    const preDelaySamples = Math.floor(sampleRate * 0.016);
    const earlyTapsL = [0.023, 0.041, 0.067, 0.094];
    const earlyTapsR = [0.029, 0.049, 0.076, 0.108];

    for (let ch = 0; ch < 2; ch++) {
      const data = ir.getChannelData(ch);
      const taps = ch === 0 ? earlyTapsL : earlyTapsR;
      for (let k = 0; k < taps.length; k++) {
        const idx = Math.floor(taps[k] * sampleRate);
        if (idx < len) {
          data[idx] += (k % 2 === 0 ? 1 : -1) * (0.26 - k * 0.045);
        }
      }
      let lpState = 0;
      let hpPrev = 0;
      let hpOut = 0;
      for (let i = preDelaySamples; i < len; i++) {
        const t = (i - preDelaySamples) / sampleRate;
        const normT = t / dur;
        const white = Math.random() * 2 - 1;
        // Progressive high-frequency air absorption in the distant valley tail
        const alpha = lerp(0.56, 0.13, Math.min(1, normT * 1.25));
        lpState += alpha * (white - lpState);
        // Subtle DC / sub-mud removal
        hpOut = 0.988 * (hpOut + lpState - hpPrev);
        hpPrev = lpState;

        const env = (0.62 * Math.exp(-t / 0.52) + 0.38 * Math.exp(-t / 0.96)) * Math.pow(1 - normT, 0.55);
        const fadeIn = Math.min(1, t / 0.018);
        data[i] += hpOut * env * fadeIn * 0.44;
      }
    }
    return ir;
  }

  function buildNoiseBuffers(sampleRate) {
    // 3.2s warm pink-ish noise buffer for dual decorrelated river/breeze, hammer transients & whooshes
    const len = Math.floor(sampleRate * 3.2);
    noiseBuffer = ctx.createBuffer(1, len, sampleRate);
    const d = noiseBuffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + w * 0.029;
      b1 = 0.985 * b1 + w * 0.032;
      b2 = 0.950 * b2 + w * 0.048;
      d[i] = clamp((b0 + b1 + b2 + w * 0.022) * 1.55, -1, 1);
    }

    // 2.8s Kamuro willow firework crackle buffer (~68 crisp micro-snaps over 2.8s, zero voice bloat)
    const cLen = Math.floor(sampleRate * 2.8);
    crackleBuffer = ctx.createBuffer(1, cLen, sampleRate);
    const cd = crackleBuffer.getChannelData(0);
    const snapCount = 72;
    for (let s = 0; s < snapCount; s++) {
      // Cluster snaps naturally between 0.18s and 2.65s with golden glitter tail
      const u = Math.pow(Math.random(), 0.82);
      const startSec = 0.16 + u * 2.52;
      const startIdx = Math.floor(startSec * sampleRate);
      const snapSamples = Math.floor((0.0025 + Math.random() * 0.0045) * sampleRate);
      const amp = (0.35 + Math.random() * 0.65) * (1 - u * 0.62);
      for (let j = 0; j < snapSamples && startIdx + j < cLen; j++) {
        const env = Math.exp(-j / (snapSamples * 0.28));
        cd[startIdx + j] = clamp(cd[startIdx + j] + (Math.random() * 2 - 1) * amp * env, -1, 1);
      }
    }
  }

  function initGraph() {
    if (ctx && ctx.state !== 'closed') return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    try {
      ctx = new AudioCtx();
      ctxTimeOrigin = ctx.currentTime - nowPerfSec();

      // Master dynamics compressor (-18dB threshold, 3:1 ratio, soft knee 12) -> destination
      compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -18;
      compressor.ratio.value = 3;
      compressor.knee.value = 12;
      compressor.attack.value = 0.006;
      compressor.release.value = 0.22;
      compressor.connect(ctx.destination);

      masterGain = ctx.createGain();
      masterGain.gain.value = state.muted ? 0.0001 : 0.80;
      masterGain.connect(compressor);

      musicBus = ctx.createGain();
      musicBus.gain.value = 0.94;
      musicBus.connect(masterGain);

      sfxBus = ctx.createGain();
      sfxBus.gain.value = 0.64;
      sfxToneLpf = ctx.createBiquadFilter();
      sfxToneLpf.type = 'lowpass';
      sfxToneLpf.frequency.value = 2600;
      sfxToneLpf.Q.value = 0.6;
      sfxBus.connect(sfxToneLpf);
      sfxToneLpf.connect(masterGain);

      ambBus = ctx.createGain();
      ambBus.gain.value = 0.56;
      ambBus.connect(masterGain);

      // 8 scene-focused stem buses with smooth crossfading (max 3-4 stems active at once)
      layerGains = [];
      const initStage = getEffectiveStage();
      lastTargetStage = initStage;
      lastAfterglow = 0;
      for (let i = 0; i < 8; i++) {
        const lg = ctx.createGain();
        const lvl = computeStemTarget(i, initStage, 0);
        lg.gain.value = Math.max(0.0001, lvl);
        layerShadow[i] = lvl;
        lg.connect(musicBus);
        layerGains.push(lg);
      }

      // Shared Stage-7 slow breathing pad filter (~1100Hz with 0.07Hz LFO)
      padFilter = ctx.createBiquadFilter();
      padFilter.type = 'lowpass';
      padFilter.frequency.value = 1100;
      padFilter.Q.value = 0.7;
      const padLfo = ctx.createOscillator();
      padLfoGain = ctx.createGain();
      padLfo.type = 'sine';
      padLfo.frequency.value = 0.07;
      padLfoGain.gain.value = 320;
      padLfo.connect(padLfoGain);
      padLfoGain.connect(padFilter.frequency);
      padLfo.start();

      // Route Stage-7 pad wet send AFTER layerGains[7] so wet pad cannot leak in earlier scenes
      const padWet = ctx.createGain();
      padWet.gain.value = 0.48;
      padFilter.connect(layerGains[7]);
      layerGains[7].connect(padWet);

      // Procedural stereo ConvolverNode reverb (decorrelated L/R valley tail ~2.8s)
      reverbSend = ctx.createGain();
      reverbSend.gain.value = 0.88;
      const revHp = ctx.createBiquadFilter();
      revHp.type = 'highpass';
      revHp.frequency.value = 145;
      const revLp = ctx.createBiquadFilter();
      revLp.type = 'lowpass';
      revLp.frequency.value = 3100;
      const revReturn = ctx.createGain();
      revReturn.gain.value = 0.44;

      reverbSend.connect(revHp);
      revHp.connect(revLp);
      try {
        const convolver = ctx.createConvolver();
        convolver.buffer = buildValleyImpulseResponse(ctx.sampleRate);
        revLp.connect(convolver);
        convolver.connect(revReturn);
      } catch (_) {
        // Safe stereo delay fallback if an embedded WebView disables ConvolverNode
        const dL = ctx.createDelay(1.0);
        const dR = ctx.createDelay(1.0);
        dL.delayTime.value = 0.29;
        dR.delayTime.value = 0.43;
        const fb = ctx.createGain();
        fb.gain.value = 0.35;
        revLp.connect(dL);
        dL.connect(dR);
        dR.connect(fb);
        fb.connect(dL);
        dL.connect(revReturn);
        dR.connect(revReturn);
      }
      revReturn.connect(masterGain);
      padWet.connect(reverbSend);

      sfxWetSend = ctx.createGain();
      sfxWetSend.gain.value = 0.36;
      sfxToneLpf.connect(sfxWetSend);
      sfxWetSend.connect(reverbSend);

      buildNoiseBuffers(ctx.sampleRate);

      // Dual-layer decorrelated stereo ambient stream & night breeze (panned ±0.4)
      const ambSrcL = ctx.createBufferSource();
      const ambSrcR = ctx.createBufferSource();
      ambSrcL.buffer = noiseBuffer;
      ambSrcR.buffer = noiseBuffer;
      ambSrcL.loop = true;
      ambSrcR.loop = true;
      ambSrcL.playbackRate.value = 1.0;
      ambSrcR.playbackRate.value = 0.965;

      const panAmbL = createSpatialNode(0.25, ambBus, 0, null); // (0.25 - 0.5) * 1.6 = -0.4
      const panAmbR = createSpatialNode(0.75, ambBus, 0, null); // (0.75 - 0.5) * 1.6 = +0.4

      // Layer A: Low warm nocturnal river flow (LPF ~240Hz + 0.06Hz LFO)
      const lowFilterL = ctx.createBiquadFilter();
      const lowFilterR = ctx.createBiquadFilter();
      lowFilterL.type = 'lowpass';
      lowFilterR.type = 'lowpass';
      lowFilterL.frequency.value = 240;
      lowFilterR.frequency.value = 248;

      const lowLfo = ctx.createOscillator();
      const lowLfoGain = ctx.createGain();
      lowLfo.frequency.value = 0.06;
      lowLfoGain.gain.value = 48;
      lowLfo.connect(lowLfoGain);
      lowLfoGain.connect(lowFilterL.frequency);
      lowLfoGain.connect(lowFilterR.frequency);
      lowLfo.start();

      const lowSplitL = ctx.createGain();
      const lowSplitR = ctx.createGain();
      lowSplitL.gain.value = initStage < 0.6 ? 0.038 : 0.052;
      lowSplitR.gain.value = initStage < 0.6 ? 0.038 : 0.052;
      lowSplitOuts = [lowSplitL, lowSplitR];

      ambSrcL.connect(lowFilterL);
      ambSrcR.connect(lowFilterR);
      lowFilterL.connect(lowSplitL);
      lowFilterR.connect(lowSplitR);
      lowSplitL.connect(panAmbL.input);
      lowSplitR.connect(panAmbR.input);

      // Layer B: Silky water trickle (BP 1.8kHz Q 1.4, modulated by 0.23Hz + 0.37Hz AM)
      const trkFilterL = ctx.createBiquadFilter();
      const trkFilterR = ctx.createBiquadFilter();
      trkFilterL.type = 'bandpass';
      trkFilterR.type = 'bandpass';
      trkFilterL.frequency.value = 1800;
      trkFilterR.frequency.value = 1840;
      trkFilterL.Q.value = 1.4;
      trkFilterR.Q.value = 1.4;

      const trkModL = ctx.createGain();
      const trkModR = ctx.createGain();
      trkModL.gain.value = 0.55;
      trkModR.gain.value = 0.55;

      const am1 = ctx.createOscillator();
      const am1Gain = ctx.createGain();
      am1.frequency.value = 0.23;
      am1Gain.gain.value = 0.22;
      am1.connect(am1Gain);
      am1Gain.connect(trkModL.gain);

      const am2 = ctx.createOscillator();
      const am2Gain = ctx.createGain();
      am2.frequency.value = 0.37;
      am2Gain.gain.value = 0.20;
      am2.connect(am2Gain);
      am2Gain.connect(trkModL.gain);
      am2Gain.connect(trkModR.gain);
      am1.start();
      am2.start();

      const trkOutL = ctx.createGain();
      const trkOutR = ctx.createGain();
      trkOutL.gain.value = 0.018;
      trkOutR.gain.value = 0.018;
      ambTrickleOuts = [trkOutL, trkOutR];

      ambSrcL.connect(trkFilterL);
      ambSrcR.connect(trkFilterR);
      trkFilterL.connect(trkModL);
      trkFilterR.connect(trkModR);
      trkModL.connect(trkOutL);
      trkModR.connect(trkOutR);
      trkOutL.connect(panAmbL.input);
      trkOutR.connect(panAmbR.input);

      ambSrcL.start(0, 0);
      ambSrcR.start(0, 1.45);

      // Persistent Charge Breath Rig (silky wobble-free harmonic fifths, zero node creation during hold)
      const chOsc1 = ctx.createOscillator();
      const chOsc2 = ctx.createOscillator();
      chOsc1.type = 'sine';
      chOsc2.type = 'sine';
      chOsc1.frequency.value = midiToHz(66); // F#4
      chOsc2.frequency.value = midiToHz(73); // C#5
      chOsc2.detune.value = 3;

      const chLpf = ctx.createBiquadFilter();
      chLpf.type = 'lowpass';
      chLpf.frequency.value = 380;
      chLpf.Q.value = 0.65;

      const chEnv = ctx.createGain();
      chEnv.gain.value = 0.00001;
      const chSpatial = createSpatialNode(0.5, sfxBus, 0.42, reverbSend);

      chOsc1.connect(chLpf);
      chOsc2.connect(chLpf);
      chLpf.connect(chEnv);
      chEnv.connect(chSpatial.input);

      chOsc1.start();
      chOsc2.start();

      chargeRig = {
        osc1: chOsc1,
        osc2: chOsc2,
        lpf: chLpf,
        env: chEnv,
        panner: chSpatial.nodes[0],
      };

      // Persistent zero-alloc Velvet Drag Glide chain (pink noise -> BP Q=1.35 -> glideGain -> panner -> ambBus + 0.25 reverbSend)
      const glideSrc = ctx.createBufferSource();
      glideSrc.buffer = noiseBuffer;
      glideSrc.loop = true;
      glideSrc.playbackRate.value = 1.03;

      const glideFilter = ctx.createBiquadFilter();
      glideFilter.type = 'bandpass';
      glideFilter.frequency.value = 460;
      glideFilter.Q.value = 1.35;

      const glideGain = ctx.createGain();
      glideGain.gain.value = 0.00001;
      const glideSpatial = createSpatialNode(0.5, ambBus, 0.25, reverbSend);

      glideSrc.connect(glideFilter);
      glideFilter.connect(glideGain);
      glideGain.connect(glideSpatial.input);
      glideSrc.start(0, 0.35);

      glideRig = {
        filter: glideFilter,
        gain: glideGain,
        panner: glideSpatial.nodes[0],
      };

      // Initialize 16th-note lookahead cursor aligned to song clock
      const curStep = Math.ceil((ctx.currentTime - ctxTimeOrigin) / SIXTEENTH_DUR);
      sixteenthStep = Math.max(0, curStep);
      nextStepTime = ctxTimeOrigin + sixteenthStep * SIXTEENTH_DUR;
      cursorInitialized = true;

      return true;
    } catch (_) {
      ctx = null;
      return false;
    }
  }

  // --- Core Multi-Layer Timbre Synthesizers ---

  // Warm Felt Piano / Rhodes:
  // tri (-4.5c) + sine (+4.5c) + 2x (.12) + 3x (.05 fast decay), LPF (2200..4200 -> 680 over 0.6s),
  // 6ms attack, 2.2..3.5s decay, plus 12ms woody hammer noise through BP 2.2kHz.
  function spawnFeltEP({
    freq,
    time,
    velocity = 0.6,
    decay = 2.6,
    normX = 0.5,
    bus = musicBus,
    wet = 0.42,
    attack = 0.006,
    hammer = true,
    lpfStart = 0,
    lpfEnd = 680,
  }) {
    if (!ctx || ctx.state === 'closed') return;
    const t0 = Math.max(ctx.currentTime + 0.002, time);
    const vel = clamp(velocity, 0.05, 1.0);
    const peak = 0.115 * vel;
    const stopAt = t0 + attack + decay + 0.06;

    const spatial = createSpatialNode(normX, bus, wet, reverbSend);
    const outGain = ctx.createGain();
    outGain.gain.setValueAtTime(0.0001, t0);
    outGain.gain.linearRampToValueAtTime(peak, t0 + attack);
    outGain.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + decay);
    outGain.connect(spatial.input);

    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.Q.value = 0.85;
    const startCut = lpfStart > 0 ? lpfStart : lerp(2100, 3400, vel);
    lpf.frequency.setValueAtTime(startCut, t0);
    lpf.frequency.exponentialRampToValueAtTime(Math.max(120, lpfEnd), t0 + 0.60);
    lpf.connect(outGain);

    const oscTri = ctx.createOscillator();
    oscTri.type = 'triangle';
    oscTri.frequency.setValueAtTime(freq, t0);
    oscTri.detune.value = -4.5;

    const oscSin = ctx.createOscillator();
    oscSin.type = 'sine';
    oscSin.frequency.setValueAtTime(freq, t0);
    oscSin.detune.value = 4.5;

    const coreMix = ctx.createGain();
    coreMix.gain.value = 0.58;
    oscTri.connect(coreMix);
    oscSin.connect(coreMix);
    coreMix.connect(lpf);

    const nodes = [...spatial.nodes, outGain, lpf, coreMix, oscTri, oscSin];
    const sources = [oscTri, oscSin];

    oscTri.start(t0);
    oscSin.start(t0);
    oscTri.stop(stopAt);
    oscSin.stop(stopAt);

    // 2nd (.12) and 3rd (.05 fast decay) harmonic bell kiss when polyphony has headroom
    const nyquist = ctx.sampleRate * 0.44;
    if (activeVoices.length < MAX_VOICES - 3 && freq * 2 < nyquist) {
      const osc2 = ctx.createOscillator();
      const g2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2, t0);
      g2.gain.setValueAtTime(0.12, t0);
      g2.gain.exponentialRampToValueAtTime(0.015, t0 + Math.min(decay * 0.65, 1.6));
      osc2.connect(g2);
      g2.connect(lpf);
      osc2.start(t0);
      osc2.stop(stopAt);
      nodes.push(osc2, g2);
      sources.push(osc2);

      if (freq * 3 < nyquist) {
        const osc3 = ctx.createOscillator();
        const g3 = ctx.createGain();
        const d3 = Math.min(decay * 0.22, 0.36);
        osc3.type = 'sine';
        osc3.frequency.setValueAtTime(freq * 3, t0);
        g3.gain.setValueAtTime(0.05, t0);
        g3.gain.exponentialRampToValueAtTime(0.0002, t0 + attack + d3);
        osc3.connect(g3);
        g3.connect(lpf);
        osc3.start(t0);
        osc3.stop(t0 + attack + d3 + 0.03);
        nodes.push(osc3, g3);
        sources.push(osc3);
      }
    }

    // Subtle 12ms woody hammer transient through BP 2.2kHz
    if (hammer && noiseBuffer && vel >= 0.18) {
      const hSrc = ctx.createBufferSource();
      hSrc.buffer = noiseBuffer;
      const hBp = ctx.createBiquadFilter();
      hBp.type = 'bandpass';
      hBp.frequency.value = 2200;
      hBp.Q.value = 1.9;
      const hGain = ctx.createGain();
      hGain.gain.setValueAtTime(peak * 0.30, t0);
      hGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.013);
      hSrc.connect(hBp);
      hBp.connect(hGain);
      hGain.connect(spatial.input);
      hSrc.start(t0, Math.random() * 2.0, 0.016);
      nodes.push(hSrc, hBp, hGain);
      sources.push(hSrc);
    }

    registerVoice({
      stopAt,
      outGain,
      nodes,
      sources,
      primarySource: oscTri,
      cleaned: false,
    });
  }

  // Crystalline Celesta / Edo Furin:
  // Inharmonic bell partials 1 : 2.756 : 5.404 with decays 1.8s / 0.6s / 0.25s.
  function spawnCelesta({
    freq,
    time,
    velocity = 0.6,
    normX = 0.5,
    bus = musicBus,
    wet = 0.56,
    decayScale = 1.0,
    lowpassHz = 3400,
    attack = 0.006,
    partialScale = 1.0,
  }) {
    if (!ctx || ctx.state === 'closed') return;
    const t0 = Math.max(ctx.currentTime + 0.002, time);
    const vel = clamp(velocity, 0.05, 1.0);
    const att = clamp(attack, 0.004, 0.025);
    const basePeak = 0.088 * vel;
    const d1 = 1.8 * decayScale;
    const d2 = 0.6 * decayScale;
    const d3 = 0.25 * decayScale;
    const stopAt = t0 + d1 + 0.06;

    const spatial = createSpatialNode(normX, bus, wet, reverbSend);
    const outGain = ctx.createGain();
    outGain.gain.setValueAtTime(1.0, t0);
    const nodes = [...spatial.nodes, outGain];
    const cutHz = lowpassHz > 0 ? lowpassHz : 3400;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = cutHz;
    lp.Q.value = 0.72;
    outGain.connect(lp);
    lp.connect(spatial.input);
    nodes.push(lp);

    const osc1 = ctx.createOscillator();
    const g1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, t0);
    g1.gain.setValueAtTime(0.0001, t0);
    g1.gain.linearRampToValueAtTime(basePeak, t0 + att);
    g1.gain.exponentialRampToValueAtTime(0.0001, t0 + d1);
    osc1.connect(g1);
    g1.connect(outGain);
    osc1.start(t0);
    osc1.stop(stopAt);

    nodes.push(osc1, g1);
    const sources = [osc1];
    const nyquist = ctx.sampleRate * 0.44;

    if (freq * 2.756 < nyquist) {
      const osc2 = ctx.createOscillator();
      const g2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2.756, t0);
      g2.gain.setValueAtTime(0.0001, t0);
      g2.gain.linearRampToValueAtTime(basePeak * 0.20 * partialScale, t0 + Math.max(0.005, att * 0.9));
      g2.gain.exponentialRampToValueAtTime(0.0001, t0 + d2);
      osc2.connect(g2);
      g2.connect(outGain);
      osc2.start(t0);
      osc2.stop(t0 + d2 + 0.04);
      nodes.push(osc2, g2);
      sources.push(osc2);
    }

    if (activeVoices.length < MAX_VOICES - 3 && freq * 5.404 < nyquist) {
      const osc3 = ctx.createOscillator();
      const g3 = ctx.createGain();
      osc3.type = 'sine';
      osc3.frequency.setValueAtTime(freq * 5.404, t0);
      g3.gain.setValueAtTime(0.0001, t0);
      g3.gain.linearRampToValueAtTime(basePeak * 0.045 * partialScale, t0 + Math.max(0.005, att * 0.85));
      g3.gain.exponentialRampToValueAtTime(0.0001, t0 + d3);
      osc3.connect(g3);
      g3.connect(outGain);
      osc3.start(t0);
      osc3.stop(t0 + d3 + 0.04);
      nodes.push(osc3, g3);
      sources.push(osc3);
    }

    registerVoice({
      stopAt,
      outGain,
      nodes,
      sources,
      primarySource: osc1,
      cleaned: false,
    });
  }

  // Warm Sub-Bass Root (sine through 180Hz LPF)
  function spawnSubRoot(midi, time, velocity, decay, targetBus) {
    if (!ctx || ctx.state === 'closed') return;
    const t0 = Math.max(ctx.currentTime + 0.002, time);
    const stopAt = t0 + decay + 0.08;
    const osc = ctx.createOscillator();
    const lpf = ctx.createBiquadFilter();
    const outGain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(midiToHz(midi), t0);
    lpf.type = 'lowpass';
    lpf.frequency.value = 180;

    outGain.gain.setValueAtTime(0.0001, t0);
    outGain.gain.linearRampToValueAtTime(0.11 * velocity, t0 + 0.055);
    outGain.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);

    osc.connect(lpf);
    lpf.connect(outGain);
    outGain.connect(targetBus);
    osc.start(t0);
    osc.stop(stopAt);

    registerVoice({
      stopAt,
      outGain,
      nodes: [osc, lpf, outGain],
      sources: [osc],
      primarySource: osc,
      protected: true,
      cleaned: false,
    });
  }

  // Phase-4 & Phase-Unlock Lush Pad Swell (2 triangles ±7c + sub-octave sine)
  // When customDest is omitted, routes through shared padFilter (Layer 4).
  // When standaloneFilter is true, builds a dedicated 1100Hz LPF -> musicBus + 0.48 reverbSend
  // so Phase 1-3 unlocks bloom warmly even while Layer 4 is muted!
  function spawnPadSwell(chordSpec, time, attack, decay, peak, customDest, standaloneFilter = false, cutoffHz = 1100) {
    if (!ctx || ctx.state === 'closed') return;
    const t0 = Math.max(ctx.currentTime + 0.002, time);
    const stopAt = t0 + attack + decay + 0.08;
    const outGain = ctx.createGain();
    outGain.gain.setValueAtTime(0.0001, t0);
    outGain.gain.linearRampToValueAtTime(peak, t0 + attack);
    outGain.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + decay);

    const nodes = [outGain];
    if (standaloneFilter) {
      const localLpf = ctx.createBiquadFilter();
      localLpf.type = 'lowpass';
      localLpf.frequency.value = cutoffHz;
      localLpf.Q.value = 0.7;
      const wetSend = ctx.createGain();
      const stageVis = customDest ? clamp(getEffectiveStage() - 1, 0, 1) : 1.0;
      wetSend.gain.value = 0.44 * stageVis;
      outGain.connect(localLpf);
      localLpf.connect(customDest || musicBus);
      if (reverbSend && wetSend.gain.value > 0.01) {
        localLpf.connect(wetSend);
        wetSend.connect(reverbSend);
      }
      nodes.push(localLpf, wetSend);
    } else {
      outGain.connect(customDest || padFilter || musicBus);
    }

    const sources = [];

    // Sub-octave warm foundation
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(midiToHz(chordSpec.bass), t0);
    subGain.gain.value = 0.52;
    subOsc.connect(subGain);
    subGain.connect(outGain);
    subOsc.start(t0);
    subOsc.stop(stopAt);
    nodes.push(subOsc, subGain);
    sources.push(subOsc);

    // Dual detuned triangles (±7 cents) across core warm pad tones
    for (let i = 0; i < 3; i++) {
      const m = chordSpec.pad[i + 1] || chordSpec.pad[i];
      const hz = midiToHz(m);
      const oA = ctx.createOscillator();
      const oB = ctx.createOscillator();
      oA.type = 'triangle';
      oB.type = 'triangle';
      oA.frequency.setValueAtTime(hz, t0);
      oB.frequency.setValueAtTime(hz, t0);
      oA.detune.value = -7;
      oB.detune.value = 7;
      const vGain = ctx.createGain();
      vGain.gain.value = 0.24;
      oA.connect(vGain);
      oB.connect(vGain);
      vGain.connect(outGain);
      oA.start(t0);
      oB.start(t0);
      oA.stop(stopAt);
      oB.stop(stopAt);
      nodes.push(oA, oB, vGain);
      sources.push(oA, oB);
    }

    registerVoice({
      stopAt,
      outGain,
      nodes,
      sources,
      primarySource: subOsc,
      protected: true,
      cleaned: false,
    });
  }

  // Instrument 1: Warm Plucked Nylon Acoustic Guitar (triangle + sine + 190Hz body resonance + 8ms finger pluck)
  function spawnNylonGuitar({
    freq,
    time,
    velocity = 0.5,
    decay = 1.55,
    normX = 0.5,
    bus = musicBus,
    wet = 0.36,
    accent = false,
    lpfStart = 0,
    attack = 0.004,
  }) {
    if (!ctx || ctx.state === 'closed') return;
    const t0 = Math.max(ctx.currentTime + 0.002, time);
    const vel = clamp(velocity, 0.05, 1.0);
    const att = clamp(attack, 0.003, 0.030);
    const peak = 0.092 * vel;
    const stopAt = t0 + decay + 0.06;

    const spatial = createSpatialNode(normX, bus, wet, reverbSend);
    const outGain = ctx.createGain();
    outGain.gain.setValueAtTime(0.0001, t0);
    outGain.gain.linearRampToValueAtTime(peak, t0 + att);
    outGain.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
    outGain.connect(spatial.input);

    // 190Hz acoustic wooden body resonance peak
    const bodyPeak = ctx.createBiquadFilter();
    bodyPeak.type = 'peaking';
    bodyPeak.frequency.value = 190;
    bodyPeak.Q.value = 1.8;
    bodyPeak.gain.value = 4.2;
    bodyPeak.connect(outGain);

    // String pluck brightness sweep
    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.Q.value = 0.9;
    const startCut = lpfStart > 0 ? lpfStart : lerp(1350, accent ? 2550 : 2150, vel);
    lpf.frequency.setValueAtTime(startCut, t0);
    lpf.frequency.exponentialRampToValueAtTime(480, t0 + 0.32);
    lpf.connect(bodyPeak);

    const oscTri = ctx.createOscillator();
    oscTri.type = 'triangle';
    oscTri.frequency.setValueAtTime(freq, t0);

    const oscSin = ctx.createOscillator();
    oscSin.type = 'sine';
    oscSin.frequency.setValueAtTime(freq, t0);
    const sinGain = ctx.createGain();
    sinGain.gain.value = 0.44;

    oscTri.connect(lpf);
    oscSin.connect(sinGain);
    sinGain.connect(lpf);

    oscTri.start(t0);
    oscSin.start(t0);
    oscTri.stop(stopAt);
    oscSin.stop(stopAt);

    const nodes = [...spatial.nodes, outGain, bodyPeak, lpf, oscTri, oscSin, sinGain];
    const sources = [oscTri, oscSin];

    // 8ms finger-on-nylon pluck transient when polyphony has headroom (skipped for soft-attack SFX)
    if (noiseBuffer && vel >= 0.24 && att < 0.010 && activeVoices.length < MAX_VOICES - 4) {
      const pSrc = ctx.createBufferSource();
      pSrc.buffer = noiseBuffer;
      const pBp = ctx.createBiquadFilter();
      pBp.type = 'bandpass';
      pBp.frequency.value = 1420;
      pBp.Q.value = 1.9;
      const pGain = ctx.createGain();
      pGain.gain.setValueAtTime(0.0001, t0);
      pGain.gain.linearRampToValueAtTime(peak * 0.24, t0 + 0.002);
      pGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.010);
      pSrc.connect(pBp);
      pBp.connect(pGain);
      pGain.connect(spatial.input);
      pSrc.start(t0, Math.random() * 2.0, 0.014);
      nodes.push(pSrc, pBp, pGain);
      sources.push(pSrc);
    }

    registerVoice({
      stopAt,
      outGain,
      nodes,
      sources,
      primarySource: oscTri,
      cleaned: false,
    });
  }

  // Instrument 2: Warm Upright / Finger Bass (sine + soft 2nd harmonic through 320Hz LPF)
  function spawnFingerBass({ midi, time, velocity = 0.72, dur = 0.65, bus = musicBus }) {
    if (!ctx || ctx.state === 'closed') return;
    const t0 = Math.max(ctx.currentTime + 0.002, time);
    const vel = clamp(velocity, 0.1, 1.0);
    const freq = midiToHz(midi);
    const stopAt = t0 + dur + 0.08;

    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.value = 320;
    lpf.Q.value = 0.85;

    const outGain = ctx.createGain();
    outGain.gain.setValueAtTime(0.0001, t0);
    outGain.gain.linearRampToValueAtTime(0.132 * vel, t0 + 0.012);
    outGain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, t0);
    osc1.connect(lpf);

    const osc2 = ctx.createOscillator();
    const g2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, t0);
    g2.gain.setValueAtTime(0.24, t0);
    g2.gain.exponentialRampToValueAtTime(0.05, t0 + Math.min(dur * 0.7, 0.35));
    osc2.connect(g2);
    g2.connect(lpf);

    lpf.connect(outGain);
    outGain.connect(bus);
    osc1.start(t0);
    osc2.start(t0);
    osc1.stop(stopAt);
    osc2.stop(stopAt);

    registerVoice({
      stopAt,
      outGain,
      nodes: [osc1, osc2, g2, lpf, outGain],
      sources: [osc1, osc2],
      primarySource: osc1,
      protected: true,
      cleaned: false,
    });
  }

  // Instrument 3: Soft Acoustic Percussion ('shaker', 'rim', 'kick')
  function spawnSoftPerc({ kind = 'shaker', time, velocity = 0.5, normX = 0.5, bus = musicBus }) {
    if (!ctx || ctx.state === 'closed') return;
    const t0 = Math.max(ctx.currentTime + 0.002, time);
    const vel = clamp(velocity, 0.08, 1.0);

    if (kind === 'kick') {
      const stopAt = t0 + 0.42;
      const spatial = createSpatialNode(0.5, bus, 0.10, reverbSend);
      const osc = ctx.createOscillator();
      const lpf = ctx.createBiquadFilter();
      const outGain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(86, t0);
      osc.frequency.exponentialRampToValueAtTime(40, t0 + 0.18);
      lpf.type = 'lowpass';
      lpf.frequency.value = 165;
      outGain.gain.setValueAtTime(0.0001, t0);
      outGain.gain.linearRampToValueAtTime(0.088 * vel, t0 + 0.010);
      outGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.36);
      osc.connect(lpf);
      lpf.connect(outGain);
      outGain.connect(spatial.input);
      osc.start(t0);
      osc.stop(stopAt);
      registerVoice({
        stopAt,
        outGain,
        nodes: [...spatial.nodes, osc, lpf, outGain],
        sources: [osc],
        primarySource: osc,
        cleaned: false,
      });
      return;
    }

    if (kind === 'rim') {
      const stopAt = t0 + 0.09;
      const spatial = createSpatialNode(normX, bus, 0.24, reverbSend);
      const outGain = ctx.createGain();
      outGain.gain.setValueAtTime(0.0001, t0);
      outGain.gain.linearRampToValueAtTime(0.036 * vel, t0 + 0.002);
      outGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.065);
      outGain.connect(spatial.input);

      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(820, t0);
      osc.frequency.exponentialRampToValueAtTime(440, t0 + 0.022);
      osc.connect(outGain);
      osc.start(t0);
      osc.stop(stopAt);

      const nodes = [...spatial.nodes, outGain, osc];
      const sources = [osc];
      if (noiseBuffer) {
        const nSrc = ctx.createBufferSource();
        nSrc.buffer = noiseBuffer;
        const nBp = ctx.createBiquadFilter();
        nBp.type = 'bandpass';
        nBp.frequency.value = 1650;
        nBp.Q.value = 3.2;
        const nG = ctx.createGain();
        nG.gain.setValueAtTime(0.55, t0);
        nG.gain.exponentialRampToValueAtTime(0.01, t0 + 0.016);
        nSrc.connect(nBp);
        nBp.connect(nG);
        nG.connect(outGain);
        nSrc.start(t0, Math.random() * 2.0, 0.020);
        nodes.push(nSrc, nBp, nG);
        sources.push(nSrc);
      }
      registerVoice({
        stopAt,
        outGain,
        nodes,
        sources,
        primarySource: osc,
        cleaned: false,
      });
      return;
    }

    // 'shaker': soft brushed pink noise
    if (!noiseBuffer) return;
    const stopAt = t0 + 0.08;
    const spatial = createSpatialNode(normX, bus, 0.18, reverbSend);
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 4100;
    bp.Q.value = 1.6;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 5000;
    const outGain = ctx.createGain();
    outGain.gain.setValueAtTime(0.0001, t0);
    outGain.gain.linearRampToValueAtTime(0.022 * vel, t0 + 0.006);
    outGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.055);
    src.connect(bp);
    bp.connect(lp);
    lp.connect(outGain);
    outGain.connect(spatial.input);
    src.start(t0, Math.random() * 2.2, 0.065);
    registerVoice({
      stopAt,
      outGain,
      nodes: [...spatial.nodes, src, bp, lp, outGain],
      sources: [src],
      primarySource: src,
      cleaned: false,
    });
  }

  // Instrument 4: Lush Bowed String / Cello Swell (2 detuned warm sawtooths through 900-1350Hz LPF + slow vibrato)
  function spawnWarmStrings({ chordSpec, time, attack = 0.78, decay = 2.6, peak = 0.036, customDest, cutoffHz = 1120 }) {
    if (!ctx || ctx.state === 'closed') return;
    const t0 = Math.max(ctx.currentTime + 0.002, time);
    const stopAt = t0 + attack + decay + 0.08;

    const outGain = ctx.createGain();
    outGain.gain.setValueAtTime(0.0001, t0);
    outGain.gain.linearRampToValueAtTime(peak, t0 + attack);
    outGain.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + decay);

    const formantLpf = ctx.createBiquadFilter();
    formantLpf.type = 'lowpass';
    formantLpf.Q.value = 0.75;
    formantLpf.frequency.setValueAtTime(cutoffHz * 0.65, t0);
    formantLpf.frequency.linearRampToValueAtTime(cutoffHz, t0 + attack);
    outGain.connect(formantLpf);
    formantLpf.connect(customDest || padFilter || musicBus);

    // Subtle slow bow vibrato
    const vibOsc = ctx.createOscillator();
    const vibGain = ctx.createGain();
    vibOsc.type = 'sine';
    vibOsc.frequency.value = 4.8;
    vibGain.gain.value = 7;
    vibOsc.connect(vibGain);
    vibOsc.start(t0);
    vibOsc.stop(stopAt);

    const nodes = [outGain, formantLpf, vibOsc, vibGain];
    const sources = [vibOsc];
    const stringNotes = [chordSpec.bass + 12, chordSpec.pad[1], chordSpec.pad[2]];
    let primary = null;

    for (let i = 0; i < stringNotes.length; i++) {
      const hz = midiToHz(stringNotes[i]);
      const oA = ctx.createOscillator();
      const oB = ctx.createOscillator();
      oA.type = 'sawtooth';
      oB.type = 'sawtooth';
      oA.frequency.setValueAtTime(hz, t0);
      oB.frequency.setValueAtTime(hz, t0);
      oA.detune.value = -9;
      oB.detune.value = 9;
      vibGain.connect(oA.detune);
      vibGain.connect(oB.detune);

      const vGain = ctx.createGain();
      vGain.gain.value = i === 0 ? 0.30 : 0.22;
      oA.connect(vGain);
      oB.connect(vGain);
      vGain.connect(outGain);
      oA.start(t0);
      oB.start(t0);
      oA.stop(stopAt);
      oB.stop(stopAt);
      if (!primary) primary = oA;
      nodes.push(oA, oB, vGain);
      sources.push(oA, oB);
    }

    registerVoice({
      stopAt,
      outGain,
      nodes,
      sources,
      primarySource: primary,
      protected: true,
      cleaned: false,
    });
  }

  // Instrument 5: Expressive Breathy Bamboo Flute / Ocarina Lead (sine + soft breath noise + delayed 5.2Hz vibrato)
  function spawnFluteLead({ freq, time, velocity = 0.5, dur = 0.65, normX = 0.5, bus = musicBus, wet = 0.50 }) {
    if (!ctx || ctx.state === 'closed') return;
    const t0 = Math.max(ctx.currentTime + 0.002, time);
    const vel = clamp(velocity, 0.08, 1.0);
    const peak = 0.072 * vel;
    const stopAt = t0 + dur + 0.24;

    const spatial = createSpatialNode(normX, bus, wet, reverbSend);
    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.value = 2600;
    lpf.Q.value = 0.7;

    const outGain = ctx.createGain();
    outGain.gain.setValueAtTime(0.0001, t0);
    outGain.gain.linearRampToValueAtTime(peak, t0 + 0.045);
    outGain.gain.setValueAtTime(peak * 0.90, t0 + Math.max(0.06, dur * 0.72));
    outGain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + 0.20);
    outGain.connect(lpf);
    lpf.connect(spatial.input);

    const oscSin = ctx.createOscillator();
    oscSin.type = 'sine';
    oscSin.frequency.setValueAtTime(freq, t0);
    oscSin.connect(outGain);

    const oscTri = ctx.createOscillator();
    const triGain = ctx.createGain();
    oscTri.type = 'triangle';
    oscTri.frequency.setValueAtTime(freq, t0);
    triGain.gain.value = 0.14;
    oscTri.connect(triGain);
    triGain.connect(outGain);

    // Delayed 5.2Hz expressive vibrato
    const vibOsc = ctx.createOscillator();
    const vibGain = ctx.createGain();
    vibOsc.type = 'sine';
    vibOsc.frequency.value = 5.2;
    vibGain.gain.setValueAtTime(0, t0);
    vibGain.gain.linearRampToValueAtTime(12, t0 + 0.18);
    vibOsc.connect(vibGain);
    vibGain.connect(oscSin.detune);
    vibGain.connect(oscTri.detune);

    oscSin.start(t0);
    oscTri.start(t0);
    vibOsc.start(t0);
    oscSin.stop(stopAt);
    oscTri.stop(stopAt);
    vibOsc.stop(stopAt);

    const nodes = [...spatial.nodes, lpf, outGain, oscSin, oscTri, triGain, vibOsc, vibGain];
    const sources = [oscSin, oscTri, vibOsc];

    // Soft breath noise air chiff
    if (noiseBuffer && activeVoices.length < MAX_VOICES - 4) {
      const bSrc = ctx.createBufferSource();
      bSrc.buffer = noiseBuffer;
      const bBp = ctx.createBiquadFilter();
      bBp.type = 'bandpass';
      bBp.frequency.value = clamp(freq * 1.35, 900, 2400);
      bBp.Q.value = 2.2;
      const bGain = ctx.createGain();
      bGain.gain.setValueAtTime(0.0001, t0);
      bGain.gain.linearRampToValueAtTime(0.011 * vel, t0 + 0.038);
      bGain.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.min(dur, 0.35));
      bSrc.connect(bBp);
      bBp.connect(bGain);
      bGain.connect(spatial.input);
      bSrc.start(t0, Math.random() * 1.8, Math.min(dur + 0.04, 0.40));
      nodes.push(bSrc, bBp, bGain);
      sources.push(bSrc);
    }

    registerVoice({
      stopAt,
      outGain,
      nodes,
      sources,
      primarySource: oscSin,
      cleaned: false,
    });
  }

  // --- 75 BPM 32-Bar Japanese Royal-Road Band Sequencer ---

  function isLayerAudible(idx) {
    const afterglow = smoothstep(4.5, 9.0, postClimaxTimer);
    return computeStemTarget(idx, getEffectiveStage(), afterglow) > 0.015 || layerShadow[idx] > 0.015;
  }

  function scheduleSixteenthStep(step, stepTime) {
    const stepInBar = step % 16;
    const barNum = Math.floor(step / 16);
    const chordIdx = barNum % SONG_BARS;
    const cycleNum = Math.floor(barNum / SONG_BARS);
    const effStage = getEffectiveStage();
    const movIdx = getMovementIdx();
    const mov = MOVEMENTS[movIdx];
    const chord = mov.chords[chordIdx];

    const inFinaleFanfare = stepTime < finaleFanfareUntil;
    const afterglow = smoothstep(4.5, 9.0, postClimaxTimer);
    const afterglowScale = lerp(1.0, 0.84, afterglow);
    const lpfGlow = lerp(1.0, 0.84, afterglow);
    const phraseVel = getPhraseContour(stepInBar, chordIdx) * afterglowScale;
    const isOff16th = (stepInBar & 1) === 1;
    const swingOffset = isOff16th ? 0.009 : 0; // +9ms subtle 16th-note micro-swing
    const rubato = getRubatoOffset(stepInBar, chordIdx);
    const playTime = stepTime + 0.012 + swingOffset + rubato;
    const gridTime = stepTime + 0.004 + swingOffset;

    if (inFinaleFanfare) {
      // Gracefully duck loop (~-6dB via layerGains + suppress competing leads/perc) while keeping subtle F# harmonic continuity
      if (isLayerAudible(1) && (stepInBar === 0 || stepInBar === 8)) {
        const contMidi = stepInBar === 0 ? 54 : 61;
        spawnNylonGuitar({
          freq: midiToHz(contMidi),
          time: playTime,
          velocity: 0.22,
          decay: 1.5,
          normX: stepInBar === 0 ? 0.35 : 0.65,
          bus: layerGains[1],
          wet: 0.42,
          accent: false,
          lpfStart: 1350,
        });
      }
      return;
    }

    // Stem 0: Felt Piano (0-1 warm solo lead, 2-3 bright-octave lead, 4-5 gentle block chords, 6-7 octave reunion)
    if (isLayerAudible(0)) {
      if (movIdx === 0) {
        if (stepInBar === 0 && barNum % 2 === 0) {
          spawnFeltEP({
            freq: midiToHz(chord.breath[0]),
            time: stepTime + 0.004,
            velocity: 0.24 * afterglowScale,
            decay: 2.8,
            normX: 0.36,
            bus: layerGains[0],
            wet: 0.46,
            attack: 0.016,
            hammer: false,
            lpfStart: 1450 * lpfGlow,
            lpfEnd: 540,
          });
        }
        if (stepInBar % 2 === 0) {
          const slot8 = stepInBar >> 1;
          const leadMidi = mov.lead[chordIdx][slot8];
          if (leadMidi > 0) {
            const leadVel = clamp((slot8 === 0 || leadMidi >= 75 ? 0.60 : 0.56) * (0.90 + 0.10 * phraseVel), 0.54, 0.64) * afterglowScale;
            const leadCut = (leadMidi >= 75 ? 3160 : 2880) * lpfGlow;
            spawnFeltEP({
              freq: midiToHz(leadMidi),
              time: playTime,
              velocity: leadVel,
              decay: 2.75,
              normX: 0.48 + (slot8 % 3) * 0.04,
              bus: layerGains[0],
              wet: 0.48,
              attack: 0.007,
              hammer: true,
              lpfStart: leadCut,
              lpfEnd: 720,
            });
          }
        }
      } else if (movIdx === 1) {
        // Realms 2-3: Play CORE_THEME_LEAD in original bright octave (no down-octave burying)
        if (stepInBar % 2 === 0) {
          const slot8 = stepInBar >> 1;
          const leadMidi = mov.lead[chordIdx][slot8];
          if (leadMidi > 0) {
            const leadVel = clamp((slot8 === 0 || leadMidi >= 75 ? 0.58 : 0.54) * (0.90 + 0.10 * phraseVel), 0.50, 0.62) * afterglowScale;
            const leadCut = (leadMidi >= 75 ? 3080 : 2820) * lpfGlow;
            spawnFeltEP({
              freq: midiToHz(leadMidi),
              time: playTime,
              velocity: leadVel,
              decay: 2.7,
              normX: 0.48 + (slot8 % 3) * 0.04,
              bus: layerGains[0],
              wet: 0.50,
              attack: 0.008,
              hammer: true,
              lpfStart: leadCut,
              lpfEnd: 700,
            });
          }
        }
      } else if (movIdx === 2) {
        // Realms 4-5: Gentle felt piano block chords supporting bamboo flute lead
        if (stepInBar === 0) {
          for (let i = 0; i < 3; i++) {
            const chordMidi = chord.voicing[i];
            if (chordMidi) {
              spawnFeltEP({
                freq: midiToHz(chordMidi),
                time: playTime + i * 0.016,
                velocity: clamp((0.22 - i * 0.02) * phraseVel, 0.12, 0.28),
                decay: 2.4,
                normX: 0.36 + i * 0.12,
                bus: layerGains[0],
                wet: 0.48,
                attack: 0.014,
                hammer: false,
                lpfStart: 1580 * lpfGlow,
                lpfEnd: 560,
              });
            }
          }
        } else if (stepInBar === 8) {
          spawnFeltEP({
            freq: midiToHz(chord.voicing[2]),
            time: playTime,
            velocity: clamp(0.17 * phraseVel, 0.10, 0.24),
            decay: 1.9,
            normX: 0.58,
            bus: layerGains[0],
            wet: 0.48,
            attack: 0.014,
            hammer: false,
            lpfStart: 1500 * lpfGlow,
            lpfEnd: 540,
          });
        }
      } else if (movIdx === 3 && stepInBar % 2 === 0) {
        const slot8 = stepInBar >> 1;
        const leadMidi = mov.lead[chordIdx][slot8];
        if (leadMidi > 0) {
          const isPeak = leadMidi >= 75;
          spawnFeltEP({
            freq: midiToHz(leadMidi),
            time: playTime,
            velocity: clamp((isPeak ? 0.58 : 0.53) * (0.90 + 0.10 * phraseVel), 0.48, 0.63) * afterglowScale,
            decay: 2.8,
            normX: 0.45 + (slot8 % 3) * 0.05,
            bus: layerGains[0],
            wet: 0.52,
            attack: 0.008,
            hammer: isPeak && afterglow < 0.5,
            lpfStart: (leadMidi >= 80 ? 2950 : 2760) * lpfGlow,
            lpfEnd: 700,
          });
          if (afterglow < 0.65) {
            spawnFeltEP({
              freq: midiToHz(leadMidi - 12),
              time: playTime + 0.005,
              velocity: clamp(0.28 * phraseVel * (1 - afterglow * 0.4), 0.10, 0.36),
              decay: 2.45,
              normX: 0.55,
              bus: layerGains[0],
              wet: 0.46,
              attack: 0.012,
              hammer: false,
              lpfStart: 1850 * lpfGlow,
            });
          }
        }
      }
    }

    // Stem 1: Warm Nylon Acoustic Guitar Sparse Lyrical Arpeggio (open space for lead melody)
    if (isLayerAudible(1) && stepInBar % 2 === 0) {
      const slot8 = stepInBar >> 1;
      const playSlot = effStage <= 5.5
        ? (slot8 === 0 || slot8 === 2 || slot8 === 3 || slot8 === 5 || slot8 === 6)
        : (slot8 === 0 || slot8 === 3 || slot8 === 5);
      if (playSlot) {
        const pickMap = [0, 2, 1, 4, 0, 5, 6, 7];
        const arpMidi = chord.arp[pickMap[slot8]];
        const isAccent = slot8 === 0 || slot8 === 3;
        const velMap = [0.48, 0.32, 0.36, 0.42, 0.30, 0.36, 0.34, 0.30];
        spawnNylonGuitar({
          freq: midiToHz(arpMidi),
          time: playTime,
          velocity: clamp(velMap[slot8] * phraseVel, 0.16, 0.56),
          decay: slot8 === 0 ? 1.95 : 1.45,
          normX: 0.28 + ((slot8 * 3 + chordIdx) % 5) * 0.11,
          bus: layerGains[1],
          wet: 0.36,
          accent: isAccent,
        });
      }
    }

    // Stem 2: Warm Walking Finger Bass (dotted-quarter + eighth forward momentum)
    if (isLayerAudible(2)) {
      if (stepInBar === 0) {
        spawnFingerBass({ midi: chord.bass, time: gridTime, velocity: 0.78 * afterglowScale, dur: 0.88, bus: layerGains[2] });
      } else if (stepInBar === 6) {
        spawnFingerBass({ midi: chord.bass + 7, time: gridTime, velocity: 0.58 * afterglowScale, dur: 0.42, bus: layerGains[2] });
      } else if (stepInBar === 8) {
        spawnFingerBass({ midi: chord.bass, time: gridTime, velocity: 0.64 * afterglowScale, dur: 0.62, bus: layerGains[2] });
      } else if (stepInBar === 14) {
        const walkMidi = chordIdx % 2 === 0 ? chord.arp[1] - 12 : chord.bass + 5;
        spawnFingerBass({
          midi: walkMidi < 34 ? walkMidi + 12 : walkMidi,
          time: gridTime,
          velocity: 0.54 * afterglowScale,
          dur: 0.34,
          bus: layerGains[2],
        });
      }
    }

    // Stem 3: Warm Strings Supporting Sustained Notes & Scene 2-3 Rest-Beat Furin Chimes
    if (isLayerAudible(3)) {
      if (stepInBar === 0 && (movIdx === 1 || movIdx === 3 || chordIdx % 2 === 0)) {
        spawnWarmStrings({
          chordSpec: chord,
          time: stepTime + 0.01,
          attack: 0.68,
          decay: 2.95,
          peak: (movIdx === 1 ? 0.032 : 0.038) * afterglowScale,
          customDest: layerGains[3],
          cutoffHz: movIdx === 1 ? 1060 : 1180,
        });
      }
      // Very light Edo glass furin chime in Realms 2-3 strictly on rest beats
      if (effStage >= 1.8 && effStage <= 3.8 && (stepInBar === 4 || stepInBar === 12)) {
        const slot8 = stepInBar >> 1;
        const isRestBeat = mov.lead[chordIdx][slot8] === 0 && (slot8 === 0 || mov.lead[chordIdx][slot8 - 1] === 0);
        if (isRestBeat) {
          const pool = MOVEMENT_POOLS[movIdx][chordIdx].furin;
          const bellMidi = pool[(chordIdx + barNum + (stepInBar === 4 ? 1 : 2)) % pool.length] || CHIME_NOTES[chordIdx % CHIME_NOTES.length];
          spawnCelesta({
            freq: midiToHz(bellMidi),
            time: playTime,
            velocity: 0.13 * phraseVel,
            normX: stepInBar === 4 ? 0.34 : 0.68,
            bus: layerGains[3],
            wet: 0.66,
            decayScale: 1.05,
            lowpassHz: 2600 * lpfGlow,
            attack: 0.008,
          });
        }
      }
    }

    // Stem 4: Soft Acoustic Percussion (gentle upbeat shaker + wooden rim + heartbeat taiko kick)
    if (isLayerAudible(4)) {
      if (stepInBar === 0 || stepInBar === 6 || (stepInBar === 10 && (barNum % 2 === 1 || effStage >= 4.0))) {
        spawnSoftPerc({
          kind: 'kick',
          time: gridTime,
          velocity: (stepInBar === 0 ? 0.72 : stepInBar === 6 ? 0.42 : 0.48) * afterglowScale,
          bus: layerGains[4],
        });
      }
      if (stepInBar === 4 || stepInBar === 12) {
        spawnSoftPerc({
          kind: 'rim',
          time: gridTime,
          velocity: 0.48 * afterglowScale,
          normX: stepInBar === 4 ? 0.42 : 0.58,
          bus: layerGains[4],
        });
      }
      if (stepInBar === 2 || stepInBar === 6 || stepInBar === 10 || stepInBar === 14) {
        spawnSoftPerc({
          kind: 'shaker',
          time: gridTime,
          velocity: (stepInBar === 2 || stepInBar === 10 ? 0.34 : 0.26) * afterglowScale,
          normX: 0.62,
          bus: layerGains[4],
        });
      }
    }

    // Stem 5: Expressive Bamboo Flute Lead (Scenes 4-5 CORE_THEME_LEAD + 6-7 sustained call/response)
    if (isLayerAudible(5) && stepInBar % 2 === 0) {
      const slot8 = stepInBar >> 1;
      if (movIdx === 2) {
        const noteMidi = mov.lead[chordIdx][slot8];
        if (noteMidi > 0) {
          let sustainSlots = 0;
          for (let s = slot8 + 1; s < 8 && mov.lead[chordIdx][s] === 0; s++) {
            sustainSlots += 1;
          }
          const fluteDur = 0.44 + sustainSlots * 0.34;
          const fluteVel = clamp((noteMidi >= 75 ? 0.65 : 0.59) * (0.94 + 0.08 * phraseVel), 0.56, 0.68) * afterglowScale;
          spawnFluteLead({
            freq: midiToHz(noteMidi),
            time: playTime,
            velocity: fluteVel,
            dur: fluteDur,
            normX: 0.46 + (slot8 % 4) * 0.04,
            bus: layerGains[5],
            wet: 0.52,
          });
        } else if (effStage >= 4.6 && cycleNum % 2 === 1 && slot8 === 6 && mov.lead[chordIdx][5] === 0) {
          // Rare subtle Scene 5 starlight sparkle strictly on breath rests
          spawnCelesta({
            freq: midiToHz(chord.pin[2]),
            time: playTime + 0.006,
            velocity: 0.14 * phraseVel,
            normX: 0.72,
            bus: layerGains[5],
            wet: 0.68,
            decayScale: 0.9,
            lowpassHz: 2500,
            attack: 0.008,
          });
        }
      } else if (movIdx === 3 && (slot8 === 5 || slot8 === 6) && mov.lead[chordIdx][slot8] === 0 && mov.lead[chordIdx][slot8 - 1] === 0) {
        // Tender sustained call/response phrase answer in Scenes 6-7 rest gaps
        const answerMidi = chord.pin[slot8 === 5 ? 1 : 2];
        spawnFluteLead({
          freq: midiToHz(answerMidi),
          time: playTime,
          velocity: 0.38 * phraseVel,
          dur: 0.72,
          normX: 0.66,
          bus: layerGains[5],
          wet: 0.56,
        });
      }
    }

    // Stem 6: Scene 3 Soft Rhodes & Scenes 6-7 Reunion Counter-Melody
    if (isLayerAudible(6)) {
      if (movIdx === 1 && stepInBar === 0) {
        for (let i = 0; i < 3; i++) {
          spawnFeltEP({
            freq: midiToHz(chord.voicing[i]),
            time: playTime + i * 0.022,
            velocity: clamp(0.16 * phraseVel, 0.08, 0.22),
            decay: 2.3,
            normX: 0.36 + i * 0.10,
            bus: layerGains[6],
            wet: 0.48,
            attack: 0.014,
            hammer: false,
            lpfStart: 1650 * lpfGlow,
          });
        }
      } else if (movIdx === 3 && stepInBar % 2 === 0) {
        const slot8 = stepInBar >> 1;
        const cMidi = COUNTER_MOTIF_32[chordIdx][slot8];
        if (cMidi > 0) {
          spawnFeltEP({
            freq: midiToHz(cMidi),
            time: playTime + 0.004,
            velocity: clamp(0.26 * phraseVel, 0.12, 0.34),
            decay: 2.45,
            normX: 0.32 + (slot8 % 3) * 0.14,
            bus: layerGains[6],
            wet: 0.48,
            attack: 0.012,
            hammer: false,
            lpfStart: 1850 * lpfGlow,
          });
        }
      }
    }

    // Stem 7: Stage 7 Climax Lush Bowed Strings Pad
    if (isLayerAudible(7) && stepInBar === 0) {
      spawnWarmStrings({
        chordSpec: chord,
        time: stepTime + 0.006,
        attack: 0.95,
        decay: 2.95,
        peak: 0.044 * afterglowScale,
        customDest: padFilter,
        cutoffHz: 1220,
      });
    }
  }

  // Rural summer night cricket chirp train (4.3kHz, 3-4 x 18ms pulses, panned ±0.7)
  function spawnNightCricket(panNormX, delayOffset = 0, volScale = 1.0) {
    if (!canPlay()) return;
    const t0 = ctx.currentTime + 0.01 + delayOffset;
    const pulses = 3 + (Math.random() < 0.45 ? 1 : 0);
    const period = 0.029;
    const stopAt = t0 + pulses * period + 0.05;

    const spatial = createSpatialNode(panNormX, ambBus, 0.22, reverbSend);
    const osc = ctx.createOscillator();
    const env = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(4260 + Math.random() * 110, t0);
    env.gain.setValueAtTime(0.00001, t0);

    const peak = (0.0065 + Math.random() * 0.0045) * volScale;
    for (let p = 0; p < pulses; p++) {
      const ps = t0 + p * period;
      env.gain.setValueAtTime(0.00001, ps);
      env.gain.linearRampToValueAtTime(peak, ps + 0.0035);
      env.gain.setValueAtTime(peak * 0.88, ps + 0.0125);
      env.gain.exponentialRampToValueAtTime(0.00001, ps + 0.0185);
    }

    osc.connect(env);
    env.connect(spatial.input);
    osc.start(t0);
    osc.stop(stopAt);

    registerVoice({
      stopAt,
      outGain: env,
      nodes: [...spatial.nodes, osc, env],
      sources: [osc],
      primarySource: osc,
      cleaned: false,
    });
  }

  // --- Public Locked API Methods (all no-throw, safe defaults) ---

  function syncMute() {
    if (!ctx || !masterGain || ctx.state === 'closed') return;
    const now = ctx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setTargetAtTime(state.muted ? 0.00001 : 0.80, now, 0.07);
    if (state.muted) {
      if (chargeRig) {
        chargeRig.env.gain.setTargetAtTime(0.00001, now, 0.04);
        wasCharging = false;
        chargeMilestone = 0;
      }
      if (glideRig) {
        glideRig.gain.gain.setTargetAtTime(0.00001, now, 0.05);
      }
    }
  }

  function unlock() {
    try {
      if (!initGraph() || !ctx) return;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      state.audioStarted = true;
      syncMute();
    } catch (_) {}
  }

  function setMuted(b = false) {
    try {
      state.muted = Boolean(b);
      if (!state.muted) unlock();
      syncMute();
    } catch (_) {}
  }

  function playWaterRipple(normX = 0.5, strength = 0.7) {
    try {
      if (!canPlay()) return;
      const now = ctx.currentTime + 0.004;
      if (now - lastWaterAt < 0.26) return;
      lastWaterAt = now;

      const nx = clamp(Number.isFinite(normX) ? normX : 0.5, 0, 1);
      const str = clamp(Number.isFinite(strength) ? strength : 0.7, 0.15, 1.25);
      const bw = getBeatWarmthValue(now);
      const beatGain = lerp(0.92, 1.04, bw);
      const beatCut = lerp(0.92, 1.06, bw);
      const movIdx = getMovementIdx();
      const cIdx = getChordIdxAt(now, false);
      const pool = MOVEMENT_POOLS[movIdx][cIdx].ripple;
      let noteIdx = clamp(Math.round(nx * (pool.length - 1)), 0, pool.length - 1);
      if (noteIdx === lastWaterNoteIdx && pool.length > 1) {
        noteIdx = noteIdx < pool.length - 1 ? noteIdx + 1 : noteIdx - 1;
      }
      lastWaterNoteIdx = noteIdx;
      const freq = midiToHz(pool[noteIdx]);

      // Gentle velvet felt-EP droplet ornament (softened attack slope & warm LPF)
      spawnFeltEP({
        freq,
        time: now,
        velocity: clamp((0.18 + str * 0.14) * beatGain, 0.14, 0.36),
        decay: 1.9,
        normX: nx,
        bus: sfxBus,
        wet: 0.54,
        attack: 0.018,
        hammer: false,
        lpfStart: 1280 * beatCut,
        lpfEnd: 480,
      });
    } catch (_) {}
  }

  function playStarHarp(normY = 0.4, normX = 0.5) {
    try {
      if (!canPlay()) return;
      const now = ctx.currentTime + 0.004;
      if (now - lastStarHarpAt < 0.26) return;
      const withinCombo = now - lastStarHarpAt <= 3.0;
      lastStarHarpAt = now;

      const ny = clamp(Number.isFinite(normY) ? normY : 0.4, 0, 1);
      const nx = clamp(Number.isFinite(normX) ? normX : 0.5, 0, 1);
      const bw = getBeatWarmthValue(now);
      const beatGain = lerp(0.92, 1.04, bw);
      const beatCut = lerp(0.92, 1.06, bw);
      const movIdx = getMovementIdx();
      const cIdx = getChordIdxAt(now, false);
      const pool = MOVEMENT_POOLS[movIdx][cIdx].harp;
      const chordRootPc = MOVEMENTS[movIdx].chords[cIdx].bass % 12;

      let chosenMidi;
      if (withinCombo) {
        starComboStep++;
        let nextIdx = 0;
        for (let i = 0; i < pool.length; i++) {
          if (pool[i] > lastStarMidi) {
            nextIdx = i;
            break;
          }
          nextIdx = pool.length - 1;
        }
        if (starComboStep % 3 === 0) {
          const fifthPc = (chordRootPc + 7) % 12;
          for (let i = Math.max(3, nextIdx); i < pool.length; i++) {
            const pc = pool[i] % 12;
            if (pc === chordRootPc || pc === fifthPc) {
              nextIdx = i;
              break;
            }
          }
        }
        chosenMidi = pool[clamp(nextIdx, 0, pool.length - 1)];
      } else {
        starComboStep = 1;
        const baseIdx = clamp(Math.round((1 - ny) * (pool.length - 4)), 0, Math.max(0, pool.length - 4));
        chosenMidi = pool[baseIdx];
      }

      lastStarMidi = chosenMidi >= pool[pool.length - 1] ? pool[Math.floor(pool.length * 0.35)] : chosenMidi;

      // Soft warm nylon/harp ornament (0.18-0.33 velocity, 1750Hz LPF, silky attack)
      const isResolution = starComboStep % 3 === 0;
      spawnNylonGuitar({
        freq: midiToHz(chosenMidi),
        time: now,
        velocity: clamp((isResolution ? 0.32 : 0.22) * beatGain, 0.18, 0.33),
        decay: isResolution ? 1.85 : 1.45,
        normX: nx,
        bus: sfxBus,
        wet: 0.48,
        accent: false,
        lpfStart: 1750 * beatCut,
        attack: 0.011,
      });

      if (isResolution) {
        spawnFeltEP({
          freq: midiToHz(chosenMidi - 12),
          time: now + 0.016,
          velocity: 0.20 * beatGain,
          decay: 2.3,
          normX: nx,
          bus: sfxBus,
          wet: 0.50,
          attack: 0.016,
          hammer: false,
          lpfStart: 1550 * beatCut,
          lpfEnd: 520,
        });
      }
    } catch (_) {}
  }

  function playWindChime(intensity = 0.5, normX = 0.5) {
    try {
      if (!canPlay()) return;
      const now = ctx.currentTime + 0.004;
      if (now - lastChimeAt < 0.42) return;
      lastChimeAt = now;

      const inten = clamp(Number.isFinite(intensity) ? intensity : 0.5, 0.15, 1.0);
      const nx = clamp(Number.isFinite(normX) ? normX : 0.5, 0, 1);
      const bw = getBeatWarmthValue(now);
      const beatGain = lerp(0.92, 1.04, bw);
      const beatCut = lerp(0.92, 1.06, bw);
      const movIdx = getMovementIdx();
      const strikes = inten > 0.62 ? 2 : 1;
      let offset = 0;
      let lastPick = -1;

      for (let i = 0; i < strikes; i++) {
        const strikeTime = now + offset;
        const cIdx = getChordIdxAt(strikeTime, false);
        const pool = MOVEMENT_POOLS[movIdx][cIdx].chime;
        let pick = Math.floor(Math.random() * pool.length);
        if (pick === lastPick && pool.length > 1) pick = (pick + 1) % pool.length;
        lastPick = pick;

        spawnCelesta({
          freq: midiToHz(pool[pick]),
          time: strikeTime,
          velocity: clamp((0.19 + inten * 0.13) * (1 - i * 0.14) * beatGain, 0.14, 0.34),
          normX: clamp(nx + (i - 0.5) * 0.06, 0.05, 0.95),
          bus: sfxBus,
          wet: 0.66,
          decayScale: 1.05,
          lowpassHz: 2350 * beatCut,
          attack: 0.013,
          partialScale: 0.45,
        });
        offset += 0.085 + Math.random() * 0.065;
      }
    } catch (_) {}
  }

  // Scene 3 (风铃) chord-locked 5-note Edo glass furin + submerged water reflection echo
  function playChimeNote(slotIdx = 0, normX = 0.5, isWaterEcho = false) {
    try {
      if (!canPlay()) return;
      const now = ctx.currentTime + 0.004;
      const idx = clamp(Math.round(Number(slotIdx) || 0), 0, CHIME_NOTES.length - 1);
      const nx = clamp(Number.isFinite(normX) ? normX : 0.5, 0, 1);
      const bw = getBeatWarmthValue(now);
      const beatGain = lerp(0.92, 1.04, bw);
      const beatCut = lerp(0.92, 1.06, bw);
      const movIdx = getMovementIdx();
      const cIdx = getChordIdxAt(now, false);
      const pool = MOVEMENT_POOLS[movIdx][cIdx].furin;
      const midi = pool && pool.length > 0
        ? pool[clamp(Math.round((idx / 4) * (pool.length - 1)), 0, pool.length - 1)]
        : CHIME_NOTES[idx];
      const freq = midiToHz(midi);

      if (isWaterEcho) {
        // Submerged reflection bell: softened velocity through 1300Hz lowpass + valley reverb
        spawnCelesta({
          freq,
          time: now,
          velocity: 0.42 * 0.40 * beatGain,
          normX: nx,
          bus: sfxBus,
          wet: 0.72,
          decayScale: 1.15,
          lowpassHz: 1300 * beatCut,
          attack: 0.013,
          partialScale: 0.45,
        });
      } else {
        // Silky luminous glass furin ornament locked to active bar harmony (reduced velocity & upper partials)
        spawnCelesta({
          freq,
          time: now,
          velocity: 0.42 * beatGain,
          normX: nx,
          bus: sfxBus,
          wet: 0.44,
          decayScale: 1.10,
          lowpassHz: 2400 * beatCut,
          attack: 0.012,
          partialScale: 0.45,
        });
      }
    } catch (_) {}
  }

  // Scene 0 (稻野) bamboo-paper swish + warm rising 2-note interval locked to progress0to1
  function playPinwheelWhir(progress0to1 = 0.5, normX = 0.5) {
    try {
      if (!canPlay()) return;
      const now = ctx.currentTime + 0.004;
      if (now - lastPinwheelAt < 0.36) return;
      lastPinwheelAt = now;

      const prog = clamp(Number.isFinite(progress0to1) ? progress0to1 : 0.5, 0, 1);
      const nx = clamp(Number.isFinite(normX) ? normX : 0.5, 0, 1);
      const bw = getBeatWarmthValue(now);
      const beatGain = lerp(0.92, 1.04, bw);
      const beatCut = lerp(0.92, 1.06, bw);
      const movIdx = getMovementIdx();
      const cIdx = getChordIdxAt(now, false);
      const chord = MOVEMENTS[movIdx].chords[cIdx];

      // Soft airy bamboo-paper swish
      if (noiseBuffer) {
        const dur = lerp(0.11, 0.18, prog);
        const spatial = createSpatialNode(nx, sfxBus, 0.30, reverbSend);
        const src = ctx.createBufferSource();
        src.buffer = noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(lerp(560, 920, prog) * beatCut, now);
        bp.frequency.exponentialRampToValueAtTime(lerp(760, 1420, prog) * beatCut, now + dur);
        bp.Q.value = 1.7;

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime((0.014 + 0.020 * prog) * beatGain, now + 0.024);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        src.connect(bp);
        bp.connect(g);
        g.connect(spatial.input);
        src.start(now, Math.random() * 1.8, dur + 0.03);

        registerVoice({
          stopAt: now + dur + 0.05,
          outGain: g,
          nodes: [...spatial.nodes, src, bp, g],
          sources: [src],
          primarySource: src,
          cleaned: false,
        });
      }

      // Warm rising 2-note felt-EP + celesta harmonic interval (<0.4 root/3rd, 0.4..0.8 3rd/5th, >=0.8 5th/9th)
      const pin = chord.pin;
      const tier = prog < 0.4 ? 0 : prog < 0.8 ? 1 : 2;
      const noteLow = pin[tier];
      const noteHigh = pin[tier + 1];

      spawnFeltEP({
        freq: midiToHz(noteLow),
        time: now + 0.006,
        velocity: (0.28 + prog * 0.14) * beatGain,
        decay: 2.1,
        normX: clamp(nx - 0.05, 0.05, 0.95),
        bus: sfxBus,
        wet: 0.50,
        attack: 0.012,
        hammer: false,
        lpfStart: 1850 * beatCut,
        lpfEnd: 640,
      });
      spawnNylonGuitar({
        freq: midiToHz(noteHigh),
        time: now + 0.068,
        velocity: (0.28 + prog * 0.18) * beatGain,
        decay: tier === 2 ? 1.85 : 1.4,
        normX: clamp(nx + 0.06, 0.05, 0.95),
        bus: sfxBus,
        wet: 0.52,
        accent: tier === 2,
        lpfStart: (tier === 2 ? 2500 : 2100) * beatCut,
      });
    } catch (_) {}
  }

  // Scene 4 (灯津) chord-locked warm octave-doubled Rhodes + festival koto/nylon fifth bloom for Heart Lantern
  function playHeartLanternChime(normX = 0.5) {
    try {
      if (!canPlay()) return;
      const now = ctx.currentTime + 0.004;
      const nx = clamp(Number.isFinite(normX) ? normX : 0.5, 0, 1);
      const bw = getBeatWarmthValue(now);
      const beatGain = lerp(0.92, 1.04, bw);
      const beatCut = lerp(0.92, 1.06, bw);
      const movIdx = getMovementIdx();
      const cIdx = getChordIdxAt(now, false);
      const chord = MOVEMENTS[movIdx].chords[cIdx];
      const pool = MOVEMENT_POOLS[movIdx][cIdx].harp;
      const base = clamp(Math.floor(pool.length * 0.2), 0, Math.max(0, pool.length - 5));

      // Warm octave-doubled active-bar Rhodes chord tones from safePcs (softened bloom ornament)
      const rhodesNotes = [pool[base], pool[base + 2], pool[Math.min(pool.length - 1, base + 4)]];
      for (let i = 0; i < rhodesNotes.length; i++) {
        spawnFeltEP({
          freq: midiToHz(rhodesNotes[i]),
          time: now + i * 0.036,
          velocity: (i === 1 ? 0.28 : 0.36) * beatGain,
          decay: 2.9,
          normX: clamp(nx + (i - 1) * 0.08, 0.08, 0.92),
          bus: sfxBus,
          wet: 0.56,
          attack: 0.018,
          hammer: false,
          lpfStart: 1750 * beatCut,
          lpfEnd: 560,
        });
      }

      // Warm plucked nylon/koto consonant interval bloom locked to active bar
      spawnNylonGuitar({
        freq: midiToHz(chord.pin[2]),
        time: now + 0.06,
        velocity: 0.32 * beatGain,
        decay: 1.8,
        normX: clamp(nx - 0.06, 0.05, 0.95),
        bus: sfxBus,
        wet: 0.56,
        accent: false,
        lpfStart: 1900 * beatCut,
        attack: 0.012,
      });
      spawnNylonGuitar({
        freq: midiToHz(chord.pin[3]),
        time: now + 0.145,
        velocity: 0.36 * beatGain,
        decay: 2.0,
        normX: clamp(nx + 0.08, 0.05, 0.95),
        bus: sfxBus,
        wet: 0.58,
        accent: false,
        lpfStart: 2050 * beatCut,
        attack: 0.012,
      });
    } catch (_) {}
  }

  function playLanternUnderArch(normX = 0.5) {
    try {
      if (!canPlay()) return;
      const now = ctx.currentTime + 0.005;
      const nx = clamp(Number.isFinite(normX) ? normX : 0.5, 0, 1);
      const bw = getBeatWarmthValue(now);
      const beatGain = lerp(0.92, 1.04, bw);
      const beatCut = lerp(0.92, 1.06, bw);
      const movIdx = getMovementIdx();
      const cIdx = getChordIdxAt(now, false);
      const chord = MOVEMENTS[movIdx].chords[cIdx];

      // Root + consonant upper color locked strictly to active bar harmony
      const archRoot = chord.pad[0] > 57 ? chord.pad[0] - 12 : chord.pad[0];
      const archColor = chord.pad[3];

      // Stone-arch 18ms feedback comb resonator (delay 18ms, feedback 0.5)
      const spatial = createSpatialNode(nx, sfxBus, 0.54, reverbSend);
      const combIn = ctx.createGain();
      const combOut = ctx.createGain();
      const combDelay = ctx.createDelay(0.05);
      const combFb = ctx.createGain();
      const combDamp = ctx.createBiquadFilter();

      combDelay.delayTime.value = 0.018;
      combFb.gain.value = 0.50;
      combDamp.type = 'lowpass';
      combDamp.frequency.value = 2400 * beatCut;
      combOut.gain.setValueAtTime(0.85, now);
      combOut.gain.setValueAtTime(0.85, now + 2.4);
      combOut.gain.exponentialRampToValueAtTime(0.0001, now + 3.1);

      combIn.connect(combOut);
      combIn.connect(combDelay);
      combDelay.connect(combDamp);
      combDamp.connect(combFb);
      combFb.connect(combDelay);
      combDelay.connect(combOut);
      combOut.connect(spatial.input);

      // Warm Rhodes Root + active-bar color tone into the stone arch
      const notes = [archRoot, archColor];
      const sources = [];
      const nodes = [...spatial.nodes, combIn, combOut, combDelay, combFb, combDamp];

      for (let i = 0; i < notes.length; i++) {
        const tN = now + i * 0.042;
        const hz = midiToHz(notes[i]);
        const oTri = ctx.createOscillator();
        const oSin = ctx.createOscillator();
        const lpf = ctx.createBiquadFilter();
        const g = ctx.createGain();

        oTri.type = 'triangle';
        oSin.type = 'sine';
        oTri.frequency.setValueAtTime(hz, tN);
        oSin.frequency.setValueAtTime(hz, tN);
        oTri.detune.value = -4.5;
        oSin.detune.value = 4.5;

        lpf.type = 'lowpass';
        lpf.frequency.setValueAtTime(2400 * beatCut, tN);
        lpf.frequency.exponentialRampToValueAtTime(660, tN + 0.65);

        g.gain.setValueAtTime(0.0001, tN);
        g.gain.linearRampToValueAtTime((i === 0 ? 0.066 : 0.056) * beatGain, tN + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, tN + 2.55);

        oTri.connect(lpf);
        oSin.connect(lpf);
        lpf.connect(g);
        g.connect(combIn);

        oTri.start(tN);
        oSin.start(tN);
        oTri.stop(tN + 2.65);
        oSin.stop(tN + 2.65);
        nodes.push(oTri, oSin, lpf, g);
        sources.push(oTri, oSin);
      }

      // Soft wooden "tok" echoing against the bridge stone (6ms silky onset)
      const tokOsc = ctx.createOscillator();
      const tokGain = ctx.createGain();
      tokOsc.type = 'triangle';
      tokOsc.frequency.setValueAtTime(580, now);
      tokOsc.frequency.exponentialRampToValueAtTime(270, now + 0.036);
      tokGain.gain.setValueAtTime(0.0001, now);
      tokGain.gain.linearRampToValueAtTime(0.052 * beatGain, now + 0.006);
      tokGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.046);
      tokOsc.connect(tokGain);
      tokGain.connect(combIn);
      tokOsc.start(now);
      tokOsc.stop(now + 0.058);
      nodes.push(tokOsc, tokGain);
      sources.push(tokOsc);

      if (noiseBuffer) {
        const tokNoise = ctx.createBufferSource();
        tokNoise.buffer = noiseBuffer;
        const tokBp = ctx.createBiquadFilter();
        tokBp.type = 'bandpass';
        tokBp.frequency.value = 820;
        tokBp.Q.value = 5.0;
        const tnGain = ctx.createGain();
        tnGain.gain.setValueAtTime(0.0001, now);
        tnGain.gain.linearRampToValueAtTime(0.044 * beatGain, now + 0.005);
        tnGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.026);
        tokNoise.connect(tokBp);
        tokBp.connect(tnGain);
        tnGain.connect(combIn);
        tokNoise.start(now, Math.random() * 1.5, 0.032);
        nodes.push(tokNoise, tokBp, tnGain);
        sources.push(tokNoise);
      }

      // Disconnect comb feedback loop cleanly once tail finishes
      const rec = {
        stopAt: now + 3.15,
        outGain: combOut,
        nodes,
        sources,
        primarySource: null,
        cleaned: false,
      };
      registerVoice(rec);
    } catch (_) {}
  }

  function playMeteorShower() {
    try {
      if (!canPlay()) return;
      const now = ctx.currentTime + 0.005;
      if (now - lastMeteorAt < 10.0) return;
      lastMeteorAt = now;

      const count = 8;
      const bw = getBeatWarmthValue(now);
      const beatGain = lerp(0.92, 1.04, bw);
      const beatCut = lerp(0.92, 1.06, bw);

      // 8-note descending warm harp/guitar glissando through active chord tones, panned L -> R
      const movIdx = getMovementIdx();
      for (let i = 0; i < count; i++) {
        const tN = now + i * 0.082;
        const cIdx = getChordIdxAt(tN, false);
        const pool = MOVEMENT_POOLS[movIdx][cIdx].meteor;
        const topIdx = pool.length - 1;
        const pickIdx = clamp(topIdx - i * 2, 0, topIdx);
        const panX = lerp(0.14, 0.86, i / (count - 1));

        spawnNylonGuitar({
          freq: midiToHz(pool[pickIdx]),
          time: tN,
          velocity: clamp((0.40 - i * 0.024) * beatGain, 0.20, 0.44),
          decay: 1.65,
          normX: panX,
          bus: sfxBus,
          wet: 0.58,
          accent: i === 0,
          lpfStart: 2300 * beatCut,
        });
      }

      // One rare soft starlight sparkle at the head of the shower
      const c0 = getChordIdxAt(now, false);
      const p0 = MOVEMENT_POOLS[movIdx][c0].meteor;
      spawnCelesta({
        freq: midiToHz(p0[p0.length - 1]),
        time: now + 0.01,
        velocity: 0.28 * beatGain,
        normX: 0.16,
        bus: sfxBus,
        wet: 0.68,
        decayScale: 1.0,
        lowpassHz: 2700 * beatCut,
        attack: 0.008,
      });

      // Airy smoothed stardust swish sweeping across the sky
      if (noiseBuffer) {
        const swish = ctx.createBufferSource();
        swish.buffer = noiseBuffer;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 1800;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(3400 * beatCut, now);
        bp.frequency.exponentialRampToValueAtTime(1250, now + 0.95);
        bp.Q.value = 1.25;

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.042 * beatGain, now + 0.16);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 1.05);

        const spatial = createSpatialNode(0.5, sfxBus, 0.58, reverbSend);
        if (spatial.nodes[0] && spatial.nodes[0].pan) {
          spatial.nodes[0].pan.setValueAtTime(-0.65, now);
          spatial.nodes[0].pan.linearRampToValueAtTime(0.65, now + 0.95);
        }

        swish.connect(hp);
        hp.connect(bp);
        bp.connect(g);
        g.connect(spatial.input);
        swish.start(now, Math.random() * 1.4, 1.12);

        registerVoice({
          stopAt: now + 1.15,
          outGain: g,
          nodes: [...spatial.nodes, swish, hp, bp, g],
          sources: [swish],
          primarySource: swish,
          cleaned: false,
        });
      }
    } catch (_) {}
  }

  // Monument Valley carved stone mechanism click (~3dB softer, silky) + rich resonant chord bloom
  function playGeometricLock(intensity = 0.75, normX = 0.5, isSolved = false) {
    try {
      if (!canPlay()) return;
      const now = ctx.currentTime + 0.004;
      const int = clamp(Number.isFinite(intensity) ? intensity : 0.75, 0.1, 1.0);
      const nx = clamp(Number.isFinite(normX) ? normX : 0.5, 0, 1);
      const bw = getBeatWarmthValue(now);
      const beatGain = lerp(0.92, 1.04, bw);
      const beatCut = lerp(0.92, 1.06, bw);

      const movIdx = getMovementIdx();
      const cIdx = getChordIdxAt(now, false);
      const chord = MOVEMENTS[movIdx].chords[cIdx];
      const pool = MOVEMENT_POOLS[movIdx][cIdx].climax;
      const nyquist = ctx.sampleRate * 0.44;

      // Layer 1 (Warm Subtle Carved Stone Mechanism Click): ~3dB softer transient with 5ms silky onset
      if (noiseBuffer) {
        const clickSpatial = createSpatialNode(nx, sfxBus, 0.30, reverbSend);
        const clickSrc = ctx.createBufferSource();
        clickSrc.buffer = noiseBuffer;
        const clickBp = ctx.createBiquadFilter();
        clickBp.type = 'bandpass';
        clickBp.frequency.value = (isSolved ? 1650 : 1320) * beatCut;
        clickBp.Q.value = 3.4;

        const clickGain = ctx.createGain();
        clickGain.gain.setValueAtTime(0.0001, now);
        clickGain.gain.linearRampToValueAtTime(0.032 * int * beatGain, now + 0.005);
        clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.038);

        clickSrc.connect(clickBp);
        clickBp.connect(clickGain);
        clickGain.connect(clickSpatial.input);
        clickSrc.start(now, Math.random() * 2.0, 0.042);

        registerVoice({
          stopAt: now + 0.052,
          outGain: clickGain,
          nodes: [...clickSpatial.nodes, clickSrc, clickBp, clickGain],
          sources: [clickSrc],
          primarySource: clickSrc,
          cleaned: false,
        });
      }

      const thudSpatial = createSpatialNode(nx, sfxBus, 0.30, reverbSend);
      const thudOsc = ctx.createOscillator();
      const thudGain = ctx.createGain();
      thudOsc.type = 'sine';
      thudOsc.frequency.setValueAtTime(185, now);
      thudOsc.frequency.exponentialRampToValueAtTime(108, now + 0.065);

      thudGain.gain.setValueAtTime(0.0001, now);
      thudGain.gain.linearRampToValueAtTime(0.040 * int * beatGain, now + 0.006);
      thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

      thudOsc.connect(thudGain);
      thudGain.connect(thudSpatial.input);
      thudOsc.start(now);
      thudOsc.stop(now + 0.125);

      registerVoice({
        stopAt: now + 0.13,
        outGain: thudGain,
        nodes: [...thudSpatial.nodes, thudOsc, thudGain],
        sources: [thudOsc],
        primarySource: thudOsc,
        cleaned: false,
      });

      // Layer 2 (Resonant Temple Chime & Warm Chord Bloom)
      if (!isSolved) {
        // Subtle scene settle: gentle felt-EP anchor + 2-note soft crystalline consonant pair from safePcs
        const settleBase = clamp(Math.floor(pool.length * 0.45), 0, Math.max(0, pool.length - 3));
        spawnFeltEP({
          freq: midiToHz(pool[0]),
          time: now + 0.004,
          velocity: 0.18 * int * beatGain,
          decay: 1.5,
          normX: nx,
          bus: sfxBus,
          wet: 0.56,
          attack: 0.012,
          hammer: false,
          lpfStart: 1350 * beatCut,
          lpfEnd: 520,
        });

        const settleNotes = [pool[settleBase], pool[settleBase + 2]];
        const attack = 0.006;
        const decay = 0.95;
        const peak = 0.036 * int * beatGain;
        for (let i = 0; i < settleNotes.length; i++) {
          const tN = now + i * 0.045;
          const freq = midiToHz(settleNotes[i]);
          const panX = clamp(nx + (i === 0 ? -0.04 : 0.04), 0.05, 0.95);
          const spatial = createSpatialNode(panX, sfxBus, 0.58, reverbSend);
          const lp = ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.value = 3200 * beatCut;
          lp.Q.value = 0.72;
          const outGain = ctx.createGain();
          outGain.gain.setValueAtTime(0.0001, tN);
          outGain.gain.linearRampToValueAtTime(peak, tN + attack);
          outGain.gain.exponentialRampToValueAtTime(0.0001, tN + attack + decay);
          outGain.connect(lp);
          lp.connect(spatial.input);

          const osc1 = ctx.createOscillator();
          osc1.type = 'sine';
          osc1.frequency.setValueAtTime(freq, tN);
          osc1.connect(outGain);
          const stopAt = tN + attack + decay + 0.05;
          osc1.start(tN);
          osc1.stop(stopAt);

          const nodes = [...spatial.nodes, lp, outGain, osc1];
          const sources = [osc1];

          if (freq * 2 < nyquist) {
            const osc2 = ctx.createOscillator();
            const g2 = ctx.createGain();
            osc2.type = 'sine';
            osc2.frequency.setValueAtTime(freq * 2, tN);
            g2.gain.value = 0.14;
            osc2.connect(g2);
            g2.connect(outGain);
            osc2.start(tN);
            osc2.stop(stopAt);
            nodes.push(osc2, g2);
            sources.push(osc2);
          }

          registerVoice({
            stopAt,
            outGain,
            nodes,
            sources,
            primarySource: osc1,
            cleaned: false,
          });
        }
      } else {
        // Puzzle completion lock-in: warm felt-EP harmonic bloom + luminous 3-note rising architectural arpeggio
        spawnFeltEP({
          freq: midiToHz(chord.pad[0]),
          time: now + 0.004,
          velocity: 0.28 * int * beatGain,
          decay: 2.35,
          normX: clamp(nx - 0.05, 0.08, 0.92),
          bus: sfxBus,
          wet: 0.60,
          attack: 0.012,
          hammer: false,
          lpfStart: 1750 * beatCut,
          lpfEnd: 580,
        });

        const step = pool.length >= 7 ? 2 : 1;
        const baseIdx = clamp(Math.floor(pool.length * 0.42), 0, Math.max(0, pool.length - 1 - step * 2));
        const solvedNotes = [
          pool[baseIdx],
          pool[clamp(baseIdx + step, 0, pool.length - 1)],
          pool[clamp(baseIdx + step * 2, 0, pool.length - 1)],
        ];
        const attack = 0.006;
        const decay = 1.65;
        for (let i = 0; i < solvedNotes.length; i++) {
          const tN = now + i * 0.065;
          const freq = midiToHz(solvedNotes[i]);
          const panX = clamp(nx + (i - 1) * 0.07, 0.05, 0.95);
          const spatial = createSpatialNode(panX, sfxBus, 0.66, reverbSend);
          const lp = ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.value = 3400 * beatCut;
          lp.Q.value = 0.72;
          const peak = (0.050 + i * 0.005) * int * beatGain;
          const outGain = ctx.createGain();
          outGain.gain.setValueAtTime(0.0001, tN);
          outGain.gain.linearRampToValueAtTime(peak, tN + attack);
          outGain.gain.exponentialRampToValueAtTime(0.0001, tN + attack + decay);
          outGain.connect(lp);
          lp.connect(spatial.input);

          const stopAt = tN + attack + decay + 0.05;
          const oscSin = ctx.createOscillator();
          oscSin.type = 'sine';
          oscSin.frequency.setValueAtTime(freq, tN);
          oscSin.detune.value = -3;
          oscSin.connect(outGain);
          oscSin.start(tN);
          oscSin.stop(stopAt);

          const oscTri = ctx.createOscillator();
          const triGain = ctx.createGain();
          oscTri.type = 'triangle';
          oscTri.frequency.setValueAtTime(freq, tN);
          oscTri.detune.value = 4;
          triGain.gain.value = 0.30;
          oscTri.connect(triGain);
          triGain.connect(outGain);
          oscTri.start(tN);
          oscTri.stop(stopAt);

          const nodes = [...spatial.nodes, lp, outGain, oscSin, oscTri, triGain];
          const sources = [oscSin, oscTri];

          if (activeVoices.length < MAX_VOICES - 3 && freq * 2 < nyquist) {
            const osc2 = ctx.createOscillator();
            const g2 = ctx.createGain();
            osc2.type = 'sine';
            osc2.frequency.setValueAtTime(freq * 2, tN);
            g2.gain.value = 0.14;
            osc2.connect(g2);
            g2.connect(outGain);
            osc2.start(tN);
            osc2.stop(stopAt);
            nodes.push(osc2, g2);
            sources.push(osc2);
          }

          registerVoice({
            stopAt,
            outGain,
            nodes,
            sources,
            primarySource: oscSin,
            cleaned: false,
          });
        }
      }
    } catch (_) {}
  }

  function setChargeLevel(level0to1 = 0, normX = 0.5) {
    try {
      if (!ctx || !chargeRig || ctx.state === 'closed') return;
      const now = ctx.currentTime;
      const lvl = state.muted || suspendedByBg ? 0 : clamp(Number(level0to1) || 0, 0, 1);

      if (lvl <= 0.002) {
        if (wasCharging) {
          // Smooth release over ~0.24s using only setTargetAtTime
          chargeRig.env.gain.setTargetAtTime(0.00001, now, 0.06);
          wasCharging = false;
          chargeMilestone = 0;
        }
        return;
      }

      const nx = clamp(Number.isFinite(normX) ? normX : 0.5, 0, 1);
      const bw = getBeatWarmthValue(now);
      const beatGain = lerp(0.92, 1.04, bw);
      const beatCut = lerp(0.92, 1.06, bw);
      const movIdx = getMovementIdx();
      const cIdx = getChordIdxAt(now, false);
      const chord = MOVEMENTS[movIdx].chords[cIdx];
      const rootHz = midiToHz(chord.bass + 24);
      const fifthHz = midiToHz(chord.bass + 31);

      wasCharging = true;
      chargeRig.osc1.frequency.setTargetAtTime(rootHz, now, 0.08);
      chargeRig.osc2.frequency.setTargetAtTime(fifthHz, now, 0.08);
      chargeRig.lpf.frequency.setTargetAtTime(lerp(380, 1350, lvl) * beatCut, now, 0.05);
      chargeRig.env.gain.setTargetAtTime((0.003 + 0.030 * lvl * lvl) * beatGain, now, 0.055);
      if (chargeRig.panner && chargeRig.panner.pan) {
        chargeRig.panner.pan.setTargetAtTime(clamp((nx - 0.5) * 1.6, -0.85, 0.85), now, 0.04);
      }

      // Gentle ascending star-harp/felt droplets at .25 milestones + warm starlight triad at 1.0
      if (canPlay()) {
        const step = lvl >= 0.995 ? 4 : Math.floor(lvl * 4);
        if (step > chargeMilestone) {
          const pool = MOVEMENT_POOLS[movIdx][cIdx].harp;
          if (step < 4) {
            const pick = clamp(step * 2 + 1, 0, pool.length - 1);
            spawnFeltEP({
              freq: midiToHz(pool[pick]),
              time: now + 0.004,
              velocity: (0.20 + step * 0.05) * beatGain,
              decay: 1.45,
              normX: nx,
              bus: sfxBus,
              wet: 0.52,
              attack: 0.014,
              hammer: false,
              lpfStart: 1850 * beatCut,
              lpfEnd: 620,
            });
          } else {
            // Tender 1.0 "ready" starlight triad shimmer
            const base = clamp(Math.floor(pool.length * 0.36), 0, Math.max(0, pool.length - 4));
            for (let k = 0; k < 3; k++) {
              spawnFeltEP({
                freq: midiToHz(pool[clamp(base + k, 0, pool.length - 1)]),
                time: now + 0.004 + k * 0.045,
                velocity: (0.28 + k * 0.03) * beatGain,
                decay: 1.9,
                normX: clamp(nx + (k - 1) * 0.07, 0.05, 0.95),
                bus: sfxBus,
                wet: 0.56,
                attack: 0.014,
                hammer: false,
                lpfStart: 2050 * beatCut,
                lpfEnd: 640,
              });
            }
          }
          chargeMilestone = step;
        }
      }
    } catch (_) {}
  }

  function playSparklerCrackle(normX = 0.5) {
    try {
      if (!canPlay() || !noiseBuffer) return;
      const now = ctx.currentTime + 0.002;
      if (now - lastCrackleAt < 0.028) return;
      lastCrackleAt = now;

      const nx = clamp(Number.isFinite(normX) ? normX : 0.5, 0, 1);
      const bw = getBeatWarmthValue(now);
      const beatGain = lerp(0.92, 1.04, bw);
      const beatCut = lerp(0.92, 1.06, bw);
      const spatial = createSpatialNode(nx, sfxBus, 0.14, reverbSend);
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;

      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 2600 + Math.random() * 1400;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 3500 * beatCut;
      lp.Q.value = 0.7;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime((0.024 + Math.random() * 0.012) * beatGain, now + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.038);

      src.connect(hp);
      hp.connect(lp);
      lp.connect(g);
      g.connect(spatial.input);
      src.start(now, Math.random() * 2.5, 0.044);

      registerVoice({
        stopAt: now + 0.055,
        outGain: g,
        nodes: [...spatial.nodes, src, hp, lp, g],
        sources: [src],
        primarySource: src,
        cleaned: false,
      });
    } catch (_) {}
  }

  function playFireworkLaunch(normX = 0.5, isGrand = false) {
    try {
      if (!canPlay() || !noiseBuffer) return;
      const now = ctx.currentTime + 0.004;
      const nx = clamp(Number.isFinite(normX) ? normX : 0.5, 0, 1);
      const bw = getBeatWarmthValue(now);
      const beatGain = lerp(0.92, 1.04, bw);
      const beatCut = lerp(0.92, 1.06, bw);
      const dur = isGrand ? 1.05 : 0.56;
      const spatial = createSpatialNode(nx, sfxBus, isGrand ? 0.50 : 0.36, reverbSend);
      const nodes = [...spatial.nodes];
      const sources = [];

      // 1. Distant mortar soft launch thump (no cartoon sine whistle)
      const thumpOsc = ctx.createOscillator();
      const thumpLp = ctx.createBiquadFilter();
      const thumpGain = ctx.createGain();
      thumpOsc.type = 'sine';
      thumpOsc.frequency.setValueAtTime(isGrand ? 108 : 120, now);
      thumpOsc.frequency.exponentialRampToValueAtTime(44, now + 0.14);
      thumpLp.type = 'lowpass';
      thumpLp.frequency.value = 220;
      thumpLp.Q.value = 0.7;
      thumpGain.gain.setValueAtTime(0.0001, now);
      thumpGain.gain.linearRampToValueAtTime((isGrand ? 0.14 : 0.085) * beatGain, now + 0.010);
      thumpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);
      thumpOsc.connect(thumpLp);
      thumpLp.connect(thumpGain);
      thumpGain.connect(spatial.input);
      thumpOsc.start(now);
      thumpOsc.stop(now + 0.19);
      nodes.push(thumpOsc, thumpLp, thumpGain);
      sources.push(thumpOsc);

      // 2. Silky airy rising paper-shell whoosh
      const whoosh = ctx.createBufferSource();
      whoosh.buffer = noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(isGrand ? 460 : 520, now);
      bp.frequency.exponentialRampToValueAtTime((isGrand ? 1080 : 960) * beatCut, now + dur);
      bp.Q.value = 1.05;

      const nLp = ctx.createBiquadFilter();
      nLp.type = 'lowpass';
      nLp.frequency.value = 1850 * beatCut;
      nLp.Q.value = 0.6;

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.0001, now);
      nGain.gain.linearRampToValueAtTime((isGrand ? 0.044 : 0.026) * beatGain, now + 0.14);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + dur + 0.04);

      whoosh.connect(bp);
      bp.connect(nLp);
      nLp.connect(nGain);
      nGain.connect(spatial.input);
      whoosh.start(now, Math.random() * 1.6, dur + 0.08);
      nodes.push(whoosh, bp, nLp, nGain);
      sources.push(whoosh);

      // 3. Subtle ascending charcoal ember crackle grains
      const emberTimes = isGrand ? [dur * 0.22, dur * 0.52, dur * 0.78] : [dur * 0.26, dur * 0.60];
      for (let i = 0; i < emberTimes.length; i++) {
        const te = now + emberTimes[i];
        const em = ctx.createBufferSource();
        em.buffer = noiseBuffer;
        const emBp = ctx.createBiquadFilter();
        emBp.type = 'bandpass';
        emBp.frequency.value = (2100 + i * 240) * beatCut;
        emBp.Q.value = 1.8;
        const emG = ctx.createGain();
        emG.gain.setValueAtTime(0.0001, te);
        emG.gain.linearRampToValueAtTime(0.012 * beatGain, te + 0.005);
        emG.gain.exponentialRampToValueAtTime(0.0001, te + 0.032);
        em.connect(emBp);
        emBp.connect(emG);
        emG.connect(spatial.input);
        em.start(te, Math.random() * 2.0, 0.04);
        nodes.push(em, emBp, emG);
        sources.push(em);
      }

      registerVoice({
        stopAt: now + dur + 0.09,
        outGain: nGain,
        nodes,
        sources,
        primarySource: whoosh,
        cleaned: false,
      });
    } catch (_) {}
  }

  function playFireworkBloom(normX = 0.5, isGrand = false) {
    try {
      if (!canPlay()) return;
      const now = ctx.currentTime + 0.004;
      const nx = clamp(Number.isFinite(normX) ? normX : 0.5, 0, 1);
      const bw = getBeatWarmthValue(now);
      const beatGain = lerp(0.92, 1.04, bw);
      const beatCut = lerp(0.92, 1.06, bw);

      // Acoustic valley speed-of-sound delay (80..145ms after visual flash)
      const distDelay = (isGrand ? 0.105 : 0.082) + Math.random() * 0.042;
      const tBoom = now + distDelay;
      const boomDur = isGrand ? 1.55 : 0.92;
      const spatial = createSpatialNode(nx, sfxBus, isGrand ? 0.62 : 0.45, reverbSend);

      // Deep chest thump (80 -> 38Hz)
      const thump = ctx.createOscillator();
      const thumpGain = ctx.createGain();
      thump.type = 'sine';
      thump.frequency.setValueAtTime(80, tBoom);
      thump.frequency.exponentialRampToValueAtTime(38, tBoom + (isGrand ? 0.78 : 0.52));

      thumpGain.gain.setValueAtTime(0.0001, tBoom);
      thumpGain.gain.linearRampToValueAtTime((isGrand ? 0.21 : 0.11) * beatGain, tBoom + 0.022);
      thumpGain.gain.exponentialRampToValueAtTime(0.0001, tBoom + (isGrand ? 0.95 : 0.65));

      thump.connect(thumpGain);
      thumpGain.connect(spatial.input);
      thump.start(tBoom);
      thump.stop(tBoom + 1.02);

      const nodes = [...spatial.nodes, thump, thumpGain];
      const sources = [thump];

      // Lowpass valley echo boom
      if (noiseBuffer) {
        const boomNoise = ctx.createBufferSource();
        boomNoise.buffer = noiseBuffer;
        const boomLpf = ctx.createBiquadFilter();
        boomLpf.type = 'lowpass';
        boomLpf.frequency.setValueAtTime((isGrand ? 520 : 380) * beatCut, tBoom);
        boomLpf.frequency.exponentialRampToValueAtTime(105, tBoom + boomDur);
        const bGain = ctx.createGain();
        bGain.gain.setValueAtTime(0.0001, tBoom);
        bGain.gain.linearRampToValueAtTime((isGrand ? 0.135 : 0.068) * beatGain, tBoom + 0.03);
        bGain.gain.exponentialRampToValueAtTime(0.0001, tBoom + boomDur);

        boomNoise.connect(boomLpf);
        boomLpf.connect(bGain);
        bGain.connect(spatial.input);
        boomNoise.start(tBoom, Math.random() * 1.2, boomDur + 0.06);
        nodes.push(boomNoise, boomLpf, bGain);
        sources.push(boomNoise);
      }

      registerVoice({
        stopAt: tBoom + boomDur + 0.08,
        outGain: thumpGain,
        nodes,
        sources,
        primarySource: thump,
        cleaned: false,
      });

      // Crackle tail (warmed through 3500Hz LPF + 10ms onset)
      if (crackleBuffer) {
        const banks = isGrand ? 2 : 1;
        for (let b = 0; b < banks; b++) {
          const tCrk = tBoom + 0.14 + b * 0.11;
          const durCrk = isGrand ? 2.65 : 1.05;
          const panC = clamp(nx + (b === 0 ? -0.18 : 0.18) * (isGrand ? 1 : 0), 0.05, 0.95);
          const cSpat = createSpatialNode(panC, sfxBus, 0.28, reverbSend);
          const cSrc = ctx.createBufferSource();
          cSrc.buffer = crackleBuffer;
          cSrc.playbackRate.value = b === 0 ? 1.0 : 1.09;

          const cHp = ctx.createBiquadFilter();
          cHp.type = 'highpass';
          cHp.frequency.value = 2200 + b * 400;

          const cLp = ctx.createBiquadFilter();
          cLp.type = 'lowpass';
          cLp.frequency.value = 3500 * beatCut;
          cLp.Q.value = 0.7;

          const cGain = ctx.createGain();
          cGain.gain.setValueAtTime(0.0001, tCrk);
          cGain.gain.linearRampToValueAtTime((isGrand ? 0.082 : 0.034) * beatGain, tCrk + 0.010);
          cGain.gain.exponentialRampToValueAtTime(0.0001, tCrk + durCrk);

          cSrc.connect(cHp);
          cHp.connect(cLp);
          cLp.connect(cGain);
          cGain.connect(cSpat.input);
          cSrc.start(tCrk, b * 0.22, durCrk);

          registerVoice({
            stopAt: tCrk + durCrk + 0.05,
            outGain: cGain,
            nodes: [...cSpat.nodes, cSrc, cHp, cLp, cGain],
            sources: [cSrc],
            primarySource: cSrc,
            cleaned: false,
          });
        }
      }

      if (!isGrand) {
        // Small peony stardust chord tone (warm harp pluck)
        const movIdx = getMovementIdx();
        const cIdx = getChordIdxAt(tBoom, false);
        const pool = MOVEMENT_POOLS[movIdx][cIdx].harp;
        const pickIdx = clamp(Math.floor(pool.length * 0.6) + (Math.random() < 0.5 ? 1 : 0), 0, pool.length - 1);
        const pick = pool[pickIdx] || 78;
        spawnNylonGuitar({
          freq: midiToHz(pick),
          time: tBoom + 0.04,
          velocity: 0.36 * beatGain,
          decay: 1.65,
          normX: nx,
          bus: sfxBus,
          wet: 0.56,
          accent: true,
          lpfStart: 2250 * beatCut,
        });
        return;
      }

      // GRAND KAMURO MUSICAL CLIMAX:
      // Quantized full-chord warm Rhodes/EP + strings swell + radiant upward harp arpeggio!
      const songSec = getSongSeconds(now);
      const nextEighthSec = Math.ceil(songSec / EIGHTH_DUR) * EIGHTH_DUR;
      const quantTime = Math.max(now + 0.035, ctxTimeOrigin + nextEighthSec);
      const movIdx = getMovementIdx();
      const cIdx = getChordIdxAt(quantTime, false);
      const chord = MOVEMENTS[movIdx].chords[cIdx];
      const climaxPool = MOVEMENT_POOLS[movIdx][cIdx].climax;

      spawnFingerBass({ midi: chord.bass, time: quantTime, velocity: 0.92, dur: 2.8, bus: musicBus });
      spawnWarmStrings({ chordSpec: chord, time: quantTime, attack: 0.58, decay: 3.1, peak: 0.048, customDest: musicBus, cutoffHz: 1320 });
      for (let i = 0; i < chord.voicing.length; i++) {
        spawnFeltEP({
          freq: midiToHz(chord.voicing[i]),
          time: quantTime + i * 0.030,
          velocity: 0.48,
          decay: 3.4,
          normX: clamp(nx + (i - 1.5) * 0.14, 0.1, 0.9),
          bus: musicBus,
          wet: 0.58,
          attack: 0.012,
          hammer: i === 0,
        });
      }

      const arpCount = Math.min(5, climaxPool.length);
      const startIdx = Math.max(0, climaxPool.length - arpCount);
      for (let j = 0; j < arpCount; j++) {
        spawnNylonGuitar({
          freq: midiToHz(climaxPool[startIdx + j]),
          time: quantTime + 0.06 + j * 0.088,
          velocity: 0.42 + j * 0.04,
          decay: 2.0,
          normX: clamp(0.24 + j * 0.13, 0.1, 0.9),
          bus: musicBus,
          wet: 0.62,
          accent: j === arpCount - 1,
          lpfStart: 2500,
        });
      }
      // Subtle top starlight sparkle on the climax apex
      spawnCelesta({
        freq: midiToHz(climaxPool[climaxPool.length - 1]),
        time: quantTime + 0.06 + arpCount * 0.088,
        velocity: 0.34,
        normX: 0.5,
        bus: musicBus,
        wet: 0.68,
        decayScale: 1.25,
        lowpassHz: 3000,
        attack: 0.008,
      });
    } catch (_) {}
  }

  // Bespoke 8-scene + universal wishing-star Easter egg musical micro-flourishes (0..8)
  function playEasterEggChime(eggIdx = 0, normX = 0.5) {
    try {
      if (!canPlay()) return;
      const now = ctx.currentTime + 0.004;
      const idx = clamp(Math.round(Number(eggIdx) || 0), 0, 8);
      const nx = clamp(Number.isFinite(normX) ? normX : 0.5, 0, 1);
      const bw = getBeatWarmthValue(now);
      const beatGain = lerp(0.92, 1.04, bw);
      const beatCut = lerp(0.92, 1.06, bw);
      const movIdx = getMovementIdx();
      const cIdx = getChordIdxAt(now, false);
      const chord = MOVEMENTS[movIdx].chords[cIdx];
      const pool = MOVEMENT_POOLS[movIdx][cIdx].harp;
      const furinPool = MOVEMENT_POOLS[movIdx][cIdx].furin;

      if (idx === 0) {
        // Egg 0 (Scene 0 Camphor Leaves & Birds): expressive bamboo flute trill
        const mid = Math.floor(pool.length * 0.45);
        const notes = [pool[mid], pool[Math.min(pool.length - 1, mid + 1)], pool[Math.min(pool.length - 1, mid + 2)]];
        const times = [0, 0.085, 0.175];
        const durs = [0.16, 0.14, 0.68];
        for (let i = 0; i < 3; i++) {
          spawnFluteLead({
            freq: midiToHz(notes[i]),
            time: now + times[i],
            velocity: (0.46 + i * 0.05) * beatGain,
            dur: durs[i],
            normX: clamp(nx + (i - 1) * 0.05, 0.08, 0.92),
            bus: sfxBus,
            wet: 0.54,
          });
        }
      } else if (idx === 1) {
        // Egg 1 (Scene 1 Moonlight Koi): 4-note nylon guitar harmonic gliss
        const base = clamp(Math.floor(pool.length * 0.30), 0, Math.max(0, pool.length - 4));
        for (let i = 0; i < 4; i++) {
          spawnNylonGuitar({
            freq: midiToHz(pool[clamp(base + i, 0, pool.length - 1)]),
            time: now + i * 0.058,
            velocity: (0.38 + i * 0.04) * beatGain,
            decay: 1.9,
            normX: clamp(nx + (i - 1.5) * 0.06, 0.08, 0.92),
            bus: sfxBus,
            wet: 0.54,
            accent: i === 3,
            lpfStart: 2350 * beatCut,
          });
        }
      } else if (idx === 2) {
        // Egg 2 (Scene 2 Village Shoji Blink): cozy Rhodes 2-step consonant blink from safePcs
        const clx = MOVEMENT_POOLS[movIdx][cIdx].climax;
        const b1 = clamp(Math.floor(clx.length * 0.25), 0, Math.max(0, clx.length - 3));
        const b2 = clamp(Math.floor(pool.length * 0.35), 0, Math.max(0, pool.length - 3));
        for (let i = 0; i < 3; i++) {
          spawnFeltEP({
            freq: midiToHz(clx[b1 + i]),
            time: now + i * 0.022,
            velocity: 0.30 * beatGain,
            decay: 1.8,
            normX: clamp(nx - 0.04, 0.08, 0.92),
            bus: sfxBus,
            wet: 0.50,
            attack: 0.012,
            hammer: false,
            lpfStart: 1950 * beatCut,
          });
          spawnFeltEP({
            freq: midiToHz(pool[b2 + i]),
            time: now + 0.24 + i * 0.022,
            velocity: 0.34 * beatGain,
            decay: 2.3,
            normX: clamp(nx + 0.04, 0.08, 0.92),
            bus: sfxBus,
            wet: 0.54,
            attack: 0.012,
            hammer: false,
            lpfStart: 2150 * beatCut,
          });
        }
      } else if (idx === 3) {
        // Egg 3 (Scene 3 Five Wind Chimes Sweep): wooden marimba 5-note rising pentatonic cascade
        for (let i = 0; i < 5; i++) {
          const tN = now + i * 0.060;
          const mIdx = clamp(Math.round((i / 4) * (furinPool.length - 1)), 0, furinPool.length - 1);
          const midi = furinPool[mIdx] - 12; // warm wooden marimba register (E4..F5)
          const freq = midiToHz(midi);
          const panX = clamp(0.24 + i * 0.13, 0.08, 0.92);
          const spatial = createSpatialNode(panX, sfxBus, 0.44, reverbSend);
          const lp = ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.value = 1650 * beatCut;
          const outGain = ctx.createGain();
          outGain.gain.setValueAtTime(0.0001, tN);
          outGain.gain.linearRampToValueAtTime(0.062 * beatGain, tN + 0.005);
          outGain.gain.exponentialRampToValueAtTime(0.0001, tN + 0.46);
          outGain.connect(lp);
          lp.connect(spatial.input);

          const o1 = ctx.createOscillator();
          o1.type = 'sine';
          o1.frequency.setValueAtTime(freq, tN);
          o1.connect(outGain);
          const o2 = ctx.createOscillator();
          const g2 = ctx.createGain();
          o2.type = 'sine';
          o2.frequency.setValueAtTime(freq * 4, tN);
          g2.gain.setValueAtTime(0.22, tN);
          g2.gain.exponentialRampToValueAtTime(0.001, tN + 0.06);
          o2.connect(g2);
          g2.connect(outGain);
          o1.start(tN);
          o2.start(tN);
          o1.stop(tN + 0.50);
          o2.stop(tN + 0.08);
          registerVoice({
            stopAt: tN + 0.52,
            outGain,
            nodes: [...spatial.nodes, lp, outGain, o1, o2, g2],
            sources: [o1, o2],
            primarySource: o1,
            cleaned: false,
          });
        }
      } else if (idx === 4) {
        // Egg 4 (Scene 4 Crane Lantern Boat): plucked festival koto/guitar 4-note phrase
        const times = [0, 0.070, 0.140, 0.250];
        const base = clamp(Math.floor(pool.length * 0.35), 0, Math.max(0, pool.length - 5));
        const offsets = [0, 2, 1, 4];
        for (let i = 0; i < 4; i++) {
          spawnNylonGuitar({
            freq: midiToHz(pool[clamp(base + offsets[i], 0, pool.length - 1)]),
            time: now + times[i],
            velocity: (i === 3 ? 0.50 : 0.38) * beatGain,
            decay: i === 3 ? 2.1 : 1.35,
            normX: clamp(nx + (i - 1.5) * 0.06, 0.08, 0.92),
            bus: sfxBus,
            wet: 0.52,
            accent: i === 0 || i === 3,
            lpfStart: 2700 * beatCut,
          });
        }
      } else if (idx === 5) {
        // Egg 5 (Scene 5 Mirror Mandala): dreamy harmonic crystal chord from safePcs
        const b5 = clamp(Math.floor(pool.length * 0.25), 0, Math.max(0, pool.length - 5));
        const notes = [pool[b5], pool[b5 + 2], pool[Math.min(pool.length - 1, b5 + 4)]];
        for (let i = 0; i < notes.length; i++) {
          const tN = now + i * 0.072;
          const freq = midiToHz(notes[i]);
          const spatial = createSpatialNode(clamp(nx + (i - 1) * 0.06, 0.08, 0.92), sfxBus, 0.68, reverbSend);
          const lp = ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.value = 2600 * beatCut;
          const outGain = ctx.createGain();
          outGain.gain.setValueAtTime(0.0001, tN);
          outGain.gain.linearRampToValueAtTime(0.040 * beatGain, tN + 0.010);
          outGain.gain.exponentialRampToValueAtTime(0.0001, tN + 1.45);
          outGain.connect(lp);
          lp.connect(spatial.input);
          const osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, tN);
          osc.connect(outGain);
          osc.start(tN);
          osc.stop(tN + 1.50);
          registerVoice({
            stopAt: tN + 1.52,
            outGain,
            nodes: [...spatial.nodes, lp, outGain, osc],
            sources: [osc],
            primarySource: osc,
            cleaned: false,
          });
        }
      } else if (idx === 6) {
        // Egg 6 (Scene 6 Bridge Silhouettes Nod): tender bowed cello + safePcs piano interval
        const b6 = clamp(Math.floor(pool.length * 0.25), 0, Math.max(0, pool.length - 3));
        spawnWarmStrings({
          chordSpec: chord,
          time: now,
          attack: 0.42,
          decay: 1.9,
          peak: 0.036 * beatGain,
          customDest: sfxBus,
          cutoffHz: 900 * beatCut,
        });
        spawnFeltEP({
          freq: midiToHz(pool[b6]),
          time: now + 0.04,
          velocity: 0.34 * beatGain,
          decay: 2.3,
          normX: clamp(nx - 0.05, 0.08, 0.92),
          bus: sfxBus,
          wet: 0.56,
          attack: 0.012,
          hammer: false,
          lpfStart: 1900 * beatCut,
        });
        spawnFeltEP({
          freq: midiToHz(pool[b6 + 2]),
          time: now + 0.14,
          velocity: 0.38 * beatGain,
          decay: 2.5,
          normX: clamp(nx + 0.05, 0.08, 0.92),
          bus: sfxBus,
          wet: 0.58,
          attack: 0.012,
          hammer: false,
          lpfStart: 2100 * beatCut,
        });
      } else if (idx === 7) {
        // Egg 7 (Scene 7 Secret Golden Star-Lotus Firework): lush string + harp heart-lotus swell
        spawnWarmStrings({
          chordSpec: chord,
          time: now,
          attack: 0.48,
          decay: 2.6,
          peak: 0.046 * beatGain,
          customDest: sfxBus,
          cutoffHz: 1260 * beatCut,
        });
        const base = clamp(Math.floor(pool.length * 0.32), 0, Math.max(0, pool.length - 4));
        for (let i = 0; i < 4; i++) {
          spawnNylonGuitar({
            freq: midiToHz(pool[clamp(base + i * 2, 0, pool.length - 1)]),
            time: now + i * 0.062,
            velocity: (0.40 + i * 0.04) * beatGain,
            decay: 2.15,
            normX: clamp(nx + (i - 1.5) * 0.08, 0.08, 0.92),
            bus: sfxBus,
            wet: 0.64,
            accent: i === 3,
            lpfStart: 2500 * beatCut,
          });
        }
      } else {
        // Egg 8 (Universal Triple-Tap Wishing Star): wishing-star harp gliss + top sparkle
        const base = clamp(Math.floor(pool.length * 0.25), 0, Math.max(0, pool.length - 6));
        for (let i = 0; i < 5; i++) {
          spawnNylonGuitar({
            freq: midiToHz(pool[clamp(base + i, 0, pool.length - 1)]),
            time: now + i * 0.052,
            velocity: (0.30 + i * 0.03) * beatGain,
            decay: 1.75,
            normX: clamp(nx + (i - 2) * 0.06, 0.08, 0.92),
            bus: sfxBus,
            wet: 0.58,
            accent: i === 4,
            lpfStart: 2350 * beatCut,
          });
        }
        spawnCelesta({
          freq: midiToHz(pool[clamp(base + 5, 0, pool.length - 1)]),
          time: now + 0.28,
          velocity: 0.32 * beatGain,
          normX: nx,
          bus: sfxBus,
          wet: 0.70,
          decayScale: 1.15,
          lowpassHz: 2800 * beatCut,
          attack: 0.008,
        });
      }
    } catch (_) {}
  }

  // 16-second 4-act F# major Reunion Grand Finale Symphony (absolute-second timeline synced to 16.4s visual finale)
  const FINALE_CUES = [
    // Act I (0.0s - 4.0s): Overture & Awakening (F#add9 -> D#m7)
    { t: 0.00, kind: 'bass', midi: 30, vel: 0.72, dur: 2.1 },
    { t: 0.00, kind: 'bass', midi: 42, vel: 0.80, dur: 2.1 },
    { t: 0.00, kind: 'perc', perc: 'kick', vel: 0.62 },
    { t: 0.00, kind: 'strings', mov: 3, ch: 0, att: 0.85, dec: 2.2, peak: 0.042, cut: 960 },
    { t: 0.12, kind: 'ep', midi: 54, vel: 0.34, dec: 2.2, nx: 0.36, lpf: 1950 },
    { t: 0.48, kind: 'ep', midi: 61, vel: 0.36, dec: 2.2, nx: 0.44, lpf: 2000 },
    { t: 0.75, kind: 'perc', perc: 'kick', vel: 0.54 },
    { t: 0.85, kind: 'ep', midi: 66, vel: 0.38, dec: 2.3, nx: 0.52, lpf: 2050 },
    { t: 1.22, kind: 'ep', midi: 68, vel: 0.40, dec: 2.3, nx: 0.58, lpf: 2100 },
    { t: 1.50, kind: 'perc', perc: 'kick', vel: 0.58 },
    { t: 1.60, kind: 'ep', midi: 70, vel: 0.42, dec: 2.4, nx: 0.54, lpf: 2150 },
    { t: 1.98, kind: 'ep', midi: 73, vel: 0.44, dec: 2.4, nx: 0.48, lpf: 2200 },
    { t: 2.25, kind: 'bass', midi: 39, vel: 0.78, dur: 1.75 },
    { t: 2.25, kind: 'perc', perc: 'kick', vel: 0.64 },
    { t: 2.25, kind: 'strings', mov: 1, ch: 2, att: 0.65, dec: 2.0, peak: 0.044, cut: 1050 },
    { t: 2.28, kind: 'ep', midi: 63, vel: 0.38, dec: 2.3, nx: 0.42, lpf: 2100 },
    { t: 2.65, kind: 'ep', midi: 70, vel: 0.42, dec: 2.3, nx: 0.50, lpf: 2150 },
    { t: 3.00, kind: 'perc', perc: 'kick', vel: 0.56 },
    { t: 3.02, kind: 'ep', midi: 73, vel: 0.44, dec: 2.4, nx: 0.56, lpf: 2200 },
    { t: 3.40, kind: 'ep', midi: 75, vel: 0.46, dec: 2.4, nx: 0.60, lpf: 2300 },
    { t: 3.72, kind: 'ep', midi: 78, vel: 0.48, dec: 2.5, nx: 0.52, lpf: 2350 },
    { t: 3.75, kind: 'perc', perc: 'kick', vel: 0.58 },

    // Act II (4.0s - 9.0s): Sky Lanterns & CORE_THEME_LEAD Bamboo Flute (A#4-C#5-F#5-G#5-F#5 over Bmaj7 -> C#sus4 -> D#m7)
    { t: 4.00, kind: 'bass', midi: 47, vel: 0.78, dur: 0.72 },
    { t: 4.00, kind: 'strings', mov: 3, ch: 4, att: 0.60, dec: 1.8, peak: 0.044, cut: 1120 },
    { t: 4.00, kind: 'guitar', midi: 59, vel: 0.44, dec: 1.5, nx: 0.34, acc: true },
    { t: 4.10, kind: 'flute', midi: 70, vel: 0.58, dur: 0.68, nx: 0.46 },
    { t: 4.375, kind: 'guitar', midi: 66, vel: 0.36, dec: 1.4, nx: 0.62 },
    { t: 4.75, kind: 'bass', midi: 42, vel: 0.64, dur: 0.36 },
    { t: 4.75, kind: 'perc', perc: 'rim', vel: 0.44, nx: 0.44 },
    { t: 4.75, kind: 'perc', perc: 'shaker', vel: 0.30, nx: 0.62 },
    { t: 4.75, kind: 'guitar', midi: 63, vel: 0.38, dec: 1.4, nx: 0.40 },
    { t: 4.85, kind: 'flute', midi: 73, vel: 0.60, dur: 0.60, nx: 0.50 },
    { t: 5.125, kind: 'bass', midi: 44, vel: 0.62, dur: 0.36 },
    { t: 5.125, kind: 'guitar', midi: 68, vel: 0.40, dec: 1.4, nx: 0.66, acc: true },
    { t: 5.50, kind: 'bass', midi: 37, vel: 0.80, dur: 0.72 },
    { t: 5.50, kind: 'strings', mov: 2, ch: 7, att: 0.55, dec: 1.8, peak: 0.046, cut: 1180 },
    { t: 5.50, kind: 'perc', perc: 'kick', vel: 0.58 },
    { t: 5.50, kind: 'perc', perc: 'shaker', vel: 0.32, nx: 0.62 },
    { t: 5.50, kind: 'guitar', midi: 61, vel: 0.44, dec: 1.5, nx: 0.36, acc: true },
    { t: 5.55, kind: 'flute', midi: 78, vel: 0.64, dur: 0.72, nx: 0.48 },
    { t: 5.875, kind: 'guitar', midi: 66, vel: 0.38, dec: 1.4, nx: 0.64 },
    { t: 6.25, kind: 'bass', midi: 44, vel: 0.64, dur: 0.36 },
    { t: 6.25, kind: 'perc', perc: 'rim', vel: 0.46, nx: 0.56 },
    { t: 6.25, kind: 'perc', perc: 'shaker', vel: 0.30, nx: 0.62 },
    { t: 6.25, kind: 'guitar', midi: 68, vel: 0.38, dec: 1.4, nx: 0.42 },
    { t: 6.30, kind: 'flute', midi: 80, vel: 0.66, dur: 0.40, nx: 0.52 },
    { t: 6.625, kind: 'bass', midi: 46, vel: 0.64, dur: 0.36 },
    { t: 6.625, kind: 'guitar', midi: 70, vel: 0.40, dec: 1.4, nx: 0.68, acc: true },
    { t: 6.68, kind: 'flute', midi: 78, vel: 0.62, dur: 0.38, nx: 0.56 },
    { t: 7.00, kind: 'bass', midi: 39, vel: 0.80, dur: 0.74 },
    { t: 7.00, kind: 'strings', mov: 3, ch: 2, att: 0.60, dec: 2.2, peak: 0.048, cut: 1240 },
    { t: 7.00, kind: 'perc', perc: 'kick', vel: 0.62 },
    { t: 7.00, kind: 'perc', perc: 'shaker', vel: 0.32, nx: 0.62 },
    { t: 7.00, kind: 'guitar', midi: 63, vel: 0.44, dec: 1.5, nx: 0.34, acc: true },
    { t: 7.05, kind: 'flute', midi: 75, vel: 0.60, dur: 0.68, nx: 0.46 },
    { t: 7.375, kind: 'guitar', midi: 66, vel: 0.38, dec: 1.4, nx: 0.60 },
    { t: 7.75, kind: 'bass', midi: 46, vel: 0.66, dur: 0.70 },
    { t: 7.75, kind: 'perc', perc: 'rim', vel: 0.48, nx: 0.44 },
    { t: 7.75, kind: 'perc', perc: 'shaker', vel: 0.32, nx: 0.62 },
    { t: 7.75, kind: 'guitar', midi: 61, vel: 0.38, dec: 1.4, nx: 0.40 },
    { t: 7.80, kind: 'flute', midi: 73, vel: 0.56, dur: 0.38, nx: 0.52 },
    { t: 8.125, kind: 'guitar', midi: 70, vel: 0.42, dec: 1.5, nx: 0.66, acc: true },
    { t: 8.18, kind: 'flute', midi: 70, vel: 0.54, dur: 0.38, nx: 0.56 },
    { t: 8.50, kind: 'bass', midi: 37, vel: 0.70, dur: 0.48 },
    { t: 8.50, kind: 'perc', perc: 'rim', vel: 0.44, nx: 0.56 },
    { t: 8.50, kind: 'perc', perc: 'shaker', vel: 0.30, nx: 0.62 },
    { t: 8.50, kind: 'guitar', midi: 68, vel: 0.40, dec: 1.5, nx: 0.44 },
    { t: 8.55, kind: 'flute', midi: 73, vel: 0.56, dur: 0.45, nx: 0.50 },

    // Act III (9.0s - 13.0s): Grand Climax Bloom (Bmaj7 -> F#add9 radiant peak with A#4-C#5-F#5-G#5-F#5 motif -> C#sus4)
    { t: 9.00, kind: 'bass', midi: 47, vel: 0.80, dur: 1.45 },
    { t: 9.00, kind: 'perc', perc: 'kick', vel: 0.64 },
    { t: 9.00, kind: 'strings', mov: 3, ch: 16, att: 0.55, dec: 1.8, peak: 0.050, cut: 1260 },
    { t: 9.00, kind: 'ep', midi: 59, vel: 0.34, dec: 2.0, nx: 0.40, lpf: 2100 },
    { t: 9.00, kind: 'ep', midi: 75, vel: 0.50, dec: 2.0, nx: 0.58, lpf: 2600, ham: true },
    { t: 9.38, kind: 'perc', perc: 'shaker', vel: 0.34, nx: 0.62 },
    { t: 9.38, kind: 'ep', midi: 61, vel: 0.34, dec: 1.8, nx: 0.42, lpf: 2150 },
    { t: 9.38, kind: 'ep', midi: 73, vel: 0.48, dec: 1.8, nx: 0.56, lpf: 2550 },
    { t: 9.75, kind: 'perc', perc: 'kick', vel: 0.68 },
    { t: 9.75, kind: 'perc', perc: 'rim', vel: 0.48, nx: 0.46 },
    { t: 9.75, kind: 'ep', midi: 59, vel: 0.34, dec: 1.8, nx: 0.40, lpf: 2150 },
    { t: 9.75, kind: 'ep', midi: 70, vel: 0.54, dec: 1.8, nx: 0.58, lpf: 2700, ham: true },
    { t: 10.12, kind: 'perc', perc: 'kick', vel: 0.72 },
    { t: 10.12, kind: 'ep', midi: 61, vel: 0.36, dec: 1.8, nx: 0.44, lpf: 2250 },
    { t: 10.12, kind: 'ep', midi: 73, vel: 0.56, dec: 1.8, nx: 0.56, lpf: 2750 },
    { t: 10.50, kind: 'bass', midi: 30, vel: 0.82, dur: 2.0 },
    { t: 10.50, kind: 'bass', midi: 42, vel: 0.86, dur: 2.0 },
    { t: 10.50, kind: 'perc', perc: 'kick', vel: 0.82 },
    { t: 10.50, kind: 'strings', mov: 3, ch: 0, att: 0.55, dec: 2.8, peak: 0.056, cut: 1350 },
    { t: 10.50, kind: 'ep', midi: 58, vel: 0.36, dec: 2.8, nx: 0.36, lpf: 2150 },
    { t: 10.50, kind: 'ep', midi: 61, vel: 0.36, dec: 2.8, nx: 0.46, lpf: 2150 },
    { t: 10.50, kind: 'ep', midi: 66, vel: 0.40, dec: 2.8, nx: 0.54, lpf: 2450 },
    { t: 10.50, kind: 'ep', midi: 78, vel: 0.62, dec: 3.0, nx: 0.50, lpf: 2950, ham: true },
    { t: 10.60, kind: 'flute', midi: 78, vel: 0.62, dur: 0.62, nx: 0.44 },
    { t: 10.72, kind: 'celesta', midi: 85, vel: 0.28, nx: 0.30, wet: 0.68, decScale: 1.2, cut: 2850 },
    { t: 11.10, kind: 'celesta', midi: 90, vel: 0.26, nx: 0.72, wet: 0.70, decScale: 1.2, cut: 2850 },
    { t: 11.25, kind: 'perc', perc: 'kick', vel: 0.70 },
    { t: 11.25, kind: 'perc', perc: 'rim', vel: 0.50, nx: 0.54 },
    { t: 11.25, kind: 'ep', midi: 68, vel: 0.38, dec: 2.4, nx: 0.44, lpf: 2350 },
    { t: 11.25, kind: 'ep', midi: 80, vel: 0.60, dec: 2.5, nx: 0.56, lpf: 2950, ham: true },
    { t: 11.30, kind: 'flute', midi: 80, vel: 0.60, dur: 0.62, nx: 0.56 },
    { t: 11.55, kind: 'celesta', midi: 92, vel: 0.24, nx: 0.28, wet: 0.70, decScale: 1.2, cut: 2850 },
    { t: 11.62, kind: 'ep', midi: 66, vel: 0.38, dec: 2.3, nx: 0.42, lpf: 2350 },
    { t: 11.62, kind: 'ep', midi: 78, vel: 0.58, dec: 2.4, nx: 0.58, lpf: 2900 },
    { t: 11.62, kind: 'guitar', midi: 73, vel: 0.42, dec: 1.8, nx: 0.66, acc: true },
    { t: 12.00, kind: 'perc', perc: 'kick', vel: 0.74 },
    { t: 12.00, kind: 'ep', midi: 61, vel: 0.38, dec: 2.6, nx: 0.42, lpf: 2350 },
    { t: 12.00, kind: 'ep', midi: 75, vel: 0.56, dec: 2.8, nx: 0.52, lpf: 2850, ham: true },
    { t: 12.00, kind: 'flute', midi: 75, vel: 0.56, dur: 0.68, nx: 0.50 },
    { t: 12.08, kind: 'celesta', midi: 87, vel: 0.28, nx: 0.62, wet: 0.72, decScale: 1.3, cut: 2900 },
    { t: 12.25, kind: 'bass', midi: 37, vel: 0.70, dur: 1.1 },
    { t: 12.25, kind: 'strings', mov: 3, ch: 7, att: 0.50, dec: 1.8, peak: 0.044, cut: 1120 },
    { t: 12.30, kind: 'guitar', midi: 73, vel: 0.38, dec: 1.6, nx: 0.40 },
    { t: 12.68, kind: 'guitar', midi: 70, vel: 0.36, dec: 1.6, nx: 0.58 },

    // Act IV (13.0s - 16.2s): Golden Ember Ritardando & Epilogue Bridge onto F#add9
    { t: 13.00, kind: 'guitar', midi: 70, vel: 0.36, dec: 1.7, nx: 0.38 },
    { t: 13.00, kind: 'ep', midi: 68, vel: 0.34, dec: 2.2, nx: 0.54, lpf: 1850 },
    { t: 13.42, kind: 'guitar', midi: 66, vel: 0.34, dec: 1.8, nx: 0.62 },
    { t: 13.90, kind: 'guitar', midi: 73, vel: 0.33, dec: 1.9, nx: 0.42 },
    { t: 13.90, kind: 'ep', midi: 70, vel: 0.34, dec: 2.4, nx: 0.58, lpf: 1800 },
    { t: 14.46, kind: 'guitar', midi: 68, vel: 0.30, dec: 2.0, nx: 0.46 },
    { t: 14.46, kind: 'ep', midi: 68, vel: 0.32, dec: 2.4, nx: 0.52, lpf: 1740 },
    { t: 15.10, kind: 'bass', midi: 42, vel: 0.54, dur: 2.6 },
    { t: 15.10, kind: 'ep', midi: 54, vel: 0.34, dec: 3.5, nx: 0.38, lpf: 1650 },
    { t: 15.17, kind: 'ep', midi: 61, vel: 0.32, dec: 3.4, nx: 0.46, lpf: 1700 },
    { t: 15.24, kind: 'ep', midi: 66, vel: 0.34, dec: 3.3, nx: 0.52, lpf: 1750 },
    { t: 15.31, kind: 'ep', midi: 68, vel: 0.34, dec: 3.2, nx: 0.58, lpf: 1800 },
    { t: 15.38, kind: 'ep', midi: 70, vel: 0.36, dec: 3.2, nx: 0.64, lpf: 1850 },
    { t: 15.48, kind: 'guitar', midi: 78, vel: 0.34, dec: 2.6, nx: 0.50, acc: false, lpf: 2100 },
    { t: 15.75, kind: 'celesta', midi: 85, vel: 0.20, nx: 0.50, wet: 0.72, decScale: 1.3, cut: 2500 },
  ];

  function dispatchFinaleCue(ev, tAbs) {
    if (ev.kind === 'bass') {
      spawnFingerBass({ midi: ev.midi, time: tAbs, velocity: ev.vel, dur: ev.dur, bus: musicBus });
    } else if (ev.kind === 'perc') {
      spawnSoftPerc({ kind: ev.perc, time: tAbs, velocity: ev.vel, normX: ev.nx ?? 0.5, bus: musicBus });
    } else if (ev.kind === 'strings') {
      const ch = MOVEMENTS[ev.mov].chords[ev.ch];
      spawnWarmStrings({ chordSpec: ch, time: tAbs, attack: ev.att, decay: ev.dec, peak: ev.peak, customDest: musicBus, cutoffHz: ev.cut });
    } else if (ev.kind === 'ep') {
      spawnFeltEP({
        freq: midiToHz(ev.midi),
        time: tAbs,
        velocity: ev.vel,
        decay: ev.dec,
        normX: ev.nx,
        bus: musicBus,
        wet: 0.56,
        attack: 0.011,
        hammer: Boolean(ev.ham),
        lpfStart: ev.lpf,
        lpfEnd: 580,
      });
    } else if (ev.kind === 'guitar') {
      spawnNylonGuitar({
        freq: midiToHz(ev.midi),
        time: tAbs,
        velocity: ev.vel,
        decay: ev.dec,
        normX: ev.nx,
        bus: musicBus,
        wet: 0.50,
        accent: Boolean(ev.acc),
        lpfStart: ev.lpf || 0,
      });
    } else if (ev.kind === 'flute') {
      spawnFluteLead({ freq: midiToHz(ev.midi), time: tAbs, velocity: ev.vel, dur: ev.dur, normX: ev.nx, bus: musicBus, wet: 0.56 });
    } else if (ev.kind === 'celesta') {
      spawnCelesta({
        freq: midiToHz(ev.midi),
        time: tAbs,
        velocity: ev.vel,
        normX: ev.nx,
        bus: sfxBus,
        wet: ev.wet,
        decayScale: ev.decScale,
        lowpassHz: ev.cut,
        attack: 0.008,
      });
    }
  }

  function pumpFinaleFanfare(now) {
    if (now >= finaleFanfareUntil || finaleEventCursor >= FINALE_CUES.length) return;
    if (!state.audioStarted || state.muted || suspendedByBg) return;
    const horizon = Math.min(finaleFanfareUntil + 0.05, now + LOOKAHEAD_SEC);
    while (finaleEventCursor < FINALE_CUES.length) {
      const ev = FINALE_CUES[finaleEventCursor];
      const tAbs = finaleFanfareStart + ev.t;
      if (tAbs > horizon) break;
      if (tAbs >= now - 0.08) {
        dispatchFinaleCue(ev, Math.max(now + 0.004, tAbs));
      }
      finaleEventCursor += 1;
    }
  }

  function playGrandFinaleFanfare() {
    try {
      if (!canPlay()) return;
      const now = ctx.currentTime + 0.004;
      finaleFanfareStart = now;
      finaleFanfareUntil = now + 16.0;
      finaleEventCursor = 0;
      pumpFinaleFanfare(now);
    } catch (_) {}
  }

  function onPhaseUnlock(idx = 0) {
    try {
      if (!canPlay()) return;
      const now = ctx.currentTime + 0.005;
      const stage = clamp(Math.round(Number(idx) || 0), 0, 7);

      // Compute exact next bar downbeat (or +1 bar if < 0.36s away) so rising arpeggio resolves on Beat 1
      const songSec = getSongSeconds(now);
      let nextBarNum = Math.ceil(songSec / BAR_DUR);
      let landSec = nextBarNum * BAR_DUR;
      if (landSec - songSec < 0.36) {
        nextBarNum += 1;
        landSec = nextBarNum * BAR_DUR;
      }
      const landTime = ctxTimeOrigin + landSec;
      const waitDur = landTime - now;

      const movIdx = getMovementIdx();
      const curChord = MOVEMENTS[movIdx].chords[getChordIdxAt(now, false)];
      const destChordIdx = ((nextBarNum % SONG_BARS) + SONG_BARS) % SONG_BARS;
      const destPool = MOVEMENT_POOLS[movIdx][destChordIdx].climax;

      // Immediate warm bowed string swell blooming into the upcoming bar downbeat
      const swellAttack = clamp(waitDur, 0.35, 1.85);
      spawnWarmStrings({
        chordSpec: curChord,
        time: now,
        attack: swellAttack,
        decay: 2.7,
        peak: 0.036 + stage * 0.0038,
        customDest: musicBus,
        cutoffHz: 1080,
      });

      // Rising 4-note pickup harp/piano arpeggio landing squarely on the next downbeat
      const stepDur = waitDur >= 1.45 ? EIGHTH_DUR : SIXTEENTH_DUR;
      const pickupCount = 4;
      const topIdx = clamp(4 + Math.round(stage * 1.1), 4, destPool.length - 1);
      for (let k = 0; k <= pickupCount; k++) {
        const noteTime = Math.max(now + k * 0.06, landTime - (pickupCount - k) * stepDur);
        const noteMidi = destPool[clamp(topIdx - (pickupCount - k), 0, destPool.length - 1)];
        const isLanding = k === pickupCount;
        spawnNylonGuitar({
          freq: midiToHz(noteMidi),
          time: noteTime,
          velocity: isLanding ? 0.56 : 0.34 + k * 0.04,
          decay: isLanding ? 2.2 : 1.4,
          normX: 0.32 + k * 0.09,
          bus: musicBus,
          wet: 0.56,
          accent: isLanding,
          lpfStart: isLanding ? 2550 : 2150,
        });
        if (isLanding) {
          spawnFeltEP({
            freq: midiToHz(noteMidi - 12),
            time: noteTime,
            velocity: 0.40,
            decay: 3.0,
            normX: 0.5,
            bus: musicBus,
            wet: 0.54,
            hammer: true,
          });
        }
      }
    } catch (_) {}
  }

  function getPulse() {
    try {
      const sec = getSongSeconds();
      const totalBeats = sec / BEAT_DUR;
      const beatFloor = Math.floor(totalBeats);
      const bar = Math.floor(beatFloor / 4);
      return {
        beat: ((beatFloor % 4) + 4) % 4,
        beatPhase: clamp(totalBeats - beatFloor, 0, 1),
        bar,
        chordIdx: ((bar % SONG_BARS) + SONG_BARS) % SONG_BARS,
      };
    } catch (_) {
      return { beat: 0, beatPhase: 0, bar: 0, chordIdx: 0 };
    }
  }

  function update(dt = 0.016) {
    try {
      if (!ctx || ctx.state === 'closed' || suspendedByBg) return;
      const safeDt = clamp(Number(dt) || 0.016, 0.001, 0.1);
      const now = ctx.currentTime;

      // Prune any voices whose scheduled lifetime has elapsed (incl. comb filter voices)
      for (let i = activeVoices.length - 1; i >= 0; i--) {
        if (now > activeVoices[i].stopAt + 0.10) {
          cleanupVoice(activeVoices[i]);
        }
      }

      // Track Scene 7 post-climax settle for calm epilogue (guitar + solo piano)
      const isPostClimax = Boolean(state.solvedMask && state.solvedMask[7])
        || Boolean(state.puzzles && state.puzzles.s7 && state.puzzles.s7.grandDone);
      if (isPostClimax) {
        postClimaxTimer += safeDt;
      } else {
        postClimaxTimer = 0;
      }
      const afterglow = smoothstep(4.5, 9.0, postClimaxTimer);

      // Smooth 1.5-bar scene-focused band stem crossfade (max 3-4 stems active at once, -6dB duck during 16s finale fanfare)
      const effStage = getEffectiveStage();
      const finaleDuck = now < finaleFanfareUntil ? 0.50 : 1.0;
      const fadeRate = safeDt / (1.5 * BAR_DUR);
      if (layerGains && (Math.abs(effStage - lastTargetStage) > 0.001 || Math.abs(afterglow - lastAfterglow) > 0.005 || Math.abs(finaleDuck - lastFinaleDuck) > 0.01)) {
        lastTargetStage = effStage;
        lastAfterglow = afterglow;
        lastFinaleDuck = finaleDuck;
        const timeConst = finaleDuck < 1.0 ? 0.25 : (1.5 * BAR_DUR) / 3;
        for (let i = 0; i < 8; i++) {
          const target = Math.max(0.0001, computeStemTarget(i, effStage, afterglow) * finaleDuck);
          layerGains[i].gain.cancelScheduledValues(now);
          layerGains[i].gain.setTargetAtTime(target, now, timeConst);
        }
      }
      for (let i = 0; i < 8; i++) {
        const goal = computeStemTarget(i, effStage, afterglow) * finaleDuck;
        if (layerShadow[i] < goal) layerShadow[i] = Math.min(goal, layerShadow[i] + fadeRate * 1.4);
        else if (layerShadow[i] > goal) layerShadow[i] = Math.max(goal, layerShadow[i] - fadeRate);
      }

      // Pump 16-second 4-act Grand Finale Symphony cues on the same lookahead window
      pumpFinaleFanfare(now);

      if (musicBus) {
        musicBus.gain.setTargetAtTime(lerp(0.94, 0.80, afterglow), now, 0.5);
      }
      if (padFilter) {
        padFilter.frequency.setTargetAtTime(lerp(1100, 860, afterglow), now, 0.6);
      }
      if (padLfoGain) {
        padLfoGain.gain.setTargetAtTime(lerp(320, 210, afterglow), now, 0.6);
      }

      // Gentle ambient stream balance: restrained in Scene 0, vivid in shallow stream, tucked in climax/afterglow
      if (lowSplitOuts) {
        const lowScene = lerp(0.036, 0.050, smoothstep(0.15, 1.15, effStage));
        const lowTarget = lowScene * lerp(1.0, 0.84, afterglow);
        lowSplitOuts[0].gain.setTargetAtTime(lowTarget, now, 0.4);
        lowSplitOuts[1].gain.setTargetAtTime(lowTarget, now, 0.4);
      }
      if (ambTrickleOuts) {
        const introLift = lerp(0.72, 1.0, smoothstep(0.15, 1.15, effStage));
        const duck = 1 - 0.26 * smoothstep(3.5, 7.0, effStage);
        const targetTrk = 0.017 * introLift * duck * lerp(1.0, 0.85, afterglow);
        ambTrickleOuts[0].gain.setTargetAtTime(targetTrk, now, 0.35);
        ambTrickleOuts[1].gain.setTargetAtTime(targetTrk, now, 0.35);
      }

      // 75 BPM Lookahead Pump (0.20s ahead on 16th-note grid)
      if (!cursorInitialized || now - nextStepTime > 0.50) {
        sixteenthStep = Math.max(0, Math.ceil((now - ctxTimeOrigin) / SIXTEENTH_DUR));
        nextStepTime = ctxTimeOrigin + sixteenthStep * SIXTEENTH_DUR;
        cursorInitialized = true;
      }

      let guard = 0;
      while (nextStepTime < now + LOOKAHEAD_SEC && guard < 16) {
        if (state.audioStarted && !state.muted) {
          scheduleSixteenthStep(sixteenthStep, nextStepTime);
        }
        sixteenthStep += 1;
        nextStepTime += SIXTEENTH_DUR;
        guard += 1;
      }

      // Sparse distant night crickets (3.5..9s, thinning in Stage 7 花火)
      cricketTimer -= safeDt;
      if (cricketTimer <= 0) {
        const isClimaxStage = effStage >= 6.5;
        cricketTimer = isClimaxStage
          ? 7.5 + Math.random() * 6.5
          : 3.5 + Math.random() * 5.5;
        if (state.audioStarted && !state.muted) {
          const panX = Math.random() < 0.5 ? 0.08 + Math.random() * 0.25 : 0.67 + Math.random() * 0.25;
          spawnNightCricket(panX, 0, isClimaxStage ? 0.58 : 1.0);
          if (!isClimaxStage && Math.random() < 0.28) {
            spawnNightCricket(1 - panX, 0.42 + Math.random() * 0.25, 0.65);
          }
        }
      }
    } catch (_) {}
  }

  // Zero-percussive continuous velvety stream / summer-breeze drag glide
  function setDragGlide(speed0to1 = 0, isWater = false, normX = 0.5) {
    try {
      if (!ctx || !glideRig || ctx.state === 'closed') return;
      const now = ctx.currentTime;
      const spd = state.muted || suspendedByBg || !state.audioStarted
        ? 0
        : clamp(Number.isFinite(speed0to1) ? speed0to1 : 0, 0, 1);

      if (spd <= 0.02) {
        glideRig.gain.gain.setTargetAtTime(0.00001, now, 0.08);
        return;
      }

      const nx = clamp(Number.isFinite(normX) ? normX : 0.5, 0, 1);
      const bw = getBeatWarmthValue(now);
      const beatCut = lerp(0.92, 1.06, bw);
      const movIdx = getMovementIdx();
      const cIdx = getChordIdxAt(now, false);
      const chord = MOVEMENTS[movIdx].chords[cIdx];
      // Harmonize silky formant center near the current chord's warm middle harmonics (zero allocations)
      const freq = isWater
        ? lerp(midiToHz(chord.voicing[0]) * 1.45, midiToHz(chord.voicing[2] + 12), spd) * beatCut
        : lerp(midiToHz(chord.voicing[1] + 12), midiToHz(chord.voicing[3] + 12), spd) * beatCut;
      const targetGain = (isWater ? 0.025 * spd : 0.019 * spd) * lerp(0.92, 1.04, bw);

      glideRig.filter.frequency.setTargetAtTime(freq, now, 0.05);
      glideRig.gain.gain.setTargetAtTime(targetGain, now, 0.06);
      if (glideRig.panner && glideRig.panner.pan) {
        glideRig.panner.pan.setTargetAtTime(clamp((nx - 0.5) * 1.6, -0.85, 0.85), now, 0.05);
      }
    } catch (_) {}
  }

  function suspendForBackground() {
    try {
      suspendedByBg = true;
      if (ctx && ctx.state !== 'closed') {
        if (chargeRig) {
          chargeRig.env.gain.setTargetAtTime(0.00001, ctx.currentTime, 0.03);
          wasCharging = false;
          chargeMilestone = 0;
        }
        if (glideRig) {
          glideRig.gain.gain.setTargetAtTime(0.00001, ctx.currentTime, 0.03);
        }
      }
      if (ctx && ctx.state === 'running') {
        ctx.suspend().catch(() => {});
      }
    } catch (_) {}
  }

  function resumeFromBackground() {
    try {
      suspendedByBg = false;
      if (ctx && state.audioStarted && !state.muted && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
    } catch (_) {}
  }

  return {
    unlock,
    setMuted,
    playWaterRipple,
    playStarHarp,
    playWindChime,
    playChimeNote,
    playPinwheelWhir,
    playHeartLanternChime,
    playSparklerCrackle,
    playFireworkLaunch,
    playFireworkBloom,
    playLanternUnderArch,
    playMeteorShower,
    playGeometricLock,
    playEasterEggChime,
    playGrandFinaleFanfare,
    setChargeLevel,
    setDragGlide,
    onPhaseUnlock,
    getPulse,
    update,
    suspendForBackground,
    resumeFromBackground,
  };
}
