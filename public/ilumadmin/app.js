'use strict';
const menu = document.querySelector('#menu');
menu?.addEventListener('click', () => {
  const active = menu.getAttribute('aria-expanded') !== 'true';
  menu.setAttribute('aria-expanded', String(active));
  menu.textContent = active ? 'Κλείσιμο' : 'Μενού';
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && menu?.getAttribute('aria-expanded') === 'true') {
    menu.click();
    menu.focus();
  }
});
document.getElementById('present')?.addEventListener('click', () => {
  document.querySelectorAll('fieldset input[value="present"]').forEach((r) => (r.checked = true));
});
document.querySelectorAll('form.confirm').forEach((f) =>
  f.addEventListener('submit', (event) => {
    if (!confirm('Να εφαρμοστεί η αλλαγή πρόσβασης;')) event.preventDefault();
  }),
);
document.querySelectorAll('table').forEach((table) => {
  const rows = Array.from(table.tBodies[0].rows);
  if (rows.length < 5) return;
  const search = document.createElement('input');
  search.type = 'search';
  search.className = 'search';
  search.placeholder = 'Αναζήτηση σε αυτή τη σελίδα';
  search.setAttribute('aria-label', search.placeholder);
  const normalize = (s) =>
    s.toLocaleLowerCase('el').normalize('NFD').replace(/\p{M}/gu, '').replaceAll('ς', 'σ');
  search.addEventListener('input', () => {
    for (const row of rows) row.hidden = !normalize(row.textContent).includes(normalize(search.value.trim()));
  });
  table.before(search);
});

// Pages share a script but register separate service workers and install identities.
const appRoot = location.pathname.startsWith('/myenak/') ? '/myenak/' : '/ilumadmin/';
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register(appRoot + 'sw.js', { scope: appRoot }).catch(() => {});
}
window.addEventListener('pageshow', (event) => {
  if (event.persisted) location.reload();
});
const thread = document.querySelector('.thread');
if (thread) thread.scrollTop = thread.scrollHeight;

// Preserve keyboard focus cues without drawing a ring on every touch or click.
document.addEventListener('pointerdown', () => document.documentElement.classList.add('pointer-mode'), true);
document.addEventListener(
  'keydown',
  (event) => {
    if (event.key === 'Tab' || event.key.startsWith('Arrow'))
      document.documentElement.classList.remove('pointer-mode');
  },
  true,
);
