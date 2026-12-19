// Share the original DSH source resolver and pinned snapshot with the native tools.
process.argv.push('--cua');
await import('./build-tools.mjs');
