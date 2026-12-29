// Run from the repository root with Playwright and a local Chromium.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const path=require('node:path');
const fs=require('node:fs');
const articles=require('../src/edition.json');
const defaultCopy=require('../src/academy.json');
for(const file of ['index.html','ilumadmin/edition.json','ilumadmin/academy.json','ilumadmin/academy.php','ilumadmin/editor.php']){
 assert(fs.readFileSync(file).equals(fs.readFileSync('public/'+file)),file);
}
for(const [name,copy] of Object.entries(defaultCopy)){
 if(name.startsWith('copy'))assert.deepEqual(copy.el.map(r=>r[0]),copy.en.map(r=>r[0]),name);
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM || undefined});
 try{
  const p=await browser.newPage({locale:'el-GR',reducedMotion:'reduce'});
  const errors=[];
  p.setDefaultTimeout(7500);
  p.on('pageerror',e=>errors.push(e.message));
  await p.clock.setFixedTime(new Date('2026-12-29T13:00:00Z'));
  await p.route('**/*',r=>{
   const url=new URL(r.request().url());
   if(url.host!=='test.enak'||r.request().method()!=='GET') {errors.push(url.href);return r.abort();}
   if(url.pathname==='/content.php'&&!url.search)return r.fulfill({json:{entries:[],media:[]}});
   if(r.request().resourceType()==='document')return r.fulfill({path:path.resolve('index.html'),contentType:'text/html'});
   if(url.pathname==='/media/enak-hero.jpg')return r.fulfill({path:path.resolve('media/enak-hero.jpg')});
   return r.abort();
  });
  const go=route=>p.evaluate(route=>{
   history.replaceState(null,'','/#/'+route);render();skipIntro();
  },route);
  const act=key=>p.locator('[data-act="'+key+'"]').first().click();
  const text=sel=>p.locator(sel).innerText();
  const checkQuizOptions=async()=>{
   const options=p.locator('#quick-body .quiz-option');
   assert.equal(await options.count(),3);
   const check=async(option,state)=>{
    assert(await option.evaluate((el,state)=>{
     const white='rgb(255, 255, 255)';
     return el.matches(state)&&getComputedStyle(el).backgroundColor==='rgb(191, 30, 46)'&&
      ['b','small','svg'].every(sel=>getComputedStyle(el.querySelector(sel)).color===white);
    },state),state+' '+await option.innerText());
   };
   for(const option of await options.all()){
    await option.hover();
    await check(option,':hover');
   }
   await p.mouse.move(1,1);
   await p.locator('#quick-body h3').focus();
   for(const option of await options.all()){
    await p.keyboard.press('Tab');
    await check(option,':focus-visible');
   }
  };
  const snapshot=async(target,name)=>{
   if(!process.env.SEASON_IMAGES)return;
   await p.locator(target).first().screenshot({path:path.join(process.env.SEASON_IMAGES,name+'.png')});
  };
  await p.goto('https://test.enak/');
  await p.waitForFunction(()=>window.enakReady);
  await p.evaluate(()=>document.fonts.ready);
  // Check the actual copy and action boxes, including the space occupied by the
  // sticky purchase bar. A fixed-height background can hide overflowing text.
  for(const [width,height] of [[1520,711],[1901,889],[1366,625],[390,844],[320,568],[320,420],[568,320],[480,320]]){
   await p.setViewportSize({width,height});
   const failures=await p.evaluate(()=>{
    const bad=[];
    for(const prefix of ['','en/'])for(const key of ['pool','beach','aid','boat','swim','career','coverage','renew']){
     const route=prefix+key;
     history.replaceState(null,'','/#/'+route);render();skipIntro();
     const cover=$('.cover'),buy=$('.fixedbuy'),top=$('header').getBoundingClientRect().bottom;
     const bottom=buy&&buy.offsetWidth&&getComputedStyle(buy).visibility==='visible'
       ?buy.getBoundingClientRect().top:innerHeight;
     const edge=cover.getBoundingClientRect().bottom;
     if(edge>bottom+1)bad.push([route,'cover below viewport']);
     for(const el of $$('h1,p,a,button',cover)){
      const text=document.createRange();
      text.selectNodeContents(el);
      for(const box of [el.getBoundingClientRect(),text.getBoundingClientRect()]){
       if(!box.height||box.top<top-1||box.bottom>edge+1||box.left<0||box.right>innerWidth+1)
        bad.push([route,el.tagName,box.top,box.bottom,top,edge]);
      }
     }
    }
    return bad;
   });
   assert.deepEqual(failures,[],width+'x'+height+' '+JSON.stringify(failures));
  }
  for(const width of [360,390,768,1440]){
   await p.setViewportSize({width,height:844});
   for(const prefix of ['','en/']){
    const problems=await p.evaluate(prefix=>{
     const bad=[];
     const check=key=>{
      if(!document.querySelector('main h1')||document.querySelectorAll('main h1').length!==1)bad.push([key,'heading']);
      if(/undefined|NaN|\[object Object\]|\{\w+\}|EENAK|HLA Class/.test(content.textContent))bad.push([key,'copy']);
      if(document.documentElement.scrollWidth>innerWidth)bad.push([key,'overflow',document.documentElement.scrollWidth]);
      if($$('a[href^="tel:"]').some(a=>a.href!=='tel:+302109575470'))bad.push([key,'phone']);
      if($('footer a[href^="viber"]'))bad.push([key,'footer']);
      const schemas=$$('script[type="application/ld+json"]').map(s=>JSON.parse(s.textContent));
      if(schemas.filter(s=>s['@type']==='FAQPage').length>1)bad.push([key,'duplicate FAQ']);
      if(['beach','aid','pool'].includes(page)&&
        schemas.find(s=>s['@type']==='Course')?.description!==$('.cover p').textContent)bad.push([key,'course schema']);
     };
     for(const route of ['','team','municipal','beach','pool','aid','boat','swim','career','coverage','renew','registration','classes','post/water','post/health','news','contact','books']){
      history.replaceState(null,'','/#/'+prefix+route);render();check(route);
      if($$('.top-notice').length!==1||!$('#announcement .top-notice'))
       bad.push([route,'announcement placement']);
      if(route&&$('.cover')){
       const cover=$('.cover'),r=cover.getBoundingClientRect();
       // Only the bottom right corner of an interior hero should be cut away.
       const inside=(x,y)=>document.elementsFromPoint(x,y).includes(cover);
       if(!getComputedStyle(cover).clipPath.startsWith('polygon(')||getComputedStyle($('.background',cover)).objectFit!=='cover')
        bad.push([route,'hero crop']);
       if(r.top>=0&&r.bottom<=innerHeight&&(!inside(r.left+2,r.top+2)||!inside(r.right-2,r.top+2)||
          !inside(r.left+2,r.bottom-2)||inside(r.right-2,r.bottom-2)))bad.push([route,'wrong hero corner']);
      }
      if(['','team','beach','pool','aid','boat','swim'].includes(route)){
       const photos=$$('.faculty img,.staff img,.team-mini img').filter(el=>el.offsetWidth);
       if(!photos.length||route==='team'&&photos.length!==people.length)bad.push([route,'missing team photos']);
       for(const el of photos){
        const style=getComputedStyle(el);
        if(!style.clipPath.startsWith('polygon(')||style.objectFit!=='cover'||
           style.objectPosition!=='50% 50%'||Math.abs(el.offsetWidth-el.offsetHeight)>1)
          bad.push([route,'portrait crop',el.alt]);
       }
      }
      if(!route){
       if(scrollY!==0||$('#quick-body').contains(document.activeElement))bad.push('initial quiz focus');
       if($$('.path-grid article').length!==4)bad.push('paths');
       for(const [id,choices] of Object.entries({beach:['beachOnly','together'],pool:['regular','special'],aid:['greek','double']})){
        perform('quiz:'+id);check(id+' step');
        for(const choice of [...choices,'flexible']){
         perform('quiz:'+id+':'+choice);check(id+' '+choice);
         perform('quiz:');
        }
       }
      }
     }
     return bad;
    },prefix);
    assert.deepEqual(problems,[],width+' '+prefix+' '+JSON.stringify(problems));
   }
   if(width===360||width===1440){
    await go('');
    await snapshot('.path-grid','paths'+width);
    await snapshot('.quick-quiz','quiz'+width);
    await go('beach');
    await snapshot('.season-prices','fees'+width);
    await go('registration');
    await snapshot('.registration-choices','registration'+width);
   }
  }
  for(const prefix of ['','en/']){
   await go(prefix);
   assert((await p.locator('.trust a[href*="/local/reviews"]').first().getAttribute('href')).endsWith(prefix?'hl=en':'hl=el'));
   await checkQuizOptions();
   await act('quiz:beach');await checkQuizOptions();await act('quiz:beach:together');
   assert.match(await text('#quick-body'),/720[,.]00/);
   await act('quiz:');await act('quiz:pool');await checkQuizOptions();await act('quiz:pool:special');
   assert.match(await text('#quick-body'),/302[,.]00/);assert.match(await text('#quick-body'),/63[,.]00/);
   await act('quiz:');await act('quiz:aid');await checkQuizOptions();
   await p.locator('#announcement .top-notice').click();
   await p.waitForURL('https://test.enak/#/'+prefix+'registration');
   await p.waitForSelector('.registration-choices');
   assert.equal(await p.locator('input[name=course]').count(),prefix?4:6);
   await p.locator('input[data-offer=poolOnly]').check();
   await act('registerClass');
   assert.equal(await p.evaluate(()=>total()),41000);
   await p.selectOption('[data-change="discount:0"]','student');
   assert.equal(await p.evaluate(()=>total()),30200);
   assert.doesNotMatch(await text('#enrol'),/ταχυπλόου|speedboat|powerboat/i);
   await p.evaluate(()=>{basket=[];closePanel();});
   await go(prefix+'beach');
   await act('buy:beach:coastBoat:0');
   assert.equal(await p.evaluate(()=>total()),34000);
   assert.doesNotMatch(await text('#enrol'),/ταχυπλόου|speedboat|powerboat/i);
   await p.evaluate(()=>{basket=[];closePanel();});
  }
  await go('registration');
  await p.evaluate(()=>{addItem('pool','poolOnly',0);checkout(2);});
  assert.equal(await p.locator('[name=sport]').count(),0);
  await p.selectOption('[name=level]','sports');
  assert.equal(await p.locator('[name=sport][required]').count(),1);
  await p.selectOption('[name=level]','school');
  assert.equal(await p.locator('[name=sport]').count(),0);
  assert.equal(await p.locator('#selfie').getAttribute('capture'),'user');
  const upload=(selector,name,size=200)=>p.locator(selector).setInputFiles({name,mimeType:'image/'+name.split('.')[1],buffer:Buffer.alloc(size)});
  await upload('#photo','large.jpg',5*1024*1024+1);
  assert.equal(await p.evaluate(()=>photo),null);
  for(const name of ['sample.jpg','sample.png','sample.heic']){
   await upload(name.endsWith('heic')?'#selfie':'#photo',name);
   assert.equal(await p.evaluate(()=>photo.name),name);
   await act('dropPhoto');
   assert.equal(await p.evaluate(()=>photo),null);
  }
  await p.evaluate(()=>{basket=[];closePanel();});
  for(const [key,pair] of Object.entries(articles))for(const [lang,a] of Object.entries(pair)){
   await p.goto(a.url.replace('https://enak.gr','https://test.enak'));await p.waitForFunction(()=>window.enakReady);
   assert.equal(await p.title(),a.seoTitle);
   assert.equal(await text('h1'),a.title);
   assert.equal(await p.locator('[rel=canonical]').getAttribute('href'),a.url);
   assert.equal(await p.locator('html').getAttribute('lang'),lang);
   assert.equal(await p.locator('[property="og:title"]').getAttribute('content'),a.ogTitle);
   assert.equal(await p.locator('[property="og:description"]').getAttribute('content'),a.ogDescription);
   assert.equal(await p.locator('link[hreflang]').count(),2);
   assert((await text('.edition-copy')).length>4800);
   assert.doesNotMatch(await text('.edition-copy'),/\]\(https:|### |## |\*\*/);
   assert.equal(await p.locator('.edition-copy a[href^="https://enak.gr/"]').count(),0,key);
   await act('lang');
   await p.waitForFunction(lang=>document.documentElement.lang!==lang,lang);
   assert.equal(await text('h1'),pair[lang==='el'?'en':'el'].title);
   await go('');assert.equal(await p.locator('[rel=canonical]').count(),0);
  }
  for(const [utc,year,hat,holiday,beach] of [
   ['2026-12-31T21:59Z',2026,true,true,'2027-01-11'],
   ['2026-12-31T22:00Z',2027,true,true,'2027-01-11'],
   ['2027-01-06T22:00Z',2027,false,true,'2027-01-11'],
   ['2027-01-10T22:00Z',2027,false,false,'2027-01-11'],
   ['2027-01-11T22:00Z',2027,false,false,'2027-01-18'],
   ['2027-12-02T10:00Z',2027,true,false,'2027-12-06']]){
   await p.clock.setFixedTime(new Date(utc));await p.evaluate(()=>{tuition=loadCatalogue();render()});
   assert((await text('footer')).includes('Copyright '+year),utc);
   assert.equal(!!await p.locator('header .winter-cap').count(),hat,utc);
   assert.equal((await text('#announcement')).includes('11/01'),holiday,utc);
   assert.equal(await p.evaluate(()=>starts('beach')[0]),beach,utc);
  }
  assert.deepEqual(errors,[]);
  console.log('PASS bilingual campaign, quiz, fees, registration, articles, schema, Athens dates and layouts');
 } finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
