/**
 * Integration tests for CSS Symphony
 * End-to-end tests for the complete pipeline
 */

const {
  parseCSSString,
  extractRules
} = require('./parser');
const {
  calculateDepth,
  mapDepthToTempo,
  mapNameToPitch,
  midiToNote
} = require('./mapper');
const {
  generateSequence,
  generateNotes,
  generateHarmony,
  generateHarmonicSequence
} = require('./composer');

describe('Integration: Full Pipeline', () => {
  it('should parse, process, and generate music from CSS', () => {
    // Step 1: Parse CSS
    const css = `
      .nav { display: flex; }
      #header { background: white; }
      .container .row .col { padding: 10px; }
    `;
    const ast = parseCSSString(css);

    // Step 2: Extract rules
    const rules = extractRules(ast);
    expect(rules).toHaveLength(3);

    // Step 3: Calculate depths
    const processedRules = rules.map(rule => ({
      ...rule,
      depth: calculateDepth(rule.selector)
    }));

    expect(processedRules[0].depth).toBe(1);  // .nav
    expect(processedRules[1].depth).toBe(2);  // #header
    expect(processedRules[2].depth).toBe(3);  // .container .row .col (3 classes)

    // Step 4: Generate notes
    const notes = generateNotes(processedRules, { bpm: 120 });
    expect(notes).toHaveLength(3);

    // Step 5: Verify BPM mapping (deeper = slower)
    // Note: mapDepthToTempo uses formula: bpm = 180 - (depth/6) * 140
    expect(notes[0].bpm).toBeCloseTo(157); // depth 1: 180 - 1/6*140 ≈ 156.67
    expect(notes[1].bpm).toBeCloseTo(133); // depth 2: 180 - 2/6*140 ≈ 133.33
    expect(notes[2].bpm).toBeCloseTo(110); // depth 3: 180 - 3/6*140 = 110
  });

  it('should handle complex nested CSS with @media queries', () => {
    const css = `
      .outer {
        .inner {
          .deep {
            color: red;
          }
        }
      }

      @media (max-width: 768px) {
        .responsive {
          display: block;
        }
      }

      #main .content p.text {
        font-size: 14px;
      }
    `;
    const ast = parseCSSString(css);
    const rules = extractRules(ast);

    // Should extract all rules including nested ones
    expect(rules.length).toBeGreaterThan(0);

    const processedRules = rules.map(rule => ({
      ...rule,
      depth: calculateDepth(rule.selector)
    }));

    // Verify all rules have valid depths
    processedRules.forEach(rule => {
      expect(rule.depth).toBeGreaterThanOrEqual(0);
      expect(rule.selector).toBeDefined();
    });
  });

  it('should generate harmony along with melody', () => {
    const rules = [
      { selector: '.nav', depth: 1 },
      { selector: '.item', depth: 2 },
      { selector: '.link', depth: 3 }
    ];

    const result = generateHarmonicSequence(rules, { bpm: 120 });

    // Should have both melody and harmony
    expect(result).toHaveProperty('melody');
    expect(result).toHaveProperty('harmony');

    // Harmony should have more notes (3 chord notes per rule)
    expect(result.harmony.length).toBe(result.melody.notes.length * 3);
  });
});

describe('Integration: Deep Nesting', () => {
  it('should handle very deep nesting', () => {
    const css = `
      #app #container .row .col .section .card .content .text {
        color: red;
      }
    `;
    const ast = parseCSSString(css);
    const rules = extractRules(ast);
    const processedRules = rules.map(rule => ({
      ...rule,
      depth: calculateDepth(rule.selector)
    }));

    // Very deep nesting should be calculated correctly
    expect(processedRules[0].depth).toBeGreaterThan(5);
  });
});

describe('Integration: Edge Cases', () => {
  it('should handle empty CSS', () => {
    const ast = parseCSSString('');
    const rules = extractRules(ast);
    expect(rules).toHaveLength(0);
  });

  it('should handle CSS with only whitespace', () => {
    const ast = parseCSSString('   \n\n  ');
    const rules = extractRules(ast);
    expect(rules).toHaveLength(0);
  });

  it('should handle complex selector with pseudo-classes', () => {
    const css = `
      ul.nav > li.item a.link:hover::before {
        content: '';
      }
    `;
    const ast = parseCSSString(css);
    const rules = extractRules(ast);
    const processedRules = rules.map(rule => ({
      ...rule,
      depth: calculateDepth(rule.selector)
    }));

    expect(processedRules[0].depth).toBeGreaterThan(0);
  });

  it('should handle attribute selectors', () => {
    const css = `
      input[type="text"][required][data-validate] {
        border: 1px solid red;
      }
    `;
    const ast = parseCSSString(css);
    const rules = extractRules(ast);
    const processedRules = rules.map(rule => ({
      ...rule,
      depth: calculateDepth(rule.selector)
    }));

    expect(processedRules[0].depth).toBeGreaterThan(0);
  });
});

describe('Integration: Pitch and Note Mapping', () => {
  it('should map selector names to valid MIDI pitches', () => {
    const selectors = [
      '.a',
      '.long-class-name',
      '#main',
      '.nav.nav-link.nav-item',
      'div.container > ul.menu li.item'
    ];

    selectors.forEach(selector => {
      const pitch = mapNameToPitch(selector);
      expect(pitch).toBeGreaterThanOrEqual(0);
      expect(pitch).toBeLessThanOrEqual(127);
    });
  });

  it('should convert MIDI pitches to note names correctly', () => {
    expect(midiToNote(60)).toBe('C4');
    expect(midiToNote(69)).toBe('A4');
    expect(midiToNote(48)).toBe('C3');
    expect(midiToNote(72)).toBe('C5');
  });
});

describe('Integration: Tempo Mapping', () => {
  it('should map all depths to valid BPM values', () => {
    for (let depth = 0; depth <= 10; depth++) {
      const bpm = mapDepthToTempo(depth);
      expect(bpm).toBeGreaterThanOrEqual(40);
      expect(bpm).toBeLessThanOrEqual(180);
    }
  });
});
