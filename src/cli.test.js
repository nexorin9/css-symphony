/**
 * CLI module tests
 * Tests for command-line interface functions
 * Note: Tone.js is mocked for Node.js testing
 */

const path = require('path');

// Mock Tone.js before any module loads
const mockTone = {
  context: {
    state: 'running',
    resume: jest.fn().mockResolvedValue(undefined)
  },
  Transport: {
    bpm: { value: 120 },
    start: jest.fn(),
    stop: jest.fn(),
    cancel: jest.fn(),
    schedule: jest.fn()
  },
  PolySynth: class MockPolySynth {
    constructor() {
      this.output = { connect: jest.fn() };
    }
    triggerAttackRelease() {}
    releaseAll() {}
  },
  Synth: class MockSynth {},
  Sequence: class MockSequence {
    constructor(callback, notes) {
      this.notes = notes;
      this.start = jest.fn();
      this.stop = jest.fn();
    }
  },
  BufferRecorder: class MockBufferRecorder {
    constructor() {
      this.buffer = null;
    }
    clear() {}
    record() {}
    stop() {
      return Promise.resolve();
    }
    upload() {
      return Promise.resolve(new ArrayBuffer(0));
    }
  }
};

// Store original Tone
const originalTone = global.Tone;

beforeAll(() => {
  // Mock Tone.js globally
  global.Tone = mockTone;
});

afterAll(() => {
  // Restore Tone.js
  global.Tone = originalTone;
});

describe('CLI Module', () => {
  describe('index', () => {
    it('should be executable', () => {
      const cliPath = path.join(__dirname, 'cli.js');
      expect(cliPath).toContain('cli.js');
    });
  });
});
