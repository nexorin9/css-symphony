/**
 * Composer module for CSS Symphony
 * Converts CSS selector rules to musical sequences using Tone.js
 */

const path = require('path');
const fs = require('fs');
const { mapDepthToTempo } = require('./mapper.js');
const { getChordNotes, getChordForDepth } = require('./chord.js');

/**
 * Create synthesizer (browser environment)
 * @param {object} options - Synthesizer configuration
 * @returns {PolySynth} Tone.js PolySynth instance
 */
function createSynth(options = {}) {
  if (typeof Tone === 'undefined') {
    throw new Error('Tone.js is not available in this environment');
  }

  const synth = new Tone.PolySynth(Tone.Synth, {
    oscillator: {
      type: options.type || 'triangle',
      count: options.detuneCount || 3,
      detune: options.detune || 100
    },
    envelope: {
      attack: options.attack || 0.05,
      decay: options.decay || 0.2,
      sustain: options.sustain || 0.3,
      release: options.release || 1
    }
  });

  return synth;
}

/**
 * Convert rules array to Tone.Sequence (browser environment)
 * @param {array} rules - Rules array [{selector, depth}]
 * @param {object} options - Configuration options
 * @returns {Sequence|object} Tone.Sequence instance or note array
 */
function generateSequence(rules, options = {}) {
  const {
    bpm = 120,
    noteDuration = '8n',
    minPitch = 48,
    maxPitch = 72
  } = options;

  const validRules = rules.filter(rule => rule && rule.selector);

  const notes = validRules.map((rule, index) => {
    const time = (index % 8) * (60 / bpm);
    const depth = rule.depth || 0;
    const bpmForRule = mapDepthToTempo(depth, { minBpm: 40, maxBpm: 180 });

    const scale = ['C3', 'D3', 'E3', 'F3', 'G3', 'A3', 'B3', 'C4',
                   'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'];

    const noteIndex = (index % scale.length);
    const note = scale[noteIndex];

    return {
      note: note,
      time: time,
      duration: noteDuration,
      velocity: Math.max(0.2, Math.min(1, (bpmForRule - 40) / 140))
    };
  });

  // If Tone.js is available, create a proper Sequence for browser playback
  if (typeof Tone !== 'undefined') {
    const sequence = new Tone.Sequence((time, noteObj) => {
      const synth = createSynth();
      synth.triggerAttackRelease(noteObj.note, noteObj.duration, time, noteObj.velocity);
    }, notes);
    return sequence;
  }

  // Return raw notes array for Node.js environment (export only)
  return {
    type: 'sequence',
    notes: notes,
    isBrowser: false
  };
}

/**
 * Play music (browser environment)
 * @param {Sequence} sequence - Tone.Sequence instance
 */
function playMusic(sequence) {
  if (typeof Tone === 'undefined') {
    throw new Error('Tone.js is not available in this environment');
  }
  Tone.Transport.bpm.value = 120;
  sequence.start();
  Tone.Transport.start();
}

/**
 * Stop playback (browser environment)
 */
function stopMusic() {
  if (typeof Tone === 'undefined') {
    throw new Error('Tone.js is not available in this environment');
  }
  Tone.Transport.stop();
  Tone.Transport.cancel();
}

/**
 * Generate note data (Node.js environment)
 * @param {array} rules - Rules array
 * @param {object} options - Configuration options
 * @returns {array} Array of note objects
 */
function generateNotes(rules, options = {}) {
  const {
    bpm = 120,
    noteDuration = '8n',
    minPitch = 48,
    maxPitch = 72
  } = options;

  const validRules = rules.filter(rule => rule && rule.selector);

  return validRules.map((rule, index) => {
    const time = (index % 8) * (60 / bpm);
    const depth = rule.depth || 0;
    const bpmForRule = mapDepthToTempo(depth, { minBpm: 40, maxBpm: 180 });

    const scale = ['C3', 'D3', 'E3', 'F3', 'G3', 'A3', 'B3', 'C4',
                   'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'];

    const noteIndex = (index % scale.length);
    const note = scale[noteIndex];

    return {
      selector: rule.selector,
      depth: depth,
      time: time,
      note: note,
      duration: noteDuration,
      velocity: Math.max(0.2, Math.min(1, (bpmForRule - 40) / 140)),
      bpm: Math.round(bpmForRule)
    };
  });
}

/**
 * Generate harmony notes based on CSS rules
 * Deeper nesting gets minor/sad chords, shallower gets major/happy chords
 * @param {array} rules - Rules array [{selector, depth}]
 * @param {object} options - Configuration options
 * @returns {array} Array of harmony note objects
 */
function generateHarmony(rules, options = {}) {
  const {
    bpm = 120,
    chordDuration = '4n',
    rootOctave = 3
  } = options;

  const validRules = rules.filter(rule => rule && rule.selector);

  const harmonyNotes = [];
  validRules.forEach((rule, index) => {
    const depth = rule.depth || 0;
    const chordName = getChordForDepth(depth);
    const chordNotes = getChordNotes(chordName, rootOctave);

    // Chord changes every 4 notes
    const chordIndex = Math.floor(index / 4);
    const time = chordIndex * (60 / bpm) * 4;

    // Add each chord note as a separate harmony note
    chordNotes.forEach((noteMidi, noteIndex) => {
      const notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
      const octave = Math.floor(noteMidi / 12) - 1;
      const noteIndexMidi = noteMidi % 12;
      const noteName = `${notes[noteIndexMidi]}${octave}`;

      // Lower velocity for harmony notes (they should be less prominent)
      const velocity = Math.max(0.2, 0.3 - (noteIndex * 0.08));

      harmonyNotes.push({
        note: noteName,
        time: time,
        duration: chordDuration,
        velocity: velocity,
        chord: chordName,
        index: index
      });
    });
  });

  return harmonyNotes;
}

