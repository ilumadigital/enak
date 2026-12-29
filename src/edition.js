// Keep the historical WordPress IDs and the numeric archive routes stable.
const editionURLs=new Set(Object.values(edition).flatMap(pair=>Object.values(pair).map(a=>a.url)));
function editionStory(key){
 if (!Object.hasOwn(edition,key)) return null;
 const a=edition[key][en?'en':'el'];
 const edited=[...cmsStories.values()].find(s=>s.original===a.url&&s.lang===(en?'en':'el'));
 return {...a,name:a.title,cat:a.category,date:a.posted.split('-').reverse().join('/'),pic:fileUrl(a.cover),...edited};
}
function editionCards(search=false){
 return join(['water','health'],key=>{
  const a=editionStory(key);
  if ((!search&&filter!=='all'&&filter!==a.cat)||!matches([a.name,a.description,a.tags,a.keyphrase].join(' ')))return '';
  return search?link('post/'+key,esc(a.name)+icon('right')):
    link('post/'+key,img(a.pic,a.alt)+'<small>'+L(a.cat)+'　 /　'+a.date+'</small><h3>'+esc(a.name)+'</h3>','story');
 });
}
function editionRoute(){
 const slug=location.pathname.replace(/^\/|\/$/g,'');
 for(const [key,pair] of Object.entries(edition)){
  if(![pair.el.slug,pair.en.slug].includes(slug))continue;
  if(location.hash.startsWith('#/')){
   history.replaceState(null,'','/'+location.hash);
   return '';
  }
  const english=slug===pair.en.slug&&(pair.en.slug!==pair.el.slug||new URLSearchParams(location.search).get('lang')==='en');
  return (english?'en/':'')+'post/'+key;
 }
 return '';
}
function editionPage(a){
 return `<section class="cover edition-cover">${img(a.pic,a.alt,'background',true)}<div class="wrap">${eye(L(a.cat))}
 <h1>${esc(a.name)}</h1><p>${esc(a.author)} · ${esc(a.date)}</p></div></section>
 <article class="wrap reading pad"><div class="edition-copy${a.id?' native-copy':''}">${formatArticle(a.body,()=> '')}</div>
 ${rowLinks([a.cat,'news',part==='health'?'shoreDocs':'aid','contact'])}</article>`;
}
function articleLinks(box){
 for(const anchor of $$('a[href^="https://enak.gr/"]',box)){
  const slug=decodeURIComponent(new URL(anchor.href).pathname).slice(1,-1);
  const target=slug==='registration'?slug:Object.hasOwn(legacy,slug)?legacy[slug].replace(/^en\//,''):'';
  if(target==='shop')anchor.href='https://shop.enak.gr/';
  else if(target)anchor.href='#/'+(en?'en/':'')+target;
 }
}
function pageMetadata(){
 $$('[data-page-meta]',document.head).forEach(n=>n.remove());
 const add=(tag,attrs,body='')=>{
  const el=document.createElement(tag);
  el.dataset.pageMeta='';
  for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
  el.textContent=body;
  document.head.append(el);
 };
 const a=page==='post'?editionStory(part):null;
 if(a){
  document.title=a.id?a.name+' — '+mark():a.seoTitle;
  add('link',{rel:'canonical',href:a.url});
  for (const [lang,translation] of Object.entries(edition[part]))
   add('link',{rel:'alternate',hreflang:lang,href:translation.url});
  const metadata={title:a.id?a.name:a.ogTitle,description:a.excerpt||a.ogDescription,type:'article',url:a.url,locale:t('el_GR','en_GB'),
    image:new URL(imageUrl(a.pic),'https://enak.gr/').href,'image:alt':a.alt};
  for(const [key,value] of Object.entries(metadata))add('meta',{property:'og:'+key,content:value});
  articleLinks($('.edition-copy'));
 }
 const description=a?(a.excerpt||a.description):$('.school-top .cover p, .home-lead p, .pagetitle p, .cover p',content)?.textContent;
 if(description&&!a?.id)add('meta',{name:'description',content:description});
 const faq=[];
 const question=(q,answer)=>{
  if(q&&answer)faq.push({'@type':'Question',name:q.trim(),acceptedAnswer:{'@type':'Answer',text:answer.trim()}});
 };
 for(const el of $$('.school-extract details, .faq details, .narrow > details',content))
  question($('summary',el).textContent,$('div',el)?.textContent);
 for(const h of $$('.edition-copy h3',content)){
  if(/[;?]$/.test(h.textContent)&&h.nextElementSibling?.matches('p'))question(h.textContent,h.nextElementSibling.textContent);
 }
 const schema=data=>add('script',{type:'application/ld+json'},JSON.stringify({'@context':'https://schema.org',...data}).replaceAll('<','\\u003c'));
 if(faq.length)schema({'@type':'FAQPage',mainEntity:faq});
 if(courseCopy(page))schema({'@type':'Course',name:$('h1',content).textContent,description,provider:{'@type':'Organization',name:title(),url:'https://enak.gr/'}});
 if(a)schema({'@type':'Article',headline:a.name,datePublished:a.posted,inLanguage:en?'en':'el',mainEntityOfPage:a.url,author:{'@type':'Person',name:a.author.split(' – ')[0]}});
}
