const cssTree = require('css-tree');

/**
 * 解析 CSS 字符串
 * @param {string} css - CSS 内容
 * @returns {object} AST 对象
 */
function parseCSSString(css) {
  try {
    return cssTree.parse(css);
  } catch (error) {
    throw new Error(`CSS parsing failed: ${error.message}`);
  }
}

/**
 * 从 Selector 节点构建选择器字符串
 * @param {object} selectorNode - Selector 节点
 * @returns {string} 选择器字符串
 */
function buildSelectorString(selectorNode) {
  if (!selectorNode || !selectorNode.children) {
    return '';
  }

  let selector = '';
  selectorNode.children.forEach(part => {
    if (part.type === 'TypeSelector') {
      selector += part.name;
    } else if (part.type === 'ClassSelector') {
      selector += '.' + part.name;
    } else if (part.type === 'IdSelector') {
      selector += '#' + part.name;
    } else if (part.type === 'AttributeSelector') {
      // css-tree 2.x uses generate instead of print
      selector += '[' + cssTree.generate(part) + ']';
    } else if (part.type === 'Combinator') {
      const combinatorMap = {
        ' ': ' ',
        '>': ' > ',
        '+': ' + ',
        '~': ' ~ '
      };
      selector += combinatorMap[part.name] || ' ';
    }
  });

  return selector.trim();
}

/**
 * 提取规则列表
 * @param {object} ast - CSS AST 对象
 * @returns {array} 规则数组
 */
function extractRules(ast) {
  const rules = [];

  if (!ast || !ast.children) {
    return rules;
  }

  function traverse(nodes, depth) {
    if (!nodes) return;

    if (nodes.forEach) {
      nodes.forEach(node => {
        // 使用 node.type 会导致比较问题，改用 node['type']
        const nodeType = node['type'];

        if (nodeType === 'Rule') {
          let selector = '';
          if (node.prelude && node.prelude.children) {
            const selectors = [];
            node.prelude.children.forEach(sel => {
              if (sel.type === 'Selector') {
                selectors.push(buildSelectorString(sel));
              }
            });
            selector = selectors.join(', ');
          }

          rules.push({
            selector: selector,
            depth: depth || 0
          });
        } else if (nodeType === 'Atrule' && node.block && node.block.children) {
          // Traverse at-rule blocks (media, supports, keyframes, etc.)
          traverse(node.block.children, (depth || 0) + 1);
        } else if (nodeType === 'Block' && node.children) {
          traverse(node.children, (depth || 0));
        }
      });
    }
  }

  traverse(ast.children);
  return rules;
}

module.exports = {
  parseCSSString,
  extractRules
};
