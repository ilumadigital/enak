// The static preview remains usable without the PHP installation.
const cmsFiles = new Map(), cmsPaths = new Map(), cmsStories = new Map(), cmsIntros = new Map();
const sampleStories = stories.slice();
const fileUrl = id => '/content.php?media=' + Number(id);
const localAsset = url => cmsPaths.get(url) || url;
const introText = (key, fallback) => esc(cmsIntros.get((en ? 'en/' : 'el/') + key) || fallback);
const storyPath = (s,i) => 'post/' + (s.id ? 'wp-' + s.id : i);
function selectStories() {
  const list = [...cmsStories.values()].filter(s => s.lang === (en ? 'en' : 'el'));
  stories.splice(0, stories.length, ...(cmsStories.size ? list : sampleStories));
}
function currentStory(key) {
  const translated = s => {
    if (!s || s.lang === (en ? 'en' : 'el')) return s;
    return cmsStories.get(s.peer) || s;
  };
  if (key.startsWith('wp-')) return translated(cmsStories.get(Number(key.slice(3))));
  if (!/^\d+$/.test(key)) return null;
  if (!cmsStories.size) return sampleStories[Number(key)];
  const url = sampleStories[Number(key)]?.url;
  return translated([...cmsStories.values()].find(s => s.original === url));
}
function nativeArticle(s) {
  const others = stories.map((item,i) => i).filter(i => stories[i].id !== s.id).slice(0,3);
  return cover(L(s.cat),esc(s.name),s.pic,s.date) +
    '<article class="wrap reading pad"><div class="native-copy" aria-live="polite">' +
    t('Φόρτωση άρθρου…','Loading article…') + '</div>' + rowLinks([s.cat,'news']) + '</article>' +
    (others.length ? '<section class="wrap pad">' + head(mark(),t('Διάβασε επίσης','More stories')) + newsGrid(others) + '</section>' : '');
}
async function loadBody(s,box) {
  try {
    const r = await fetch('/content.php?entry=' + s.id,{signal:AbortSignal.timeout(12000)});
    if (!r.ok) throw Error();
    const doc = await r.json();
    if (!box.isConnected || Number(doc.id) !== s.id) return;
    box.innerHTML = formatArticle(doc.body,(id,safe) => {
      const m = cmsFiles.get(id);
      if (!m) return '';
      return m.mime.startsWith('image/') ? img(fileUrl(id),m.alt || m.title) :
        '<a href="' + fileUrl(id) + '" download>' + safe(m.title) + '</a>';
    });
    const description = document.createElement('meta');
    description.name = 'description'; description.content = doc.seo || s.excerpt;
    description.dataset.article = 'true'; document.head.append(description);
  } catch {
    box.innerHTML = '<p>' + t('Το άρθρο δεν φορτώθηκε.','Unable to load this article.') + '</p>' +
      link('post/wp-' + s.id,t('Δοκίμασε ξανά','Try again'),'line');
  }
}
async function loadContent() {
  try {
    const response = await fetch('/content.php',{signal:AbortSignal.timeout(3000)});
    if (!response.ok) return;
    const data = await response.json();
    for (const m of data.media) {
      cmsFiles.set(Number(m.id),m);
      for (const path of [m.path,m.alias]) if (path) cmsPaths.set(uploads + path,fileUrl(m.id));
    }
    for (const d of data.entries) {
      if (d.kind === 'page') cmsIntros.set(d.lang + '/' + d.target,d.intro);
      if (d.kind !== 'article' || !newsCategories.includes(d.target)) continue;
      const coverId = Number(d.cover);
      cmsStories.set(Number(d.id),{
        id:Number(d.id), peer:Number(d.peer), lang:d.lang, name:d.title, cat:d.target, date:d.posted.split('-').reverse().join('/'),
        pic:cmsFiles.has(coverId) ? fileUrl(coverId) : 44, excerpt:d.excerpt, tags:d.tags, original:d.original,
      });
    }
    const favicon = document.querySelector('link[rel=icon]');
    if (favicon) favicon.href = localAsset(logo);
  } catch { /* Use the original build if the CMS is unavailable. */ }
}
