// Build the same static entry for both supported document roots. Node is only needed for development.
import { readFileSync as read, writeFileSync as write, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = dirname(fileURLToPath(import.meta.url));
const source = (file) => read(join(root, 'src', file), 'utf8');
const fonts = source('fonts.css').replaceAll(
  /url\(\/fonts\/([^)]+)\)/g,
  (_, name) =>
    'url(data:font/woff2;base64,' + read(join(root, 'src', 'fonts', name)).toString('base64') + ')',
);
const js = [
  'tube',
  'media',
  'catalog',
  'news',
  'common',
  'schools',
  'pages',
  'checkout',
  'navigation',
  'motion',
  'student',
  'main',
]
  .map((key) => (key === 'tube' ? source('tube.js').trimEnd() : source(key + '.js')))
  .join('\n');
const html = source('shell.html')
  .replace(
    '/*STYLES*/',
    () =>
      fonts +
      '\n/*' +
      source('fonts/OFL.txt').trimEnd() +
      '*/\n' +
      source('style.css') +
      source('navigation.css') +
      source('motion.css') +
      source('student.css'),
  )
  .replace('/*MODULES*/', () => js)
  .replace('/*TIDE*/', () => read(join(root, 'src', 'tide.mp4')).toString('base64'));

mkdirSync(join(root, 'public'), { recursive: true });
for (const path of ['index.html', 'public/index.html']) write(join(root, path), html);
for (const path of ['app.webmanifest', 'public/app.webmanifest'])
  write(join(root, path), source('app.webmanifest'));

// Whitelist admin files. Never copy a private config, vendor tree or session directory.
write(
  join(root, 'ilumadmin', 'app.css'),
  fonts + '\n/*' + source('fonts/OFL.txt').trimEnd() + '*/\n' + source('admin.css'),
);
mkdirSync(join(root, 'public', 'ilumadmin'), { recursive: true });
for (const f of [
  '.htaccess',
  'config.example.json',
  'composer.json',
  'composer.lock',
  'actions.php',
  'core.php',
  'views.php',
  'console.php',
  'console.sh',
  'index.php',
  'schema.php',
  'app.css',
  'app.js',
]) {
  write(join(root, 'public', 'ilumadmin', f), read(join(root, 'ilumadmin', f)));
}
