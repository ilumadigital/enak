// Run with Node 20+ from the project root. Optional private manifest stays outside Git.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const demo={entries:[
  {id:123,kind:'article',date:'2026-01-01',title:'Title <bad>',target:'tips',body:'## Intro\nHello **there** {{media:77}}',lang:'el',status:'publish',cover:77},
  {id:124,kind:'page',date:'2026-01-01',title:'Academy',target:'academy',body:'One short paragraph',lang:'el',status:'publish'},
],media:[{id:77,title:'img',path:'2021/12/a-89.jpg',site:true}]};
const {entries,media}=process.argv[2]?JSON.parse(fs.readFileSync(process.argv[2])):demo;
const published=entries.filter(d=>d.status==='publish'&&d.kind!=='job').sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id);
const data={entries:published.map(d=>({...d,posted:d.date,original:decodeURIComponent(d.source||''),intro:d.kind==='page'?d.body:null,body:undefined})),media:media.map(m=>({...m,mime:m.path.endsWith('.pdf')?'application/pdf':'image/jpeg'}))};
const source=fs.readFileSync('index.html','utf8').split('<script>').at(-1).split('</script>')[0];
const context=vm.createContext({document:{querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({dataset:{}}),head:{append(){}}},
  matchMedia:()=>({matches:true}),location:{protocol:'https:'},AbortSignal,URLSearchParams,console,
  fetch:async url=>({ok:true,json:async()=>url.includes('entry=')?entries.find(d=>d.id===Number(url.split('=')[1])):data})});
const run=code=>vm.runInContext(code,context);
run(source.slice(0,source.indexOf("document.addEventListener('click', (e) => {")));
(async()=>{
assert.equal(run('stories.length'),46);
assert(run('homeView()').includes('2021/12/a-89.jpg'));
await run('loadContent()');
if(process.argv[2]) assert.equal(run("sampleStories.filter((s,i)=>!currentStory(String(i))).length"),0);
for(const lang of ['el','en']){
  run('en='+String(lang==='en')+';selectStories();page="news";filter="all";');
  if(process.argv[2]) assert.equal(run("currentStory('0').lang"),lang);
  const posts=published.filter(x=>x.kind==='article'&&x.lang===lang);
  assert.equal(run('stories.length'),posts.length);
  const grid=run('mediaGrid()');
  for(const d of posts){
    assert(grid.includes('post/wp-'+d.id));
    const key=JSON.stringify('wp-'+d.id);
    assert(run('part='+key+'; otherPage("post")').includes('native-copy'));
    context.box={isConnected:true};
    await run('loadBody(currentStory(part),box)');
    const body=context.box.innerHTML;
    assert(body.length>0 && !/\{\{media:|<script|<iframe|onerror=|<style|javascript:|enak\.gr\/wp-content\/uploads/.test(body),d.id);
    assert.equal((body.match(/<img | download>/g)||[]).length,(d.body.match(/\{\{media:/g)||[]).length);
  }
  for(const d of published.filter(x=>x.kind==='page'&&x.lang===lang)){
    assert(d.body.length<=240 && !/[<>\n]/.test(d.body));
    const html=run('page='+JSON.stringify(d.target)+';schools[page]?schoolPage(page):infoPage(page)');
    assert(html.includes(d.body),d.target);
    if(['pool','beach','aid','swim'].includes(d.target)) assert(html.includes('id="booking"'));
  }
  if(process.argv[2]){
    assert(!run('homeView()').includes('enak.gr/wp-content/uploads/'));
    assert(!run('infoPage("certificates")').includes('enak.gr/wp-content/uploads/'));
    assert(!run('teamPage()').includes('enak.gr/wp-content/uploads/'));
  }
}
assert(!run('formatArticle("<img onerror=alert()> [bad](javascript:alert()) **ok**",()=> "")').match(/<img|<a /));
console.log('PASS',published.length,'entries, inline media, legacy routes, booking, escaping and fallback');
})().catch(err=>{console.error(err);process.exit(1)});
