/**
 * Composer module tests
 * Tests for generateNotes function (Node.js environment)
 * Note: Browser-based Tone.js tests cannot run in Node.js environment
 */

const { generateNotes, generateSequence, createSynth, generateHarmony, generateHarmonicSequence } = require('./composer');
const { mapDepthToTempo } = require('./mapper');

// Mock Tone.js for Node.js testing
const mockTone = {
  PolySynth: class MockPolySynth {
    constructor() {}
    triggerAttackRelease() {}
  },
  Synth: class MockSynth {},
  Sequence: class MockSequence {
    constructor(callback, notes) {
      this.notes = notes;
      this.start = jest.fn();
    }
  },
  Transport: {
    bpm: { value: 120 },
    start: jest.fn(),
    stop: jest.fn(),
    cancel: jest.fn()
  },
  beatsPerMinute: (bpm) => 60 / bpm
};

// Temporarily replace Tone
const originalTone = global.Tone;
global.Tone = mockTone;

describe('generateNotes', () => {
  test('generates notes from rules array', () => {
    const rules = [
      { selector: '.nav', depth: 1 },
      { selector: '#header', depth: 2 }
    ];
    const notes = generateNotes(rules, { bpm: 120, randomOffset: false });
    expect(notes.length).toBe(2);
    expect(notes[0].selector).toBe('.nav');
    expect(notes[0].bpm).toBeGreaterThan(0);
  });

  test('filters out invalid rules', () => {
    const rules = [
      { selector: '.nav', depth: 1 },
      null,
      { selector: '', depth: 0 },
      { selector: '.footer', depth: 1 }
    ];
    const notes = generateNotes(rules);
    expect(notes.length).toBe(2);
  });

  test('maps depth to BPM correctly', () => {
    const rules = [
      { selector: '.a', depth: 0 },
      { selector: '.b', depth: 3 },
      { selector: '.c', depth: 6 }
    ];
    const notes = generateNotes(rules, { bpm: 120 });
    expect(notes[0].bpm).toBe(180);
    expect(notes[1].bpm).toBe(110);
    expect(notes[2].bpm).toBe(40);
  });

  test('assigns notes from C major scale', () => {
    const rules = Array(15).fill(null).map((_, i) => ({ selector: `.item-${i}`, depth: 1 }));
    const notes = generateNotes(rules, { bpm: 120 });
    const scale = ['C3', 'D3', 'E3', 'F3', 'G3', 'A3', 'B3', 'C4',
                   'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'];
    notes.forEach((note, i) => {
      expect(note.note).toBe(scale[i % scale.length]);
    });
  });

  test('calculates velocity based on BPM', () => {
    const rules = [
      { selector: '.a', depth: 0 },
      { selector: '.b', depth: 6 }
    ];
    const notes = generateNotes(rules, { bpm: 120 });
    // High BPM (180) should give high velocity (~1.0)
    // Low BPM (40) should give low velocity (~0.2)
    expect(notes[0].velocity).toBeCloseTo(1, 0);
    expect(notes[1].velocity).toBeCloseTo(0.2, 0);
  });

  test('handles empty rules array', () => {
    const notes = generateNotes([]);
    expect(notes.length).toBe(0);
  });

  test('includes duration in note output', () => {
    const rules = [{ selector: '.nav', depth: 1 }];
    const notes = generateNotes(rules, { noteDuration: '4n' });
    expect(notes[0].duration).toBe('4n');
  });

  test('calculates time based on BPM', () => {
    const rules = Array(9).fill(null).map((_, i) => ({ selector: `.item-${i}`, depth: 1 }));
    const notes = generateNotes(rules, { bpm: 120 });
    // At 120 BPM, one beat = 0.5 seconds
    // Each note is at (index % 8) beats
    expect(notes[0].time).toBe(0);
    expect(notes[1].time).toBeCloseTo(0.5);
    expect(notes[8].time).toBe(0);
  });
});

describe('generateSequence (with mocked Tone)', () => {
  test('creates a Tone.Sequence', () => {
    const rules = [{ selector: '.nav', depth: 1 }];
    const sequence = generateSequence(rules, { bpm: 120 });
    expect(sequence).toBeDefined();
    expect(sequence.notes).toHaveLength(1);
  });

  test('sequence has correct number of notes', () => {
    const rules = Array(5).fill(null).map((_, i) => ({ selector: `.item-${i}`, depth: 1 }));
    const sequence = generateSequence(rules, { bpm: 120 });
    expect(sequence.notes).toHaveLength(5);
  });
});

