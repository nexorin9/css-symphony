/**
 * CSS Depth Calculator
 * 计算 CSS 选择器的嵌套深度
 *
 * 规则：
 * - ID 选择器 = 2 分
 * - 类选择器 = 1 分
 * - 元素选择器 = 1 分
 * - 属性选择器 = 1 分
 * - 伪元素/伪类 = 1 分
 */

/**
 * 计算 CSS 选择器的嵌套深度
 * @param {string} selector - CSS 选择器字符串
 * @returns {number} 深度值（整数）
 */
function calculateDepth(selector) {
  if (!selector || typeof selector !== 'string') {
    return 0;
  }

  const trimmed = selector.trim();
  if (trimmed.length === 0) {
    return 0;
  }

  let totalComplexity = 0;
  let currentSelector = '';

  for (let i = 0; i < trimmed.length; i++) {
    const char = trimmed[i];

    if (char === '>' || char === '+' || char === '~') {
      // 遇到组合符，计算当前累积的选择器
      if (currentSelector.trim()) {
        totalComplexity += calculateSelectorComplexity(currentSelector.trim());
        currentSelector = '';
      }
    } else if (char === ' ') {
      // 空格是后代选择器，应该累积（继续添加到 currentSelector）
      // 只有当空格后面跟着组合符时才分隔
      if (i + 1 < trimmed.length) {
        let nextNonSpace = i + 1;
        while (nextNonSpace < trimmed.length && trimmed[nextNonSpace] === ' ') {
          nextNonSpace++;
        }
        if (nextNonSpace < trimmed.length && '>+~'.includes(trimmed[nextNonSpace])) {
          // 下一个非空字符是组合符，分隔选择器
          if (currentSelector.trim()) {
            totalComplexity += calculateSelectorComplexity(currentSelector.trim());
            currentSelector = '';
          }
          continue;
        }
      }
      // 普通空格（后代关系），继续累积
      currentSelector += char;
    } else {
      currentSelector += char;
    }
  }

  // 处理最后一个选择器
  if (currentSelector.trim()) {
    totalComplexity += calculateSelectorComplexity(currentSelector.trim());
  }

  return Math.round(totalComplexity);
}

/**
 * 计算单个选择器部分的复杂度
 * @param {string} selectorPart - 选择器部分
 * @returns {number} 复杂度值
 */
function calculateSelectorComplexity(selectorPart) {
  if (!selectorPart || selectorPart.length === 0) return 0;

  let complexity = 0;
  let remaining = selectorPart;

  // 提取 ID 选择器 (#xxx)
  const idMatches = remaining.match(/#[a-zA-Z][a-zA-Z0-9-]*/g);
  if (idMatches) {
    complexity += idMatches.length * 2;
    remaining = remaining.replace(/#[a-zA-Z][a-zA-Z0-9-]*/g, '');
  }

  // 提取类选择器 (.xxx)
  const classMatches = remaining.match(/\.[a-zA-Z][a-zA-Z0-9-]*/g);
  if (classMatches) {
    complexity += classMatches.length * 1;
    remaining = remaining.replace(/\.[a-zA-Z][a-zA-Z0-9-]*/g, '');
  }

  // 提取属性选择器 ([...])
  const attributeMatches = remaining.match(/\[[^\]]+\]/g);
  if (attributeMatches) {
    complexity += attributeMatches.length * 1;
    remaining = remaining.replace(/\[[^\]]+\]/g, '');
  }

  // 提取伪元素/伪类 (::xxx 或 :xxx)
  const pseudoMatches = remaining.match(/::?[a-zA-Z-]+/g);
  if (pseudoMatches) {
    complexity += pseudoMatches.length * 1;
    remaining = remaining.replace(/::?[a-zA-Z-]+/g, '');
  }

  // 提取元素选择器
  // 现在 remaining 中可能包含空格（后代选择器）和元素名
  // 将剩余部分按空格分割，每个非空元素加 1
  remaining = remaining.trim();
  if (remaining) {
    const elementParts = remaining.split(/\s+/).filter(p => p && /^[a-zA-Z][a-zA-Z0-9-]*$/.test(p));
    complexity += elementParts.length * 1;
  }

  return complexity;
}

/**
 * 计算单个简单选择器的复杂度（用于辅助函数）
 * @param {string} part - 简单选择器部分
 * @returns {number} 复杂度值
 */
function calculateSimpleSelectorComplexity(part) {
  if (!part || part.length === 0) return 0;

  let complexity = 0;

  // ID 选择器
  if (part.startsWith('#')) {
    complexity += 2;
  }

  // 类选择器
  if (part.startsWith('.')) {
    complexity += 1;
  }

  // 属性选择器
  if (part.startsWith('[')) {
    complexity += 1;
  }

  // 元素选择器（纯字母开头，无其他特殊字符）
  if (/^[a-zA-Z][a-zA-Z0-9-]*$/.test(part)) {
    complexity += 1;
  }

  // 伪元素/伪类
  if (/^::?[a-zA-Z-]+$/.test(part)) {
    complexity += 1;
  }

  return complexity;
}

/**
 * 计算选择器中的简单选择器数量
 * @param {string} selector - CSS 选择器
 * @returns {number} 简单选择器数量
 */
function countSimpleSelectors(selector) {
  if (!selector || typeof selector !== 'string') return 0;

  const parts = selector
    .replace(/\s*>+\s*/g, ' > ')
    .replace(/\s*~+\s*/g, ' ~ ')
    .replace(/\s*\++\s*/g, ' + ')
    .split(/\s+/)
    .filter(Boolean);

  let count = 0;
  let currentSelector = [];

  for (const part of parts) {
    if (part === '>' || part === '+' || part === '~') {
      if (currentSelector.length > 0) {
        count += currentSelector.length;
        currentSelector = [];
      }
    } else {
      currentSelector.push(part);
    }
  }

  if (currentSelector.length > 0) {
    count += currentSelector.length;
  }

  return count;
}

module.exports = {
  calculateDepth,
  calculateSimpleSelectorComplexity,
  countSimpleSelectors,
  calculateSelectorComplexity
};
