# CSS Symphony

将 CSS 选择器的嵌套深度转化为音乐节奏，让网页「演奏」自己。

这是一个跨领域实验项目，探索技术结构的美学表达。通过分析 CSS 文件的选择器嵌套深度，将其映射为音乐节拍和音高，生成独特的 CSS 音乐作品。

---

## 打赏 / 赞助

如果这个项目对你有帮助，欢迎通过以下方式支持作者：

| 平台 | 链接 |
|------|------|
| **GitHub Sponsors** | [赞助作者](https://github.com/sponsors/your-username) |
| **爱发电** | [支持项目](https://afdian.net/@your-username) |
| **微信赞赏** | 扫码赞赏（请替换为您的赞赏码图片） |
| **支付宝** | 扫码赞赏（请替换为您的收款码图片） |

> 您的支持将帮助项目持续维护与更新，感谢！

---

## 安装

### 全局安装

```bash
npm install -g css-symphony
```

### 本地安装

克隆仓库并在项目中使用：

```bash
git clone https://github.com/your-username/css-symphony.git
cd css-symphony
npm install
```

### 项目依赖

```json
{
  "dependencies": {
    "css-symphony": "^0.1.0"
  }
}
```

## 使用

### 命令行工具

基本用法：

```bash
# 播放 CSS 文件的音乐版本
css-symphony play styles.css

# 指定节奏范围
css-symphony play styles.css --tempo-min 60 --tempo-max 120

# 添加音高偏移
css-symphony play styles.css --pitch-offset 12

# 使用色盲友好配色
css-symphony play styles.css --color-blind
```

### 分析模式

```bash
# 分析 CSS 文件的嵌套深度分布
css-symphony analyze styles.css

# 转换为 JSON 格式
css-symphony convert styles.css --json
```

### 监听模式

```bash
# 监听 CSS 文件变化并自动重新演奏
css-symphony watch styles.css
```

### 参数说明

| 参数 | 说明 | 默认值 |
|------|------|--------|
| `--file <path>` | CSS 文件路径 | 必填 |
| `--output <path>` | 输出音频文件路径 (可选) | 无 |
| `--tempo-min <bpm>` | 最小节拍 (BPM) | 40 |
| `--tempo-max <bpm>` | 最大节拍 (BPM) | 180 |
| `--pitch-offset <n>` | 音高偏移量 (半音) | 0 |
| `--color-blind` | 使用色盲友好配色 | false |

### 可用命令

| 命令 | 说明 |
|------|------|
| `play <file>` | 播放 CSS 文件的音乐版本 |
| `analyze <file>` | 分析 CSS 文件的嵌套深度分布 |
| `convert <file>` | 将 CSS 转换为音乐数据 (可选 --json) |
| `watch <file>` | 监听 CSS 文件变化并自动重新演奏 |

## 配置

通过命令行参数进行配置：

```bash
# 设置节奏范围 (深=慢, 浅=快)
css-symphony play styles.css --tempo-min 60 --tempo-max 120

# 调整音高范围
css-symphony play styles.css --pitch-offset 12

# 输出到音频文件
css-symphony play styles.css --output music.mp3
```

## 示例

### 简单 CSS

`examples/simple.css` - 简单选择器（深度 0-2）

```css
.nav { display: flex; }
.button { cursor: pointer; }
#header { background: #333; }
```

→ 产生**轻快的高音旋律**

### 复杂 CSS

`examples/complex.css` - 复杂嵌套（深度 3+）

```css
.header .nav .item .link { color: blue; }
#main .content .article p span { font-weight: bold; }
```

→ 产生**深沉的低音节奏**

### 运行示例

```bash
# 运行简单示例
css-symphony play examples/simple.css

# 运行复杂示例
css-symphony play examples/complex.css

# 分析示例
css-symphony analyze examples/complex.css
```

## 故障排除

### 常见问题

**Q: 播放时没有声音**

A: 请检查浏览器是否启用了音频输出。某些浏览器需要用户交互后才能播放声音。

**Q: 解析大型 CSS 文件很慢**

A: 尝试使用 `--tempo-min` 和 `--tempo-max` 调整节奏范围，减少音符密度。

**Q: 选择器深度计算不正确**

A: 深度计算基于选择器复杂度（ID=2, 类=1, 元素=1）。确保 CSS 语法正确。

**Q: 音高偏移无效**

A: 音高偏移以半音为单位。正数升高音高，负数降低音高。范围建议 -12 到 +12。

### 错误处理

```bash
# 文件不存在
Error: ENOENT: no such file or directory, open 'styles.css'
# 解决: 检查文件路径是否正确

# CSS 语法错误
Error: Unexpected token at position X
# 解决: 检查 CSS 文件语法

# 音频播放失败
Error: Audio context not running
# 解决: 确保在用户交互后调用播放
```

### 调试

```bash
# 查看详细分析
css-symphony analyze styles.css

# 转换为 JSON 检查数据
css-symphony convert styles.css --json
```

## 技术栈

- **CSS 解析**: [css-tree](https://github.com/csstree/csstree)
- **音乐生成**: [Tone.js](https://tonejs.github.io/)
- **CLI 框架**: [Commander.js](https://github.com/tj/commander.js)

## 开发

### 运行测试

```bash
npm test
npm run test:coverage
```

### 运行 lint

```bash
npm run lint
```

## 许可证

MIT

---

## 支持作者

如果您觉得这个项目对您有帮助，欢迎打赏支持！

![Buy Me a Coffee](buymeacoffee.png)

**Buy me a coffee (crypto)**

| 币种 | 地址 |
|------|------|
| BTC | `bc1qc0f5tv577z7yt59tw8sqaq3tey98xehy32frzd` |
| ETH / USDT | `0x3b7b6c47491e4778157f0756102f134d05070704` |
| SOL | `6Xuk373zc6x6XWcAAuqvbWW92zabJdCmN3CSwpsVM6sd` |
