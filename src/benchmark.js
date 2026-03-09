/**
 * CSS Symphony - Benchmarking Utility
 * 性能基准测试工具，分析不同 CSS 文件的处理时间
 */

const fs = require('fs');
const path = require('path');

const { parseCSSString, extractRules } = require('./parser.js');
const { calculateDepth } = require('./depth.js');
const { mapDepthToTempo, mapNameToPitch, midiToNote } = require('./mapper.js');
const { generateSequence } = require('./composer.js');

/**
 * 计算函数执行时间（毫秒）
 * @param {Function} fn - 要执行的函数
 * @param {...*} args - 函数参数
 * @returns {{time: number, result: any}} 执行时间和结果
 */
function measureTime(fn, ...args) {
  const start = process.hrtime.bigint();
  const result = fn(...args);
  const end = process.hrtime.bigint();
  const time = Number(end - start) / 1e6; // 转换为毫秒
  return { time, result };
}

/**
 * 分析单个 CSS 文件的处理时间
 * @param {string} cssFile - CSS 文件路径
 * @param {object} options - 配置选项
 * @returns {object} 性能报告
 */
function measurePerformance(cssFile, options = {}) {
  const { iterations = 3, verbose = false } = options;

  if (!fs.existsSync(cssFile)) {
    throw new Error(`File not found: ${cssFile}`);
  }

  const cssContent = fs.readFileSync(cssFile, 'utf-8');
  const results = {
    file: cssFile,
    fileSize: fs.statSync(cssFile).size,
    iterations: [],
    aggregated: {}
  };

  // 多次迭代以获得更稳定的平均值
  for (let i = 0; i < iterations; i++) {
    const iteration = {};

    // 1. 文件读取
    const { time: readTime } = measureTime(() => fs.readFileSync(cssFile, 'utf-8'));
    iteration.readFile = readTime;

    // 2. CSS 解析
    const { time: parseTime, result: ast } = measureTime(() => parseCSSString(cssContent));
    iteration.parseCSS = parseTime;

    // 3. 规则提取
    const { time: extractTime, result: rules } = measureTime(() => extractRules(ast));
    iteration.extractRules = extractTime;

    // 4. 深度计算
    const { time: depthTime, result: processedRules } = measureTime(() =>
      rules.map(rule => ({
        ...rule,
        depth: calculateDepth(rule.selector)
      }))
    );
    iteration.calculateDepth = depthTime;

    // 5. 节拍映射
    const { time: tempoTime } = measureTime(() =>
      processedRules.map(rule => ({
        ...rule,
        bpm: mapDepthToTempo(rule.depth)
      }))
    );
    iteration.mapTempo = tempoTime;

    // 6. 音高映射
    const { time: pitchTime } = measureTime(() =>
      processedRules.map(rule => ({
        ...rule,
        pitch: mapNameToPitch(rule.selector)
      }))
    );
    iteration.mapPitch = pitchTime;

    // 7. 序列生成
    const { time: sequenceTime } = measureTime(() =>
      generateSequence(processedRules, {
        bpm: mapDepthToTempo(3),
        minPitch: 48,
        maxPitch: 72
      })
    );
    iteration.generateSequence = sequenceTime;

    // 总时间
    iteration.total = iteration.readFile + iteration.parseCSS +
      iteration.extractRules + iteration.calculateDepth +
      iteration.mapTempo + iteration.mapPitch + iteration.generateSequence;

    results.iterations.push(iteration);

    if (verbose) {
      console.log(`  Iteration ${i + 1}: ${iteration.total.toFixed(2)}ms`);
    }
  }

  // 计算聚合统计
  const fields = [
    'readFile', 'parseCSS', 'extractRules', 'calculateDepth',
    'mapTempo', 'mapPitch', 'generateSequence', 'total'
  ];

  results.aggregated = fields.reduce((agg, field) => {
    const values = results.iterations.map(i => i[field]);
    const sum = values.reduce((a, b) => a + b, 0);
    const avg = sum / values.length;
    const min = Math.min(...values);
    const max = Math.max(...values);
    const variance = values.reduce((sq, v) => sq + Math.pow(v - avg, 2), 0) / values.length;
    const stdDev = Math.sqrt(variance);

    return {
      ...agg,
      [field]: { avg, min, max, stdDev, sum, count: values.length }
    };
  }, {});

  return results;
}

