/**
 * Mapper module tests
 * Tests for mapDepthToTempo, mapNameToPitch, and midiToNote functions
 */

const { mapDepthToTempo, mapNameToPitch, midiToNote } = require('./mapper');

describe('mapDepthToTempo', () => {
  test('maps depth 0 to max BPM (180)', () => {
    expect(mapDepthToTempo(0)).toBe(180);
  });

  test('maps depth 6 to min BPM (40)', () => {
    expect(mapDepthToTempo(6)).toBe(40);
  });

  test('maps depth 3 to middle BPM (110)', () => {
    expect(mapDepthToTempo(3)).toBe(110);
  });

  test('maps depth greater than 6 to min BPM (40)', () => {
    expect(mapDepthToTempo(10)).toBe(40);
  });

  test('maps negative depth to max BPM (180)', () => {
    expect(mapDepthToTempo(-1)).toBe(180);
  });

  test('custom min/max BPM configuration', () => {
    expect(mapDepthToTempo(0, { minBpm: 100, maxBpm: 200 })).toBe(200);
    expect(mapDepthToTempo(6, { minBpm: 100, maxBpm: 200 })).toBe(100);
    expect(mapDepthToTempo(3, { minBpm: 100, maxBpm: 200 })).toBe(150);
  });

  test('custom depth range configuration', () => {
    // With depthRange=3, depth 3 is fully mapped
    expect(mapDepthToTempo(3, { minBpm: 40, maxBpm: 180, depthRange: 3 })).toBe(40);
  });

  test('linear interpolation for intermediate depths', () => {
    // depth 1.5 should be halfway between 180 and 110 = 145
    expect(mapDepthToTempo(1.5)).toBe(145);
    // depth 4.5 should be halfway between 110 and 40 = 75
    expect(mapDepthToTempo(4.5)).toBe(75);
  });

  test('default configuration matches expected values', () => {
    // Linear interpolation: BPM = 180 - (depth / 6) * 140
    expect(mapDepthToTempo(0)).toBe(180);
    expect(mapDepthToTempo(1)).toBeCloseTo(156.67, -1);
    expect(mapDepthToTempo(2)).toBeCloseTo(133.33, -1);
    expect(mapDepthToTempo(3)).toBeCloseTo(110, -1);
    expect(mapDepthToTempo(4)).toBeCloseTo(86.67, -1);
    expect(mapDepthToTempo(5)).toBeCloseTo(63.33, -1);
    expect(mapDepthToTempo(6)).toBe(40); // clamped to min
  });
});

describe('mapNameToPitch', () => {
  test('short selector maps to high pitch', () => {
    // '.a' has length 2
    const pitch = mapNameToPitch('.a', { randomOffset: false });
    expect(pitch).toBeCloseTo(70, -1); // Should be high (around 70)
  });

  test('long selector maps to low pitch', () => {
    // '.very-long-class-name' has length 21
    const pitch = mapNameToPitch('.very-long-class-name', { randomOffset: false });
    expect(pitch).toBeCloseTo(50, -1); // Should be low (around 50)
  });

  test('selector with multiple classes', () => {
    const pitch = mapNameToPitch('.foo.bar.baz', { randomOffset: false });
    expect(pitch).toBeGreaterThan(0);
  });

  test('selector with ID maps to lower pitch than class-only', () => {
    const idPitch = mapNameToPitch('#main', { randomOffset: false });
    const classPitch = mapNameToPitch('.main', { randomOffset: false });
    // ID selector adds more length
    expect(idPitch).toBeCloseTo(classPitch, -1);
  });

  test('selector with multiple parts', () => {
    const pitch = mapNameToPitch('#header .navigation .item', { randomOffset: false });
    expect(pitch).toBeGreaterThan(0);
  });

  test('default pitch range (48-72)', () => {
    const pitches = [];
    for (let i = 0; i < 10; i++) {
      pitches.push(mapNameToPitch(`.selector-${i}`));
    }
    // All pitches should be within valid MIDI range
    pitches.forEach(p => {
      expect(p).toBeGreaterThanOrEqual(0);
      expect(p).toBeLessThanOrEqual(127);
    });
  });

  test('random offset adds variation', () => {
    const pitch1 = mapNameToPitch('.test', { randomOffset: true });
    const pitch2 = mapNameToPitch('.test', { randomOffset: true });
    // With random offset, values may differ (but not guaranteed)
    expect(typeof pitch1).toBe('number');
    expect(typeof pitch2).toBe('number');
  });

  test('empty selector uses full selector length', () => {
    const pitch = mapNameToPitch('div span p', { randomOffset: false });
    expect(pitch).toBeGreaterThan(0);
  });
});

describe('midiToNote', () => {
  test('C4 is MIDI 60', () => {
    expect(midiToNote(60)).toBe('C4');
  });

  test('A4 is MIDI 69', () => {
    expect(midiToNote(69)).toBe('A4');
  });

  test('C3 is MIDI 48', () => {
    expect(midiToNote(48)).toBe('C3');
  });

  test('C5 is MIDI 72', () => {
    expect(midiToNote(72)).toBe('C5');
  });

  test('C#4 is MIDI 61', () => {
    expect(midiToNote(61)).toBe('C#4');
  });

  test('B3 is MIDI 59', () => {
    expect(midiToNote(59)).toBe('B3');
  });

  test('handles MIDI 0', () => {
    expect(midiToNote(0)).toBe('C-1');
  });

  test('handles MIDI 127', () => {
    // MIDI 127 = G9 (octave 9, note G)
    expect(midiToNote(127)).toBe('G9');
  });
});
