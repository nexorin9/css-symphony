/**
 * CSS Symphony - Browser Composer Module
 * 提供浏览器环境的音乐生成功能，支持和声
 */

// 引入映射模块
const { mapDepthToTempo } = require('./mapper.js');

// 引入和弦模块
const { getChordNotes, getChordForDepth, playChord, chordToMidi } = require('./chord.js');

/**
 * 检查 Tone.js 是否可用
 * @returns {boolean} 是否可用
 */
function isToneAvailable() {
    return typeof Tone !== 'undefined';
}

/**
 * 创建合成器
 * @param {object} options - 合成器配置
 * @returns {PolySynth} Tone.js PolySynth 实例
 */
function createSynth(options = {}) {
    if (!isToneAvailable()) {
        throw new Error('Tone.js is not available in this environment');
    }

    const synth = new Tone.PolySynth(Tone.Synth, {
        oscillator: {
            type: options.type || 'triangle',
            count: options.detuneCount || 3,
            detune: options.detune || 100
        },
        envelope: {
            attack: options.attack || 0.05,
            decay: options.decay || 0.2,
            sustain: options.sustain || 0.3,
            release: options.release || 1
        }
    });

    return synth;
}

/**
 * 将规则数组转换为 Tone.Sequence
 * @param {array} rules - 规则数组 [{selector, depth}]
 * @param {object} options - 配置选项
 * @returns {Sequence} Tone.Sequence 实例
 */
function generateSequence(rules, options = {}) {
    if (!isToneAvailable()) {
        throw new Error('Tone.js is not available in this environment');
    }

    const {
        bpm = 120,
        noteDuration = '8n',
        minPitch = 48,
        maxPitch = 72
    } = options;

    const validRules = rules.filter(rule => rule && rule.selector);

    const notes = validRules.map((rule, index) => {
        const time = (index % 8) * Tone.beatsPerMinute(bpm);
        const depth = rule.depth || 0;
        const bpmForRule = mapDepthToTempo(depth, { minBpm: 40, maxBpm: 180 });

        const scale = ['C3', 'D3', 'E3', 'F3', 'G3', 'A3', 'B3', 'C4',
                       'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'];

        const noteIndex = (index % scale.length);
        const note = scale[noteIndex];

        return {
            note: note,
            time: time,
            duration: noteDuration,
            velocity: Math.max(0.2, Math.min(1, (bpmForRule - 40) / 140))
        };
    });

    const sequence = new Tone.Sequence((time, noteObj) => {
        const synth = createSynth();
        synth.triggerAttackRelease(noteObj.note, noteObj.duration, time, noteObj.velocity);
    }, notes);

    return sequence;
}

/**
 * 播放音乐
 * @param {Sequence} sequence - Tone.Sequence 实例
 */
function playMusic(sequence) {
    if (!isToneAvailable()) {
        throw new Error('Tone.js is not available in this environment');
    }
    Tone.Transport.bpm.value = 120;
    sequence.start();
    Tone.Transport.start();
}

/**
 * 停止播放
 */
function stopMusic() {
    if (!isToneAvailable()) {
        throw new Error('Tone.js is not available in this environment');
    }
    Tone.Transport.stop();
    Tone.Transport.cancel();
}

/**
 * 恢复播放
 */
function resumeMusic() {
    if (!isToneAvailable()) {
        throw new Error('Tone.js is not available in this environment');
    }
    Tone.Transport.start();
}

/**
 * 生成节点数据（用于显示）
 * @param {array} rules - 规则数组
 * @param {object} options - 配置选项
 * @returns {array} 节点对象数组
 */
function generateNotes(rules, options = {}) {
    const {
        bpm = 120,
        noteDuration = '8n',
        minPitch = 48,
        maxPitch = 72,
        pitchOffset = 0
    } = options;

    const validRules = rules.filter(rule => rule && rule.selector);

    return validRules.map((rule, index) => {
        const time = (index % 8) * (60 / bpm);
        const depth = rule.depth || 0;
        const bpmForRule = mapDepthToTempo(depth, { minBpm: 40, maxBpm: 180 });

        const scale = ['C3', 'D3', 'E3', 'F3', 'G3', 'A3', 'B3', 'C4',
                       'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'];

        const noteIndex = (index % scale.length);
        const note = scale[noteIndex];

        return {
            selector: rule.selector,
            depth: depth,
            time: time,
            note: note,
            duration: noteDuration,
            velocity: Math.max(0.2, Math.min(1, (bpmForRule - 40) / 140)),
            bpm: Math.round(bpmForRule),
            index: index
        };
    });
}

/**
 * 异步播放音乐（用于浏览器事件处理）
 * @param {Function} playFn - 实际的播放函数
 * @returns {Promise} Promise
 */
async function playMusicAsync(playFn) {
    if (!isToneAvailable()) {
        throw new Error('Tone.js is not available');
    }

    // 启动音频上下文
    if (Tone.context.state !== 'running') {
        await Tone.context.resume();
    }

    return playFn();
}

/**
 * 导出音频（需要用户交互）
 * 注意：浏览器端导出音频需要额外的音频处理库
 * 这里提供一个基础框架
 * @param {Sequence} sequence - 要导出的序列
 * @param {string} filename - 文件名
 * @returns {Promise<Blob>} 音频 Blob
 */
