import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

// Vite's single-entry output also works as a self-contained offline preview.
const dist = 'dist';
let html = await readFile(join(dist, 'index.html'), 'utf8');
const script = html.match(/<script\b[^>]*\bsrc="([^"]+)"[^>]*><\/script>/);
const stylesheet = html.match(/<link\b[^>]*\brel="stylesheet"[^>]*\bhref="([^"]+)"[^>]*>/);
if (!script || !stylesheet) throw new Error('Expected Vite JS and CSS assets.');
const js = await readFile(join(dist, script[1]), 'utf8');
const css = await readFile(join(dist, stylesheet[1]), 'utf8');
html = html.replace(script[0], () => '<script type="module">'+js.replace(/<\/script/gi,'<\\/script')+'</script>');
html = html.replace(stylesheet[0], () => '<style>'+css+'</style>');
await writeFile(join(dist, 'standalone.html'), html, 'utf8');
console.log('Created dist/standalone.html (works without a local server).');
