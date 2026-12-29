// Product photos are served with the site. No tracking or shop requests before a click.
const gearProducts = [
  ['E-1001', 'tube.webp', 'sostikos-solinas-120cm', ['Σωστικός σωλήνας', 'Rescue tube']],
  ['E-1108', 'binoculars.jpg', 'kyalia-aftomatis-estiasis-7x50', ['Κιάλια 7×50', '7×50 binoculars']],
  [
    'E-1101',
    'kit.webp',
    'farmakeio-navagososti-aktis-vasei-pd71',
    ['Φαρμακείο ακτής', 'Beach first aid kit'],
  ],
];
function equipmentSection() {
  const shot = (file) =>
    `<img src="${heroMedia}gear/${file}" alt="" width="800" height="800" loading="lazy" decoding="async">`;
  const shop = 'https://shop.enak.gr/';
  return `<section class="gear" id="equipment" aria-labelledby="gear-title">
    <div class="gear-pin"><div class="wrap gear-layout">
      <div class="gear-copy">
        ${eye('ENAK Shop')}
        <h2 id="gear-title">${t('Εξοπλισμός<br>ναυαγοσώστη', 'Lifeguard<br>equipment')}</h2>
        <p>${t('Από την επιτήρηση μέχρι τη διάσωση, βρες όσα χρειάζεσαι για τη βάρδια σου στην ακτή ή την πισίνα.', 'From keeping watch to carrying out a rescue, find the gear you need for a shift at the beach or pool.')}</p>
      </div>
      <div class="gear-stage">
        <canvas aria-hidden="true" hidden></canvas>
        ${join(
          gearProducts,
          (
            [sku, file, slug, label],
            i,
          ) => `<a class="gear-product" href="${shop}product/${slug}/" target="_blank" rel="noopener noreferrer" aria-hidden="${!!i}" tabindex="${i ? -1 : 0}">
          <span class="gear-meta">${sku}<span>0${i + 1} / 0${gearProducts.length}</span></span>
          <span class="gear-object">${shot(file)}</span>
          <span class="gear-caption">${tr(label)} ${icon('right')}</span>
        </a>`,
        )}
        <div class="gear-track" aria-hidden="true"></div>
      </div>
      <div class="gear-options" role="group" aria-label="${t('Επιλογή εξοπλισμού', 'Select equipment')}">
        ${join(
          gearProducts,
          ([sku, file, , label], i) => `<button type="button" aria-pressed="${!i}" aria-label="${tr(label)}">
          <span>0${i + 1}</span>${shot(file)}<span>${tr(label)}</span>${icon('right')}</button>`,
        )}
      </div>
      ${link('shop', t('Αγορά εξοπλισμού', 'Shop equipment') + icon('right'), 'btn gear-shop')}
    </div></div>
  </section>`;
}

// A shallow wave field lit from above. Derive the surface normal from the
// radial slope of each wave. Only its phase and centre move on scroll / hover.
function gearWater(canvas) {
  const gl = canvas.getContext('webgl', {
    antialias: false,
    alpha: false,
    depth: false,
    powerPreference: 'low-power',
  });
  if (!gl) return;
  const program = gl.createProgram();
  function compile(type, src) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  compile(
    gl.VERTEX_SHADER,
    `
    attribute vec2 point;
    varying vec2 uv;
    void main(){ uv=point; gl_Position=vec4(point,0.,1.); }`,
  );
  compile(
    gl.FRAGMENT_SHADER,
    `
    precision mediump float;
    varying vec2 uv;
    uniform vec4 motion;
    vec2 wave(vec2 p,float t,float k){
      float r=length(p);
      float a=k*r-t;
      float slope=cos(a)+.32*cos(2.*a+.65)+.15*sin(3.*a);
      return p/max(r,.01)*slope*smoothstep(.04,.31,r)/(1.+r*r);
    }
    void main(){
      vec2 p=uv*vec2(motion.w,1.);
      float phase=motion.z;
      vec2 c=p-motion.xy*vec2(.36,-.36);
      vec2 q=c+.036*sin(5.*p.yx+phase*.6)+.02*sin(7.*p+phase*.4);
      vec2 slope=wave(q,phase,23.)+.47*wave(q+vec2(.95,.47),phase*.63,30.);
      vec3 n=normalize(vec3(.44*slope,1.));
      float light=dot(n,normalize(vec3(-.43,.67,.68)));
      float gleam=pow(max(0.,dot(n,normalize(vec3(-.21,.36,1.)))),28.);
      float mask=(1.-smoothstep(.72,1.5,length(p)))*smoothstep(.12,.67,length(p));
      float value=.953+mask*(.16*(light-.7)+.043*gleam);
      gl_FragColor=vec4(vec3(value,value,value-.006),1.);
    }`,
  );
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return;
  }
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const pos = gl.getAttribLocation(program, 'point');
  gl.enableVertexAttribArray(pos);
  gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
  const motion = gl.getUniformLocation(program, 'motion');
  return {
    draw(w, h, x, y, phase) {
      const scale = Math.min(devicePixelRatio || 1, 1.5, 1200 / Math.max(w, h));
      const width = Math.max(1, Math.round(w * scale)),
        height = Math.max(1, Math.round(h * scale));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, width, height);
      }
      gl.uniform4f(motion, x, y, phase, width / height);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      canvas.hidden = false;
    },
    dispose() {
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      canvas.hidden = true;
    },
  };
}

