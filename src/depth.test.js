/**
 * Unit tests for CSS depth calculator
 */
const { calculateDepth, calculateSimpleSelectorComplexity, countSimpleSelectors } = require('./depth');

describe('calculateDepth', () => {
  test('should return 0 for empty string', () => {
    expect(calculateDepth('')).toBe(0);
  });

  test('should return 0 for null/undefined', () => {
    expect(calculateDepth(null)).toBe(0);
    expect(calculateDepth(undefined)).toBe(0);
  });

  test('should return correct depth for simple class selector', () => {
    // '.nav' → depth 1 (class = 1)
    expect(calculateDepth('.nav')).toBe(1);
  });

  test('should return correct depth for simple element selector', () => {
    // 'div' → depth 1 (element = 1)
    expect(calculateDepth('div')).toBe(1);
  });

  test('should return correct depth for ID selector', () => {
    // '#header' → depth 2 (ID = 2)
    expect(calculateDepth('#header')).toBe(2);
  });

  test('should handle combined ID and class selector', () => {
    // '#header .nav' → depth 3 (ID = 2 + class = 1)
    expect(calculateDepth('#header .nav')).toBe(3);
  });

  test('should handle multiple classes', () => {
    // '.container.main' → depth 2 (2 classes = 2)
    expect(calculateDepth('.container.main')).toBe(2);
  });

  test('should handle deep nesting with combinator', () => {
    // 'div.container > ul.nav li.active' → depth 6
    // div(1) + .container(1) + > + ul(1) + .nav(1) + li(1) + .active(1) = 6
    expect(calculateDepth('div.container > ul.nav li.active')).toBe(6);
  });

  test('should handle attribute selector', () => {
    // '[type="text"]' → depth 1 (attribute = 1)
    expect(calculateDepth('[type="text"]')).toBe(1);
  });

  test('should handle ID with deep nesting', () => {
    // '#main .content p.text' → depth 5 (ID=2 + class=1 + element=1 + class=1)
    expect(calculateDepth('#main .content p.text')).toBe(5);
  });

  test('should handle pseudo-class selector', () => {
    // ':hover' → depth 1 (pseudo = 1)
    expect(calculateDepth(':hover')).toBe(1);
  });

  test('should handle pseudo-element selector', () => {
    // '::before' → depth 1 (pseudo = 1)
    expect(calculateDepth('::before')).toBe(1);
  });

  test('should handle complex selector with multiple components', () => {
    // '#header .nav > ul.menu li.item a.link' → depth 9
    // #header .nav (2+1=3) + ul.menu li.item a.link (1+1+1+1+1+1=6) = 9
    expect(calculateDepth('#header .nav > ul.menu li.item a.link')).toBe(9);
  });

  test('should handle adjacent sibling selector', () => {
    // 'h1 + p' → depth 2 (element + element, + does not add)
    expect(calculateDepth('h1 + p')).toBe(2);
  });

  test('should handle general sibling selector', () => {
    // 'h1 ~ p' → depth 2 (element + element, ~ does not add)
    expect(calculateDepth('h1 ~ p')).toBe(2);
  });

  test('should handle child and class combination', () => {
    // 'div > .container' → depth 2 (element + class, > does not add)
    expect(calculateDepth('div > .container')).toBe(2);
  });

  test('should handle universal selector', () => {
    // '*' → depth 0 (no match for any type)
    expect(calculateDepth('*')).toBe(0);
  });

  test('should handle indirect descendant with multiple spaces', () => {
    // 'div   .container' → depth 2 (element + class)
    expect(calculateDepth('div   .container')).toBe(2);
  });

  test('should handle mixed complex selector', () => {
    // '#sidebar .widget > h3 + ul li a:hover' → depth 8
    // #sidebar .widget (2+1=3) + > + h3 (1) + + + ul li (1+1=2) + a:hover (1+1=2) = 8
    expect(calculateDepth('#sidebar .widget > h3 + ul li a:hover')).toBe(8);
  });

  test('should handle attribute with class', () => {
    // 'input.form[field="name"]' → 1 + 1 + 1 = 3
    expect(calculateDepth('input.form[field="name"]')).toBe(3);
  });

  test('should handle multiple attributes', () => {
    // '[type="text"][required]' → 1 + 1 = 2
    expect(calculateDepth('[type="text"][required]')).toBe(2);
  });

  test('should handle deeply nested ID and classes', () => {
    // '#app #container .row .col .section .card' → 2+2+1+1+1+1 = 8
    expect(calculateDepth('#app #container .row .col .section .card')).toBe(8);
  });

  test('should return 1 for single element selector', () => {
    // 'span' → 1
    expect(calculateDepth('span')).toBe(1);
  });

  test('should handle complex pseudo selector', () => {
    // ':nth-child(2n+1)' → 1
    expect(calculateDepth(':nth-child(2n+1)')).toBe(1);
  });

  test('should handle attribute with special characters', () => {
    // '[data-value="test-123"]' → 1
    expect(calculateDepth('[data-value="test-123"]')).toBe(1);
  });
});

describe('calculateSimpleSelectorComplexity', () => {
  test('should return 2 for ID selector', () => {
    expect(calculateSimpleSelectorComplexity('#header')).toBe(2);
  });

  test('should return 1 for class selector', () => {
    expect(calculateSimpleSelectorComplexity('.nav')).toBe(1);
  });

  test('should return 1 for element selector', () => {
    expect(calculateSimpleSelectorComplexity('div')).toBe(1);
  });

  test('should return 1 for attribute selector', () => {
    expect(calculateSimpleSelectorComplexity('[type="text"]')).toBe(1);
  });
});

describe('countSimpleSelectors', () => {
  test('should count single class selector', () => {
    expect(countSimpleSelectors('.nav')).toBe(1);
  });

  test('should count selector with combinator', () => {
    expect(countSimpleSelectors('div > .container')).toBe(2);
  });

  test('should count complex selector', () => {
    expect(countSimpleSelectors('#header .nav > ul.menu')).toBe(3);
  });
});