/**
 * 生成性能报告
 * @param {object} results - measurePerformance 返回的结果
 * @param {object} options - 配置选项
 * @returns {string} 格式化报告
 */
function generateReport(results, options = {}) {
  const { output = 'console' } = options;
  const { file, fileSize, iterations, aggregated } = results;

  const lines = [];
  lines.push('');
  lines.push('='.repeat(60));
  lines.push('CSS Symphony - Performance Benchmark Report');
  lines.push('='.repeat(60));
  lines.push('');
  lines.push(`File: ${file}`);
  lines.push(`File Size: ${fileSize} bytes`);
  lines.push(`Iterations: ${iterations.length}`);
  lines.push('');

  // 详细迭代数据
  lines.push('Individual Iterations:');
  lines.push('-'.repeat(60));
  lines.push('');

  const header = 'Iter | Read | Parse | Extract | Depth | Tempo | Pitch | Seq | Total';
  lines.push(header);
  lines.push('-'.repeat(header.length));

  iterations.forEach((iter, i) => {
    lines.push(
      `${(i + 1).toString().padStart(4)} | ` +
      `${iter.readFile.toFixed(2).padStart(4)}ms | ` +
      `${iter.parseCSS.toFixed(2).padStart(5)}ms | ` +
      `${iter.extractRules.toFixed(2).padStart(7)}ms | ` +
      `${iter.calculateDepth.toFixed(2).padStart(5)}ms | ` +
      `${iter.mapTempo.toFixed(2).padStart(5)}ms | ` +
      `${iter.mapPitch.toFixed(2).padStart(5)}ms | ` +
      `${iter.generateSequence.toFixed(2).padStart(3)}ms | ` +
      `${iter.total.toFixed(2).padStart(5)}ms`
    );
  });

  lines.push('');
  lines.push('Aggregated Statistics:');
  lines.push('-'.repeat(60));

  const formatStat = (name, stat) => {
    return `${name.padEnd(18)} | avg: ${stat.avg.toFixed(2).padStart(6)}ms | ` +
      `min: ${stat.min.toFixed(2).padStart(6)}ms | ` +
      `max: ${stat.max.toFixed(2).padStart(6)}ms | ` +
      `std: ${stat.stdDev.toFixed(2).padStart(6)}ms`;
  };

  lines.push(formatStat('File Read', aggregated.readFile));
  lines.push(formatStat('CSS Parse', aggregated.parseCSS));
  lines.push(formatStat('Extract Rules', aggregated.extractRules));
  lines.push(formatStat('Calculate Depth', aggregated.calculateDepth));
  lines.push(formatStat('Map Tempo', aggregated.mapTempo));
  lines.push(formatStat('Map Pitch', aggregated.mapPitch));
  lines.push(formatStat('Generate Seq', aggregated.generateSequence));
  lines.push('');

  // 总时间统计
  const total = aggregated.total;
  lines.push(`Total Processing Time:`);
  lines.push(`  Average: ${total?.avg?.toFixed?.(2) || '0.00'}ms`);
  lines.push(`  Minimum: ${total?.min?.toFixed?.(2) || '0.00'}ms`);
  lines.push(`  Maximum: ${total?.max?.toFixed?.(2) || '0.00'}ms`);
  lines.push(`  Std Dev: ${total?.stdDev?.toFixed?.(2) || '0.00'}ms`);
  lines.push(`  Sum: ${total?.sum?.toFixed?.(2) || '0.00'}ms`);
  lines.push('');

  lines.push('='.repeat(60));
  lines.push('End of Report');
  lines.push('='.repeat(60));
  lines.push('');

  return lines.join('\n');
}

/**
 * 比较多个文件的性能
 * @param {string[]} files - 文件路径数组
 * @param {object} options - 配置选项
 * @returns {object} 比较结果
 */
