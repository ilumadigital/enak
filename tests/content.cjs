// Run with Node 20+ from the project root. Optional private manifest stays outside Git.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const demo={entries:[
  {id:123,kind:'article',date:'2026-01-01',title:'Title <bad>',target:'tips',body:'## Intro\nHello **there** {{media:77}}',lang:'el',status:'publish',cover:77},
  {id:124,kind:'page',date:'2026-01-01',title:'Academy',target:'academy',body:'One short paragraph',lang:'el',status:'publish'},
],media:[{id:77,title:'img',path:'demo/cover.jpg',site:true}]};
const {entries,media}=process.argv[2]?JSON.parse(fs.readFileSync(process.argv[2])):demo;
const published=entries.filter(d=>d.status==='publish'&&d.kind!=='job').sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id);
const data={entries:published.map(d=>({...d,posted:d.date,original:decodeURIComponent(d.source||''),intro:d.kind==='page'?d.body:null,body:undefined})),media:media.map(m=>({...m,mime:m.path.endsWith('.pdf')?'application/pdf':'image/jpeg'}))};
const html=fs.readFileSync('index.html','utf8');
assert.equal(html,fs.readFileSync('public/index.html','utf8'));
assert(!html.includes('/wp-content/uploads/'));
assert(html.includes("img-src 'self' data: blob:;"));
assert(html.includes('<link rel="icon" href="/content.php?media=9751">'));
assert(html.includes('<noscript><img class="background" src="/content.php?media=8017"'));
const source=html.split('<script>').at(-1).split('</script>')[0];
const context=vm.createContext({document:{querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({dataset:{}}),head:{append(){}}},
  matchMedia:()=>({matches:true}),location:{protocol:'https:'},AbortSignal,URLSearchParams,console,
  fetch:async url=>({ok:true,json:async()=>url.includes('entry=')?entries.find(d=>d.id===Number(url.split('=')[1])):data})});
const run=code=>vm.runInContext(code,context);
run(source.slice(0,source.indexOf("document.addEventListener('click', (e) => {")));
(async()=>{
assert.equal(run('stories.length'),46);
// The site must resolve every layout image without a catalog (including during an outage).
function imagesIn(markup) {
  const urls=[...markup.matchAll(/<img [^>]*?src="([^"]*)"/g)].map(m=>m[1]);
  assert(urls.length);
  for(const url of urls) assert.match(url,/^\/content\.php\?media=[1-9]\d*$/);
  return urls;
}
function checkSiteImages(){
  const home=run('homeView()');
  assert(home.includes('<video class="background" poster="/media/enak-hero.jpg" muted loop playsinline'));
  const gear=run('equipmentSection()');
  assert(home.includes(gear));
  const assets=[...gear.matchAll(/<img [^>]*?src="([^"]*)"/g)].map(m=>m[1]);
  assert.deepEqual([...new Set(assets)].sort(),['/media/gear/binoculars.jpg','/media/gear/kit.webp','/media/gear/tube.webp']);
  for(const name of assets) assert(fs.readFileSync('.'+name).equals(fs.readFileSync('public'+name)));
  // A file can exist on disk but still hit the final deny rule on the server.
  for (const root of ['.', 'public']) {
    const config=fs.readFileSync(root+'/.htaccess','utf8');
    const rules=[...config.matchAll(/^RewriteRule\s+(\S+)\s+(\S+)\s+(\[.*?\])/gm)];
    const route=url=>rules.find(([,pattern])=>new RegExp(pattern).test(url.slice(1)))?.slice(2);
    for (const url of new Set(assets)) assert.deepEqual(route(url),['-','[L]'],root+url);
    for (const url of ['/media/gear/other.webp','/media/gear/kit.webp.bak','/media/gear/'])
      assert.deepEqual(route(url),['-','[F]'],root+url);
  }
  imagesIn(home.replace(gear,''));
  assert.equal(run('logo'),'/content.php?media=9751');
  const gallery=imagesIn(run('filter="all";galleryGrid()'));
  assert.equal(gallery.length,84);
  assert.equal(new Set(gallery).size,84);
  assert.equal(new Set(imagesIn(run('teamPage()'))).size,12);
  assert.equal(new Set(imagesIn(run('bookPage()'))).size,5);
  assert.equal(imagesIn(run('page="videos";mediaGrid()')).length,41);
  imagesIn(run('schoolIds.map(id=>schoolPage(id)).join("")'));
  assert(run('pdfs.slice(0,5).every(url=>url.startsWith("/content.php?media="))'));
  assert.equal(run('imageUrl("https://example.org/photo.jpg")'),run('heroImg'));
}
checkSiteImages();
const fetchContent=context.fetch;
context.fetch=async()=>{throw Error('offline')};
await run('loadContent()');
assert.equal(run('stories.length'),46);
checkSiteImages();
context.fetch=fetchContent;
await run('loadContent()');
checkSiteImages();
if(process.argv[2]) assert.equal(run("sampleStories.filter((s,i)=>!currentStory(String(i))).length"),0);
for(const lang of ['el','en']){
  run('en='+String(lang==='en')+';selectStories();page="news";filter="all";');
  if(process.argv[2]) assert.equal(run("currentStory('0').lang"),lang);
  const posts=published.filter(x=>x.kind==='article'&&x.lang===lang);
  assert.equal(run('stories.length'),posts.length);
  const grid=run('mediaGrid()');
  if(posts.length) imagesIn(grid);
  for(const d of posts){
    assert(grid.includes('post/wp-'+d.id));
    const key=JSON.stringify('wp-'+d.id);
    assert(run('part='+key+'; otherPage("post")').includes('native-copy'));
    context.box={isConnected:true};
    await run('loadBody(currentStory(part),box)');
    const body=context.box.innerHTML;
    if(!process.argv[2]){
      assert.equal(imagesIn(body)[0],'/content.php?media=77');
      assert(imagesIn(grid).includes('/content.php?media=77'));
    }
    assert(body.length>0 && !/\{\{media:|<script|<iframe|onerror=|<style|javascript:|enak\.gr\/wp-content\/uploads/.test(body),d.id);
    assert.equal((body.match(/<img | download>/g)||[]).length,(d.body.match(/\{\{media:/g)||[]).length);
  }
  for(const d of published.filter(x=>x.kind==='page'&&x.lang===lang)){
    assert(d.body.length<=240 && !/[<>\n]/.test(d.body));
    const html=run('page='+JSON.stringify(d.target)+';schools[page]?schoolPage(page):infoPage(page)');
    assert(html.includes(d.body),d.target);
    if(['pool','beach','aid','swim'].includes(d.target)) assert(html.includes('id="booking"'));
  }
  checkSiteImages();
}
assert(!run('formatArticle("<img onerror=alert()> [bad](javascript:alert()) **ok**",()=> "")').match(/<img|<a /));
console.log('PASS',published.length,'entries, native site images, inline media, legacy routes, booking, escaping and fallback');
})().catch(err=>{console.error(err);process.exit(1)});
