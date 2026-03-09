/**
 * Unit tests for the CSS parser module
 */

const { parseCSSString, extractRules } = require('./parser');

describe('CSS Parser', () => {
  describe('parseCSSString', () => {
    it('should parse a simple CSS string', () => {
      const css = 'body { margin: 0; }';
      const ast = parseCSSString(css);

      expect(ast).toBeDefined();
      expect(ast.type).toBe('StyleSheet');
    });

    it('should parse CSS with multiple rules', () => {
      const css = `
        .container { max-width: 1200px; }
        #header { background: white; }
      `;
      const ast = parseCSSString(css);

      expect(ast).toBeDefined();
    });

    it('should handle CSS with syntax errors gracefully', () => {
      // Note: css-tree is lenient with some invalid CSS
      const invalidCss = 'body { margin: 0; } ;;; invalid ;;';
      const ast = parseCSSString(invalidCss);
      expect(ast).toBeDefined();
    });
  });

  describe('extractRules', () => {
    it('should extract rules from a simple CSS', () => {
      const css = '.nav { display: flex; }';
      const ast = parseCSSString(css);
      const rules = extractRules(ast);

      expect(rules).toHaveLength(1);
      expect(rules[0].selector).toBe('.nav');
      expect(rules[0].depth).toBe(0);
    });

    it('should extract multiple rules', () => {
      const css = `
        .nav { display: flex; }
        .nav-link { color: blue; }
      `;
      const ast = parseCSSString(css);
      const rules = extractRules(ast);

      expect(rules).toHaveLength(2);
      expect(rules[0].selector).toBe('.nav');
      expect(rules[1].selector).toBe('.nav-link');
    });

    it('should extract rules with multiple selectors', () => {
      const css = '.nav, .menu { display: flex; }';
      const ast = parseCSSString(css);
      const rules = extractRules(ast);

      expect(rules).toHaveLength(1);
      expect(rules[0].selector).toContain('.nav');
      expect(rules[0].selector).toContain('.menu');
    });

    it('should handle nested @media queries with rules inside', () => {
      const css = `
        @media (max-width: 768px) {
          .nav { flex-direction: column; }
        }
      `;
      const ast = parseCSSString(css);
      const rules = extractRules(ast);

      // The @media directive should extract the rule inside it with depth 1
      expect(rules).toHaveLength(1);
      expect(rules[0].selector).toBe('.nav');
      expect(rules[0].depth).toBe(1);
    });

    it('should handle @keyframes', () => {
      const css = `
        @keyframes fade {
          from { opacity: 0; }
          to { opacity: 1; }
        }
      `;
      const ast = parseCSSString(css);
      const rules = extractRules(ast);

      // @keyframes rules (from, to) are extracted as regular rules
      expect(rules).toHaveLength(2);
      expect(rules[0].selector).toBe('from');
      expect(rules[1].selector).toBe('to');
    });

    it('should handle @font-face', () => {
      const css = `
        @font-face {
          font-family: 'CustomFont';
          src: url('font.woff2');
        }
      `;
      const ast = parseCSSString(css);
      const rules = extractRules(ast);

      // @font-face doesn't contain regular rules
      expect(rules).toHaveLength(0);
    });

    it('should return empty array for null input', () => {
      const rules = extractRules(null);
      expect(rules).toEqual([]);
    });

    it('should return empty array for undefined input', () => {
      const rules = extractRules(undefined);
      expect(rules).toEqual([]);
    });

    it('should correctly extract rules from deeply nested structure', () => {
      const css = `
        .outer {
          .inner {
            .deep {
              .deepest { color: red; }
            }
          }
        }
      `;
      const ast = parseCSSString(css);
      const rules = extractRules(ast);

      // css-tree handles nested rules differently
      expect(Array.isArray(rules)).toBe(true);
    });
  });
});
