const {
  calculateDepth,
  mapDepthToTempo,
  mapNameToPitch,
  midiToNote
} = require('./src/mapper');

console.log('=== calculateDepth ===');
console.log('.nav:', calculateDepth('.nav'));
console.log('#header:', calculateDepth('#header'));
console.log('#header .nav:', calculateDepth('#header .nav'));
console.log('.nav .foo:', calculateDepth('.nav .foo'));
console.log('#main #content .wrapper p:', calculateDepth('#main #content .wrapper p'));

console.log('\n=== mapDepthToTempo ===');
console.log('depth 0:', mapDepthToTempo(0), 'BPM');
console.log('depth 3:', mapDepthToTempo(3), 'BPM');
console.log('depth 6:', mapDepthToTempo(6), 'BPM');

console.log('\n=== mapNameToPitch ===');
console.log('.a:', mapNameToPitch('.a'), '(MIDI)', midiToNote(mapNameToPitch('.a')));
console.log('.nav:', mapNameToPitch('.nav'), '(MIDI)', midiToNote(mapNameToPitch('.nav')));
console.log('.navigation-bar:', mapNameToPitch('.navigation-bar'), '(MIDI)', midiToNote(mapNameToPitch('.navigation-bar')));
