const cssTree = require('css-tree');
const { parseCSSString, extractRules } = require('./src/parser');

const css = '.nav { color: red; } #header .nav { padding: 10px; }';

// Test direct css-tree.parse
console.log('=== Direct css-tree.parse ===');
const ast1 = cssTree.parse(css);
console.log('type:', ast1.type);
console.log('children is array:', Array.isArray(ast1.children));
console.log('children:', JSON.stringify(ast1.children, null, 2));

// Test our module's parseCSSString
console.log('\n=== parseCSSString ===');
const ast2 = parseCSSString(css);
console.log('type:', ast2.type);
console.log('children is array:', Array.isArray(ast2.children));
console.log('children:', JSON.stringify(ast2.children, null, 2));

// Test extractRules with both ASTs
console.log('\n=== extractRules ===');
const rules1 = extractRules(ast1);
console.log('Rules from ast1:', rules1);
