import { createHash } from 'node:crypto';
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
// Treat original policy text as inert data, including any literal closing script tags.
const originals = JSON.parse(source('legal-originals.json'));
function validBlock(row) {
  return row && /^(?:p|title|heading|bullet|[1-9]\d*)$/.test(row.kind)
    && Array.isArray(row.runs) && row.runs.length > 0
    && row.runs.every(part => part && typeof part.text === 'string'
      && (part.strong === undefined || part.strong === true)
      && (part.href === undefined || (typeof part.href === 'string' &&
        /^(?:https?:\/\/|mailto:|tel:\+?\d)/i.test(part.href))));
}
if (!originals || Array.isArray(originals) || typeof originals !== 'object' ||
    Object.values(originals).some(rows => !Array.isArray(rows) || !rows.length || !rows.every(validBlock)))
  throw Error('Invalid original policy text');
const schoolOriginals = JSON.parse(source('school-originals.json'));
for (const {versions} of Object.values(schoolOriginals)) {
  if (versions.length !== 2 || versions[0].entries.length !== versions[1].entries.length ||
      versions.some(({url, entries}) => !url.startsWith('https://enak.gr/') || !entries.length ||
        entries.some(({title, runs}) => !title || !validBlock({kind:'p', runs}))))
    throw Error('Invalid original school text');
}
const inlineData = data => JSON.stringify(data).replaceAll('<','\\u003c');
const compiledOriginals = 'const policyOriginals = ' + inlineData(originals)
  + ';\nconst schoolOriginals = ' + inlineData(schoolOriginals) + ';';
const js = [
  'tube',
  'media',
  'legal-data',
  'catalog',
  'guides',
  'legal',
  'news',
  'content',
  'formatter',
  'common',
  'schools',
  'pages',
  'checkout',
  'navigation',
  'motion',
  'student',
  'main',
]
  .map((key) => key === 'formatter' ? read(join(root,'editor.js'),'utf8').split('function enableEditor(')[0] : (key === 'tube' ? source('tube.js').trimEnd() : source(key + '.js')))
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
      source('student.css') +
      source('legal.css'),
  )
  .replace('/*MODULES*/', () => compiledOriginals + '\n' + js)
  .replace('/*TIDE*/', () => read(join(root, 'src', 'tide.mp4')).toString('base64'));

mkdirSync(join(root, 'public'), { recursive: true });
for (const path of ['index.html', 'public/index.html']) write(join(root, path), html);
mkdirSync(join(root, 'public', 'media'), { recursive: true });
for (const name of ['enak-hero.mp4', 'enak-mobile.mp4', 'enak-hero.jpg']) {
  write(join(root, 'public', 'media', name), read(join(root, 'media', name)));
}
// The public site can be built without the private application sources.
if (process.argv.includes('--website-only')) process.exit(0);
// Build two independently installable applications. No private folders or Composer output.
write(join(root, 'public', '.htaccess'), read(join(root, '.htaccess')));
for (const path of ['content.php','editor.js']) write(join(root,'public',path),read(join(root,path)));
const base = fonts + '\n/*' + source('fonts/OFL.txt').trimEnd() + '*/\n' + source('admin.css');
const adminFiles = [
  'config.example.json',
  'composer.json',
  'composer.lock',
  'actions.php',
  'editor.php',
  'content.php',
  'import.php',
  'core.php',
  'views.php',
  'console.php',
  'console.sh',
  'schema.php',
  'auth.php',
  'screens.php',
  'portal.php',
  'school.php',
  'wallet.php',
];
for (const app of ['ilumadmin', 'myenak']) {
  const student = app === 'myenak';
  const here = join(root, app);
  const scope = '/' + app + '/';
  const out = join(root, 'public', app);
  mkdirSync(out, { recursive: true });
  const name = student ? 'MyENAK' : 'ILUMADMIN';
  const manifest = {
    id: scope,
    name,
    short_name: name,
    lang: 'el',
    start_url: scope,
    scope,
    display: 'standalone',
    background_color: '#f6f6f4',
    theme_color: student ? '#12333d' : '#bf1e2e',
    icons: [192, 512].map((size) => ({
      src: 'icon-' + size + '.png',
      type: 'image/png',
      sizes: size + 'x' + size,
      purpose: 'any maskable',
    })),
  };
  write(join(here, 'app.webmanifest'), JSON.stringify(manifest, null, 2) + '\n');
  write(join(here, 'app.css'), base + (student ? '\n' + source('portal.css') : ''));
  if (student)
    for (const f of ['app.js', '.htaccess']) write(join(here, f), read(join(root, 'ilumadmin', f)));
  const files = ['app.css', 'app.js', 'app.webmanifest', 'icon-192.png', 'icon-512.png'];
  const hash = createHash('sha256');
  for (const f of files) hash.update(read(join(here, f)));
  write(join(here, 'sw.js'), source('sw.js').replace('ASSET_DIGEST', hash.digest('hex').slice(0, 16)));
  for (const f of [
    ...files,
    'sw.js',
    'index.php',
    '.htaccess',
    ...(student ? ['icon.png', 'icon@2x.png', 'icon@3x.png'] : adminFiles),
  ]) {
    write(join(out, f), read(join(here, f)));
  }
}