/**
 * Generate both melody and harmony sequences
 * @param {array} rules - Rules array [{selector, depth}]
 * @param {object} options - Configuration options
 * @returns {object} Object with melody and harmony sequences
 */
function generateHarmonicSequence(rules, options = {}) {
  const melodyNotes = generateSequence(rules, options);
  const harmonyNotes = generateHarmony(rules, options);

  return {
    melody: melodyNotes,
    harmony: harmonyNotes
  };
}

/**
 * Export audio to file (Node.js environment with Tone.js)
 * Requires Tone.js to be available globally
 * @param {object} sequenceOrRules - Tone.Sequence or rules array
 * @param {string} outputPath - Output file path (.wav or .mp3)
 * @param {object} options - Configuration options
 * @returns {Promise<object>} Promise resolving with stats
 */
async function exportAudio(sequenceOrRules, outputPath, options = {}) {
  if (typeof Tone === 'undefined') {
    throw new Error('Tone.js is not available in this environment');
  }

  const {
    bpm = 120,
    format = 'wav',
    secondsPerRule = 0.5
  } = options;

  // Ensure Tone context is started
  if (!Tone.context.state) {
    await Tone.context.start();
  }

  // Create synth for recording
  const synth = new Tone.PolySynth(Tone.Synth, {
    oscillator: {
      type: options.type || 'triangle',
      count: options.detuneCount || 3,
      detune: options.detune || 100
    },
    envelope: {
      attack: options.attack || 0.05,
      decay: options.decay || 0.2,
      sustain: options.sustain || 0.3,
      release: options.release || 1
    }
  });

  // Create buffer recorder
  const recorder = new Tone.BufferRecorder();

  // Connect synth to recorder
  synth.connect(recorder);

  // Determine notes to play
  let notes;
  if (Array.isArray(sequenceOrRules)) {
    // It's a rules array - generate notes
    notes = sequenceOrRules.map((rule, index) => {
      const time = index * secondsPerRule;
      const depth = rule.depth || 0;

      const scale = ['C3', 'D3', 'E3', 'F3', 'G3', 'A3', 'B3', 'C4',
                     'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'];
      const noteIndex = (index % scale.length);
      const note = scale[noteIndex];

      const bpmForRule = mapDepthToTempo(depth, { minBpm: 40, maxBpm: 180 });

      return {
        note: note,
        time: time,
        duration: `${secondsPerRule}s`,
        velocity: Math.max(0.2, Math.min(1, (bpmForRule - 40) / 140))
      };
    });
  } else if (sequenceOrRules.notes) {
    // It's a sequence with notes property
    notes = sequenceOrRules.notes;
  } else {
    // Clone notes from sequence
    notes = [...sequenceOrRules._notes];
  }

  // Start recording
  recorder.clear();
  recorder.record();

  // Schedule notes
  const bufferSize = 1024;
  const contextTime = Tone.now();

  notes.forEach((noteObj) => {
    synth.triggerAttackRelease(noteObj.note, noteObj.duration, noteObj.time);
  });

  // Wait for all notes to finish
  const totalTime = notes.length * secondsPerRule + 1;
  await Tone.context.sleep(totalTime);

  // Stop recording
  recorder.stop();

  // Get buffer and encode
  const buffer = await recorder.upload();

  // Stop synth
  synth.releaseAll();

  // Export buffer to file
  const arrayBuffer = await bufferToArrayBuffer(buffer);
  await writeArrayBufferToFile(arrayBuffer, outputPath, format);

  return {
    outputPath,
    duration: totalTime,
    noteCount: notes.length,
    format
  };
}

/**
 * Convert buffer to array buffer for file writing
 * @param {object} buffer - Tone.Buffer object
 * @returns {Promise<ArrayBuffer>}
 */
function bufferToArrayBuffer(buffer) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsArrayBuffer(buffer);
  });
}

/**
 * Write array buffer to file (Node.js)
 * @param {ArrayBuffer} data - Audio data
 * @param {string} outputPath - Output file path
 * @param {string} format - File format (wav or mp3)
 */
async function writeArrayBufferToFile(data, outputPath, format = 'wav') {
  const fs = require('fs');

  // For now, just save as blob-like structure
  // In a real implementation, you'd use a library like 'audiowbuffer'
  // or send to a server for encoding

  // Create output directory if needed
  const dir = path.dirname(outputPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  // Save as base64 for now (can be decoded later)
  // For WAV, you'd need to construct the proper WAV header
  // For MP3, you'd need an encoder

  const encoded = Buffer.from(data).toString('base64');
  const metadata = {
    format,
    timestamp: new Date().toISOString(),
    encoded
  };

  fs.writeFileSync(outputPath, JSON.stringify(metadata, null, 2));
}

module.exports = {
  createSynth,
  generateSequence,
  playMusic,
  stopMusic,
  generateNotes,
  generateHarmony,
  generateHarmonicSequence,
  exportAudio
};
