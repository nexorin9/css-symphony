/**
 * CSS Symphony - Main Application
 * 浏览器端主应用逻辑
 */

// 引入模块（Node.js 风格）或使用全局对象（浏览器）
let parseCSSString, buildSelectorString, extractRules, parseFile, parseString, calculateDepth;
let mapDepthToTempo, mapNameToPitch, midiToNote, getDepthClass, getDepthColor, getDepthHex;
let createSynth, generateSequence, playMusic, stopMusic, resumeMusic, generateNotes;

// 尝试从模块系统加载
if (typeof module !== 'undefined' && module.exports) {
    const parser = require('./parse.js');
    const mapper = require('./map.js');
    const composer = require('./compose.js');

    parseCSSString = parser.parseCSSString;
    buildSelectorString = parser.buildSelectorString;
    extractRules = parser.extractRules;
    parseFile = parser.parseFile;
    parseString = parser.parseString;
    calculateDepth = parser.calculateDepth;

    mapDepthToTempo = mapper.mapDepthToTempo;
    mapNameToPitch = mapper.mapNameToPitch;
    midiToNote = mapper.midiToNote;
    getDepthClass = mapper.getDepthClass;
    getDepthColor = mapper.getDepthColor;
    getDepthHex = mapper.getDepthHex;

    createSynth = composer.createSynth;
    generateSequence = composer.generateSequence;
    playMusic = composer.playMusic;
    stopMusic = composer.stopMusic;
    resumeMusic = composer.resumeMusic;
    generateNotes = composer.generateNotes;
} else {
    // 浏览器环境使用全局对象
    parseCSSString = window.CssSymphony.parseCSSString;
    buildSelectorString = window.CssSymphony.buildSelectorString;
    extractRules = window.CssSymphony.extractRules;
    parseFile = window.CssSymphony.parseFile || parseFileFallback;
    parseString = window.CssSymphony.parseString || parseStringFallback;
    calculateDepth = window.CssSymphony.calculateDepth;

    mapDepthToTempo = window.CssSymphony.mapDepthToTempo;
    mapNameToPitch = window.CssSymphony.mapNameToPitch;
    midiToNote = window.CssSymphony.midiToNote;
    getDepthClass = window.CssSymphony.getDepthClass;
    getDepthColor = window.CssSymphony.getDepthColor;
    getDepthHex = window.CssSymphony.getDepthHex;

    createSynth = window.CssSymphony.createSynth;
    generateSequence = window.CssSymphony.generateSequence;
    playMusic = window.CssSymphony.playMusic;
    stopMusic = window.CssSymphony.stopMusic;
    resumeMusic = window.CssSymphony.resumeMusic;
    generateNotes = window.CssSymphony.generateNotes;
}

// Fallback functions for browser
function parseFileFallback(file) {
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
        reader.readAsText(file);
    });
}

function parseStringFallback(css) {
    const ast = parseCSSString(css);
    const rules = extractRules(ast);
    return { ast, rules };
}

// App State
let currentSequence = null;
let currentRules = [];
let currentSelection = null;
let isPlaying = false;
let currentSynth = null;
let recordedAudio = null;

// DOM Elements
const uploadArea = document.getElementById('upload-area');
const fileInput = document.getElementById('file-input');
const playBtn = document.getElementById('play-btn');
const stopBtn = document.getElementById('stop-btn');
const downloadBtn = document.getElementById('download-btn');
const rulesList = document.getElementById('rules-list');
const rulesCount = document.getElementById('rules-count');
const statusText = document.getElementById('status-text');
const statusIndicator = document.getElementById('status-indicator');
const currentPlayingEl = document.getElementById('current-playing');
const currentSelectorEl = document.getElementById('current-selector');
const fileInfoEl = document.getElementById('file-info');
const colorblindToggle = document.getElementById('colorblind-mode');
const tempoValue = document.getElementById('tempo-value');
const pitchOffsetInput = document.getElementById('pitch-offset');
const pitchValue = document.getElementById('pitch-value');
const errorMessage = document.getElementById('error-message');

// Initialize
function init() {
    setupEventListeners();
    updateTempoValue();
}

