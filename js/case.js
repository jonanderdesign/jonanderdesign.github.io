/* A case: the fog of the home behind a normal page. The page is real: it can be selected, printed and read aloud.
   The fog goes around the screens, is quieter where you read, and thin lines fall from the first and the last screen. */
(() => {
  const { motion, clamp, mix, smooth, ease, theme, pacer } = Fog;
  let still = motion.still;
  motion.listen(() => still = motion.still);
  const root = document.documentElement, $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)];
  const COMPACT = matchMedia('(orientation: portrait), (max-width: 1099px), (max-height: 559px)'); /* same query as case.css */
  const JUMP = 70; /* ms: how long each jump of a glitch lasts */
  let burst = 0;   /* how broken the ground is while the theme changes */

  const canvas = $('#fog'), engine = Fog.create(canvas);
  if (engine) paint(); else root.classList.remove('js');
  theme.show();

  function paint() {
    const { gl, fog } = engine, MOST = 6; /* screens in sight at the same time */
    /* boxes: the screens, in px of the window. The fog piles up at their edges and goes around them */
    const FOG = Fog.fogShader(`uniform vec4 B[${MOST}]; uniform vec2 S;`, `
  vec2 c = vec2(gl_FragCoord.x / R.x, 1. - gl_FragCoord.y / R.y) * S;
  float bar = smoothstep(.04, .24, c.y / S.y); /* not behind the menu: a screen that leaves would show there as a pale box */
  for (int i = 0; i < ${MOST}; i++) {
    if (B[i].z < 1.) break;
    vec2 h = B[i].zw * .5, q = c - B[i].xy - h, d = max(abs(q) - h, 0.);
    float l = length(d) / S.y;
    thick += .9 * bar * exp(-l * l / .0035);
    u += vec2(sign(q.x), -sign(q.y)) * d / max(length(d), 1.) * .10 * exp(-l * l / .02);
  }`);
    const GROUND = `#version 300 es
precision highp float;
uniform sampler2D M;
uniform vec2 R;
uniform float dpr, theme, calm, frame, broken, seed;
uniform vec4 B[${MOST}];
out vec4 o;
const vec3 K = vec3(.784, 1., .18), K2 = vec3(1., .24, .5);
${Fog.LIGHT}
void main() {
  vec2 px = gl_FragCoord.xy, c = vec2(px.x, R.y - px.y) / dpr, q = c;
  W = R.x / dpr;
  H = R.y / dpr;
  if (broken > 0.) q.x += (hash(vec2(floor(c.y / H * 5. + seed * 3.), seed)) - .5) * W * .5 * broken;
  vec2 L = light(q);
  float halo = 0.;
  for (int i = 0; i < ${MOST}; i++) {
    if (B[i].z < 1.) break;
    vec2 h = B[i].zw * .5;
    float l = length(max(abs(c - B[i].xy - h) - h, 0.)) / H;
    halo += .62 * exp(-l / .030) + .38 * exp(-l / .11);
  }
  halo *= mix(1., smoothstep(.06, .20, c.y / H), step(.02, 1. - calm));
  if (theme < .5) L.x *= mix(calm, 1., smoothstep(.72, 1., c.x / W) * .5);
  vec3 x = ground(L, theme);
  if (theme < .5) x += vec3(.90, .94, .93) * min(halo, 1.) * (.05 + .40 * L.y) * mix(.35, 1., calm);
  if (broken > 0.) {
    float a = light(vec2(mod(q.x + .2 * W, W), q.y)).x / .44, b = light(vec2(mod(q.x - .2 * W, W), q.y)).x / .44;
    a = 1. - exp(-a * a * 3. * broken);
    b = 1. - exp(-b * b * 2.6 * broken);
    float w = smoothstep(-.16, .16, a - b);
    x = theme < .5 ? max(x, mix(K2 * b, K * a, w)) : mix(x, x * mix(K2, K, w) * 1.06, mix(b, a, w) * .8);
  }
  x = mix(x, ink(theme), textureLod(M, c / vec2(W, H), 0.).r);
  o = vec4(grain(x, c, px, frame, .012, .030), 1.);
}`;
    const Mist = engine.program(FOG), Ground = engine.program(GROUND), solids = $$('.solid'), veil = $('#veil'), strip = veil.getContext('2d', { alpha: false });
    let W, H, dpr, unit, compact, detail = 1, lines, frame = 0, grain = 0, time = 11, previous = performance.now(), y = scrollY, awake = previous, skip = false;
    const pointer = { x: .5, y: .5, sx: .5, sy: .5 };

    function resize() {
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      compact = COMPACT.matches;
      dpr = Math.max(1, Math.min(devicePixelRatio || 1, compact ? 3 : 2) * detail);
      unit = compact ? Math.max(.9, Math.min(1.3, W / 390)) : Math.min(W / 1440, H / 810);
      canvas.width = veil.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      veil.height = Math.round(veil.clientHeight * dpr);
      engine.drop(lines);
      fog.resize(W, H, detail);
      lines = engine.target(canvas.width, canvas.height);
      frame = 0;
      awake = performance.now();
    }

    function draw(dt) {
      const seen = solids.map(e => [e, e.getBoundingClientRect()]).filter(([, r]) => r.bottom > -80 && r.top < innerHeight + 80 && r.width > 1).slice(0, MOST);
      const boxes = new Float32Array(MOST * 4);
      seen.forEach(([, r], i) => boxes.set([r.left, r.top, r.width, r.height], i * 4));
      /* at the start and at the end, the light of Work; in between, where you read, it goes down */
      const end = root.scrollHeight - innerHeight, reading = smooth(.15, .75, y / H) * (1 - smooth(end - .55 * H, end - .05 * H, y)), t = time;
      const lamp = [
        1.9 + reading * .9 + (pointer.sx - .5) * .9 + Math.sin(t * .42) + .34 * Math.sin(t * .97 + 2),
        1 - (pointer.sy - .5) * .6 + .5 * Math.sin(t * .35 + 1),
        5.7 + .45 * Math.sin(t * .28),
        3.2 * (1 + .16 * Math.sin(t * .53) + .08 * Math.sin(t * 1.17 + 1)),
      ];
      fog.draw(Mist, { frame, time, depth: 4.7 + y / H * .55, lamp, pointer: { x: pointer.sx, y: pointer.sy }, set: u => { gl.uniform4fv(u.B, boxes); gl.uniform2f(u.S, W, H); } });

      engine.clear(lines);
      gl.enable(gl.BLEND);
      gl.blendEquation(gl.MAX);
      engine.lines(seen.filter(([e]) => e.classList.contains('lines')).map(([, r]) => [r.left, r.bottom, r.width, (compact ? 66 : 150) * unit, 1]), { W, H, dpr, stroke: compact ? 1 / dpr : 1, unit: compact ? .37 : unit });
      gl.disable(gl.BLEND);
      gl.blendEquation(gl.FUNC_ADD);

      const u = engine.use(Ground, null, [['F', fog.texture], ['M', lines.x]]);
      gl.uniform2f(u.R, canvas.width, canvas.height);
      for (const [name, value] of Object.entries({ dpr, frame: grain, theme: theme.light ? 1 : 0, calm: mix(1, .5, reading), broken: burst, seed: burst ? Math.floor(previous / JUMP) % 97 : 0 })) gl.uniform1f(u[name], value);
      gl.uniform4fv(u.B, boxes);
      engine.fill();
      frame++;
      strip.drawImage(canvas, 0, 0, canvas.width, veil.height, 0, 0, veil.width, veil.height);
    }

    const pace = pacer(level => { detail = level === 1 ? .75 : .55; resize(); });
    function tick(now) {
      requestAnimationFrame(tick);
      /* while you read without moving, half the frames are enough */
      const calm = now - awake > 900 && frame > 60 && !burst;
      if (calm && (skip = !skip)) return;
      const dt = Math.max(0, Math.min(.05, (now - previous) / 1000));
      if (!calm) pace((now - previous) / 1000);
      previous = now;
      time += dt * motion.pace;
      if (!motion.paused) grain = frame;
      if (Math.abs(scrollY - y) > .5) awake = now;
      y = still ? scrollY : mix(y, scrollY, ease(dt, 7));
      if (!motion.paused) {
        pointer.sx = mix(pointer.sx, pointer.x, ease(dt, 2.2));
        pointer.sy = mix(pointer.sy, pointer.y, ease(dt, 2.2));
      }
      draw(dt);
      if (frame > 2) document.body.dataset.ready = 1;
    }
    resize();
    let wait;
    addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(() => { if (canvas.clientWidth !== W || canvas.clientHeight !== H) resize(); }, 120); });
    addEventListener('pointermove', e => { pointer.x = e.clientX / innerWidth; pointer.y = e.clientY / innerHeight; awake = performance.now(); });
    requestAnimationFrame(tick);
  }

  /* ---------- glitches ---------- */
  /* the name of the case, once, when you land: it is cut in three, leaves its place and comes back */
  function crack(name) {
    if (still) return;
    const whole = name.innerHTML, a = .2 + .25 * Math.random(), b = a + .22 + .16 * Math.random(), unit = COMPACT.matches ? .6 : innerWidth / 1440, reach = 34 * unit * (Math.random() < .5 ? 1 : -1);
    const strips = [[0, a, .1], [a, b, 1], [b, 1, -.22]].map(([from, to, pull]) => {
      const strip = document.createElement('span');
      strip.className = 'strip';
      strip.setAttribute('aria-hidden', true);
      strip.innerHTML = whole;
      strip.style.clipPath = `inset(${from ? from * 100 : -20}% -60% ${to < 1 ? 100 - to * 100 : -20}%)`;
      return { strip, pull };
    });
    name.append(...strips.map(s => s.strip));
    name.classList.add('cracked');
    [[1, 1], [-.55, .6], [1.3, 1.2]].forEach(([pull, gap], n) => setTimeout(() => strips.forEach(s => {
      s.strip.style.transform = `translateX(${s.pull * pull * reach}px)`;
      s.strip.style.setProperty('--gap', (Math.abs(s.pull) > .5 ? 7 * gap : 2) * unit + 'px');
    }), n * JUMP));
    setTimeout(() => { name.classList.remove('cracked'); name.innerHTML = whole; }, 3 * JUMP);
  }
  setTimeout(crack, root.classList.contains('landing') ? 1100 : 600, $('.opening .name'));

  /* the theme: the whole page breaks, with what it was and what it will be in strips */
  let rested = 0; /* right after another one it changes without breaking: two in a row would flash too much */
  $('#theme').addEventListener('click', () => {
    const change = () => theme.set(!theme.light);
    if (burst) return;
    if (still || !document.startViewTransition || performance.now() < rested) return change();
    burst = 1;
    root.classList.add('burst');
    [7, 11, 9, 5, 8, 3].forEach((gap, n) => setTimeout(() => { root.style.setProperty('--gap', gap * Math.max(.6, innerWidth / 1440) + 'px'); burst = [1, .9, .8, .6, .35, .15][n]; }, n * JUMP));
    document.startViewTransition(change).finished.finally(() => { burst = 0; rested = performance.now() + 1500; root.classList.remove('burst'); root.style.removeProperty('--gap'); });
  });

  /* ---------- a screen at full size ---------- */
  const zoom = $('#zoom'), big = zoom.querySelector('img');
  for (const a of $$('a.zoom')) a.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    big.src = a.href;
    big.alt = a.querySelector('img').alt;
    /* always larger than on the page; the design canvas, so large that you move over it */
    const own = +a.dataset.width;
    zoom.style.setProperty('--w', Math.max(own, own * innerWidth / 1440, a.clientWidth * 1.45) + 'px');
    zoom.classList.toggle('pan', own > 1500);
    zoom.showModal();
    zoom.scrollTo(0, 0);
  });
  zoom.addEventListener('click', () => zoom.close());
  zoom.addEventListener('close', () => big.removeAttribute('src'));

  /* the other language opens at the part you are reading: both pages have the same ones, in the same order */
  $('.lang a').addEventListener('click', e => {
    const at = $$('.part h2[id]').filter(h => h.getBoundingClientRect().top < innerHeight * .5).at(-1);
    e.currentTarget.hash = at ? at.id : '';
  });

  /* «Scroll» goes away once you have started */
  const reading = () => root.classList.toggle('reading', scrollY > innerHeight * .05);
  addEventListener('scroll', reading, { passive: true });
  reading();
})();
