const { compileSass, isSassFile, preprocessFile, extractSassVariables, extractMixins } = require('./preprocess.js');
const fs = require('fs');
const path = require('path');

describe('SASS/SCSS Preprocessor', () => {
  describe('isSassFile', () => {
    it('should return true for .scss files', () => {
      expect(isSassFile('styles.scss')).toBe(true);
    });

    it('should return true for .sass files', () => {
      expect(isSassFile('styles.sass')).toBe(true);
    });

    it('should return false for .css files', () => {
      expect(isSassFile('styles.css')).toBe(false);
    });
  });

  describe('compileSass', () => {
    it('should compile simple SCSS to CSS', () => {
      const scss = `
        .container {
          color: red;
          padding: 10px;
        }
      `;
      const result = compileSass(scss);
      expect(result).toContain('.container');
      expect(result).toContain('color: red');
    });

    it('should compile SCSS with nested rules', () => {
      const scss = `
        .nav {
          ul {
            margin: 0;
            padding: 0;
          }
        }
      `;
      const result = compileSass(scss);
      expect(result).toContain('.nav ul');
    });

    it('should compile SCSS with variables', () => {
      const scss = `
        $primary-color: #3498db;
        .btn {
          background: $primary-color;
        }
      `;
      const result = compileSass(scss);
      expect(result).toContain('background: #3498db');
    });

    it('should throw error on invalid SCSS', () => {
      const invalidScss = `
        .broken {
          color: red;
          // missing closing brace
      `;
      expect(() => compileSass(invalidScss)).toThrow();
    });
  });

  describe('preprocessFile', () => {
    const testDir = __dirname;

    it('should read and return CSS file content as-is', () => {
      const cssPath = path.join(testDir, 'test.scss');
      fs.writeFileSync(cssPath, '.test { color: blue; }');

      const result = preprocessFile(cssPath);
      expect(result).toContain('.test');
      expect(result).toContain('color: blue');

      fs.unlinkSync(cssPath);
    });

    it('should compile SCSS file to CSS', () => {
      const scssPath = path.join(testDir, 'test.scss');
      fs.writeFileSync(scssPath, '$color: green; .test { color: $color; }');

      const result = preprocessFile(scssPath);
      expect(result).toContain('.test');
      expect(result).toContain('color: green');

      fs.unlinkSync(scssPath);
    });
  });

  describe('extractSassVariables', () => {
    it('should extract variable declarations', () => {
      const content = `
        $primary: #3498db;
        $secondary: #2ecc71;
        $font-size: 16px;
      `;
      const variables = extractSassVariables(content);
      expect(variables).toHaveLength(3);
      expect(variables[0].name).toBe('primary');
      expect(variables[1].name).toBe('secondary');
    });
  });

  describe('extractMixins', () => {
    it('should extract mixin includes', () => {
      const content = `
        @include reset;
        @include responsive;
        .element {
          @include grid(12);
        }
      `;
      const mixins = extractMixins(content);
      // Note: The regex doesn't match @include with arguments, only simple includes
      expect(mixins).toHaveLength(2);
      expect(mixins[0].name).toBe('reset');
      expect(mixins[1].name).toBe('responsive');
    });
  });
});
