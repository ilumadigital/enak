const heroMedia = (hosted ? '/' : '') + 'media/';
// Seconds from the start of the trimmed film. Both crops share this timeline.
const heroCues = [
  [0, ['Γίνε<br>ναυαγοσώστης.', 'Become a<br>lifeguard.']],
  [5, ['Δούλεψε<br>στη θάλασσα.', 'Work by<br>the sea.']],
  [10, ['Το βλέμμα σου<br>σώζει ζωές.', 'A watchful eye<br>saves lives.']],
  [16.5, ['Δράσε<br>με σιγουριά.', 'Act with<br>confidence.']],
  [22, ['Μάθε δίπλα<br>σε ειδικούς.', 'Learn from<br>the experts.']],
  [27, ['Μια ομάδα.<br>Ένας σκοπός.', 'One team.<br>One purpose.']],
  [32.5, ['Γίνε<br>ναυαγοσώστης.', 'Become a<br>lifeguard.']],
  [38, ['Κάθε στιγμή<br>μετράει.', 'Every second<br>counts.']],
  [42.5, ['Κολύμπα<br>με σκοπό.', 'Swim with<br>purpose.']],
  [48, ['Ακτή ή πισίνα;<br>Εσύ επιλέγεις.', 'Beach or pool?<br>You choose.']],
  [54.5, ['Κλείσε θέση<br>στην ΕΝΑΚ.', 'Book your spot<br>at ENAK.']],
];

function mountHero() {
  const hero = $('.hero'),
    film = $('video', hero),
    headline = $('.hero-cue', hero),
    toggle = $('.hero-toggle', hero);
  const listeners = new AbortController();
  const opts = { signal: listeners.signal };
  let cue = heroCues[0], inView = !window.IntersectionObserver, failed = false;
  const conserve = () => reduce.matches || navigator.connection?.saveData;
  let paused = !!conserve();

  function showCue(time) {
    const next = heroCues.findLast(([start]) => time >= start);
    if (!next || next === cue) return;
    cue = next;
    headline.innerHTML = tr(cue[1]);
    if (!reduce.matches)
      headline.animate?.(
        [{ opacity: 0, transform: 'translateY(.16em)' }, { opacity: 1, transform: 'none' }],
        { duration: 490, easing: 'cubic-bezier(.2,.72,.24,1)' },
      );
  }
  function showControl() {
    toggle.hidden = failed;
    toggle.classList.toggle('paused', paused);
    toggle.setAttribute('aria-label', paused
      ? t('Αναπαραγωγή βίντεο', 'Play background video')
      : t('Παύση βίντεο', 'Pause background video'));
  }
  function release() {
    if (!film.hasAttribute('src')) return;
    film.removeAttribute('src');
    film.load();
  }
  function sync() {
    if (failed || paused || !inView || document.hidden || !intro.hidden || panel.open) {
      if (!film.paused) film.pause();
      return;
    }
    if (!film.hasAttribute('src')) {
      film.muted = true;
      film.src = heroMedia + (innerWidth <= innerHeight ? 'enak-mobile.mp4' : 'enak-hero.mp4');
    }
    if (film.paused) film.play().catch((err) => {
      if (err.name === 'AbortError' || opts.signal.aborted) return;
      paused = true;
      showControl();
    });
  }
  function preferenceChanged() {
    paused = !!conserve();
    if (paused) {
      release();
      showCue(0);
    }
    showControl();
    sync();
  }
  toggle.addEventListener('click', () => {
    paused = !paused;
    showControl();
    sync();
  }, opts);
  film.addEventListener('timeupdate', () => showCue(film.currentTime), opts);
  film.addEventListener('error', () => {
    failed = true;
    release();
    showCue(0);
    showControl();
  }, opts);
  document.addEventListener('visibilitychange', sync, opts);
  reduce.addEventListener?.('change', preferenceChanged, opts);
  const overlays = new MutationObserver(sync);
  overlays.observe(intro, { attributeFilter: ['hidden'] });
  overlays.observe(panel, { attributeFilter: ['open'] });
  const visibility = window.IntersectionObserver && new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    sync();
  });
  visibility?.observe(hero);
  showControl();
  sync();
  return () => {
    listeners.abort();
    overlays.disconnect();
    visibility?.disconnect();
    release();
  };
}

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
    </div>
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
   <div class="faculty-list" id="teachers">${join(people.slice(firstInstructor), (row, i) =>
     btn(
       'person:' + (i + firstInstructor),
       personImage(i + firstInstructor) +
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
  if (dir === 'prev') rail.prepend(rail.lastElementChild);
  else rail.append(rail.firstElementChild);
  if (!reduce.matches) rail.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 220 });
}

