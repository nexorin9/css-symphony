# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-03-09

### Added
- Initial release of CSS Symphony
- CSS selector parsing using css-tree
- Depth-to-tempo mapping for musical rhythm
- Name-to-pitch mapping using C major scale
- Tone.js-based music composer
- CLI interface with file input and parameter support
- File watcher for live preview
- SASS/SCSS preprocessing support
- Multi-platform support (Windows/Linux/macOS)
- Comprehensive unit tests
- Web version with file upload and playback
- Color mapping for visual feedback
- Chord support for harmony
- Audio export functionality
- Performance benchmarking utilities

### Features
- Parse CSS files and extract selectors with nesting depth
- Convert depth to musical tempo (lower BPM for deeper nesting)
- Map selector name length to musical pitch (lower pitch for longer names)
- Play music using Tone.js synthesizers
- Support for individual notes and chords
- Export audio to WAV/MP3 formats
- Auto-replay on CSS file changes
- Color-coded visual output based on nesting depth