function setupEventListeners() {
    // Upload area click
    uploadArea.addEventListener('click', (e) => {
        if (e.target === uploadArea || e.target.className.includes('upload')) {
            fileInput.click();
        }
    });

    // File input change
    fileInput.addEventListener('change', handleFileSelect);

    // Drag and drop
    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.classList.add('drag-over');
    });

    uploadArea.addEventListener('dragleave', () => {
        uploadArea.classList.remove('drag-over');
    });

    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.classList.remove('drag-over');
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            handleFile(files[0]);
        }
    });

    // Play button
    playBtn.addEventListener('click', async () => {
        if (!isPlaying && currentRules.length > 0) {
            await startPlayback();
        }
    });

    // Stop button
    stopBtn.addEventListener('click', () => {
        if (isPlaying) {
            stopPlayback();
        }
    });

    // Download button
    downloadBtn.addEventListener('click', () => {
        downloadAudio();
    });

    // Colorblind toggle
    colorblindToggle.addEventListener('change', (e) => {
        document.body.classList.toggle('colorblind', e.target.checked);
    });

    // Pitch offset
    pitchOffsetInput.addEventListener('input', updatePitchValue);
}

function updateTempoValue() {
    const minBpm = 40;
    const maxBpm = 180;
    tempoValue.textContent = `${minBpm}-${maxBpm} BPM`;
}

function updatePitchValue() {
    const offset = parseInt(pitchOffsetInput.value) || 0;
    pitchValue.textContent = offset;
}

async function handleFileSelect(e) {
    const file = e.target.files[0];
    if (file) {
        handleFile(file);
    }
}

async function handleFile(file) {
    try {
        setLoading(true);
        showProgress('正在解析 CSS 文件...');

        const { rules, filename } = await parseFile(file);

        // Calculate depths for all rules
        currentRules = rules.map(rule => ({
            ...rule,
            depth: calculateDepth(rule.selector)
        }));

        // Update UI
        showProgress(`已加载 ${currentRules.length} 个选择器`);
        updateRulesDisplay(currentRules);

        // Enable controls
        playBtn.disabled = false;
        downloadBtn.disabled = currentRules.length === 0;

        // Show file info
        fileInfoEl.textContent = `文件: ${filename} | ${currentRules.length} 个规则`;

        // Reset sequence
        currentSequence = null;

        // Update status
        setStatus('已就绪', false);
        hideError();

    } catch (error) {
        console.error('Error parsing file:', error);
        showError(`解析失败: ${error.message}`);
        setStatus('解析失败', false);
    } finally {
        setLoading(false);
    }
}

function updateRulesDisplay(rules) {
    const colorblind = colorblindToggle.checked;

    if (rules.length === 0) {
        rulesList.innerHTML = '<div style="text-align: center; color: #a0a0a0; padding: 40px;">上传 CSS 文件以开始演奏</div>';
        rulesCount.textContent = '0 个选择器';
        return;
    }

    let html = '';
    rules.forEach((rule, index) => {
        const depthClass = getDepthClass(rule.depth);
        const color = getDepthHex(rule.depth);
        const pitch = mapNameToPitch(rule.selector);
        const note = midiToNote(pitch);

        html += `
            <div class="rule-item ${depthClass}" data-index="${index}">
                <div class="visualizer">
                    ${createVisualizerBars()}
                </div>
                <span class="depth-badge">depth:${rule.depth}</span>
                <span class="selector-text">${escapeHtml(rule.selector)}</span>
                <span class="pitch-badge">${note} (${pitch})</span>
            </div>
        `;
    });

    rulesList.innerHTML = html;
    rulesCount.textContent = `${rules.length} 个选择器`;
}

