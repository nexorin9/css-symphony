# CSS Symphony

Transform CSS selector nesting depth into musical rhythm — let your stylesheet "play" itself.

A cross-domain experimental project exploring the aesthetic expression of technical structure. By analyzing the nesting depth of CSS selectors and mapping them to musical tempo and pitch, it generates unique CSS music compositions.

---

## Sponsor / Donate

If this project helps you, consider supporting the author:

| Platform | Link |
|----------|------|
| **GitHub Sponsors** | [Sponsor the author](https://github.com/sponsors/your-username) |
| **Ko-fi** | [Buy me a coffee](https://ko-fi.com/your-username) |
| **Buy Me a Coffee** | [Support the project](https://www.buymeacoffee.com/your-username) |
| **PayPal** | [Donate via PayPal](https://www.paypal.me/your-username) |

> Your support helps maintain and improve this project. Thank you!

---

## Installation

### Global Install

```bash
npm install -g css-symphony
```

### Local Install

Clone the repository and use it in your project:

```bash
git clone https://github.com/your-username/css-symphony.git
cd css-symphony
npm install
```

### Project Dependency

```json
{
  "dependencies": {
    "css-symphony": "^0.1.0"
  }
}
```

## Usage

### Command Line Tool

Basic usage:

```bash
# Play the musical version of a CSS file
css-symphony play styles.css

# Specify tempo range
css-symphony play styles.css --tempo-min 60 --tempo-max 120

# Add pitch offset
css-symphony play styles.css --pitch-offset 12

# Use colorblind-friendly palette
css-symphony play styles.css --color-blind
```

### Analyze Mode

```bash
# Analyze nesting depth distribution of a CSS file
css-symphony analyze styles.css

# Convert to JSON format
css-symphony convert styles.css --json
```

### Watch Mode

```bash
# Watch CSS file changes and auto re-play
css-symphony watch styles.css
```

### Parameters

| Parameter | Description | Default |
|-----------|-------------|---------|
| `--file <path>` | CSS file path | Required |
| `--output <path>` | Output audio file path (optional) | None |
| `--tempo-min <bpm>` | Minimum tempo (BPM) | 40 |
| `--tempo-max <bpm>` | Maximum tempo (BPM) | 180 |
| `--pitch-offset <n>` | Pitch offset (semitones) | 0 |
| `--color-blind` | Use colorblind-friendly palette | false |

### Available Commands

| Command | Description |
|---------|-------------|
| `play <file>` | Play the musical version of a CSS file |
| `analyze <file>` | Analyze nesting depth distribution |
| `convert <file>` | Convert CSS to music data (optional --json) |
| `watch <file>` | Watch file changes and auto re-play |

## Configuration

Configure via command-line parameters:

```bash
# Set tempo range (deep=slow, shallow=fast)
css-symphony play styles.css --tempo-min 60 --tempo-max 120

# Adjust pitch range
css-symphony play styles.css --pitch-offset 12

# Export to audio file
css-symphony play styles.css --output music.mp3
```

## Examples

### Simple CSS

`examples/simple.css` - Simple selectors (depth 0-2)

```css
.nav { display: flex; }
.button { cursor: pointer; }
#header { background: #333; }
```

→ Produces **light, high-pitched melodies**

### Complex CSS

`examples/complex.css` - Complex nesting (depth 3+)

```css
.header .nav .item .link { color: blue; }
#main .content .article p span { font-weight: bold; }
```

→ Produces **deep, low-pitched rhythms**

### Run Examples

```bash
# Run simple example
css-symphony play examples/simple.css

# Run complex example
css-symphony play examples/complex.css

# Analyze example
css-symphony analyze examples/complex.css
```

## Troubleshooting

### FAQ

**Q: No sound when playing**

A: Check if browser audio is enabled. Some browsers require user interaction before playing sound.

**Q: Parsing large CSS files is slow**

A: Try adjusting `--tempo-min` and `--tempo-max` to reduce note density.

**Q: Selector depth calculation is incorrect**

A: Depth is calculated from selector complexity (ID=2, class=1, element=1). Ensure CSS syntax is valid.

**Q: Pitch offset has no effect**

A: Pitch offset is in semitones. Positive raises pitch, negative lowers it. Recommended range: -12 to +12.

### Error Handling

```bash
# File not found
Error: ENOENT: no such file or directory, open 'styles.css'
# Fix: Check file path

# CSS syntax error
Error: Unexpected token at position X
# Fix: Check CSS file syntax

# Audio playback failed
Error: Audio context not running
# Fix: Ensure playback is triggered after user interaction
```

### Debugging

```bash
# View detailed analysis
css-symphony analyze styles.css

# Convert to JSON to inspect data
css-symphony convert styles.css --json
```

## Tech Stack

- **CSS Parsing**: [css-tree](https://github.com/csstree/csstree)
- **Music Generation**: [Tone.js](https://tonejs.github.io/)
- **CLI Framework**: [Commander.js](https://github.com/tj/commander.js)

## Development

### Run Tests

```bash
npm test
npm run test:coverage
```

### Run Lint

```bash
npm run lint
```

## License

MIT
