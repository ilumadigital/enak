// Run from the repository with node ui/build.mjs. No runtime or bundler needed.
import { readFileSync as read, writeFileSync as write, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const root = dirname(fileURLToPath(import.meta.url));
const pub = join(root, existsSync(join(root, '../public/tube.js')) ? '../public' : 'public');
const source = (file) => read(join(root, 'src', file), 'utf8');
const asset = (file) => read(join(pub, file), 'utf8').trimEnd();
const fonts = asset('site.css')
  .split(':root')[0]
  .replaceAll(
    /url\(\/fonts\/([^)]+)\)/g,
    (_, name) => 'url(data:font/woff2;base64,' + read(join(pub, 'fonts', name)).toString('base64') + ')',
  );
const tube = asset('tube.js')
  .replace('export function mount', 'function mount')
  .replace(
    "window.addEventListener('pagehide',cleanup,opts);",
    "window.addEventListener('pagehide',cleanup,opts);return cleanup;",
  );
const js = ['media', 'catalog', 'news', 'common', 'schools', 'pages', 'checkout', 'main']
  .map((key) => source(key + '.js'))
  .join('\n');
const html = source('shell.html')
  .replace('/*STYLES*/', () => fonts + '\n/*' + asset('fonts/OFL.txt') + '*/\n' + source('style.css'))
  .replace('/*MODULES*/', () => tube + '\n' + js);
write(join(root, 'index.html'), html);
