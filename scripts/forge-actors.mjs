// Backward-compatible invocation of SpriteGen for the expedition source plates.
process.argv.push('--expedition');
await import('./spritegen.mjs');
