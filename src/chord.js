/**
 * CSS Symphony - Chord Module
 * Provides chord support for harmony in CSS music generation
 */

/**
 * Chord definitions for C major scale
 * Each chord is defined as an array of MIDI note offsets from C3 (MIDI 48)
 */
const CHORDS = {
  // Major triads (I, IV, V in C major)
  'C':   [0, 4, 7],   // C major: C-E-G
  'F':   [5, 9, 12],  // F major: F-A-C
  'G':   [7, 11, 14], // G major: G-B-D

  // Minor triads (ii, iii, vi in C major)
  'Dm':  [2, 5, 9],   // D minor: D-F-A
  'Em':  [4, 7, 11],  // E minor: E-G-B
  'Am':  [9, 12, 16], // A minor: A-C-E

  // Dominant 7th chords (V7 in C major)
  'G7':  [7, 11, 14, 17], // G dominant 7th: G-B-D-F

  // Minor 7th chords
  'Dm7': [2, 5, 9, 12],   // D minor 7th: D-F-A-C
  'Em7': [4, 7, 11, 14],  // E minor 7th: E-G-B-D
  'Am7': [9, 12, 16, 19]  // A minor 7th: A-C-E-G
};

/**
 * Key signatures supported
 */
const KEYS = {
  'C': { root: 48, scale: ['C', 'D', 'E', 'F', 'G', 'A', 'B'] }, // C major
  'G': { root: 55, scale: ['G', 'A', 'B', 'C', 'D', 'E', 'F#'] }, // G major
  'D': { root: 62, scale: ['D', 'E', 'F#', 'G', 'A', 'B', 'C#'] }, // D major
  'Am': { root: 57, scale: ['A', 'B', 'C', 'D', 'E', 'F', 'G'] }, // A minor
  'Em': { root: 64, scale: ['E', 'F#', 'G', 'A', 'B', 'C', 'D'] } // E minor
};

/**
 * Get chord notes for a given chord name and octave
 * @param {string} chordName - Chord name (e.g., 'C', 'Dm', 'G7')
 * @param {number} rootOctave - Root octave (e.g., 3 for C3)
 * @returns {array} Array of MIDI note numbers
 */
function getChordNotes(chordName, rootOctave = 3) {
  const chordOffsets = CHORDS[chordName];
  if (!chordOffsets) {
    return [];
  }

  const rootMidi = (rootOctave + 1) * 12; // C3 = MIDI 48 = (3+1)*12
  return chordOffsets.map(offset => rootMidi + offset);
}

/**
 * Get diatonic chord for a scale degree (1-based)
 * @param {number} degree - Scale degree (1-7)
 * @param {string} key - Key signature (e.g., 'C', 'G', 'Am')
 * @returns {string} Chord name
 */
function getDiatonicChord(degree, key = 'C') {
  const keyData = KEYS[key];
  if (!keyData) {
    return 'C';
  }

  const chordTypes = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'];
  const chordName = chordTypes[degree - 1];

  // Map to actual chord names for our chord dictionary
  const chordMap = {
    'I': 'C',   'ii': 'Dm', 'iii': 'Em',
    'IV': 'F',  'V': 'G',   'vi': 'Am',
    'vii°': 'Bdim'
  };

  return chordMap[chordName] || 'C';
}

/**
 * Get chord based on depth level
 * Deeper nesting gets more complex/softer chords
 * @param {number} depth - CSS selector depth
 * @param {object} options - Configuration options
 * @returns {string} Chord name
 */
function getChordForDepth(depth, options = {}) {
  const {
    key = 'C',
    minDepthChord = 'Am',  // Deep nesting = minor/sad
    maxDepthChord = 'G'    // Shallow nesting = major/happy
  } = options;

  const normalized = Math.min(Math.max(depth / 6, 0), 1);

  // Map depth to chord complexity
  if (normalized < 0.3) {
    return 'C';    // Simple, happy (high note)
  } else if (normalized < 0.5) {
    return 'F';    // Warm (mid note)
  } else if (normalized < 0.7) {
    return 'G';    // Bright (high note)
  } else if (normalized < 0.85) {
    return 'Dm';   // Reflective (mid-low note)
  } else {
    return 'Am';   // Deep, emotional (low note)
  }
}

/**
 * Play a chord (for use with Tone.js)
 * @param {array} notes - Array of MIDI note numbers
 * @param {object} synth - Tone.PolySynth instance
 * @param {number} duration - Note duration (Tone.Time format)
 * @param {number} velocity - Note velocity (0-1)
 * @returns {UserContentPromise} Promise that resolves when chord is played
 */
function playChord(notes, synth, duration = '8n', velocity = 0.5) {
  if (!Array.isArray(notes) || notes.length === 0) {
    return Promise.resolve();
  }

  // Convert MIDI to Tone note format
  const toneNotes = notes.map(midi => {
    const notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
    const octave = Math.floor(midi / 12) - 1;
    const noteIndex = midi % 12;
    return `${notes[noteIndex]}${octave}`;
  });

  if (typeof Tone !== 'undefined' && Tone.context) {
    // Play all notes simultaneously
    toneNotes.forEach(note => {
      synth.triggerAttackRelease(note, duration, undefined, velocity);
    });
  }

  return Promise.resolve();
}

/**
 * Generate chord progression based on rules
 * @param {array} rules - Rules array [{selector, depth}]
 * @param {object} options - Configuration options
 * @returns {array} Chord progression [{chord, time, duration}]
 */
function generateChordProgression(rules, options = {}) {
  const {
    key = 'C',
    bpm = 120,
    chordDuration = '4n'
  } = options;

  const validRules = rules.filter(rule => rule && rule.selector);
  const progression = [];

  validRules.forEach((rule, index) => {
    const depth = rule.depth || 0;
    const chord = getChordForDepth(depth, { key });

    // Chord changes every 4 notes or based on depth
    const time = Math.floor(index / 4) * (60 / bpm) * 4;

    progression.push({
      chord: chord,
      time: time,
      duration: chordDuration
    });
  });

  return progression;
}

/**
 * Get C major scale notes (for melodies)
 * @param {object} options - Configuration options
 * @returns {array} Array of MIDI note numbers
 */
function getCMajorScale(options = {}) {
  const {
    rootOctave = 3,
    octaves = 2
  } = options;

  const baseMidi = (rootOctave + 1) * 12; // C3 = 48
  const scaleIntervals = [0, 2, 4, 5, 7, 9, 11];

  const notes = [];
  for (let o = 0; o < octaves; o++) {
    scaleIntervals.forEach(interval => {
      notes.push(baseMidi + (o * 12) + interval);
    });
  }

  return notes;
}

/**
 * Convert chord name toium notes for a given octave range
 * @param {string} chordName - Chord name
 * @param {number} rootOctave - Root octave
 * @param {number} maxOctave - Maximum octave
 * @returns {array} Array of MIDI note numbers
 */
function chordToMidi(chordName, rootOctave = 3, maxOctave = 5) {
  const chordOffsets = CHORDS[chordName];
  if (!chordOffsets) {
    return [];
  }

  const midiNotes = [];
  for (let oct = rootOctave; oct <= maxOctave; oct++) {
    chordOffsets.forEach(offset => {
      const midi = (oct + 1) * 12 + offset;
      if (midi <= 127) {
        midiNotes.push(midi);
      }
    });
  }

  return midiNotes;
}

module.exports = {
  CHORDS,
  KEYS,
  getChordNotes,
  getDiatonicChord,
  getChordForDepth,
  playChord,
  generateChordProgression,
  getCMajorScale,
  chordToMidi
};