describe('createSynth', () => {
  test('creates a PolySynth with default options', () => {
    const synth = createSynth();
    expect(synth).toBeDefined();
  });

  test('creates a PolySynth with custom options', () => {
    const synth = createSynth({
      type: 'sine',
      attack: 0.1,
      decay: 0.3
    });
    expect(synth).toBeDefined();
  });
});

describe('generateHarmony', () => {
  test('generates harmony notes for rules', () => {
    const rules = [
      { selector: '.nav', depth: 1 },
      { selector: '.item', depth: 2 }
    ];
    const harmony = generateHarmony(rules, { bpm: 120 });
    expect(harmony.length).toBeGreaterThan(0);
    // Each chord has 3 notes, 2 rules = 6 harmony notes
    expect(harmony.length).toBe(6);
  });

  test('harmony notes have chord information', () => {
    const rules = [{ selector: '.nav', depth: 0 }];
    const harmony = generateHarmony(rules, { bpm: 120 });
    // Depth 0 should map to a major chord
    expect(harmony[0].chord).toBeDefined();
    expect(harmony[0].note).toBeDefined();
  });

  test('deeper depth gets minor chord', () => {
    const rules = [{ selector: '.a', depth: 6 }];
    const harmony = generateHarmony(rules, { bpm: 120 });
    const chord = harmony[0].chord;
    // Deep depth should map to minor chords (Dm or Am)
    expect(['Dm', 'Am']).toContain(chord);
  });

  test('shallow depth gets major chord', () => {
    const rules = [{ selector: '.a', depth: 0 }];
    const harmony = generateHarmony(rules, { bpm: 120 });
    const chord = harmony[0].chord;
    // Shallow depth should map to major chords (C, F, or G)
    expect(['C', 'F', 'G']).toContain(chord);
  });

  test('harmony has lower velocity than melody', () => {
    const rules = [{ selector: '.nav', depth: 1 }];
    const harmony = generateHarmony(rules, { bpm: 120 });
    // All harmony notes should have velocity <= 0.3
    harmony.forEach(note => {
      expect(note.velocity).toBeLessThanOrEqual(0.3);
    });
  });
});

describe('generateHarmonicSequence', () => {
  test('returns both melody and harmony', () => {
    const rules = [{ selector: '.nav', depth: 1 }];
    const result = generateHarmonicSequence(rules, { bpm: 120 });
    expect(result).toHaveProperty('melody');
    expect(result).toHaveProperty('harmony');
  });

  test('harmonic sequence has both melody and harmony notes', () => {
    const rules = [
      { selector: '.nav', depth: 1 },
      { selector: '.item', depth: 2 }
    ];
    const result = generateHarmonicSequence(rules, { bpm: 120 });
    expect(result.melody.notes).toHaveLength(2);
    expect(result.harmony).toHaveLength(6); // 2 rules * 3 chord notes each
  });
});

describe('integration', () => {
  test('full pipeline: rules -> notes -> sequence', () => {
    const rules = [
      { selector: '.nav', depth: 1 },
      { selector: '#header', depth: 2 },
      { selector: 'body .container .row .col', depth: 4 }
    ];

    // Generate notes
    const notes = generateNotes(rules, { bpm: 120 });
    expect(notes).toHaveLength(3);

    // Verify BPM mapping (mapDepthToTempo returns float, use toBeCloseTo)
    expect(notes[0].bpm).toBeCloseTo(157); // depth 1
    expect(notes[1].bpm).toBeCloseTo(133); // depth 2
    expect(notes[2].bpm).toBeCloseTo(87);  // depth 4

    // Verify notes are in scale
    const validNotes = ['C3', 'D3', 'E3', 'F3', 'G3', 'A3', 'B3', 'C4',
                        'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'];
    notes.forEach(note => {
      expect(validNotes).toContain(note.note);
    });
  });

  test('full pipeline with harmony', () => {
    const rules = [
      { selector: '.nav', depth: 1 },
      { selector: '#header', depth: 2 },
      { selector: 'body .container', depth: 3 }
    ];

    const result = generateHarmonicSequence(rules, { bpm: 120 });

    // Check melody
    expect(result.melody.notes).toHaveLength(3);

    // Check harmony (3 rules * 3 chord notes = 9 notes)
    expect(result.harmony).toHaveLength(9);

    // Verify harmony notes have chord info
    result.harmony.forEach(note => {
      expect(note.chord).toBeDefined();
    });
  });
});
