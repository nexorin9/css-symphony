const fs = require('fs');
const path = require('path');
const sass = require('sass');

/**
 * 检查文件是否为 SASS/SCSS 格式
 * @param {string} filePath - 文件路径
 * @returns {boolean} 是否为 SASS/SCSS 文件
 */
function isSassFile(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return ext === '.scss' || ext === '.sass';
}

/**
 * 编译 SASS/SCSS 内容为 CSS
 * @param {string} content - SASS/SCSS 内容
 * @param {object} options - 编译选项
 * @returns {string} 编译后的 CSS 内容
 * @throws {Error} 编译失败时抛出错误
 */
function compileSass(content, options = {}) {
  try {
    const result = sass.compileString(content, {
      style: options.outputStyle || 'expanded',
      loadPaths: options.loadPaths || ['.'],
      sourceMap: false
    });
    return result.css;
  } catch (error) {
    throw new Error(`SASS compilation failed: ${error.message}`);
  }
}

/**
 * 读取并预处理文件（如果是 SASS/SCSS 则先编译）
 * @param {string} filePath - 文件路径
 * @param {object} options - 预处理选项
 * @returns {string} 处理后的 CSS 内容
 */
function preprocessFile(filePath, options = {}) {
  // 读取原始内容
  let content = fs.readFileSync(filePath, 'utf-8');

  // 如果是 SASS/SCSS 文件，先编译
  if (isSassFile(filePath)) {
    content = compileSass(content, options);
  }

  return content;
}

/**
 * 从 SASS/SCSS 文件中提取变量引用
 * @param {string} content - SASS/SCSS 内容
 * @returns {array} 变量引用列表
 */
function extractSassVariables(content) {
  const variables = [];
  const varPattern = /\$([a-zA-Z0-9_-]+)\s*:/g;
  let match;

  while ((match = varPattern.exec(content)) !== null) {
    variables.push({
      name: match[1],
      position: match.index,
      fullMatch: match[0]
    });
  }

  return variables;
}

/**
 * 从 SASS/SCSS 文件中提取混合指令（mixin）引用
 * @param {string} content - SASS/SCSS 内容
 * @returns {array} mixin 引用列表
 */
function extractMixins(content) {
  const mixins = [];
  const mixinPattern = /@include\s+([a-zA-Z0-9_-]+)\s*;\s*/g;
  let match;

  while ((match = mixinPattern.exec(content)) !== null) {
    mixins.push({
      name: match[1],
      position: match.index,
      fullMatch: match[0]
    });
  }

  return mixins;
}

/**
 * 从 SASS/SCSS 文件中提取嵌套规则
 * @param {string} content - SASS/SCSS 内容
 * @returns {array} 嵌套规则信息列表
 */
function extractNestedRules(content) {
  const nestedRules = [];
  const lines = content.split('\n');

  let currentNestLevel = 0;
  let currentSelector = '';

  lines.forEach((line, index) => {
    const trimmed = line.trim();
    const indent = line.search(/\S|$/);

    if (trimmed.startsWith('@')) {
      // At-rule
      nestedRules.push({
        type: 'atrule',
        content: trimmed,
        level: indent,
        line: index + 1
      });
    } else if (trimmed.startsWith('$')) {
      // Variable
      nestedRules.push({
        type: 'variable',
        content: trimmed,
        level: indent,
        line: index + 1
      });
    } else if (trimmed && !trimmed.startsWith('//') && !trimmed.startsWith('/*')) {
      // Selector or property
      nestedRules.push({
        type: 'selector',
        content: trimmed,
        level: indent,
        line: index + 1
      });
    }
  });

  return nestedRules;
}

module.exports = {
  isSassFile,
  compileSass,
  preprocessFile,
  extractSassVariables,
  extractMixins,
  extractNestedRules
};
