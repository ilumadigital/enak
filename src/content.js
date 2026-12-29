// The static preview remains usable without the PHP installation.
const cmsFiles = new Map(), cmsStories = new Map(), cmsIntros = new Map();
const sampleStories = stories.slice();
const introText = (key, fallback) => esc(cmsIntros.get((en ? 'en/' : 'el/') + key) || (Object.hasOwn(courseIntroductions,key) && tr(courseIntroductions[key])) || fallback);
const storyPath = (s,i) => 'post/' + (s.id ? 'wp-' + s.id : i);
function selectStories() {
  const list = [...cmsStories.values()].filter(s => !editionURLs.has(s.original) && s.lang === (en ? 'en' : 'el'));
  stories.splice(0, stories.length, ...(hasCMSArchive() ? list : sampleStories));
}
const hasCMSArchive=()=>[...cmsStories.values()].some(s=>!editionURLs.has(s.original));
function currentStory(key) {
  if(Object.hasOwn(edition,key))return editionStory(key);
  const translated = s => {
    if (!s || s.lang === (en ? 'en' : 'el')) return s;
    return cmsStories.get(s.peer) || s;
  };
  if (key.startsWith('wp-')) return translated(cmsStories.get(Number(key.slice(3))));
  if (!/^\d+$/.test(key)) return null;
  if (!hasCMSArchive()) return sampleStories[Number(key)];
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
    if(box.classList?.contains('edition-copy'))pageMetadata();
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
    }
    for (const d of data.entries) {
      applyChapter(d);
      if (d.kind === 'page') cmsIntros.set(d.lang + '/' + d.target,d.intro);
      if (d.kind !== 'article' || !newsCategories.includes(d.target)) continue;
      const coverId = Number(d.cover);
      cmsStories.set(Number(d.id),{
        id:Number(d.id), peer:Number(d.peer), lang:d.lang, name:d.title, cat:d.target, date:d.posted.split('-').reverse().join('/'),
        pic:cmsFiles.get(coverId)?.mime?.startsWith('image/') ? fileUrl(coverId) : editionURLs.has(d.original)?(d.target==='training'?65:41):44, excerpt:d.excerpt, tags:d.tags, original:d.original,
      });
    }
    tuition=loadCatalogue();
  } catch { /* Use the original build if the CMS is unavailable. */ }
}

let journalSource;
async function readJournal(box) {
  const idx=Number(box.dataset.story);
  try {
    journalSource??=new Response(
      new Blob([Uint8Array.from(atob(packedArchive),c=>c.charCodeAt(0))]).stream()
        .pipeThrough(new DecompressionStream('gzip'))
    ).json();
    const pair=(await journalSource)[idx];
    if (!box.isConnected) return;
    const lang=en&&pair.en?'en':'el', doc=pair[lang];
    const label=t('Από το αρχείο της ΕΝΑΚ','From the ENAK archive')+' · '+stories[idx].date;
    box.innerHTML=eye(label)+'<p class="notice">'+
      t('Το κείμενο αποτυπώνει την εποχή της δημοσίευσης. Έλεγξε τις σημερινές απαιτήσεις, προθεσμίες και οδηγίες ασφάλειας με τους αρμόδιους φορείς.',
        'This text reflects its original publication date. Confirm current requirements, dates and safety advice with the relevant authorities.')+'</p>'+
      (en&&!pair.en?'<p>The full archived text is available in Greek.</p>':'')+
      '<div lang="'+lang+'"><h2>'+esc(doc.title)+'</h2>'+join(doc.lines,s=>{
        if (s.startsWith('# ')) return '<h3>'+esc(s.slice(2))+'</h3>';
        return '<p>'+esc(s)+'</p>';
      })+'</div>'+
      (doc.links.length?fold(t('Παραπομπές άρθρου','Article references'),
        join(doc.links,(url,i)=>'<p>'+ext(url,(i+1)+' · '+esc(new URL(url).hostname))+'</p>')):'');
  } catch {
    if (box.isConnected) box.innerHTML=onAcademyDomain?more('contact'):
      ext(stories[idx].url,t('Άρθρο στο enak.gr','Article on enak.gr'));
  }
}
