/**
 * Chord module tests
 * Tests for chord generation and playback functions
 */

const {
  CHORDS,
  getChordNotes,
  getDiatonicChord,
  getChordForDepth,
  getCMajorScale,
  chordToMidi
} = require('./chord');

describe('CHORDS', () => {
  test('contains major triads', () => {
    expect(CHORDS.C).toEqual([0, 4, 7]);  // C-E-G
    expect(CHORDS.F).toEqual([5, 9, 12]); // F-A-C
    expect(CHORDS.G).toEqual([7, 11, 14]); // G-B-D
  });

  test('contains minor triads', () => {
    expect(CHORDS.Dm).toEqual([2, 5, 9]);  // D-F-A
    expect(CHORDS.Em).toEqual([4, 7, 11]); // E-G-B
    expect(CHORDS.Am).toEqual([9, 12, 16]); // A-C-E
  });

  test('contains dominant 7th chords', () => {
    expect(CHORDS.G7).toEqual([7, 11, 14, 17]); // G-B-D-F
  });

  test('chord offsets are correct (C3 = MIDI 48)', () => {
    // C major: C(48), E(52), G(55) -> offsets [0, 4, 7]
    const cNotes = getChordNotes('C', 3);
    expect(cNotes).toEqual([48, 52, 55]);

    // F major: F(53), A(57), C(60) -> offsets [5, 9, 12]
    const fNotes = getChordNotes('F', 3);
    expect(fNotes).toEqual([53, 57, 60]);

    // G major: G(55), B(59), D(62) -> offsets [7, 11, 14]
    const gNotes = getChordNotes('G', 3);
    expect(gNotes).toEqual([55, 59, 62]);
  });
});

describe('getChordNotes', () => {
  test('returns correct notes for C major', () => {
    const notes = getChordNotes('C', 3);
    expect(notes).toHaveLength(3);
    expect(notes).toContain(48); // C3
    expect(notes).toContain(52); // E3
    expect(notes).toContain(55); // G3
  });

  test('works with different octaves', () => {
    const notesLow = getChordNotes('C', 2);
    const notesHigh = getChordNotes('C', 4);

    expect(notesLow.every(n => n < 48)).toBe(true);
    expect(notesHigh.every(n => n >= 60)).toBe(true);
  });

  test('returns empty array for unknown chord', () => {
    const notes = getChordNotes('X7', 3);
    expect(notes).toEqual([]);
  });
});

describe('getDiatonicChord', () => {
  test('returns correct chord names for C major', () => {
    expect(getDiatonicChord(1, 'C')).toBe('C');   // I -> C
    expect(getDiatonicChord(2, 'C')).toBe('Dm');  // ii -> Dm
    expect(getDiatonicChord(3, 'C')).toBe('Em');  // iii -> Em
    expect(getDiatonicChord(4, 'C')).toBe('F');   // IV -> F
    expect(getDiatonicChord(5, 'C')).toBe('G');   // V -> G
    expect(getDiatonicChord(6, 'C')).toBe('Am');  // vi -> Am
    expect(getDiatonicChord(7, 'C')).toBe('Bdim');// vii° -> Bdim
  });

  test('handles invalid key with fallback to C', () => {
    const chord = getDiatonicChord(1, 'X');
    expect(chord).toBe('C');
  });
});

describe('getChordForDepth', () => {
  test('shallow depth gets major chord', () => {
    const chord = getChordForDepth(0);
    expect(['C', 'F', 'G']).toContain(chord);
  });

  test('medium depth gets warm chord', () => {
    const chord = getChordForDepth(3);
    expect(['C', 'F', 'G', 'Dm']).toContain(chord);
  });

  test('deep depth gets minor chord', () => {
    const chord = getChordForDepth(6);
    expect(['Dm', 'Am']).toContain(chord);
  });

  test('maps properly across depth range', () => {
    const shallow = getChordForDepth(0);
    const deep = getChordForDepth(6);
    // Shallow should be major, deep should be minor
    const majorChords = ['C', 'F', 'G'];
    const minorChords = ['Dm', 'Am'];
    expect(majorChords).toContain(shallow);
    expect(minorChords).toContain(deep);
  });
});

describe('getCMajorScale', () => {
  test('returns C major scale notes', () => {
    const scale = getCMajorScale({ rootOctave: 3, octaves: 1 });
    // C major scale: C, D, E, F, G, A, B
    // C3 = 48, D3 = 50, E3 = 52, F3 = 53, G3 = 55, A3 = 57, B3 = 59
    const expected = [48, 50, 52, 53, 55, 57, 59];
    expect(scale).toEqual(expected);
  });

  test('works with multiple octaves', () => {
    const scale = getCMajorScale({ rootOctave: 3, octaves: 2 });
    expect(scale).toHaveLength(14); // 7 notes × 2 octaves
  });
});

describe('chordToMidi', () => {
  test('converts chord to MIDI notes', () => {
    const notes = chordToMidi('C', 3, 3);
    expect(notes).toEqual([48, 52, 55]);
  });

  test('respects max octave', () => {
    const notes = chordToMidi('C', 3, 4);
    // Should include C3 and C4
    expect(notes).toContain(48); // C3
    expect(notes).toContain(60); // C4
  });

  test('returns empty for invalid chord', () => {
    const notes = chordToMidi('XX', 3, 4);
    expect(notes).toEqual([]);
  });
});

describe('integration', () => {
  test('full chord progression generation', () => {
    const rules = [
      { selector: '.nav', depth: 1 },
      { selector: '.nav-item', depth: 2 },
      { selector: '#header .nav', depth: 3 },
      { selector: '#container .row .col', depth: 4 }
    ];

    const progression = [];
    rules.forEach((rule, index) => {
      const chord = getChordForDepth(rule.depth || 0);
      const time = Math.floor(index / 4) * 2; // 2 seconds per chord at 120 BPM
      progression.push({ chord, time });
    });

    expect(progression.length).toBe(4);
    // First chord should be major (shallow)
    expect(['C', 'F', 'G']).toContain(progression[0].chord);
  });

  test('chord progression works with depth mapping', () => {
    // Low depth = bright(C/F/G), high depth = emotional(Dm/Am)
    const shallowChord = getChordForDepth(0);
    const deepChord = getChordForDepth(6);

    // Verify the mapping makes musical sense
    const majorChords = ['C', 'F', 'G'];
    const minorChords = ['Dm', 'Am'];

    expect(majorChords).toContain(shallowChord);
    expect(minorChords).toContain(deepChord);
  });
});