function createVisualizerBars() {
    return Array.from({ length: 5 }).map((_, i) =>
        `<div class="visualizer-bar" id="vis-${i}"></div>`
    ).join('');
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

async function startPlayback() {
    if (currentRules.length === 0) return;

    try {
        // Initialize Tone.js
        if (!isToneAvailable()) {
            showError('Tone.js 加载失败，请检查网络连接');
            return;
        }

        if (Tone.context.state !== 'running') {
            await Tone.context.resume();
        }

        // Create a simple synth for playback
        currentSynth = createSynth({
            type: 'triangle',
            attack: 0.05,
            decay: 0.2,
            sustain: 0.3,
            release: 0.8
        });

        // Stop any current sequence
        if (currentSequence) {
            stopMusic();
        }

        // Generate sequence with pitch offset
        const pitchOffset = parseInt(pitchOffsetInput.value) || 0;

        // Generate notes for display
        const notes = generateNotes(currentRules, {
            bpm: 120,
            minPitch: 48 + pitchOffset,
            maxPitch: 72 + pitchOffset
        });

        currentSequence = generateSequence(currentRules, {
            bpm: 120,
            minPitch: 48 + pitchOffset,
            maxPitch: 72 + pitchOffset
        });

        // Setup visualization callback
        currentSequence.disposer = (time, noteObj) => {
            const index = (noteObj.index !== undefined) ? noteObj.index : noteObj.noteIndex;
            if (index !== undefined && index < currentRules.length) {
                highlightRule(index);
                updateCurrentPlaying(currentRules[index].selector);
            }
        };

        // Start playback
        playMusic(currentSequence);
        isPlaying = true;

        // Update UI
        setStatus('演奏中', true);
        playBtn.disabled = true;
        stopBtn.disabled = false;
        currentPlayingEl.style.display = 'block';

        // Reset after playback
        const duration = calculatePlaybackDuration(currentRules);
        setTimeout(() => {
            stopPlayback();
        }, duration * 1000);

    } catch (error) {
        console.error('Error starting playback:', error);
        showError(`播放失败: ${error.message}`);
    }
}

function calculatePlaybackDuration(rules) {
    return Math.max(10, Math.ceil(rules.length / 8) * (60 / 120) * 4);
}

function highlightRule(index) {
    // Remove active class from all rules
    document.querySelectorAll('.rule-item').forEach(el => {
        el.classList.remove('active');
        const bars = el.querySelectorAll('.visualizer-bar');
        bars.forEach(bar => bar.classList.remove('active'));
    });

    // Add active class to current rule
    const ruleItem = rulesList.querySelector(`.rule-item[data-index="${index}"]`);
    if (ruleItem) {
        ruleItem.classList.add('active');
        const bars = ruleItem.querySelectorAll('.visualizer-bar');
        bars.forEach(bar => bar.classList.add('active'));
    }
}

function updateCurrentPlaying(selector) {
    currentSelectorEl.textContent = selector;
}

function stopPlayback() {
    if (currentSequence) {
        stopMusic();
    }

    isPlaying = false;
    setStatus('已停止', false);
    playBtn.disabled = currentRules.length > 0;
    stopBtn.disabled = true;

    // Clear highlights
    document.querySelectorAll('.rule-item').forEach(el => {
        el.classList.remove('active');
        el.querySelectorAll('.visualizer-bar').forEach(bar => bar.classList.remove('active'));
    });

    currentPlayingEl.style.display = 'none';
    currentSelectorEl.textContent = '';
}

function downloadAudio() {
    // Note: 实际的音频导出需要复杂的 Web Audio API 处理
    // 这里提供一个简化的实现，实际应用可能需要使用 Tone.Transport.save()
    // 或者使用录音库如 recorder.js

    if (currentRules.length === 0) {
        showError('没有可下载的音频');
        return;
    }

    showError('音频导出功能需要额外的浏览器支持。请右键点击播放并使用浏览器的截图功能保存。');

    // 简单的下载示例 - 下载规则数据
    const data = {
        filename: fileInfoEl.textContent.replace('文件: ', '').split(' |')[0],
        rules: currentRules.map(r => ({
            selector: r.selector,
            depth: r.depth,
            bpm: Math.round(mapDepthToTempo(r.depth))
        }))
    };

    downloadJson(data, 'css-symphony-data.json');
}

function downloadJson(data, filename) {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

function setLoading(loading) {
    uploadArea.style.pointerEvents = loading ? 'none' : 'auto';
    uploadArea.style.opacity = loading ? '0.5' : '1';
}

function showProgress(message) {
    // Simple progress indicator
    console.log(message);
}

function setStatus(status, playing) {
    statusText.textContent = status;
    statusIndicator.classList.toggle('playing', playing);

    if (playing) {
        statusText.classList.add('playing');
    } else {
        statusText.classList.remove('playing');
    }
}

function showError(message) {
    errorMessage.textContent = message;
    errorMessage.classList.add('show');

    // Auto-hide after 5 seconds
    setTimeout(() => {
        hideError();
    }, 5000);
}

function hideError() {
    errorMessage.classList.remove('show');
}

function isToneAvailable() {
    return typeof Tone !== 'undefined';
}

// Export forbrowser usage
if (typeof window !== 'undefined') {
    window.CssSymphonyApp = {
        init,
        handleFile,
        startPlayback,
        stopPlayback,
        currentRules
    };
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