function compareFiles(files, options = {}) {
  const results = {};

  for (const file of files) {
    console.log(`Processing: ${file}`);
    results[file] = measurePerformance(file, options);
  }

  // 生成比较报告
  const compareLines = [];
  compareLines.push('');
  compareLines.push('='.repeat(70));
  compareLines.push('Performance Comparison');
  compareLines.push('='.repeat(70));
  compareLines.push('');
  compareLines.push(
    'File'.padEnd(30) + ' | ' +
    'Size'.padEnd(8) + ' | ' +
    'Avg (ms)'.padEnd(10) + ' | ' +
    'Rules'.padEnd(8)
  );
  compareLines.push('-'.repeat(70));

  const summaryData = [];

  Object.entries(results).forEach(([filePath, result]) => {
    const filename = path.basename(filePath);
    const size = result.fileSize;
    const avgTime = result.aggregated.total.avg;
    // 简单估算规则数量（平均每个规则约 50 字符）
    const estimatedRules = Math.floor(result.fileSize / 50);

    summaryData.push({ filename, size, avgTime, estimatedRules });
    compareLines.push(
      filename.padEnd(30) + ' | ' +
      `${size}B`.padEnd(8) + ' | ' +
      `${avgTime.toFixed(2)}ms`.padEnd(10) + ' | ' +
      `${estimatedRules}`.padEnd(8)
    );
  });

  compareLines.push('');
  compareLines.push('=' .repeat(70));

  return {
    raw: results,
    summary: summaryData,
    report: compareLines.join('\n')
  };
}

/**
 * 批量测试工具（用于构建测试套件）
 * @param {object} tests - 测试用例对象
 * @param {object} options - 配置选项
 * @returns {object} 测试结果
 */
function runBenchmarkSuite(tests, options = {}) {
  const { verbose = false } = options;
  const results = {};

  for (const [name, cssContent] of Object.entries(tests)) {
    if (verbose) {
      console.log(`Running benchmark: ${name}`);
    }

    const { time, result } = measureTime(() => {
      const ast = parseCSSString(cssContent);
      const rules = extractRules(ast);
      const processedRules = rules.map(rule => ({
        ...rule,
        depth: calculateDepth(rule.selector)
      }));
      return generateSequence(processedRules);
    });

    results[name] = {
      time: time,
      ruleCount: result ? result.length : 0
    };
  }

  return results;
}

/**
 * 导出为 JSON 格式
 * @param {object} results - 性能结果
 * @returns {string} JSON 字符串
 */
function exportToJson(results) {
  return JSON.stringify(results, null, 2);
}

// CLI 入口
function cli() {
  const args = process.argv.slice(2);

  if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    console.log(`
CSS Symphony - Performance Benchmark Utility

Usage:
  node benchmark.js <file.css> [options]
  node benchmark.js --compare file1.css file2.css [files...]
  node benchmark.js --suite

Options:
  -i, --iterations <n>   Number of iterations (default: 3)
  -v, --verbose          Show detailed output
  -o, --output <file>    Output report to file
  --compare              Compare multiple files
  --suite                Run benchmark suite
  -h, --help             Show this help

Examples:
  node benchmark.js test.css
  node benchmark.js test.css -i 5 -v
  node benchmark.js --compare simple.css complex.css
`);
    return;
  }

  const options = {
    iterations: 3,
    verbose: false,
    output: null
  };

  const files = [];

  // Parse options and collect files
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '-i' || args[i] === '--iterations') {
      options.iterations = parseInt(args[++i], 10);
    } else if (args[i] === '-v' || args[i] === '--verbose') {
      options.verbose = true;
    } else if (args[i] === '-o' || args[i] === '--output') {
      options.output = args[++i];
    } else if (args[i] === '--compare') {
      options.compare = true;
    } else if (args[i] === '--suite') {
      options.suite = true;
    } else if (!args[i].startsWith('-')) {
      files.push(args[i]);
    }
  }

  options.files = files;

  if (files.length === 0 && !options.suite) {
    console.error('Error: No input file specified');
    process.exit(1);
  }

  // Run benchmarks
  for (const file of options.files) {
    console.log(`\nBenchmarking: ${file}`);

    try {
      const results = measurePerformance(file, {
        iterations: options.iterations,
        verbose: options.verbose
      });

      const report = generateReport(results, { output: options.output });

      if (options.output) {
        fs.writeFileSync(options.output, report);
        console.log(`Report written to: ${options.output}`);
      } else {
        console.log(report);
      }

      console.log(`\nDone! Processed ${results.iterations.length} iterations.`);
    } catch (error) {
      console.error(`Error: ${error.message}`);
      process.exit(1);
    }
  }
}

// Export for Node.js usage
module.exports = {
  measureTime,
  measurePerformance,
  generateReport,
  compareFiles,
  runBenchmarkSuite,
  exportToJson,
  cli
};

// Run CLI if executed directly
if (require.main === module) {
  cli();
}