function mountEquipment() {
  const root = $('#equipment'),
    pin = $('.gear-pin', root),
    stage = $('.gear-stage', root);
  const canvas = $('canvas', stage),
    products = $$('.gear-product', root),
    choices = $$('.gear-options button', root);
  const events = new AbortController(),
    options = { signal: events.signal };
  let water,
    observer,
    frame,
    visible = false,
    index = 0,
    bucket = -1,
    phase = 0,
    x = 0,
    y = 0,
    px = 0,
    py = 0;
  let animated = false;
  function select(next) {
    if (index === next) return;
    const moveFocus = products[index] === document.activeElement;
    index = next;
    products.forEach((product, i) => {
      product.tabIndex = i === next ? 0 : -1;
      product.setAttribute('aria-hidden', String(i !== next));
      choices[i].setAttribute('aria-pressed', String(i === next));
    });
    if (moveFocus) products[next].focus({ preventScroll: true });
    root.style.setProperty('--gear-index', index);
    requestDraw();
  }
  choices.forEach((button, i) => button.addEventListener('click', () => select(i), options));
  function requestDraw() {
    if (!frame && animated && visible) frame = requestAnimationFrame(draw);
  }
  function draw() {
    frame = 0;
    if (!visible || !animated) return;
    const box = root.getBoundingClientRect(),
      range = box.height - pin.offsetHeight;
    const pinned = range > 1 && getComputedStyle(pin).position === 'sticky';
    const offset = pinned
      ? (parseFloat(getComputedStyle(pin).top) - box.top) / range
      : (innerHeight * 0.85 - box.top) / (box.height + innerHeight * 0.5);
    const progress = Math.min(1, Math.max(0, offset));
    const next = Math.min(products.length - 1, Math.floor(progress * products.length));
    // Keep an explicit choice until the next section boundary.
    if (next !== bucket) {
      bucket = next;
      select(next);
    }
    const target = progress * 12 + index * 2;
    phase += (target - phase) * 0.14;
    x += (px - x) * 0.16;
    y += (py - y) * 0.16;
    root.style.setProperty('--gear-turn', x * 7 + (progress - 0.5) * 8 + 'deg');
    root.style.setProperty('--gear-tilt', -y * 7 + 'deg');
    root.style.setProperty('--gear-lift', (0.5 - progress) * 8 + y * 2 + '%');
    const { width, height } = stage.getBoundingClientRect();
    water?.draw?.(width, height, x, y, phase);
    if (Math.abs(target - phase) + Math.abs(x - px) + Math.abs(y - py) > 0.006) requestDraw();
  }
  function checkSize() {
    const available = innerHeight - header.offsetHeight;
    root.classList.toggle('gear-short', $('.gear-layout', root).offsetHeight + 32 > available + 2);
    requestDraw();
  }
  function enable() {
    animated = !!(window.IntersectionObserver && !reduce.matches && !navigator.connection?.saveData);
    root.classList.toggle('gear-motion', animated);
    checkSize();
    if (!animated) {
      water?.dispose?.();
      water = null;
      root.classList.add('gear-seen');
    } else if (visible) enter();
  }
  function enter() {
    root.classList.add('gear-seen');
    if (!animated) return;
    if (water === undefined || water === null) {
      try {
        water = gearWater(canvas) || {};
      } catch {
        water = {};
      }
    }
    requestDraw();
  }
  if (window.IntersectionObserver) {
    observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) enter();
      },
      { threshold: 0 },
    );
    observer.observe(root);
  }
  canvas.addEventListener(
    'webglcontextlost',
    (event) => {
      event.preventDefault();
      canvas.hidden = true;
      water = null;
    },
    options,
  );
  canvas.addEventListener(
    'webglcontextrestored',
    () => {
      if (visible) enter();
    },
    options,
  );
  stage.addEventListener(
    'pointermove',
    (event) => {
      if (!animated || event.pointerType !== 'mouse') return;
      const rect = stage.getBoundingClientRect();
      px = (event.clientX - rect.left) / rect.width - 0.5;
      py = (event.clientY - rect.top) / rect.height - 0.5;
      requestDraw();
    },
    options,
  );
  stage.addEventListener(
    'pointerleave',
    () => {
      px = py = 0;
      requestDraw();
    },
    options,
  );
  window.addEventListener('scroll', requestDraw, { ...options, passive: true });
  window.addEventListener('resize', checkSize, options);
  reduce.addEventListener?.('change', enable, options);
  enable();
  return () => {
    events.abort();
    observer?.disconnect();
    if (frame) cancelAnimationFrame(frame);
    water?.dispose?.();
  };
}
