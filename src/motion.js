// Four seconds of original, silent footage. The build inlines the clip for file:// previews.
const tideSource = 'data:video/mp4;base64,/*TIDE*/';

function waterScene() {
  return `<section class="water"><div class="water-stage">
    ${img(49, '', 'drill')}
    <video muted playsinline preload="none" disablepictureinpicture aria-hidden="true"></video>
    <div class="wrap water-copy">
      ${eye(t('Μέσα στην εκπαίδευση', 'Inside the training'))}
      <h2><span class="motto">${t('Κάθε ανάσα<br>μετράει', 'Every breath<br>counts')}<i>.</i></span>
      <span class="water-mark">${mark()}<i>.</i></span></h2>
      <div class="water-actions">${play(22, 'Ocean Heroes')}${btn('scroll:equipment', t('Συνέχεια', 'Continue') + icon('down'), 'skip-water')}</div>
    </div><div class="water-line" aria-hidden="true"></div>
  </div></section>`;
}
function instructorStrip() {
  const controls = join(['prev', 'next'], (direction, i) =>
    btn(
      'instructors:' + direction,
      icon(direction),
      'round',
      'aria-controls="teachers" aria-label="' +
        (i
          ? t('Επόμενος εκπαιδευτής', 'Next instructor')
          : t('Προηγούμενος εκπαιδευτής', 'Previous instructor')) +
        '"',
    ),
  );
  return `<section class="wrap instructors"><div class="faculty-head"><h2>${t('Οι εκπαιδευτές', 'Instructors')}</h2>
   <div>${more('team', t('Όλη η ομάδα', 'Full team'))}${controls}</div></div>
   <div class="faculty-list" id="teachers">${join(people.slice(3), (row, i) =>
     btn(
       'person:' + (i + 3),
       img(uploads + portraits[i + 3]) +
         '<span><strong>' +
         esc(row[+en]) +
         '</strong><small>' +
         esc(row[2 + Number(en)]) +
         '</small></span>',
       'faculty',
     ),
   )}</div>
   </section>`;
}
function moveFaculty(dir) {
  const rail = $('#teachers');
  const delta = rail.children[1].offsetLeft - rail.firstElementChild.offsetLeft;
  const end = rail.scrollWidth - rail.clientWidth;
  const pos = Math.round(rail.scrollLeft / delta);
  const left =
    dir === 'prev'
      ? rail.scrollLeft < 2
        ? end
        : (pos - 1) * delta
      : rail.scrollLeft >= end - 2
        ? 0
        : (pos + 1) * delta;
  rail.scrollTo({ left, behavior: reduce.matches ? 'instant' : 'smooth' });
}

function mountMotion() {
  if (reduce.matches || navigator.connection?.saveData || !window.IntersectionObserver) return;
  const listeners = new AbortController();
  const opts = { passive: true, signal: listeners.signal };
  const targets = $$(
    '.section-title, .cards>article, .instructors, .staff, .pagetitle, .date, .facts, .story, .gear figure',
    content,
  );
  // A reveal does not hide content from keyboard or anchor navigation.
  const watcher = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        watcher.unobserve(target);
        if (!target.animate || target.getBoundingClientRect().bottom <= 0) continue;
        const order = target.matches('.cards>article,.date,.story')
          ? [...target.parentNode.children].indexOf(target) % 3
          : 0;
        target.animate(
          [
            { opacity: 0.23, transform: 'translateY(25px)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 670, delay: order * 65, easing: 'cubic-bezier(.2,.72,.24,1)', fill: 'backwards' },
        );
      }
    },
    { rootMargin: '0px 0px -3% 0px' },
  );
  for (const el of targets) watcher.observe(el);
  const hero = $('.hero,.school-top .cover', content),
    photo = hero && $('.background', hero);
  const strap = $('.strap', content);
  const water = $('.water'),
    video = water && $('video', water);
  let frame = 0,
    seek = 0,
    last = -1,
    prefetch;
  const clamp = (x) => Math.min(1, Math.max(0, x));
  function request() {
    if (!frame) frame = requestAnimationFrame(scrollScene);
  }
  function seekFrame() {
    if (video.readyState < 1 || video.seeking || !Number.isFinite(video.duration)) return;
    const destination = Math.min(video.duration - 1 / 24, seek * video.duration);
    if (Math.abs(video.currentTime - destination) >= 1 / 48) video.currentTime = destination;
  }
  function scrollScene() {
    frame = 0;
    if (photo && scrollY < hero.offsetHeight + innerHeight) {
      const y = clamp(scrollY / hero.offsetHeight);
      photo.style.transform = 'translate3d(0,' + y * 13 + '%,0) scale(' + (1 + y * 0.055) + ')';
      if (strap) strap.style.transform = 'scaleY(' + clamp(0.19 + y * 3.6) + ')';
    }
    if (!water) return;
    const r = water.getBoundingClientRect(),
      height = water.firstElementChild.offsetHeight;
    const p = clamp(-r.top / Math.max(1, r.height - height));
    if (last === p) return;
    last = p;
    const exit = clamp((p - 0.38) / 0.19),
      enter = clamp((p - 0.48) / 0.25);
    const still = clamp((p - 0.74) / 0.26);
    const style = water.style;
    style.setProperty('--drift', String(p));
    style.setProperty('--exit', String(exit));
    style.setProperty('--enter', String(enter));
    style.setProperty('--still', String(still));
    seek = clamp(p * 1.12);
    seekFrame();
  }
  if (water) {
    water.classList.add('scrub');
    video.addEventListener('loadedmetadata', seekFrame, opts);
    video.addEventListener(
      'loadeddata',
      () => {
        water.classList.add('decoded');
        seekFrame();
      },
      opts,
    );
    video.addEventListener('seeked', seekFrame, opts);
    video.addEventListener('error', () => water.classList.remove('decoded'), opts);
    prefetch = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        prefetch.disconnect();
        video.muted = true;
        video.preload = 'auto';
        video.src = tideSource;
      },
      { rootMargin: '100% 0px' },
    );
    prefetch.observe(water);
  }
  if (hero || water) {
    addEventListener('scroll', request, opts);
    addEventListener('resize', request, opts);
    request();
  }
  return () => {
    listeners.abort();
    watcher.disconnect();
    prefetch?.disconnect();
    cancelAnimationFrame(frame);
    if (video?.hasAttribute('src')) {
      video.removeAttribute('src');
      video.load();
    }
    water?.classList.remove('scrub', 'decoded');
    photo?.style.removeProperty('transform');
    strap?.style.removeProperty('transform');
  };
}
