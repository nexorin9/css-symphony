/**
 * CSS Symphony - Browser Mapper Module
 * 提供浏览器环境的映射功能
 */

/**
 * 将深度映射到 BPM (节拍)
 * 深度越大，BPM 越低（节奏越慢）
 * @param {number} depth - 嵌套深度
 * @param {object} options - 配置选项
 * @returns {number} BPM 值
 */
function mapDepthToTempo(depth, options = {}) {
    const {
        minBpm = 40,
        maxBpm = 180,
        depthRange = 6
    } = options;

    const normalizedDepth = Math.min(Math.max(depth / depthRange, 0), 1);
    return maxBpm - (normalizedDepth * (maxBpm - minBpm));
}

/**
 * 将选择器名称映射到音高
 * 名称越长，音高越低
 * @param {string} selector - CSS 选择器
 * @param {object} options - 配置选项
 * @returns {number} MIDI 音高 (0-127)
 */
function mapNameToPitch(selector, options = {}) {
    const {
        minPitch = 48,
        maxPitch = 72,
        randomOffset = true
    } = options;

    let nameLength = 0;

    const classes = selector.match(/\.[\w-]+/g) || [];
    const ids = selector.match(/#[\w-]+/g) || [];

    classes.forEach(c => nameLength += c.length);
    ids.forEach(id => nameLength += id.length);

    if (nameLength === 0) {
        nameLength = selector.replace(/\s+/g, '').length;
    }

    const normalizedLength = Math.min(nameLength / 20, 1);

    let pitch = maxPitch - (normalizedLength * (maxPitch - minPitch));

    if (randomOffset) {
        pitch += Math.floor(Math.random() * 3) - 1;
    }

    return Math.min(Math.max(Math.round(pitch), 0), 127);
}

/**
 * 将 MIDI 音高转换为音符名
 * @param {number} midi - MIDI 音高 (0-127)
 * @returns {string} 音符名
 */
function midiToNote(midi) {
    const notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
    const octave = Math.floor(midi / 12) - 1;
    const noteIndex = midi % 12;

    return `${notes[noteIndex]}${octave}`;
}

/**
 * 获取深度对应的 CSS 类名
 * @param {number} depth - 深度值
 * @returns {string} CSS 类名
 */
function getDepthClass(depth) {
    const depthInt = Math.min(Math.max(depth, 0), 5);
    return `depth-${depthInt}`;
}

/**
 * 获取深度对应的颜色（十六进制）
 * @param {number} depth - 深度值
 * @param {boolean} colorblind - 是否使用色盲友好配色
 * @returns {string} 十六进制颜色
 */
function getDepthColor(depth, colorblind = false) {
    if (colorblind) {
        const colors = ['#ffc239', '#ff398b', '#39c2ff', '#c239ff', '#ff3939', '#39ffc2'];
        return colors[Math.min(Math.max(depth, 0), 5)];
    }

    const colors = ['#4caf50', '#03a9f4', '#9c27b0', '#e91e63', '#f44336', '#ff5722'];
    return colors[Math.min(Math.max(depth, 0), 5)];
}

/**
 * 获取深度对应的 hex 颜色（用于可视化）
 * @param {number} depth - 深度值
 * @returns {string} hex 颜色字符串
 */
function getDepthHex(depth) {
    const colors = ['#4caf50', '#03a9f4', '#9c27b0', '#e91e63', '#f44336', '#ff5722'];
    return colors[Math.min(Math.max(depth, 0), 5)];
}

/**
 * 根据深度获取推荐的节奏范围
 * @param {number} depth - 深度值
 * @returns {{minBpm: number, maxBpm: number}} BPM 范围
 */
function getTempoRangeForDepth(depth) {
    const baseBpm = mapDepthToTempo(depth);
    const range = 40;
    return {
        minBpm: Math.max(40, baseBpm - range / 2),
        maxBpm: Math.min(180, baseBpm + range / 2)
    };
}

module.exports = {
    mapDepthToTempo,
    mapNameToPitch,
    midiToNote,
    getDepthClass,
    getDepthColor,
    getDepthHex,
    getTempoRangeForDepth
};

// Browser global
if (typeof window !== 'undefined') {
    window.CssSymphony = window.CssSymphony || {};
    window.CssSymphony.mapDepthToTempo = mapDepthToTempo;
    window.CssSymphony.mapNameToPitch = mapNameToPitch;
    window.CssSymphony.midiToNote = midiToNote;
    window.CssSymphony.getDepthClass = getDepthClass;
    window.CssSymphony.getDepthColor = getDepthColor;
    window.CssSymphony.getDepthHex = getDepthHex;
    window.CssSymphony.getTempoRangeForDepth = getTempoRangeForDepth;
}
