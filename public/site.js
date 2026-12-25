const nav = document.querySelector('.nav');
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav?.open) {
    nav.open = false;
    nav.querySelector('summary').focus();
  }
});
document.addEventListener('click', e => {
  if(nav && !nav.contains(e.target)) nav.open=false;
});
const frame = document.querySelector('.finder img');
for(const choice of document.querySelectorAll('.choice')){
  for(const name of ['mouseenter','focus']) choice.addEventListener(name,()=>{
    frame.src=choice.dataset.frame;
  });
}
for(const film of document.querySelectorAll('[data-film]')){
  film.addEventListener('click',e=>{
    if(!window.HTMLDialogElement || e.ctrlKey || e.metaKey)return;
    e.preventDefault();
    const modal=document.createElement('dialog');
    const el=document.documentElement.lang==='el';
    const close=document.createElement('button');
    close.textContent=el?'Κλείσιμο ×':'Close ×';
    close.onclick=()=>modal.close();
    const play=document.createElement('button');
    play.className='btn';
    play.textContent=el?'Σύνδεση με YouTube και αναπαραγωγή':'Connect to YouTube and play';
    const info=document.createElement('p');
    info.textContent=el?'Η αναπαραγωγή κοινοποιεί τη διεύθυνση IP σου στο YouTube.':'Playing this video shares your IP address with YouTube.';
    const alt=document.createElement('a');
    alt.href=film.href;
    alt.className='line';
    alt.textContent=el?'Άνοιγμα στο YouTube →':'Open on YouTube →';
    play.onclick=()=>{
      const video=document.createElement('iframe');
      video.title=film.textContent;
      video.src='https://www.youtube-nocookie.com/embed/'+film.dataset.film+'?autoplay=1';
      video.allow='autoplay; fullscreen';
      video.referrerPolicy='strict-origin-when-cross-origin';
      play.replaceWith(video);
      info.remove();
    };
    modal.append(close,info,play,alt);
    document.body.append(modal);
    modal.onclose=()=>modal.remove();
    modal.showModal();
  });
}
const tube=document.querySelector('#tube');
if(tube && 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches &&
  !navigator.connection?.saveData && (navigator.hardwareConcurrency||4)>=4){
  const loader=new IntersectionObserver(([entry])=>{
    if(entry.isIntersecting){
      loader.disconnect();
      import('/tube.js').then(m=>m.mount(tube)).catch(()=>tube.classList.remove('painted'));
    }
  });
  loader.observe(tube);
}
