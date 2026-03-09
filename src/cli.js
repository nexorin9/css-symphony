#!/usr/bin/env node

const { Command } = require('commander');
const fs = require('fs');
const path = require('path');
const { createRequire } = require('module');

const { parseCSSString, extractRules } = require('./parser.js');
const {
  calculateDepth,
  mapDepthToTempo,
  mapNameToPitch,
  midiToNote
} = require('./mapper.js');
const { generateSequence, playMusic, stopMusic, generateHarmony, generateHarmonicSequence, generateNotes, exportAudio } = require('./composer.js');
const { preprocessFile, isSassFile } = require('./preprocess.js');

// 尝试加载 Tone.js（Node.js 环境可能需要特殊处理）
let Tone;
try {
  Tone = require('tone');
} catch (e) {
  // Tone.js not available in Node.js - will use fallback
}

// 导出音频的 Node.js 兼容版本
async function exportAudioCompat(rules, outputPath, options = {}) {
  const {
    bpm = 120,
    format = 'wav',
    secondsPerRule = 0.5
  } = options;

  // Generate note data for export
  const notes = generateNotes(rules, {
    bpm,
    secondsPerRule
  });

  // Create output directory if needed
  const dir = path.dirname(outputPath);
  if (dir && !fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  // Export as JSON with note data (works in Node.js without Tone.js)
  const exportData = {
    format,
    timestamp: new Date().toISOString(),
    sourceFile: options.sourceFile || '',
    noteCount: notes.length,
    duration: notes.length * secondsPerRule,
    notes: notes.map(n => ({
      selector: n.selector,
      depth: n.depth,
      time: n.time,
      note: n.note,
      duration: n.duration,
      velocity: n.velocity,
      bpm: n.bpm
    }))
  };

  fs.writeFileSync(outputPath, JSON.stringify(exportData, null, 2));

  return {
    outputPath,
    duration: exportData.duration,
    noteCount: notes.length,
    format: 'json'
  };
}

const program = new Command();

// 默认配置
const defaultConfig = {
  tempoMin: 40,
  tempoMax: 180,
  pitchOffset: 0,
  colorBlind: false,
  harmony: false,
  sass: false
};

program
  .name('css-symphony')
  .description('将 CSS 选择器的嵌套深度转化为音乐节奏')
  .version('0.1.0');

program
  .option('--file <path>', 'CSS 文件路径')
  .option('--output <path>', '输出音频文件路径 (可选，支持 .wav 格式)')
  .option('--tempo-min <bpm>', '最小节拍', parseInt, defaultConfig.tempoMin)
  .option('--tempo-max <bpm>', '最大节拍', parseInt, defaultConfig.tempoMax)
  .option('--pitch-offset <n>', '音高偏移', parseInt, defaultConfig.pitchOffset)
  .option('--color-blind', '使用色盲友好配色')
  .option('--harmony', '启用和声支持')
  .option('--sass', '启用 SASS/SCSS 预处理')
  .option('--seconds-per-rule <n>', '每条规则的秒数', parseFloat, 0.5)
  .option('--export <format>', '导出音频格式 (wav)')
  .option('--help', '显示帮助信息');

program
  .command('play')
  .description('播放 CSS 文件的音乐版本')
  .argument('<file>', 'CSS 文件路径')
  .action((file) => {
    // 如果启用 sass 或检测到 scss/sass 文件，使用预处理
    const useSass = program.sass || isSassFile(file);
    let cssContent;

    if (useSass) {
      console.log('\x1b[33m启用 SASS/SCSS 预处理\x1b[0m');
      cssContent = preprocessFile(file);
    } else {
      cssContent = fs.readFileSync(file, 'utf-8');
    }

    const ast = parseCSSString(cssContent);
    const rules = extractRules(ast);

    // 计算每个规则的深度
    const processedRules = rules.map(rule => ({
      ...rule,
      depth: calculateDepth(rule.selector)
    }));

    console.log(`处理了 ${processedRules.length} 个选择器`);

    // 显示规则列表
    processedRules.forEach((rule, index) => {
      const color = getColorForDepth(rule.depth);
      const note = midiToNote(mapNameToPitch(rule.selector));
      console.log(`${color}[${index}]${color} ${rule.selector} (depth: ${rule.depth}, pitch: ${note})`);
    });

    // 生成并播放音乐（支持和声）
    let sequence;
    if (program.harmony) {
      console.log('\x1b[33m启用和声支持\x1b[0m');
      const harmonic = generateHarmonicSequence(processedRules, {
        bpm: mapDepthToTempo(3, { minBpm: program.tempoMin, maxBpm: program.tempoMax }),
        minPitch: 48 + program.pitchOffset,
        maxPitch: 72 + program.pitchOffset
      });
      sequence = harmonic.melody;
    } else {
      sequence = generateSequence(processedRules, {
        bpm: mapDepthToTempo(3, { minBpm: program.tempoMin, maxBpm: program.tempoMax }),
        minPitch: 48 + program.pitchOffset,
        maxPitch: 72 + program.pitchOffset
      });
    }

    console.log('\n正在播放...');
    playMusic(sequence);

    // Ctrl+C 处理
    process.on('SIGINT', () => {
      stopMusic();
      console.log('\n已停止');
      process.exit(0);
    });
  });

program
  .command('watch')
  .description('监听 CSS 文件变化并自动重新演奏')
  .argument('<file>', 'CSS 文件路径')
  .action((file) => {
    // 检测是否为 SASS/SCSS 文件
    const useSass = program.sass || isSassFile(file);

    console.log(`正在监听: ${file}`);
    if (useSass) {
      console.log('\x1b[33mSASS/SCSS 预处理已启用\x1b[0m');
    }
    console.log('');

    let currentSequence = null;
    let isPlaying = false;

    function playCSS(file) {
      try {
        let cssContent;
        if (useSass) {
          cssContent = preprocessFile(file);
        } else {
          cssContent = fs.readFileSync(file, 'utf-8');
        }
        const ast = parseCSSString(cssContent);
        const rules = extractRules(ast);

        // 计算每个规则的深度
        const processedRules = rules.map(rule => ({
          ...rule,
          depth: calculateDepth(rule.selector)
        }));

        console.log(`\x1b[90m[Playing...] ${processedRules.length} 个选择器\x1b[0m`);

        // 停止之前的播放
        if (currentSequence && isPlaying) {
          stopMusic();
          isPlaying = false;
        }

        // 生成并播放音乐
        currentSequence = generateSequence(processedRules, {
          bpm: mapDepthToTempo(3, { minBpm: program.tempoMin, maxBpm: program.tempoMax }),
          minPitch: 48 + program.pitchOffset,
          maxPitch: 72 + program.pitchOffset
        });

        console.log('\x1b[32m正在播放...\x1b[0m');
        playMusic(currentSequence);
        isPlaying = true;
      } catch (error) {
        console.error(`\x1b[31mError: ${error.message}\x1b[0m`);
      }
    }

    // 初次播放
    playCSS(file);

    // 文件监听
    const watcher = fs.watch(file, (eventType) => {
      if (eventType === 'change') {
        console.log('\x1b[90m文件已修改，重新演奏...\x1b[0m');
        playCSS(file);
      }
    });

    // 防抖：避免频繁重播放（通过简单的节流实现）
    let lastChangeTime = 0;
    const debounceDelay = 500; // 500ms 防抖

    const debouncedWatcher = fs.watch(file, (eventType) => {
      if (eventType === 'change') {
        const now = Date.now();
        if (now - lastChangeTime > debounceDelay) {
          lastChangeTime = now;
          setTimeout(() => {
            playCSS(file);
          }, debounceDelay);
        }
      }
    });

    // Ctrl+C 处理
    process.on('SIGINT', () => {
      stopMusic();
      watcher.close();
      debouncedWatcher.close();
      console.log('\n已停止监听');
      process.exit(0);
    });
  });

program
  .command('analyze')
  .description('分析 CSS 文件的嵌套深度')
  .argument('<file>', 'CSS 文件路径')
  .action((file) => {
    // 如果启用 sass 或检测到 scss/sass 文件，使用预处理
    const useSass = program.sass || isSassFile(file);
    let cssContent;

    if (useSass) {
      console.log('\x1b[33m启用 SASS/SCSS 预处理\x1b[0m');
      cssContent = preprocessFile(file);
    } else {
      cssContent = fs.readFileSync(file, 'utf-8');
    }

    const ast = parseCSSString(cssContent);
    const rules = extractRules(ast);

    const processedRules = rules.map(rule => ({
      ...rule,
      depth: calculateDepth(rule.selector)
    }));

    console.log(`\n分析结果 (${file}):`);
    console.log('='.repeat(50));

    // 统计深度分布
    const depthDistribution = {};
    processedRules.forEach(rule => {
      depthDistribution[rule.depth] = (depthDistribution[rule.depth] || 0) + 1;
    });

    console.log('\n深度分布:');
    Object.keys(depthDistribution).sort((a, b) => a - b).forEach(depth => {
      const bar = '#'.repeat(depthDistribution[depth]);
      console.log(`  深度 ${depth}: ${bar} (${depthDistribution[depth]})`);
    });

    // 显示最深的选择器
    const sortedByDepth = processedRules.sort((a, b) => b.depth - a.depth);
    console.log('\n最深的选择器 (Top 5):');
    sortedByDepth.slice(0, 5).forEach((rule, index) => {
      console.log(`  ${index + 1}. ${rule.selector} (depth: ${rule.depth})`);
    });

    // 计算平均深度
    const avgDepth = processedRules.reduce((sum, r) => sum + r.depth, 0) / processedRules.length;
    console.log(`\n平均嵌套深度: ${avgDepth.toFixed(2)}`);
  });

program
  .command('convert')
  .description('将 CSS 转换为音乐数据')
  .argument('<file>', 'CSS 文件路径')
  .option('--json', '输出 JSON 格式')
  .action((file, options) => {
    // 如果启用 sass 或检测到 scss/sass 文件，使用预处理
    const useSass = program.sass || isSassFile(file);
    let cssContent;

    if (useSass) {
      console.log('\x1b[33m启用 SASS/SCSS 预处理\x1b[0m');
      cssContent = preprocessFile(file);
    } else {
      cssContent = fs.readFileSync(file, 'utf-8');
    }

    const ast = parseCSSString(cssContent);
    const rules = extractRules(ast);

    const processedRules = rules.map(rule => ({
      selector: rule.selector,
      depth: calculateDepth(rule.selector),
      bpm: Math.round(mapDepthToTempo(rule.depth)),
      pitch: mapNameToPitch(rule.selector)
    }));

    if (options.json) {
      console.log(JSON.stringify(processedRules, null, 2));
    } else {
      processedRules.forEach((rule, index) => {
        const note = midiToNote(rule.pitch);
        console.log(`${index + 1}. ${rule.selector}`);
        console.log(`   depth: ${rule.depth}, bpm: ${rule.bpm}, pitch: ${note} (${rule.pitch})`);
      });
    }
  });

program
  .command('export')
  .description('将 CSS 演奏导出为音频文件')
  .argument('<file>', 'CSS 文件路径')
  .option('--output <path>', '输出音频文件路径', 'output.wav')
  .option('--format <type>', '音频格式 (wav)', 'wav')
  .action(async (file, options) => {
    // 如果启用 sass 或检测到 scss/sass 文件，使用预处理
    const useSass = program.sass || isSassFile(file);
    let cssContent;

    if (useSass) {
      console.log('\x1b[33m启用 SASS/SCSS 预处理\x1b[0m');
      cssContent = preprocessFile(file);
    } else {
      cssContent = fs.readFileSync(file, 'utf-8');
    }

    const ast = parseCSSString(cssContent);
    const rules = extractRules(ast);

    // 计算每个规则的深度
    const processedRules = rules.map(rule => ({
      ...rule,
      depth: calculateDepth(rule.selector)
    }));

    console.log(`处理了 ${processedRules.length} 个选择器`);

    // 显示规则列表
    processedRules.forEach((rule, index) => {
      const color = getColorForDepth(rule.depth);
      const note = midiToNote(mapNameToPitch(rule.selector));
      console.log(`${color}[${index}]${color} ${rule.selector} (depth: ${rule.depth}, pitch: ${note})`);
    });

    // 生成序列
    let sequence;
    if (program.harmony) {
      console.log('\x1b[33m启用和声支持\x1b[0m');
      const harmonic = generateHarmonicSequence(processedRules, {
        bpm: mapDepthToTempo(3, { minBpm: program.tempoMin, maxBpm: program.tempoMax }),
        minPitch: 48 + program.pitchOffset,
        maxPitch: 72 + program.pitchOffset
      });
      sequence = harmonic.melody;
    } else {
      sequence = generateSequence(processedRules, {
        bpm: mapDepthToTempo(3, { minBpm: program.tempoMin, maxBpm: program.tempoMax }),
        minPitch: 48 + program.pitchOffset,
        maxPitch: 72 + program.pitchOffset
      });
    }

    // 导出音频
    const outputPath = options.output || 'output.wav';
    const format = options.format || 'wav';

    console.log(`\n正在导出音频到: ${outputPath}`);
    console.log('\x1b[33mPlease wait... (this may take a moment)\x1b[0m');

    try {
      // 尝试使用 Tone.js 导出音频（浏览器环境）
      let result;
      if (Tone) {
        // Tone.js available - use full exportAudio
        result = await exportAudio(sequence, outputPath, {
          bpm: mapDepthToTempo(3, { minBpm: program.tempoMin, maxBpm: program.tempoMax }),
          format: format,
          secondsPerRule: program.secondsPerRule,
          harmony: program.harmony
        });
      } else {
        // Node.js environment - use JSON export
        result = await exportAudioCompat(processedRules, outputPath, {
          bpm: mapDepthToTempo(3, { minBpm: program.tempoMin, maxBpm: program.tempoMax }),
          format: format,
          secondsPerRule: program.secondsPerRule,
          sourceFile: file
        });
      }

      console.log(`\x1b[32m导出完成!\x1b[0m`);
      console.log(`  输出文件: ${result.outputPath}`);
      console.log(`  时长: ${result.duration.toFixed(2)} 秒`);
      console.log(`  音符数: ${result.noteCount}`);
      console.log(`  格式: ${result.format}`);
    } catch (error) {
      console.error(`\x1b[31m导出失败: ${error.message}\x1b[0m`);
      console.error('\x1b[33m注意: 音频导出需要在支持 Tone.js 的环境中运行\x1b[0m');
      process.exit(1);
    }
  });

function getColorForDepth(depth) {
  const colors = {
    0: '\x1b[32m', // 绿色
    1: '\x1b[36m', // 青色
    2: '\x1b[34m', // 蓝色
    3: '\x1b[35m', // 洋红色
    4: '\x1b[31m', // 红色
    5: '\x1b[91m', // 浅红色
    default: '\x1b[0m' // 默认
  };
  return colors[Math.min(depth, 5)] || colors.default;
}

if (!process.argv.slice(2).length) {
  program.outputHelp();
} else {
  program.parse(process.argv);
}