async function exportAudio(sequence, filename = 'css-symphony.mp3') {
    if (!isToneAvailable()) {
        throw new Error('Tone.js is not available');
    }

    // 创建导出渲染器
    const render = new Tone.Renderer();

    // 播放序列
    const synth = createSynth();
    const loop = new Tone.Loop((time) => {
        // 播放第一个音符用于测试
        synth.triggerAttackRelease('C4', '8n', time);
    }, '8n');

    // 启动和播放
    await Tone.start();
    loop.start(0);
    Tone.Transport.start();

    // 简单的延迟后停止
    await Tone.Transport.schedule(() => {
        loop.stop();
        Tone.Transport.stop();
    }, '4n');

    // 导出
    const blob = await render.generate(() => {
        // 播放逻辑
    });

    return blob;
}

/**
 * 生成和声序列（与主旋律同时播放）
 * @param {array} rules - 规则数组 [{selector, depth}]
 * @param {object} options - 配置选项
 * @returns {array} 和声音符数组
 */
function generateHarmony(rules, options = {}) {
    const {
        bpm = 120,
        chordDuration = '4n',
        chordVelocity = 0.3
    } = options;

    const validRules = rules.filter(rule => rule && rule.selector);

    const chords = [];
    validRules.forEach((rule, index) => {
        const depth = rule.depth || 0;
        const chordName = getChordForDepth(depth);
        const chordNotes = getChordNotes(chordName, 3); // Root octave 3

        // 和弦每隔一定间隔变化一次
        const chordTime = Math.floor(index / 4) * (60 / bpm) * 4;

        chords.push({
            chord: chordName,
            notes: chordNotes,
            time: chordTime,
            duration: chordDuration,
            velocity: chordVelocity
        });
    });

    return chords;
}

/**
 * 生成和声序列（用于 Tone.Sequence）
 * @param {array} rules - 规则数组
 * @param {object} options - 配置选项
 * @returns {array} 和声音符对象数组
 */
function generateHarmonySequence(rules, options = {}) {
    const {
        bpm = 120,
        chordDuration = '4n',
        chordVelocity = 0.3
    } = options;

    const validRules = rules.filter(rule => rule && rule.selector);

    const harmonyNotes = [];
    validRules.forEach((rule, index) => {
        const depth = rule.depth || 0;
        const chordName = getChordForDepth(depth);
        const chordNotes = getChordNotes(chordName, 3);

        // 和弦变更间隔（每4个规则变化一次）
        const chordIndex = Math.floor(index / 4);
        const time = chordIndex * (60 / bpm) * 4;

        // 每个和弦音符作为一个独立音符
        chordNotes.forEach((noteMidi, noteIndex) => {
            const notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
            const octave = Math.floor(noteMidi / 12) - 1;
            const noteIndexMidi = noteMidi % 12;
            const noteName = `${notes[noteIndexMidi]}${octave}`;

            harmonyNotes.push({
                note: noteName,
                time: time,
                duration: chordDuration,
                velocity: Math.max(0.2, chordVelocity - (noteIndex * 0.05))
            });
        });
    });

    return harmonyNotes;
}

/**
 * 生成旋律和和声序列（用于 Tone.Sequence）
 * @param {array} rules - 规则数组
 * @param {object} options - 配置选项
 * @returns {object} 包含 melody 和 harmony 的对象
 */
function generateHarmonicSequence(rules, options = {}) {
    const melody = generateSequence(rules, options);
    const harmony = generateHarmonySequence(rules, options);

    return {
        melody: melody,
        harmony: harmony
    };
}

/**
 * 使用 Tone.js 播放和声
 * @param {array} harmonyNotes - 和声音符数组
 * @param {PolySynth} synth - Tone.PolySynth 实例
 * @returns {Sequence} Tone.Sequence 实例
 */
function playHarmony(harmonyNotes, synth) {
    if (!isToneAvailable()) {
        throw new Error('Tone.js is not available');
    }

    const sequence = new Tone.Sequence((time, noteObj) => {
        synth.triggerAttackRelease(noteObj.note, noteObj.duration, time, noteObj.velocity);
    }, harmonyNotes);

    sequence.start();
    return sequence;
}

module.exports = {
    isToneAvailable,
    createSynth,
    generateSequence,
    playMusic,
    stopMusic,
    resumeMusic,
    generateNotes,
    playMusicAsync,
    exportAudio,
    generateHarmony,
    generateHarmonySequence,
    generateHarmonicSequence,
    playHarmony
};

// Browser global
if (typeof window !== 'undefined') {
    window.CssSymphony = window.CssSymphony || {};
    window.CssSymphony.isToneAvailable = isToneAvailable;
    window.CssSymphony.createSynth = createSynth;
    window.CssSymphony.generateSequence = generateSequence;
    window.CssSymphony.playMusic = playMusic;
    window.CssSymphony.stopMusic = stopMusic;
    window.CssSymphony.resumeMusic = resumeMusic;
    window.CssSymphony.generateNotes = generateNotes;
    window.CssSymphony.playMusicAsync = playMusicAsync;
    window.CssSymphony.exportAudio = exportAudio;
    window.CssSymphony.generateHarmony = generateHarmony;
    window.CssSymphony.generateHarmonySequence = generateHarmonySequence;
    window.CssSymphony.generateHarmonicSequence = generateHarmonicSequence;
    window.CssSymphony.playHarmony = playHarmony;
}
