/**
 * CSS Symphony - Browser Parser Module
 * 提供浏览器环境的 CSS 解析功能
 */

/**
 * 解析 CSS 字符串
 * @param {string} css - CSS 内容
 * @returns {object} AST 对象
 */
function parseCSSString(css) {
    try {
        return csstree.parse(css);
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
            selector += '[' + csstree.generate(part) + ']';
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
 * @returns {array} 规则数组 [{selector, depth}]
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

/**
 * 从文件对象解析 CSS
 * @param {File} file - 文件对象
 * @returns {Promise<{ast: object, rules: array}>} 解析结果
 */
function parseFile(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = function(e) {
            try {
                const css = e.target.result;
                const ast = parseCSSString(css);
                const rules = extractRules(ast);
                resolve({ ast, rules, filename: file.name });
            } catch (error) {
                reject(error);
            }
        };

        reader.onerror = function() {
            reject(new Error('Failed to read file'));
        };

        reader.readAsText(file);
    });
}

/**
 * 从 CSS 字符串解析
 * @param {string} css - CSS 内容
 * @returns {{ast: object, rules: array}} 解析结果
 */
function parseString(css) {
    const ast = parseCSSString(css);
    const rules = extractRules(ast);
    return { ast, rules };
}

/**
 * 浏览器兼容的深度计算
 * @param {string} selector - CSS 选择器
 * @returns {number} 深度值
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
            if (currentSelector.trim()) {
                totalComplexity += calculateSelectorComplexity(currentSelector.trim());
                currentSelector = '';
            }
        } else if (char === ' ') {
            if (i + 1 < trimmed.length) {
                let nextNonSpace = i + 1;
                while (nextNonSpace < trimmed.length && trimmed[nextNonSpace] === ' ') {
                    nextNonSpace++;
                }
                if (nextNonSpace < trimmed.length && '>+~'.includes(trimmed[nextNonSpace])) {
                    if (currentSelector.trim()) {
                        totalComplexity += calculateSelectorComplexity(currentSelector.trim());
                        currentSelector = '';
                    }
                    continue;
                }
            }
            currentSelector += char;
        } else {
            currentSelector += char;
        }
    }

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

    const idMatches = remaining.match(/#[a-zA-Z][a-zA-Z0-9-]*/g);
    if (idMatches) {
        complexity += idMatches.length * 2;
        remaining = remaining.replace(/#[a-zA-Z][a-zA-Z0-9-]*/g, '');
    }

    const classMatches = remaining.match(/\.[a-zA-Z][a-zA-Z0-9-]*/g);
    if (classMatches) {
        complexity += classMatches.length * 1;
        remaining = remaining.replace(/\.[a-zA-Z][a-zA-Z0-9-]*/g, '');
    }

    const attributeMatches = remaining.match(/\[[^\]]+\]/g);
    if (attributeMatches) {
        complexity += attributeMatches.length * 1;
        remaining = remaining.replace(/\[[^\]]+\]/g, '');
    }

    const pseudoMatches = remaining.match(/::?[a-zA-Z-]+/g);
    if (pseudoMatches) {
        complexity += pseudoMatches.length * 1;
        remaining = remaining.replace(/::?[a-zA-Z-]+/g, '');
    }

    remaining = remaining.trim();
    if (remaining) {
        const elementParts = remaining.split(/\s+/).filter(p => p && /^[a-zA-Z][a-zA-Z0-9-]*$/.test(p));
        complexity += elementParts.length * 1;
    }

    return complexity;
}

module.exports = {
    parseCSSString,
    buildSelectorString,
    extractRules,
    parseFile,
    parseString,
    calculateDepth,
    calculateSelectorComplexity
};

// Browser global
if (typeof window !== 'undefined') {
    window.CssSymphony = window.CssSymphony || {};
    window.CssSymphony.parseCSSString = parseCSSString;
    window.CssSymphony.buildSelectorString = buildSelectorString;
    window.CssSymphony.extractRules = extractRules;
    window.CssSymphony.parseFile = parseFile;
    window.CssSymphony.parseString = parseString;
    window.CssSymphony.calculateDepth = calculateDepth;
    window.CssSymphony.calculateSelectorComplexity = calculateSelectorComplexity;
}