function mountMotion() {
  if (reduce.matches || navigator.connection?.saveData || !window.IntersectionObserver) return;
  const listeners = new AbortController();
  const opts = { passive: true, signal: listeners.signal };
  const targets = $$(
    '.section-title, .cards>article, .instructors, .staff, .pagetitle, .date, .facts, .story',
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
  };
}

// The rail lives entirely inside main. Each segment inherits its section's contrast,
// including when two backgrounds are visible at the same time.
function mountGuide() {
  if (!window.ResizeObserver) return;
  const guide = document.createElement('div');
  guide.className = 'home-guide';
  guide.setAttribute('aria-hidden', 'true');
  content.append(guide);
  const parts = [
    ['.home-lead', t('Επιλογή', 'Start here')],
    ['.choose', L('schools')],
    ['#dates', L('classes')],
    ['.water', t('Εκπαίδευση', 'Training'), true],
    ['.gear', t('Εξοπλισμός', 'Equipment')],
    ['.instructors', t('Εκπαιδευτές', 'Instructors')],
    ['.cover', 'Rescue Team', true],
    ['.trust', t('Αξιολογήσεις', 'Reviews')],
    ['.home-stories', t('Ιστορίες', 'Stories')],
    ['.faq', t('Ερωτήσεις', 'FAQ')],
  ].map(([selector, title, dark]) => {
    const segment = document.createElement('div');
    segment.className = 'guide-leg' + (dark ? ' inverse' : '');
    const line = document.createElement('i');
    const label = document.createElement('span');
    label.textContent = title;
    segment.append(line, label);
    guide.append(segment);
    return { section: $(selector, content), segment, label, line };
  });
  let frame = 0,
    dirty = true;
  const request = () => {
    if (!frame) frame = requestAnimationFrame(draw);
  };
  function resize() {
    dirty = true;
    request();
  }
  function draw() {
    frame = 0;
    const origin = content.getBoundingClientRect();
    if (dirty) {
      const starts = parts.map(({ section }) => section.getBoundingClientRect().top - origin.top);
      const labels = parts.map(({ label }) => label.offsetHeight);
      parts.forEach((g, i) => {
        g.top = starts[i];
        g.height = Math.max(0, (starts[i + 1] ?? origin.height) - g.top);
        g.size = labels[i];
        g.segment.style.top = g.top + 'px';
        g.segment.style.height = g.height + 'px';
      });
      dirty = false;
    }
    // Measure from main so the rail still starts below the film when the banner wraps.
    const progress = innerHeight - origin.top - Math.min(innerHeight * 0.37, Math.max(0,scrollY)*0.5);
    for (const g of parts) {
      const length = reduce.matches ? g.height : Math.min(g.height, Math.max(0, progress - g.top));
      if (g.prev === length) continue;
      g.prev = length;
      // Draw to a point just before the label. Never shrink the stroke as the label appears.
      const show = length > 1;
      const end = Math.min(length, Math.max(0, g.height - g.size - 28));
      g.line.style.transform = 'scaleY(' + end / Math.max(1, g.height) + ')';
      g.label.style.visibility = show ? 'visible' : 'hidden';
      g.label.style.top = end + 14 + 'px';
    }
  }
  const ro = new ResizeObserver(resize);
  ro.observe(content);
  parts.forEach((g) => ro.observe(g.section));
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', resize);
  reduce.addEventListener('change', resize);
  draw();
  return () => {
    ro.disconnect();
    cancelAnimationFrame(frame);
    removeEventListener('scroll', request);
    removeEventListener('resize', resize);
    reduce.removeEventListener('change', resize);
    guide.remove();
  };
}
