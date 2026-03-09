/**
 * 计算选择器的嵌套深度
 * @param {string} selector - CSS 选择器字符串
 * @returns {number} 深度值
 */
function calculateDepth(selector) {
  if (!selector || typeof selector !== 'string') {
    return 0;
  }

  const cleanSelector = selector.replace(/\s+/g, '');
  const parts = cleanSelector.split(/[\s>+~]/).filter(Boolean);

  let totalDepth = 0;

  parts.forEach(part => {
    part = part.replace(/::?\w+$/, '');

    const idMatches = part.match(/#[\w-]+/g);
    if (idMatches) {
      totalDepth += idMatches.length * 2;
    }

    const classMatches = part.match(/\.[\w-]+/g);
    if (classMatches) {
      totalDepth += classMatches.length;
    }

    const attrMatches = part.match(/\[[^\]]+\]/g);
    if (attrMatches) {
      totalDepth += attrMatches.length;
    }

    const elementPart = part.replace(/#[\w-]+/g, '').replace(/\.[\w-]+/g, '').replace(/\[[^\]]+\]/g, '');
    const elements = elementPart.match(/^[a-zA-Z][a-zA-Z0-9-]*$/);
    if (elements) {
      totalDepth += 0.5;
    }
  });

  return Math.floor(totalDepth);
}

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

module.exports = {
  calculateDepth,
  mapDepthToTempo,
  mapNameToPitch,
  midiToNote
};
