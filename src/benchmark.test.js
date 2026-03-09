/**
 * Unit tests for the benchmarking utility
 */

const {
  measureTime,
  measurePerformance,
  generateReport,
  compareFiles,
  runBenchmarkSuite,
  exportToJson
} = require('./benchmark.js');

describe('Benchmark Utility', () => {
  describe('measureTime', () => {
    it('should measure function execution time', () => {
      const fn = () => {
        let sum = 0;
        for (let i = 0; i < 1000; i++) {
          sum += i;
        }
        return sum;
      };

      const { time, result } = measureTime(fn);

      expect(time).toBeGreaterThan(0);
      expect(result).toBe(499500);
    });

    it('should work with functions that return nothing', () => {
      const fn = () => {
        // Do nothing
      };

      const { time, result } = measureTime(fn);

      expect(time).toBeGreaterThan(0);
      expect(result).toBeUndefined();
    });

    it('should accept additional arguments', () => {
      const add = (a, b) => a + b;

      const { result } = measureTime(add, 5, 3);

      expect(result).toBe(8);
    });
  });

  describe('runBenchmarkSuite', () => {
    const tests = {
      simple: '.nav { color: red; }',
      medium: `
        .container { max-width: 1200px; }
        .row { display: flex; }
        .col { flex: 1; }
        #header { background: white; }
      `,
      complex: `
        .outer .inner .deep .deepest { color: red; }
        #header .nav .nav-link:hover { text-decoration: underline; }
        @media (max-width: 768px) {
          .responsive { display: block; }
        }
        [data-attr="value"] { padding: 10px; }
      `
    };

    it('should run benchmarks for all test cases', () => {
      const results = runBenchmarkSuite(tests);

      expect(typeof results).toBe('object');
      expect(Object.keys(results).length).toBe(Object.keys(tests).length);
    });

    it('should return timing for each test case', () => {
      const results = runBenchmarkSuite(tests);

      for (const [name, result] of Object.entries(results)) {
        expect(result).toHaveProperty('time');
        expect(result.time).toBeGreaterThan(0);
        expect(result).toHaveProperty('ruleCount');
      }
    });

    it('should handle empty CSS string', () => {
      const tests = { empty: '' };
      const results = runBenchmarkSuite(tests);

      expect(results.empty.time).toBeGreaterThan(0);
    });

    it('should handle CSS with syntax errors', () => {
      const tests = { invalid: 'body { margin: 0; } ;; invalid ;;' };
      const results = runBenchmarkSuite(tests);

      expect(results.invalid.time).toBeGreaterThan(0);
    });
  });

  describe('measurePerformance', () => {
    const simpleCSS = `
      .nav { display: flex; }
      .nav-link { color: blue; }
      #header { background: white; }
    `;

    let testFile;

    beforeAll(() => {
      const fs = require('fs');
      const path = require('path');

      // Create a temporary test file
      const tmpdir = require('os').tmpdir();
      testFile = path.join(tmpdir, 'css-symphony-test.css');
      fs.writeFileSync(testFile, simpleCSS);
    });

    afterAll(() => {
      const fs = require('fs');
      if (fs.existsSync(testFile)) {
        fs.unlinkSync(testFile);
      }
    });

    it('should measure performance of a CSS file', () => {
      const results = measurePerformance(testFile, { iterations: 1 });

      expect(results).toBeDefined();
      expect(results.file).toBe(testFile);
      expect(results.fileSize).toBeGreaterThan(0);
      expect(results.iterations).toHaveLength(1);
    });

    it('should include timing for each processing stage', () => {
      const results = measurePerformance(testFile, { iterations: 1 });

      const iter = results.iterations[0];
      expect(iter).toHaveProperty('readFile');
      expect(iter).toHaveProperty('parseCSS');
      expect(iter).toHaveProperty('extractRules');
      expect(iter).toHaveProperty('calculateDepth');
      expect(iter).toHaveProperty('mapTempo');
      expect(iter).toHaveProperty('mapPitch');
      expect(iter).toHaveProperty('generateSequence');
      expect(iter).toHaveProperty('total');
    });

    it('should calculate aggregate statistics', () => {
      const results = measurePerformance(testFile, { iterations: 3 });

      expect(results.aggregated).toBeDefined();
      expect(results.aggregated.total).toBeDefined();
      expect(results.aggregated.total.avg).toBeGreaterThan(0);
      expect(results.aggregated.total.min).toBeGreaterThan(0);
      expect(results.aggregated.total.max).toBeGreaterThan(0);
    });

    it('should throw error for non-existent file', () => {
      expect(() => {
        measurePerformance('/non-existent/file.css');
      }).toThrow('File not found');
    });
  });

  describe('generateReport', () => {
    it('should generate a formatted report', () => {
      const results = {
        file: 'test.css',
        fileSize: 1024,
        iterations: [
          {
            readFile: 1.0,
            parseCSS: 2.0,
            extractRules: 1.5,
            calculateDepth: 3.0,
            mapTempo: 0.5,
            mapPitch: 0.5,
            generateSequence: 1.0,
            total: 9.5
          }
        ],
        aggregated: {
          total: { avg: 9.5, min: 9.5, max: 9.5, stdDev: 0 },
          readFile: { avg: 1.0, min: 1.0, max: 1.0, stdDev: 0 },
          parseCSS: { avg: 2.0, min: 2.0, max: 2.0, stdDev: 0 },
          extractRules: { avg: 1.5, min: 1.5, max: 1.5, stdDev: 0 },
          calculateDepth: { avg: 3.0, min: 3.0, max: 3.0, stdDev: 0 },
          mapTempo: { avg: 0.5, min: 0.5, max: 0.5, stdDev: 0 },
          mapPitch: { avg: 0.5, min: 0.5, max: 0.5, stdDev: 0 },
          generateSequence: { avg: 1.0, min: 1.0, max: 1.0, stdDev: 0 }
        }
      };

      const report = generateReport(results);

      expect(report).toContain('CSS Symphony - Performance Benchmark Report');
      expect(report).toContain('test.css');
      expect(report).toContain('Aggregated Statistics');
    });

    it('should include iteration details', () => {
      const results = {
        file: 'test.css',
        fileSize: 100,
        iterations: [
          {
            readFile: 0.5,
            parseCSS: 1.0,
            extractRules: 0.8,
            calculateDepth: 1.5,
            mapTempo: 0.3,
            mapPitch: 0.3,
            generateSequence: 0.6,
            total: 5.0
          }
        ],
        aggregated: {
          total: { avg: 5.0, min: 5.0, max: 5.0, stdDev: 0 },
          readFile: { avg: 0.5, min: 0.5, max: 0.5, stdDev: 0 },
          parseCSS: { avg: 1.0, min: 1.0, max: 1.0, stdDev: 0 },
          extractRules: { avg: 0.8, min: 0.8, max: 0.8, stdDev: 0 },
          calculateDepth: { avg: 1.5, min: 1.5, max: 1.5, stdDev: 0 },
          mapTempo: { avg: 0.3, min: 0.3, max: 0.3, stdDev: 0 },
          mapPitch: { avg: 0.3, min: 0.3, max: 0.3, stdDev: 0 },
          generateSequence: { avg: 0.6, min: 0.6, max: 0.6, stdDev: 0 }
        }
      };

      const report = generateReport(results);

      expect(report).toContain('Individual Iterations');
      expect(report).toContain('Iter |');
    });
  });

  describe('exportToJson', () => {
    it('should export results as JSON', () => {
      const results = {
        file: 'test.css',
 iterations: [{ total: 5.0 }],
        aggregated: { total: { avg: 5.0 } }
      };

      const json = exportToJson(results);

      expect(typeof json).toBe('string');
      const parsed = JSON.parse(json);
      expect(parsed.file).toBe('test.css');
    });

    it('should include all properties in JSON', () => {
      const results = {
        file: 'test.css',
        fileSize: 100,
        iterations: [],
        aggregated: {}
      };

      const json = exportToJson(results);
      const parsed = JSON.parse(json);

      expect(parsed.fileSize).toBe(100);
    });
  });

  describe('compareFiles', () => {
    let testFiles = [];
    const fs = require('fs');
    const path = require('path');
    const tmpdir = require('os').tmpdir();

    beforeAll(() => {
      // Create temporary test files
      const files = {
        'simple.css': '.nav { color: red; }',
        'medium.css': `
          .container { max-width: 1200px; }
          .row { display: flex; }
          #header { background: white; }
        `,
        'complex.css': `
          .outer .inner .deep { color: red; }
          @media (max-width: 768px) {
            .responsive { display: block; }
          }
        `
      };

      for (const [name, content] of Object.entries(files)) {
        const filePath = path.join(tmpdir, name);
        fs.writeFileSync(filePath, content);
        testFiles.push(filePath);
      }
    });

    afterAll(() => {
      testFiles.forEach(file => {
        if (fs.existsSync(file)) {
          fs.unlinkSync(file);
        }
      });
    });

    it('should compare multiple files', () => {
      const results = compareFiles(testFiles, { iterations: 1 });

      expect(results).toBeDefined();
      expect(results.raw).toBeDefined();
      expect(results.summary).toBeDefined();
    });

    it('should generate comparison report', () => {
      const results = compareFiles(testFiles, { iterations: 1 });

      expect(results.report).toContain('Performance Comparison');
    });

    it('should include file information in summary', () => {
      const results = compareFiles(testFiles, { iterations: 1 });

      expect(results.summary).toHaveLength(testFiles.length);

      for (const item of results.summary) {
        expect(item).toHaveProperty('filename');
        expect(item).toHaveProperty('size');
        expect(item).toHaveProperty('avgTime');
        expect(item).toHaveProperty('estimatedRules');
      }
    });
  });
});
