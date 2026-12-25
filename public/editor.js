'use strict';
// The same restricted formatter is used by the staff preview and the public article.
function formatArticle(text, media) {
  const safe = (value) => String(value).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  function inline(line) {
    const tokens = /\{\{media:([1-9]\d{0,9})\}\}|\[([^\]\n]{1,600})\]\(((?:https?:\/\/|#\/|tel:|mailto:)[^\s()<>]{1,2000})\)|\*\*([^*\n]{1,2000})\*\*|\*([^*\n]{1,2000})\*/gi;
    let result = '', offset = 0;
    for (const match of line.matchAll(tokens)) {
      result += safe(line.slice(offset, match.index));
      const [raw, id, label, url, bold, italic] = match;
      if (id) result += media(Number(id), safe);
      else if (url) result += '<a rel="noopener noreferrer" href="' + safe(url) + '">' + safe(label.replaceAll('**','')) + '</a>';
      else result += bold ? '<strong>' + safe(bold) + '</strong>' : '<em>' + safe(italic) + '</em>';
      offset = match.index + raw.length;
    }
    return result + safe(line.slice(offset));
  }
  let out = '', list = false;
  for (const line of text.split(/\r?\n/).map(x => x.trim()).filter(Boolean)) {
    if (line.startsWith('- ')) {
      if (!list) out += '<ul>';
      list = true;
      out += '<li>' + inline(line.slice(2)) + '</li>';
      continue;
    }
    if (list) out += '</ul>';
    list = false;
    const h = /^(##|###) (.+)/.exec(line);
    out += h ? '<h' + h[1].length + '>' + inline(h[2]) + '</h' + h[1].length + '>' : '<p>' + inline(line) + '</p>';
  }
  return out + (list ? '</ul>' : '');
}

function enableEditor(form) {
  const body = form.elements.body, picker = form.querySelector('[data-picker]');
  if (!picker) return;
  const results = form.querySelector('[data-results]'), preview = form.querySelector('.cms-preview');
  function insert(text) {
    body.setRangeText(text,body.selectionStart,body.selectionEnd,'end');
    body.focus();
    preview.hidden = true;
  }
  form.querySelectorAll('[data-wrap]').forEach(button => button.onclick = () => {
    const token = button.dataset.wrap, selected = body.value.slice(body.selectionStart,body.selectionEnd) || 'Κείμενο';
    if (token === 'link') {
      const url = prompt('Διεύθυνση συνδέσμου','https://');
      if (url && /^(https?:\/\/|#\/|tel:|mailto:)/i.test(url)) insert('[' + selected + '](' + url + ')');
    } else insert(token === '**' ? '**' + selected + '**' : '\n' + token + selected + '\n');
  });
  const thumb = id => '/ilumadmin/?p=media&file=' + id;
  form.querySelector('[data-preview]').onclick = () => {
    preview.hidden = !preview.hidden;
    preview.innerHTML = formatArticle(body.value,id => '<a href="' + thumb(id) + '" target="_blank" rel="noopener">Media #' + id + '</a>');
    if (!preview.hidden) preview.scrollIntoView({block:'start'});
  };
  body.oninput = () => { preview.hidden = true; };
  let timer, sequence = 0;
  picker.oninput = () => {
    clearTimeout(timer);
    const seq = ++sequence;
    timer = setTimeout(async () => {
      try {
        const response = await fetch('/ilumadmin/?p=media&picker=1&q=' + encodeURIComponent(picker.value));
        const items = await response.json();
        if (seq !== sequence) return;
        results.replaceChildren();
        if (!items.length) results.textContent = 'Δεν βρέθηκε αρχείο.';
        for (const m of items) {
          const card = document.createElement('div'), id = Number(m.id);
          const action = (label, callback) => {
            const b = document.createElement('button');
            b.type = 'button'; b.className = 'link'; b.textContent = label; b.onclick = callback; card.append(b);
          };
          if (m.mime.startsWith('image/')) {
            const image = new Image();
            image.src = thumb(id); image.className = 'cms-thumb'; image.alt = m.alt;
            card.append(image);
            action('Κεντρική φωτογραφία', () => { form.elements.cover.value = id; });
          }
          card.append('#' + id + ' · ' + m.title);
          action('Στο κείμενο', () => insert('\n{{media:' + id + '}}\n'));
          results.append(card);
        }
      } catch { results.textContent = 'Η αναζήτηση δεν ολοκληρώθηκε. Δοκίμασε ξανά.'; }
    },250);
  };
  picker.onfocus = () => { if (!results.childElementCount) picker.oninput(); };
}
document.querySelectorAll('.cms-form').forEach(enableEditor);
