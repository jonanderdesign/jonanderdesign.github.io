/* The home. Everything you see is one picture: fog, light, names, screens, menu and text.
   The real page lies on top of it, transparent, so it can still be clicked, selected and read aloud.
   At rest it moves slowly and it is grey. When it glitches, it all glitches at once, and comes back.
   A name that stands is closed, one that lies flat is open: scrolling lays 01 flat, then swaps it for what waits at the edge. */
(() => {
  const { motion, clamp, mix, smooth, ease, theme, pacer } = Fog;
  let still = motion.still;
  const root = document.documentElement, $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)];
  const canvas = $('#fog'), engine = Fog.create(canvas);
  /* no picture, no stage: the page is read as a plain document */
  const plain = () => root.classList.remove('js', 'live');
  /* the plain page: in high contrast, with the reader's own colours, and zoomed in so far that the cover would not fit */
  const simple = matchMedia('(forced-colors: active), (max-width: 500px) and (max-height: 330px)');
  simple.addEventListener('change', () => location.reload());
  if (!engine || simple.matches) { plain(); return; }
  root.classList.add('js');
  let lost = false;
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; named.forEach(([e, id]) => e.id = id); plain(); });
  canvas.addEventListener('webglcontextrestored', () => { try { if (sessionStorage.again) return; sessionStorage.again = 1; location.reload(); } catch {} });
  const { gl, fog } = engine;
  const touch = matchMedia('(hover: none)').matches;
  const COMPACT = matchMedia('(orientation: portrait), (max-width: 1099px), (max-height: 559px)'); /* same query as home.css */

  /* ---------- shaders ---------- */
  /* the fog cannot go through a screen: it bends around it. K holds how much it is pushed (xy) and where it piles up (z) */
  const FOG = Fog.fogShader('uniform sampler2D K; uniform float around;', `
  if (around > 0.) { vec3 k = texture(K, gl_FragCoord.xy / R).xyz; u += k.xy; thick = max(k.z, 0.); thin = max(-k.z, 0.); }`);

  const CURRENT = `#version 300 es
precision highp float;
precision highp sampler3D;
uniform sampler3D N;
uniform sampler2D S, G;
uniform vec2 R, middle;
uniform float T, dt;
out vec4 o;
const vec2 WIND = vec2(-.150, .034);
float noise(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.); return texture(N, (i + f + .5) / 32.).r; }
vec2 uv(vec2 p) { return p * vec2(R.y / R.x, 1.) + .5; }
float body(vec2 p) {
  vec2 q = uv(p);
  q.y = 1. - q.y;
  float a = textureLod(G, q, 2.).a;
  for (float i = 0.; i < 8.; i++) { float t = i * .785 + .39; a += textureLod(G, q + vec2(cos(t) * R.y / R.x, sin(t)) * (mod(i, 2.) < .5 ? .022 : .045), 2.).a; }
  return a / 9.;
}
float stream(vec2 p) {
  float r = 1. - smoothstep(.02, .50, body(p));
  return r * (WIND.x * (p.y - middle.y) - WIND.y * (p.x - middle.x))
       + (.25 + .75 * r) * (.024 * (noise(vec3(p * 3.1 - WIND * T * 2., T * .13)) - .5) + .007 * (noise(vec3(p * 7.3 - WIND * T * 5., T * .21 + 9.)) - .5));
}
void main() {
  const float h = .014;
  vec2 p = (gl_FragCoord.xy - .5 * R) / R.y;
  float a = body(p);
  vec2 v = vec2(stream(p + vec2(0., h)) - stream(p - vec2(0., h)), stream(p - vec2(h, 0.)) - stream(p + vec2(h, 0.))) / (2. * h);
  vec3 s = texture(S, uv(p - v * dt)).xyz;
  s.xy += (WIND - v) * dt;
  s.xy *= exp(-dt * .66);
  vec2 g = vec2(body(p + vec2(h, 0.)) - body(p - vec2(h, 0.)), body(p + vec2(0., h)) - body(p - vec2(0., h)));
  float l = length(g), facing = l > .002 ? dot(-g / l, -normalize(WIND)) : 0., rim = smoothstep(.03, .22, a) * (1. - smoothstep(.45, .75, a));
  float torn = smoothstep(.36, .70, noise(vec3(p * 6.5 - WIND * T * 4., T * .24)));
  s.z += rim * (max(facing, 0.) * (.35 + 2.1 * torn) - max(-facing, 0.)) * dt;
  s.z *= exp(-dt * mix(.62, 5., smoothstep(.6, .9, a)));
  o = vec4(clamp(s.xy, -.30, .30), clamp(s.z, -1., 1.6), 1.);
}`;

  /* one piece in the fog: a name, a text, the photo. shown: how far out of the fog it is; the thickest fog lets go of it last */
  const QUAD = `#version 300 es
uniform vec4 B;
uniform vec2 S;
out vec2 q, c;
void main() { q = vec2(gl_VertexID & 1, gl_VertexID >> 1); c = B.xy + q * B.zw; gl_Position = vec4(c / S * 2. - 1., 0., 1.); }`;
  const PIECE = `#version 300 es
precision highp float;
uniform sampler2D E, F;
uniform vec2 S;
uniform float shown, photo, top, veil;
in vec2 q, c;
out vec4 o;
void main() {
  float n = clamp(textureLod(F, vec2(c.x / S.x, 1. - c.y / S.y), 0.).g * .62, 0., 1.);
  float k = shown > .999 ? 1. : smoothstep(n * .85, n * .85 + .32, shown * 1.2);
  k *= smoothstep(top - 30., top, c.y) * (1. - veil * smoothstep(.30, .95, n));
  vec3 x = texture(E, q).rgb;
  if (photo > .5) o = vec4(0., smoothstep(.0, .96, dot(x, vec3(.3, .59, .11))) * k, k, 0.);
  else o = vec4(x.r * k, 0., 0., 0.);
}`;

  /* a product screen: whole, solid, lit by the fog that is behind it. entering: 1 when it fills the window */
  const SCREEN = `#version 300 es
precision highp float;
uniform sampler2D E, F;
uniform vec2 S;
uniform float shown, near, entering, theme, top;
in vec2 q, c;
out vec4 o;
void main() {
  vec2 s = vec2(c.x / S.x, 1. - c.y / S.y);
  float l = (textureLod(F, s, 4.6).r * .6 + textureLod(F, s, 3.4).r * .4) * clamp(.27 / max(textureLod(F, vec2(.5), 9.).r, .01), .45, 6.);
  float b = pow(1. - exp(-l * 1.5), 1.75) * .745, lit = 1. - exp(-b / .36), n = clamp(textureLod(F, s, 0.).g * .62, 0., 1.);
  float e = mix(mix(.80 + .17 * lit, .92 + .08 * lit, theme) * (1. + .16 * near * (1. - theme)), 1., entering);
  vec2 w = fwidth(q) * 1.2, a = smoothstep(vec2(0.), w, q) * smoothstep(vec2(0.), w, 1. - q);
  float k = (shown > .999 ? 1. : smoothstep(n * .85, n * .85 + .32, shown * 1.2)) * a.x * a.y * smoothstep(top - 30., top, c.y);
  o = vec4(texture(E, q).rgb * e * vec3(.975, 1., .99) * k, k);
}`;

  /* The whole picture. M: every piece in place (red, text; green, light of the photo; blue, where the photo is).
     V: the screens in place. G: the same, small and blurred: the light they leave in the fog.
     The burst breaks all of it in eight jumps and leaves it clean: 0 the light drops, 1 a pull, 2 the light splits into its colours,
     3 the letters come at you, 4 last pull, 5 to 7 the colours go home. A crack is the same, in one piece only. */
  const PICTURE = `#version 300 es
precision highp float;
uniform sampler2D M, V, G;
uniform vec2 R, aim;
uniform float dpr, before, after, jump, seed, frame, stroke;
uniform vec4 underA, underB, boxA, crackA, boxB, crackB;
uniform vec3 K, K2;
out vec4 o;
vec4 P, Z;
${Fog.LIGHT}
float hash1(float p) { p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float rnd(float n) { return hash(vec2(n * 1.7 + .3, seed * 7.1 + jump * 13.3)); }
float luma(vec3 c) { return dot(c, vec3(.3, .59, .11)); }
vec3 halo(vec2 c) { vec2 q = c / vec2(W, H); return textureLod(G, q, 3.6).rgb * .6 + textureLod(G, q, 5.).rgb * .7; }
vec3 screens(vec2 c, vec3 x, float fog, float t) {
  vec4 v = textureLod(V, c / vec2(W, H), 0.);
  return (t < .5 ? x + halo(c) * (.07 + .50 * fog) : x) * (1. - v.a) + v.rgb;
}
/* a broken screen: the ground at c, the screen at q and a copy in colour at each side */
vec3 split(vec2 c, vec3 x, float fog, float t, vec2 q, float gap) {
  vec2 z = vec2(W, H), k = vec2(gap, 0.);
  if (t < .5) x += halo(c) * (.07 + .50 * fog);
  vec4 v = textureLod(V, q / z, 0.), a = textureLod(V, (q + k) / z, 0.), b = textureLod(V, (q - k) / z, 0.);
  x = mix(mix(x, K, a.a), K2, b.a);
  vec3 tint = mix(vec3(1.), K, clamp((a.a - luma(a.rgb) - .2) * 1.6, 0., 1.)) * mix(vec3(1.), K2, clamp((b.a - luma(b.rgb) - .2) * 1.6, 0., 1.));
  return x * (1. - v.a) + v.rgb * tint;
}
float mask(vec2 c, float t) { vec3 m = textureLod(M, c / vec2(W, H), 0.).rgb; return max(m.r, t < .5 ? m.g * .94 : m.b - m.g); }
vec3 behind(vec2 c, float t) {
  vec2 L = light(c);
  return mix(screens(c, ground(L, t), L.y, t), t < .5 ? vec3(.018, .022, .021) : vec3(.93, .94, .94), textureLod(M, c / vec2(W, H), 0.).b * .86);
}
float mirror(float x) { x = mod(x, 2. * W); return x > W ? 2. * W - x : x; }
/* dim: how much grey light is left; beams: where each colour goes; power: how strong; gap: how far the copies are */
vec3 broken(vec2 c, float t, float dim, vec2 beams, float power, float gap) {
  c.y = mod(c.y, H);
  vec2 e = vec2(mirror(c.x), c.y), L = light(e);
  L.x *= dim;
  vec3 x = split(e, ground(L, t), L.y, t, e, gap);
  if (power > 0.) {
    float a = light(vec2(mirror(c.x + beams.x), c.y)).x / .44, b = light(vec2(mirror(c.x + beams.y), c.y)).x / .44;
    a = 1. - exp(-a * a * power * 1.15);
    b = 1. - exp(-b * b * power * .95);
    float w = smoothstep(-.16, .16, a - b);
    x = t < .5 ? max(x, mix(K2 * b, K * a, w)) : mix(x, mix(vec3(.93), x, .2) * mix(K2, K, w) * 1.06, mix(b, a, w));
  }
  x = mix(x, K, mask(vec2(mod(c.x + gap, W), c.y), t));
  x = mix(x, K2, mask(vec2(mod(c.x - gap, W), c.y), t));
  return mix(x, ink(t), mask(vec2(mod(c.x, W), c.y), t));
}
float strip(float y, float n, float k) { float r = 0.; for (float i = 0.; i < n; i++) r += step(.08 + .84 * rnd(i * 3. + k), y); return r; }
/* P: box of the piece. Z: gap of the copies, pull, seed, kind (0 none, 1 small, 2 big, 3 a screen) */
float inside(vec2 q) { return step(P.x - 6., q.x) * step(q.x, P.x + P.z + 6.) * step(P.y, q.y) * step(q.y, P.y + P.w); }
vec3 cracked(vec2 c) {
  float v = (c.y - P.y) / P.w, r = hash(vec2(1.3, Z.z)), s = hash(vec2(2.7, Z.z)), d;
  if (Z.w < 1.5) d = (v < .40 + .2 * r) == (s < .5) ? 1. : 0.;
  else {
    float a = .18 + .30 * r, b = a + .20 + .18 * s, t = hash(vec2(4.1, Z.z));
    if (t > .7) b = .40 + .20 * s;
    d = v < min(a, b - .12) ? (t < .3 ? 1. : -.10) : v < b ? (t < .3 || t > .7 ? -.14 : 1.) : (t > .7 ? 1. : -.22);
  }
  vec2 q = vec2(c.x - d * Z.y, c.y), k = vec2(Z.x * (d > .5 ? 1. : .3), 0.);
  if (Z.w > 2.5) {
    vec2 L = light(c);
    vec3 x = v > 0. && v < 1. ? split(c, ground(L, before), L.y, before, q, k.x) : screens(c, ground(L, before), L.y, before);
    return mix(x, ink(before), mask(c, before));
  }
  vec3 x = behind(c, before);
  x = mix(x, ink(before), mask(c, before) * (1. - inside(c)));
  x = mix(x, K, mask(q + k, before) * inside(q + k));
  x = mix(x, K2, mask(q - k, before) * inside(q - k));
  return mix(x, ink(before), mask(q, before) * inside(q));
}
bool line(vec2 c, vec4 b) { return b.z > 0. && c.x > b.x && c.x < b.x + b.z && abs(c.y - b.y - b.w) < .6 * stroke; }
void main() {
  vec2 px = gl_FragCoord.xy, c = vec2(px.x, R.y - px.y) / dpr, q = c;
  W = R.x / dpr;
  H = R.y / dpr;
  P = boxA;
  Z = crackA;
  if (crackB.w > .5 && c.x > boxB.x - 40.) { P = boxB; Z = crackB; }
  vec2 n = c / vec2(W, H);
  vec3 x;
  if (jump < -.5) {
    x = Z.w > .5 ? cracked(c) : mix(behind(c, before), ink(before), mask(c, before));
    if (line(c, underA) || line(c, underB)) x = ink(before);
  } else if (jump < .5) {
    float a = .15 + .6 * rnd(1.);
    if (n.y > a && n.y < a + .09 + .1 * rnd(2.)) q.x += (rnd(3.) < .5 ? -1. : 1.) * W * (.03 + .05 * rnd(4.));
    x = broken(q, before, before < .5 ? .45 : .8, vec2(0.), 0., 2.);
  } else if (jump < 1.5) {
    float i = strip(n.y, 3., 10.);
    q += vec2((rnd(i + 60.) - .5) * W * (mod(i, 2.) < .5 ? .16 : .8), (rnd(i + 70.) - .5) * H * .10);
    x = broken(q, before, .9, vec2(.05, -.05) * W, .9, 6.);
  } else if (jump < 2.5) {
    q.x += (rnd(strip(n.y, 1., 10.) + 60.) - .5) * W * .12;
    x = broken(q, before, .35, vec2(.24 + .12 * rnd(5.), -.20 - .12 * rnd(6.)) * W, 3.2, W * (.022 + .02 * rnd(8.)));
  } else if (jump < 3.5) {
    float i = strip(n.y, 2., 10.), z = 2.7 + 1.2 * rnd(7.);
    vec2 v = aim * vec2(W, H) + (c - vec2(W, H) * .5) / z + vec2((rnd(i + 60.) - .5) * W * .14, 0.);
    x = mix(mix(ground(light(c) * vec2(.25, 1.), before), ink(before), mask(v + vec2(W * .006, 0.), before)), K, mask(v, before));
  } else if (jump < 4.5) {
    float i = strip(n.y, 3., 10.);
    q += vec2((rnd(i + 60.) - .5) * W * (mod(i, 2.) < .5 ? .12 : .7), (rnd(i + 70.) - .5) * H * .12);
    x = broken(q, after, .5, vec2(-.18, .16 + .1 * rnd(6.)) * W, 2.6, W * .012);
    for (float k = 0.; k < 3.; k++) {
      float y = floor(rnd(k + 80.) * H), a = rnd(k + 90.) * W * .8;
      if (abs(c.y - y) < 1. && c.x > a && c.x < a + W * (.12 + .5 * rnd(k + 100.))) x = k < 1. ? K : k < 2. ? K2 : ink(after);
    }
  } else if (jump < 5.5) x = broken(q, after, .8, vec2(.06, -.06) * W, 1.3, 11.);
  else if (jump < 6.5) {
    if (abs(n.y - (.2 + .6 * rnd(5.))) < .05) q.x += W * .03;
    x = broken(q, after, 1., vec2(0.), 0., 5.);
  } else x = broken(q, after, 1., vec2(0.), 0., 2.);
  o = vec4(grain(x, c, px, frame, .014, .036), 1.);
}`;

  const Mist = engine.program(FOG), Current = engine.program(CURRENT), Piece = engine.program(PIECE, QUAD),
    Screen = engine.program(SCREEN, QUAD), Picture = engine.program(PICTURE);

  /* ---------- the path ---------- */
  /* u is where you are. Each project rests for a while, and longer if it does not fit in the window */
  const STOP = { cover: 0, first: 1.80, second: 3.55, about: 5.50 }, REST = .15;
  const BREAK = .62, SWAP = [2.62, 4.42];               /* where 01 is laid flat, and where what is open changes */
  const OPEN = ['', 'n1', 'n2', 'title'], EDGE = ['', 'edge2', 'edge3', '']; /* what is open, and what waits at the edge */
  /* each piece: comes in from a to b, moved by [x, y]; goes from c to d */
  const MOVES = {
    jon: { out: [.22, .84, -560] }, role: { out: [.14, .66, -420] }, intro: { out: [.06, .42, 0] }, down: { out: [.04, .34, 0] }, social: { out: [.06, .42, 0] },
    n1: { in: [BREAK, 1.24, 170, 0] }, x1: { in: [1.04, 1.40, 0, 0], out: [2.22, 2.52, 0] }, edge2: { in: [.84, 1.30, 0, 0] },
    n2: {}, x2: { in: [2.86, 3.20, 0, 0], out: [3.94, 4.24, 0] }, title: {},
    portrait: { in: [4.46, 5.04, 0, 130] }, bio: { in: [4.58, 5.00, 0, 0] }, contact: { in: [4.86, 5.20, 0, 0] },
    ...Object.fromEntries([0, 1, 2, 3, 4].map(i => ['job' + i, { in: [4.68 + i * .03, 5.02 + i * .03, 0, 0] }])),
  };
  /* the screens: the first comes up; then one drops and the other rises; then the second goes */
  const SCREENS = { up: [.80, 1.46, 1.75], change: [2.06, 2.62, 3.22], go: [3.94, 4.40] };
  const SECTION = { n1: 0, x1: 0, edge2: 0, n2: 1, x2: 1, edge3: 1, title: 2, bio: 2, portrait: 2, job0: 2, job1: 2, job2: 2, job3: 2, job4: 2 };
  const over = [0, 0, 0], shift = [0, 0, 0];             /* px each section does not fit, and px it has moved up */
  let perStage = 1000;                                    /* px of scroll per unit of u */
  const rest = i => REST * perStage + over[i];
  const toScroll = x => Math.round(x * perStage + (x > STOP.first ? rest(0) : 0) + (x > STOP.second ? rest(1) : 0));
  const fromScroll = s => {
    for (const [i, stop] of [STOP.first, STOP.second].entries()) {
      const start = stop * perStage;
      shift[i] = clamp((s - start) / (over[i] || 1)) * over[i];
      if (s <= start) return s / perStage;
      if (s <= start + rest(i)) return stop;
      s -= rest(i);
    }
    shift[2] = clamp((s - STOP.about * perStage) / (over[2] || 1)) * over[2];
    return Math.min(STOP.about, s / perStage);
  };

  /* ---------- the page, measured and drawn ---------- */
  let W, H, dpr, X, Y, unit, big, stroke, compact, tall, detail = 1, top = 0, pieces = {}, sheet, solid, glow, current = [], frame = 0, grain = 0;
  const shots = $$('.shot'), sections = [$('#p1'), $('#p2'), $('#about')], contacts = $$('.contact a');
  /* Safari keeps going back to the part named in the address while the page moves: here, the page does the travelling */
  const named = ['work', 'about'].map(id => [$('#' + id), id]);
  named.forEach(([e]) => e.removeAttribute('id'));

  function resize() {
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    compact = COMPACT.matches;
    tall = compact && W <= H;                                                                    /* a phone held upright: one column, and nothing stands beside it */
    dpr = Math.max(1, Math.min(devicePixelRatio || 1, compact ? 3 : 2) * detail);
    stroke = compact ? 1 / dpr : 1;
    X = W / 1440;
    Y = H / 810;
    unit = compact ? parseFloat(getComputedStyle($('.what')).fontSize) / (tall ? 15 : 14) : Math.min(X, Y);  /* px per px of the design */
    big = compact ? unit * .8 : unit;                                                            /* the same, for how far things break */
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    [sheet, solid, glow, ...current].forEach(engine.drop);
    fog.resize(W, H, detail);
    sheet = engine.target(canvas.width, canvas.height);
    solid = engine.target(canvas.width, canvas.height);
    glow = engine.target(256, Math.max(64, Math.round(256 * H / W)));
    current = [0, 1].map(() => engine.target(256, glow.h, true));
    current.forEach(engine.clear);
    frame = 0;
    crack = null;
    measure();
  }

  /* reads where the browser has put each line of text and draws it in that same place */
  function copy(k, from, skip) {
    const walker = document.createTreeWalker(from, NodeFilter.SHOW_TEXT), range = document.createRange();
    for (let node; (node = walker.nextNode());) {
      const parent = node.parentElement;
      if (!node.data.trim() || parent.closest('.sr') || skip && parent.closest(skip)) continue;
      const css = getComputedStyle(parent), size = parseFloat(css.fontSize), lines = [];
      for (const word of node.data.matchAll(/[^\s-]*-+|[^\s-]+/g)) { /* a line can also break after a hyphen */
        range.setStart(node, word.index);
        range.setEnd(node, word.index + word[0].length);
        const box = range.getClientRects()[0], last = lines.at(-1);
        if (!box) continue;
        if (last && Math.abs(last.y - box.top) < 3) last.text += (/\s/.test(node.data[word.index - 1]) ? ' ' : '') + word[0];
        else lines.push({ text: word[0], x: box.left, y: box.top });
      }
      k.font = `${css.fontWeight} ${size}px Hanken, system-ui, sans-serif`;
      k.letterSpacing = css.letterSpacing === 'normal' ? '0px' : css.letterSpacing;
      k.fillStyle = INK;
      if (parent.matches('.lang span')) {
        const b = parent.getBoundingClientRect();
        k.beginPath();
        k.arc(b.left + b.width / 2, b.top + b.height / 2, b.width / 2, 0, 7);
        k.fill();
        k.fillStyle = '#000';
      }
      for (const line of lines) {
        const m = k.measureText(line.text), y = line.y + m.fontBoundingBoxAscent;
        k.fillText(line.text, line.x, y);
        if (css.textDecorationLine.includes('underline')) k.fillRect(line.x, Math.round(y + size * .3), m.width, stroke);
      }
    }
    for (const svg of from.querySelectorAll('svg')) {
      const b = svg.getBoundingClientRect();
      k.save();
      k.translate(b.left, b.top);
      k.scale(b.width / 18, b.height / 18);
      k.strokeStyle = k.fillStyle = INK;
      for (const shape of svg.children) {
        const css = getComputedStyle(shape), n = a => +shape.getAttribute(a), path = new Path2D(shape.getAttribute('d') || '');
        if (shape.tagName === 'circle') path.arc(n('cx'), n('cy'), n('r'), 0, 7);
        if (shape.tagName === 'rect') path.roundRect(n('x'), n('y'), n('width'), n('height'), n('rx'));
        k.lineWidth = parseFloat(css.strokeWidth);
        if (css.fill !== 'none') k.fill(path);
        if (css.stroke !== 'none') k.stroke(path);
      }
      k.restore();
    }
  }
  const INK = '#f00';  /* pieces live in the red channel */
  const bounds = (list, m = 8) => {
    const r = list.map(e => e.getBoundingClientRect()), x = Math.min(...r.map(b => b.left)), y = Math.min(...r.map(b => b.top));
    return [x - m, y - m, Math.max(...r.map(b => b.right)) - x + 2 * m, Math.max(...r.map(b => b.bottom)) - y + 2 * m];
  };
  /* a pen for text. Some versions of Safari do not know letterSpacing in a canvas: there, the same letter by letter */
  const pen = (c = document.createElement('canvas')) => {
    const k = c.getContext('2d');
    if ('letterSpacing' in CanvasRenderingContext2D.prototype) return k;
    const { measureText, fillText, strokeText } = CanvasRenderingContext2D.prototype, space = () => parseFloat(k.letterSpacing) || 0;
    const size = text => measureText.call(k, text), letters = draw => (text, x, y) => {
      if (space()) [...text].forEach((letter, i) => draw.call(k, letter, x + size(text.slice(0, i + 1)).width - size(letter).width + i * space(), y));
      else draw.call(k, text, x, y);
    };
    k.fillText = letters(fillText);
    k.strokeText = letters(strokeText);
    k.measureText = text => {
      const m = size(text), extra = text.length * space();
      return { width: m.width + extra, fontBoundingBoxAscent: m.fontBoundingBoxAscent, fontBoundingBoxDescent: m.fontBoundingBoxDescent, actualBoundingBoxAscent: m.actualBoundingBoxAscent, actualBoundingBoxLeft: m.actualBoundingBoxLeft, actualBoundingBoxRight: m.actualBoundingBoxRight + extra };
    };
    return k;
  };
  const face = (k, weight, size, tracking) => { k.font = `${weight} ${size}px Hanken, system-ui, sans-serif`; k.letterSpacing = tracking * size + 'px'; };

  /* draws a piece once, where it is read; from then on it is only placed. tight: the box that cracks */
  function piece(id, [bx, by, bw, bh], draw, tight) {
    const snap = Math.floor, x = snap(bx * dpr) / dpr, y = snap(by * dpr) / dpr;
    const w = Math.ceil((bx + bw - x) * dpr) / dpr, h = Math.ceil((by + bh - y) * dpr) / dpr;
    const c = document.createElement('canvas'), k = (c.width = Math.max(1, Math.round(w * dpr)), c.height = Math.max(1, Math.round(h * dpr)), pen(c));
    k.fillRect(0, 0, c.width, c.height);
    k.scale(dpr, dpr);
    k.translate(-x, -y);
    k.fillStyle = INK;
    draw(k);
    pieces[id] = { id, x, y, w, h, box: tight || [bx, by, bw, bh], texture: engine.upload(c) };
  }

  /* a word that lies on its baseline */
  function word(id, text, weight, size, tracking, x, y) {
    const k = pen();
    face(k, weight, size, tracking);
    const w = k.measureText(text).width, left = x - (weight > 500 ? size * .06 : 0);
    piece(id, [left - size * .3, y - size * 1.3, w + size * .6, size * 1.9], k => { face(k, weight, size, tracking); k.fillText(text, left, y); }, [left, y - size * .74, w, size * .96]);
  }

  /* what is next, standing at the edge: the name reads downwards and ends at `end`; its number, in outline, above it */
  function standing(id, name, number, link, { x, end, size, num, gap }) {
    const k = pen();
    face(k, 300, size, -.012);
    const w = k.measureText(name).width, box = [x - size, end - w, size, w];
    let all = box, m, up, across, high;
    if (number) {
      face(k, 700, num, 0);
      m = k.measureText(number);
      up = m.actualBoundingBoxAscent;
      across = m.actualBoundingBoxRight + m.actualBoundingBoxLeft;
      high = end - w - gap - across - 1;
      all = [x - up - 3, high - 2, up + 6, end - high + 2];
    }
    piece(id, [Math.min(all[0], box[0]) - size, all[1] - size, size * 2 + Math.max(all[2], size) + size, all[3] + 2 * size], k => {
      face(k, 300, size, -.012);
      k.save();
      k.translate(x - size * .78, end - w);
      k.rotate(Math.PI / 2);
      k.fillText(name, 0, 0);
      k.restore();
      if (!number) return;
      face(k, 700, num, 0);
      k.strokeStyle = INK;
      k.lineWidth = num * 2.5 / 96;
      k.lineJoin = 'round';
      k.translate(x - up - 1, high);
      k.rotate(Math.PI / 2);
      k.strokeText(number, m.actualBoundingBoxLeft, 0);
      k.fillStyle = '#000';
      k.fillText(number, m.actualBoundingBoxLeft, 0);
    }, box);
    if (link) Object.assign(link.style, { left: all[0] - 12 * unit + 'px', top: all[1] - 12 * unit + 'px', width: all[2] + 24 * unit + 'px', height: all[3] + 24 * unit + 'px' });
  }

  /* what is next, on a phone held upright: it lies under the screen, its number first */
  function lying(id, name, number, link, { x, y, size, gap }) {
    const k = pen();
    face(k, 700, size, 0);
    const n = number ? k.measureText(number).width + gap : 0;
    face(k, 300, size, -.012);
    const w = n + k.measureText(name).width;
    piece(id, [x - size * .5, y - size * 1.3, w + size, size * 1.9], k => {
      face(k, 300, size, -.012);
      k.fillText(name, x + n, y);
      if (!number) return;
      face(k, 700, size, 0);
      k.strokeStyle = INK;
      k.lineWidth = Math.max(1, size * 2.5 / 34);
      k.lineJoin = 'round';
      k.strokeText(number, x, y);
      k.fillStyle = '#000';
      k.fillText(number, x, y);
    }, [x, y - size * .8, w, size * 1.1]);
    Object.assign(link.style, { left: x - 12 * unit + 'px', top: y - size * 1.4 + 'px', width: w + 24 * unit + 'px', height: size * 2.2 + 'px' });
  }

  /* the contact links stand at the edge too, one after another */
  function contact({ x, end, size, between }) {
    const k = pen(), links = contacts;
    face(k, 300, size, -.012);
    const widths = links.map(a => k.measureText(a.textContent).width), total = widths.reduce((s, w) => s + w, 0) + between * (links.length - 1);
    let y = end - total;
    const items = links.map((a, i) => {
      const item = { text: a.textContent, y, w: widths[i] };
      Object.assign(a.style, { left: x - size * .9 + 'px', top: y - between * .4 + 'px', width: size * 2.6 + 'px', height: item.w + between * .8 + 'px' });
      y += item.w + between;
      return item;
    });
    piece('contact', [x - size * .6, end - total - size * .35, size * 1.7, total + size * .7], k => {
      face(k, 300, size, -.012);
      for (const { text, y, w } of items) {
        k.save();
        k.translate(x, y);
        k.rotate(Math.PI / 2);
        k.fillText(text, 0, 0);
        k.fillRect(0, Math.round(size * .27), w - .012 * size, stroke);
        k.restore();
      }
    });
  }

  function measure() {
    for (const id in pieces) if (!pieces[id].photo) gl.deleteTexture(pieces[id].texture);
    const portrait = pieces.portrait && pieces.portrait.texture;
    pieces = {};
    sections.forEach(s => s.style.transform = '');
    for (const a of contacts) a.style = '';

    const rect = q => (typeof q === 'string' ? $(q) : q).getBoundingClientRect();
    const menu = $('.top'), bar = rect(menu), intro = rect('.intro'), down = rect('.down');
    top = bar.bottom + (tall ? 30 : (compact ? 10 : 16) * unit);  /* what goes up is gone before it reaches the menu */
    piece('menu', [0, bar.top - 10 * unit, W, bar.height + 20 * unit], k => copy(k, menu));

    /* what is drawn by hand. On the desktop, on the 1440 x 810 grid; in compact, from where the text has landed */
    const flat = compact && W > H, foot = q => rect(q).bottom, page = $('#stage').clientHeight, block = Math.min(X, 1.4 * Y); /* --b */
    let jon, role, edges, cover;
    if (!compact) {
      const stand = k => ({ x: 1360 * X, size: 34 * k, num: 96 * k, gap: 24 * k }), next = { ...stand(block), end: foot('#p1') };
      jon = [132 * unit, 80 * X, 536 * Y];
      role = [38 * unit, 632 * X, 536 * Y];
      edges = [{ ...stand(unit), end: 590 * Y }, next, next, { x: 1360 * X - 26.52 * unit, end: 192 * Y + 498 * unit, size: 34 * unit, between: 40 * unit }];
    } else {
      const edge = { x: W - intro.left, size: (flat ? 21 : 26) * unit, num: (flat ? 48 : 66) * unit, gap: 16 * unit };
      if (flat) {
        /* the desktop's own grid, with a floor for what has to be read */
        const k = Math.min(X, Y), line = intro.top - 140 * Y;
        jon = [Math.max(132 * k, 60), 80 * X, line];
        role = [Math.max(38 * k, 17), 632 * X, line];
        cover = { x: edge.x, size: Math.max(34 * k, 15), num: Math.max(96 * k, 42), gap: Math.max(24 * k, 10) };
        const p = pen();
        face(p, 300, cover.size, -.012);
        cover.end = Math.max(line + 54 * Y, top + p.measureText($('#p1-name').textContent).width + cover.gap + cover.num * 1.15 + 4); /* a long name goes further down, never under the menu */
      } else {
        jon = [Math.min(150 * unit, W * .38), intro.left, intro.top - 82 * unit];
        role = [31 * unit, intro.left, intro.top - 38 * unit];
      }
      const reach = Math.min(foot('.portrait'), page - 34 * unit);
      edges = [cover || { ...edge, end: role[2] }, { ...edge, end: foot('#p1 .open') - 3 * unit }, { ...edge, end: foot('#p2 .open') - 3 * unit },
        { x: edge.x - edge.size * .78, end: reach, size: edge.size, between: 30 * unit }];
    }
    word('jon', 'Jon', 700, jon[0], -.045, jon[1], jon[2]);
    word('role', 'Product designer', 300, role[0], -.012, role[1], role[2]);
    standing('edge1', $('#p1-name').textContent, '01', $('#to-first'), edges[0]);
    if (tall) {
      const row = i => ({ x: intro.left, y: rect(shots[i]).bottom + 58 * unit, size: 26 * unit, gap: 10 * unit });
      lying('edge2', $('#p2-name').textContent, '02', $('#to-second'), row(0));
      lying('edge3', $('.title').textContent, '', $('#to-about'), row(1));
      piece('contact', bounds(contacts), k => contacts.forEach(a => copy(k, a)));
    } else {
      standing('edge2', $('#p2-name').textContent, '02', $('#to-second'), edges[1]);
      standing('edge3', $('.title').textContent, '', $('#to-about'), edges[2]);
      contact(edges[3]);
    }

    piece('intro', bounds([$('.intro')]), k => copy(k, $('.intro')));
    piece('social', bounds([$('.social')]), k => copy(k, $('.social')));
    /* «Scroll» and its hairline, down to the bottom of the window */
    const hairline = (k, x, y) => { k.globalAlpha = .55; k.fillStyle = INK; k.fillRect(Math.round((x - .5) * dpr) / dpr, y, stroke, H - y); };
    piece('down', [down.left - 8, down.top - 8, down.width + 16, H - down.top + 8], k => { copy(k, $('.down')); hairline(k, W / 2, down.top + 30 * unit); });
    /* the same in Work, under what is next; in compact, where the cover has it, if there is room */
    const free = Math.max(...[...shots, ...$$('.open')].map(e => rect(e).bottom)) + (tall ? 130 : 70) * unit < (flat ? page - 50 * unit : down.top);
    const x = compact ? W / 2 : 1360 * X - 19 * block, y = flat ? page - 50 * unit : compact ? down.top : Math.max(676 * Y, foot('#p1') + 26 * unit);
    if (compact ? free : y + 44 * unit < H) {
      const size = compact ? 14 * unit : Math.max(14 * unit, 13);
      piece('more', [x - 40 * unit, y - 4 * unit, 80 * unit, H - y + 4 * unit], k => {
        face(k, 400, size, 0);
        k.textAlign = 'center';
        k.fillText('Scroll', x, y + 14.8 * unit);
        hairline(k, x, y + 30 * unit);
      });
    }

    for (const i of [1, 2]) {
      const project = $('#p' + i), name = project.querySelector('.name'), num = project.querySelector('.num'), range = document.createRange();
      range.selectNodeContents(name);
      const r = range.getBoundingClientRect(), left = rect(name).left;
      piece('n' + i, bounds([name, num], 26 * unit), k => {
        copy(k, name);
        const c = rect(num), size = parseFloat(getComputedStyle(num).fontSize);
        face(k, 300, size, 0);
        k.lineWidth = 2.6 * size / 34;
        k.lineJoin = 'round';
        k.strokeStyle = INK;
        const m = k.measureText(num.textContent), y = c.top + (c.height - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent;
        k.strokeText(num.textContent, c.left, y);
        k.fillStyle = '#000';
        k.fillText(num.textContent, c.left, y);
      }, [left, r.top + r.height * .14, r.width, r.height * .78]);
      piece('x' + i, bounds([...project.querySelectorAll('.what, .proof, .open')]), k => copy(k, project, '.name, .num'));
    }

    const title = rect('.title');
    piece('title', bounds([$('.title')], 14 * unit), k => copy(k, $('.title')), [title.left, title.top + title.height * .06, title.width, title.height * .92]);
    piece('bio', bounds([$('.bio')]), k => copy(k, $('.bio')));
    $$('.jobs li').forEach((li, i) => piece('job' + i, bounds([li]), k => copy(k, li)));
    const p = rect('.portrait');
    pieces.portrait = { id: 'portrait', x: p.left, y: p.top, w: p.width, h: p.height, box: [p.left, p.top, p.width, p.height], photo: 1, texture: portrait };
    if (!portrait) loadPortrait();
    for (const s of shots) { const r = rect(s); s.at = { x: r.left, y: r.top, w: r.width, h: r.height }; }

    sections.forEach((s, i) => over[i] = compact ? Math.max(0, Math.round(s.offsetHeight - page)) : 0);
    perStage = compact ? 560 : 1000;
    $('#track').style.height = `calc(100lvh + ${toScroll(STOP.about) + over[2]}px)`;
    root.classList.add('live');
  }

  /* the photo, in greys like the rest */
  function loadPortrait() {
    const img = $('.portrait'), p = pieces.portrait;
    if (!img.complete || !img.naturalWidth || !p || p.texture) return;
    const c = document.createElement('canvas'), k = (c.width = img.naturalWidth, c.height = img.naturalHeight, c.getContext('2d'));
    k.drawImage(img, 0, 0);
    p.texture = engine.upload(c);
  }
  /* a screen, whole and sharp */
  const sharp = gl.getExtension('EXT_texture_filter_anisotropic');
  function loadShot(img) {
    if (!img.complete || !img.naturalWidth || img.texture) return;
    const c = document.createElement('canvas'), w = c.width = img.naturalWidth;
    c.height = Math.round(w / 2.007);
    c.getContext('2d').drawImage(img, 0, 0);
    img.texture = engine.upload(c);
    if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  }

  /* ---------- where each thing is now ---------- */
  let u = 0, speed = 0, time = 0, flat01 = 0, open = 1, entering = null;
  const near = [0, 0], pointer = { x: .5, y: .5, sx: .5, sy: .5 };
  const ENTER = .85; /* s: how long the screen takes to fill the window */
  const inside = () => !entering ? 0 : entering.back ? clamp(1 - (time - entering.back) / .9) : clamp((time - entering.start) / ENTER);
  const leave = () => { if (entering && !entering.back) entering.back = time; };

  function place(p) {
    const { id } = p, gone = inside();
    let { x, y } = p, shown = 1;
    if (id === 'edge1') shown = flat01 || tall ? 0 : 1; /* upright there is no room for it beside the name: it is the first thing you come to */
    else if (id === 'edge3') shown = flat01 && EDGE[open] === id ? 1 : 0;
    else if (id === 'more') shown = smooth(.84, 1.26, u) * (1 - smooth(4.00, 4.38, u));
    else if (id !== 'menu') {
      const m = MOVES[id], come = m.in ? clamp((u - m.in[0]) / (m.in[1] - m.in[0])) : 1, go = m.out ? clamp((u - m.out[0]) / (m.out[1] - m.out[0])) : 0;
      const far = compact ? W / 1000 : unit;
      let dx = 0, dy = 0;
      /* it arrives slowing down, from one side, and leaves slowly; the fog covers and uncovers it */
      if (come < 1) { const e = (1 - come) ** 3; dx = m.in[2] * far * e; dy = m.in[3] * unit * e; shown = smooth(0, .80, come); }
      if (go > 0) { dx = m.out[2] * far * go * go; shown = 1 - smooth(0, 1, go); }
      if (OPEN.includes(id) && !(flat01 && OPEN[open] === id)) shown = 0;
      if (id === 'edge2' && !(flat01 && open === 1)) shown = 0;
      if (still) dx = dy = 0;
      else if (!touch) {
        const k = OPEN.includes(id) ? -13 : id === 'edge2' ? 7 : id === 'portrait' ? -7 : 0;
        dx += k * unit * (pointer.sx - .5);
        dy += k * .6 * unit * (pointer.sy - .5);
      }
      x += dx;
      y += dy;
    }
    if (id in SECTION) y -= shift[SECTION[id]];
    else if (tall && id === 'contact') y -= shift[2];
    if (gone > 0) shown *= 1 - smooth(0, .42, gone);
    return { x, y, shown };
  }
  const boxOf = id => { const p = pieces[id], o = place(p); return { id, x: o.x + p.box[0] - p.x, y: o.y + p.box[1] - p.y, w: p.box[2], h: p.box[3], shown: o.shown }; };

  /* the screens come up with their project; when it closes, one drops and the other rises */
  function screenAt(i) {
    const img = shots[i];
    if (!img.texture) return null;
    let { x, y, w, h } = img.at, shown;
    const { up, change, go } = SCREENS, part = clamp((u - change[i]) / (change[i + 1] - change[i])), drop = i ? 1 - part : part, cut = 1 - smooth(.05, .95, drop);
    if (still) shown = i ? +(u > SWAP[0]) : +(u > 1.2 && u <= SWAP[0]);
    else shown = i ? cut : smooth(up[0], up[1], u) * cut;
    shown *= still && u > 4.2 ? 0 : 1 - smooth(...go, u);
    y += ((1 - smooth(up[0], up[2], u)) ** 1.5 * 340 + smooth(...go, u) * 300) * unit;
    if (!still) {
      y += drop * drop * (i ? 210 : 130) * unit;
      if (!touch) { x += (pointer.sx - .5) * -7 * unit; y += (pointer.sy - .5) * -5 * unit; }
    }
    y -= shift[i];
    let into = 0;
    if (entering) {
      const k = inside();
      if (entering.i === i) {
        /* it grows until it is the window, and you go in through it */
        into = k * k * k * (k * (6 * k - 15) + 10);
        const full = Math.max(W / w, H / h), s = 1 / (1 + into * (1 / full - 1)), go = full > 1 ? (s - 1) / (full - 1) : into;
        x *= 1 - go;
        y *= 1 - go;
        w *= s;
        h *= s;
      } else shown *= 1 - smooth(0, .5, k);
    }
    return { x, y, w, h, shown, into, near: Math.max(near[i], touch ? .35 : 0), texture: img.texture };
  }
  const portraitAt = () => {
    const p = pieces.portrait;
    if (!p.texture) return null;
    const o = place(p);
    return { x: o.x, y: o.y, w: p.w, h: p.h, shown: o.shown, into: 0, near: 0, texture: p.texture };
  };
  const visible = o => o && o.shown > 0;

  /* ---------- the glitch ---------- */
  const JUMP = .07, rand = (a, b) => a + Math.random() * (b - a), dice = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  let burst = null, crack = null, swap = null, nextBurst = 7, nextCrack = 6, lastCrack = '', rested = 0;

  /* the whole picture breaks. flat: how 01 ends; light: the theme it ends in; to: [u, u], where it leaves you and where you go from there */
  const leap = ([from, stop]) => { u = from; scrollTo(0, toScroll(from)); glide(stop, stop ? 2100 : 900); };
  function glitch({ flat = flat01, light = theme.light, to } = {}) {
    /* right after another one it changes without breaking: two in a row would flash too much */
    if (still || time < rested) { flat01 = flat; if (light !== theme.light) theme.set(light); if (to) leap(to); return; }
    crack = null;
    burst = { start: time, flat, light, to, seed: Math.random() * 97 | 0, turned: false };
    nextBurst = time + rand(11, 19);
  }
  /* one piece breaks. Every crack is made up on the spot: [gap, pull, seed] for each jump, the sign says to which side */
  function jumps(kind) {
    let side = Math.random() < .5 ? 1 : -1;
    const list = [], add = (n, gap, pull) => { const s = dice(0, 999); while (n--) list.push([gap, pull * side, s]); };
    if (kind === 'touched') { add(1, 1, rand(.6, .9)); side = -side; add(1, 1, rand(.4, .7)); add(1, .4, 0); return list; }
    for (let n = kind === 'after' ? dice(1, 3) : dice(1, 2); n--;) {
      add(kind === 'after' ? dice(4, 7) : dice(2, 3), rand(.8, 1.2), rand(.45, 1));
      if (Math.random() < .7) side = -side;
      if (Math.random() < .4) add(1, rand(.4, 1.3), rand(.2, .7));
    }
    add(dice(1, 2), .4, 0);
    return list;
  }
  function breakPiece(box, kind) {
    if (still || burst || !box) return;
    const size = Math.min(box.w, box.h);
    crack = {
      box, jumps: jumps(kind), start: time, seed: Math.random() * 97 | 0, type: 'screen' in box ? 3 : size > 60 * big ? 2 : 1,
      pull: Math.min(34 * big, Math.max(6 * big, size * .27)), gap: Math.min(12 * big, Math.max(2.5 * big, size * .13)),
    };
    lastCrack = box.id;
  }
  const linkBox = e => { const b = (e.querySelector('svg') || e).getBoundingClientRect(); return { x: b.left, y: b.top - 2, w: b.width, h: b.height + 4, id: e.textContent || e.id }; };
  const screenBox = i => { const o = screenAt(i); return visible(o) ? { screen: i, id: 'screen' + i, x: o.x, y: o.y, w: o.w, h: o.h } : null; };
  /* which one: a name, what stands at the edge, the photo or a word of the menu. Never a paragraph, and never the same twice in a row */
  function anyPiece() {
    const fresh = l => l.filter(b => b.id !== lastCrack);
    const names = fresh(['jon', 'role', 'edge1', 'edge2', 'edge3', 'n1', 'n2', 'title', 'portrait'].filter(i => pieces[i].texture).map(boxOf).filter(b => b.shown > .99));
    const words = fresh($$('.top > a, .top nav > a').map(linkBox)), list = names.length && Math.random() < .75 ? names : words;
    return list[Math.random() * list.length | 0];
  }

  /* ---------- draw ---------- */
  const LAMPS = [[2.3, .75, 6.2, 3.1], [1.9, 1.0, 5.7, 3.2], [1.5, 1.2, 5.7, 3.2], [2.5, .2, 5.6, 3.4]], BETWEEN = [[.1, 1.6], [2.4, 3.4], [4.1, 4.9]];
  let underline = null, here = 0;

  /* the current that carries the fog around what is in front of it */
  function flow(bodies, dt) {
    if (!bodies.length || entering) return 0;
    const middle = k => bodies.reduce((s, b) => s + (k ? b.y + b.h / 2 : b.x + b.w / 2), 0) / bodies.length;
    const w = engine.use(Current, current[1], [['N', engine.noise, gl.TEXTURE_3D], ['S', current[0].x], ['G', glow.x]]);
    gl.uniform2f(w.R, glow.w, glow.h);
    gl.uniform2f(w.middle, (middle(0) - W / 2) / H, (H / 2 - middle(1)) / H);
    gl.uniform1f(w.T, time);
    gl.uniform1f(w.dt, dt);
    engine.fill();
    current.reverse();
    return 1;
  }

  function draw(dt) {
    let lamp = LAMPS[0];
    BETWEEN.forEach(([a, b], i) => { if (u > a) lamp = LAMPS[i].map((v, j) => mix(v, LAMPS[i + 1][j], smooth(a, b, u))); });
    const close = still ? 0 : Math.max(.45 * smooth(.42, .80, u) * (1 - smooth(.95, 1.60, u)), .34 * smooth(2.20, 2.58, u) * (1 - smooth(2.70, 3.20, u)), .34 * smooth(4.00, 4.38, u) * (1 - smooth(4.50, 5.00, u)));
    const pull = near[0] + near[1], t = time, sun = theme.light ? 1 : 0;
    /* small, slow movement: the lamp sways, and leans towards what you point at */
    const at = [
      lamp[0] + pull * .3 + (pointer.sx - .5) * .9 + Math.sin(t * .42) * (1 - .5 * pull) + .34 * Math.sin(t * .97 + 2),
      lamp[1] + pull * .5 - (pointer.sy - .5) * .6 + .5 * Math.sin(t * .35 + 1),
      lamp[2] + .45 * Math.sin(t * .28),
      lamp[3] * (1 + .16 * Math.sin(t * .53) + .08 * Math.sin(t * 1.17 + 1)),
    ];
    const screens = [screenAt(0), screenAt(1)], bodies = [...screens, portraitAt()].filter(visible), around = flow(bodies, dt);
    fog.draw(Mist, { frame, time, depth: u * 2.6, close, lamp: at, pointer: { x: pointer.sx, y: pointer.sy }, textures: [['K', current[0].x]], set: w => gl.uniform1f(w.around, around) });

    /* how far the burst has gone, and what it leaves */
    let jump = -1, seed = 0, after = sun;
    if (burst) {
      const n = Math.floor((time - burst.start) / JUMP);
      if (n > 7) {
        if (burst.light !== theme.light) theme.set(burst.light);
        flat01 = burst.flat;
        burst = null;
        rested = time + 1.5;
        breakPiece(anyPiece(), 'after');
        nextCrack = time + rand(2.6, 5);
      } else {
        jump = n;
        seed = burst.seed;
        after = burst.light ? 1 : 0;
        if (n >= 4 && !burst.turned) {
          burst.turned = true;
          flat01 = burst.flat;
          theme.show(burst.light);
          if (burst.to) leap(burst.to);
        }
      }
    }
    const before = theme.light ? 1 : 0;
    if (!burst) after = before;

    /* every piece, then the lines under the screens, into one sheet */
    engine.clear(sheet);
    gl.useProgram(Piece.p);
    let w = Piece.u;
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.MAX);
    gl.uniform2f(w.S, W, H);
    gl.uniform1i(w.E, 0);
    gl.uniform1i(w.F, 1);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, fog.texture);
    gl.activeTexture(gl.TEXTURE0);
    for (const id in pieces) {
      const p = pieces[id], o = p.now = place(p);
      if (!p.texture || o.shown <= 0 || o.y > H || o.y + p.h < 0) continue;
      gl.bindTexture(gl.TEXTURE_2D, p.texture);
      gl.uniform4f(w.B, o.x, o.y, p.w, p.h);
      gl.uniform1f(w.shown, o.shown);
      gl.uniform1f(w.photo, p.photo || 0);
      gl.uniform1f(w.veil, id === 'n1' || id === 'n2' ? .42 : 0);
      gl.uniform1f(w.top, id === 'menu' ? -1 : top);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    const edges = (compact && W < H ? screens.filter(visible) : bodies).map(b => [b.x, b.y + b.h, b.w, Math.min(150 * unit, (H - b.y - b.h) * .72), smooth(.35, 1, b.shown) * (1 - smooth(0, .25, b.into))]).filter(e => e[4] > 0 && e[3] > 0);
    engine.lines(edges, { W, H, dpr, stroke, unit: compact ? 1 : unit });
    gl.disable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);

    /* the screens, sharp; and again small, with the photo, for the light around them */
    gl.useProgram(Screen.p);
    w = Screen.u;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform1i(w.E, 0);
    gl.uniform1i(w.F, 1);
    gl.uniform2f(w.S, W, H);
    gl.uniform1f(w.theme, before);
    gl.uniform1f(w.top, compact && !entering ? top : -1);
    for (const to of [solid, glow]) {
      engine.clear(to);
      for (const b of to === glow ? bodies : screens.filter(visible)) {
        gl.bindTexture(gl.TEXTURE_2D, b.texture);
        gl.uniform4f(w.B, b.x, b.y, b.w, b.h);
        gl.uniform1f(w.shown, b.shown);
        gl.uniform1f(w.near, b.near);
        gl.uniform1f(w.entering, b.into);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    }
    gl.disable(gl.BLEND);
    engine.mipmap(glow);

    /* a crack: in one piece, or in the two that trade places */
    const none = [0, 0, 0, 0];
    let boxA = none, crackA = none, boxB = none, crackB = none;
    if (crack) {
      const now = crack.jumps[Math.floor((time - crack.start) / JUMP)];
      if (now && jump < 0) {
        const b = crack.box.id in pieces ? boxOf(crack.box.id) : 'screen' in crack.box ? screenBox(crack.box.screen) || crack.box : crack.box;
        boxA = [b.x, b.y, b.w, b.h];
        crackA = [now[0] * crack.gap, now[1] * crack.pull, crack.seed + now[2] * 5, crack.type];
      } else crack = null;
    }
    if (swap) {
      const n = Math.floor((time - swap.start) / JUMP);
      if (n >= (Math.abs(speed) > 1.5 ? 1 : 4)) open = swap.to; /* going fast, the old name goes at once: it must not fall on what comes in */
      if (n >= 10 || jump >= 0) swap = null;
      else {
        const force = [8, 16, 30, 44, 40, 26, 18, 10, 6, 3][n], name = boxOf(OPEN[open]), edge = EDGE[open] && boxOf(EDGE[open]);
        boxA = [name.x - 5 * unit, name.y - 20 * unit, compact ? (edge && !tall ? edge.x - 44 : W) - name.x : 1120 * unit, name.h + 40 * unit];
        crackA = [force * .30 * big, force * 4.2 * (compact ? W / 1440 : unit), swap.seed + n * 7.3, 2];
        if (edge) {
          const whole = pieces[EDGE[open]];
          boxB = compact ? [edge.x, whole.y - shift[open - 1], edge.w, whole.h] : [edge.x, 60 * Y, edge.w, Math.max(560 * Y, whole.y + whole.h - 60 * Y)];
          crackB = [force * .16 * big, force * 1.1 * big, swap.seed + n * 5.1 + 3, 2];
        }
      }
    }

    w = engine.use(Picture, null, [['F', fog.texture], ['M', sheet.x], ['V', solid.x], ['G', glow.x]]);
    const aim = boxOf(!flat01 ? (u < .45 || tall ? 'jon' : 'edge1') : OPEN[open]), late = u > 4.4;
    const menuLink = here && $(here === 1 ? '#to-work' : '#to-me'), m = menuLink && !entering && menuLink.getBoundingClientRect();
    /* the line under a word of the menu goes only if what breaks is there */
    const hit = l => [[boxA, crackA], [boxB, crackB]].some(([b, c]) => c[3] && l[0] < b[0] + b[2] && l[0] + l[2] > b[0] && l[1] < b[1] + b[3] && l[1] + l[3] > b[1]), under = l => l && !hit(l) ? l : none;
    gl.uniform2f(w.R, canvas.width, canvas.height);
    gl.uniform2f(w.aim, clamp((aim.x + aim.w * .3) / W), clamp((aim.y + aim.h * .5) / H));
    for (const [name, value] of Object.entries({ dpr, before, after, jump, seed, frame: grain, stroke, close })) gl.uniform1f(w[name], value);
    for (const [name, value] of Object.entries({ boxA, crackA, boxB, crackB, underA: under(underline), underB: under(m && [m.left, m.top, m.width, m.height + 3 * unit]) })) gl.uniform4fv(w[name], value);
    gl.uniform3fv(w.K, late ? [1, .24, .5] : [.784, 1, .18]);
    gl.uniform3fv(w.K2, late ? [.13, .90, 1] : [1, .24, .5]);
    engine.fill();
    frame++;
  }

  /* ---------- the page on top ---------- */
  /* each part can only be touched once its picture has arrived */
  const parts = [['.intro', 'intro'], ['.down', 'down'], ['.social', 'social'], ['#p1', 'n1'], ['#p2', 'n2'], ['.bio', 'bio'], ['.portrait', 'portrait'], ['.jobs', 'job0'], ['.contact', 'contact'], ['.title', 'title'],
    ['#to-first', 'edge1'], ['#to-second', 'edge2'], ['#to-about', 'edge3']].map(([q, id]) => [$(q), id]);
  function sync() {
    for (const [e, id] of parts) {
      const p = pieces[id];
      e.classList.toggle('on', p.now.shown > .6 && Math.abs(p.now.x - p.x) < 40 * unit);
    }
    if (!compact) return;
    sections.forEach((s, i) => s.style.transform = shift[i] ? `translateY(${-shift[i]}px)` : '');
    if (tall) return;
    /* the contact links do not move up with the rest: they stay at the edge, where they are drawn */
    for (const a of contacts) a.style.translate = shift[2] ? `0 ${shift[2]}px` : '';
  }
  const projects = $$('.project');
  let hovered = null, px = -1, py = -1, pointed = -1;
  function point(x, y) {
    px = x;
    py = y;
    const e = document.elementFromPoint(x, y), link = e && e.closest('main a, .top a, #theme, #motion');
    pointed = projects.indexOf(link);
    if (link !== hovered) {
      hovered = link;
      const edge = link && { 'to-first': 'edge1', 'to-second': 'edge2', 'to-about': 'edge3' }[link.id];
      if (link) breakPiece(pointed >= 0 ? boxOf('n' + (pointed + 1)) : edge ? boxOf(edge) : linkBox(link), 'touched');
    }
    underline = null;
    if (link && link.closest('.top a')) { const b = link.getBoundingClientRect(); underline = [b.left, b.top, b.width, b.height + 3 * unit]; }
  }

  /* ---------- moving ---------- */
  let trip = null, moving = false, previous = performance.now();
  const limit = () => root.scrollHeight - innerHeight;
  function glide(stop, ms, to = Math.min(toScroll(stop), limit())) {
    trip = { from: scrollY, to, start: performance.now(), ms: ms || Math.min(3000, 900 + Math.abs(to - scrollY) / perStage * 700) };
  }
  /* a swipe or the wheel can end between two stops, where there is little more than fog: the page finishes the trip it was on */
  const GAPS = [[.30, 1.55, STOP.cover, STOP.first], [2.20, 3.30, STOP.first, STOP.second], [3.92, 5.20, STOP.second, STOP.about]];
  let finger = false, pushed = false, scrolled = 0, lastY = scrollY, way = 1; /* pushed: with the wheel, a finger or a key, and not by dragging the bar */
  addEventListener('scroll', () => { if (scrollY !== lastY) way = scrollY > lastY ? 1 : -1; lastY = scrollY; scrolled = performance.now(); }, { passive: true });
  addEventListener('touchstart', () => finger = pushed = true, { passive: true });
  for (const type of ['touchend', 'touchcancel']) addEventListener(type, e => { finger = e.touches.length > 0; scrolled = performance.now(); }, { passive: true });
  addEventListener('wheel', () => pushed = true, { passive: true });
  addEventListener('mousedown', () => pushed = false);
  function settle(now) {
    const at = fromScroll(scrollY), gap = GAPS.find(([from, to]) => at > from && at < to);
    if (!gap || finger || now - scrolled < (touch ? 130 : 260)) return;
    const back = gap[2], to = way > 0 ? toScroll(gap[3]) : back ? toScroll(back) + rest(back === STOP.first ? 0 : 1) : 0;
    glide(0, clamp(Math.abs(to - scrollY) / perStage) * 500 + 500, Math.min(to, limit()));
  }
  /* the menu does what scrolling does: if it is right ahead, you travel there; if not, a burst leaves you at its door */
  const DOOR = { [STOP.cover]: .5, [STOP.first]: .66, [STOP.second]: 2.5, [STOP.about]: 4.45 };
  function go(stop) {
    if (burst) return;
    const to = Math.min(toScroll(stop), limit()), door = DOOR[stop];
    if (still) { scrollTo(0, to); return; }
    if (Math.abs(scrollY - to) < perStage * .25 && Math.abs(u - stop) < .3) { glitch(); return; }
    if (stop && u < stop && u >= door - 1.1 || !stop && u <= 1.2 || stop === STOP.first && u < 4.3) { glide(stop); return; }
    trip = null;
    glitch({ flat: door > BREAK ? 1 : 0, to: [door, stop] });
  }
  const links = { '#top': STOP.cover, '#work': STOP.first, '#second': STOP.second, '#about': STOP.about };
  for (const a of $$('a[href^="#"]')) a.addEventListener('click', e => { e.preventDefault(); if (a.hash in links) go(links[a.hash]); });
  $('.down').addEventListener('click', () => go(STOP.first));
  /* the other language opens where you are */
  $('.lang a').addEventListener('click', e => { e.currentTarget.hash = Object.keys(links).reduce((a, b) => Math.abs(links[b] - u) < Math.abs(links[a] - u) ? b : a); });
  for (const type of ['wheel', 'touchstart']) addEventListener(type, () => trip = null, { passive: true });
  addEventListener('keydown', e => { if (/^(Arrow|Page|Home|End| )/.test(e.key)) { trip = null; pushed = true; } if (e.key === 'Escape') leave(); });
  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    pointer.x = e.clientX / innerWidth;
    pointer.y = e.clientY / innerHeight;
    point(e.clientX, e.clientY);
  });
  document.addEventListener('pointerleave', () => { underline = hovered = null; pointed = px = -1; });
  /* with the keyboard: the page goes to whatever gets the focus */
  addEventListener('focusin', e => {
    if (!e.target.matches(':focus-visible')) return;
    const part = e.target.closest('.social, .project, .contact'), stop = !part ? -1 : part.matches('.social') ? STOP.cover : part.id === 'p1' ? STOP.first : part.id === 'p2' ? STOP.second : STOP.about;
    if (stop >= 0) { if (Math.abs(u - stop) > .3) { trip = null; scrollTo(0, Math.min(toScroll(stop), limit())); } } else if (e.target.closest('.top')) breakPiece(linkBox(e.target), 'touched');
  });
  /* opening a case: its screen grows until you are in it. A link to another site opens as any link */
  projects.forEach((a, i) => a.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button || still || a.host !== location.host || !visible(screenAt(i))) return;
    e.preventDefault();
    if (entering) return;
    crack = trip = null;
    entering = { i, start: time };
    /* the case starts with the screen as big as it is left here */
    setTimeout(() => { try { sessionStorage.landing = 1; } catch {} location.href = a.href; }, ENTER * 1000);
  }));
  addEventListener('pageshow', e => { if (e.persisted) { burst = null; leave(); previous = performance.now(); } });
  $('#theme').addEventListener('click', () => { if (!burst) glitch({ light: !theme.light }); });
  /* what was halfway ends at once, where it was going */
  motion.listen(() => {
    still = motion.still;
    if (still) {
      if (burst) {
        flat01 = burst.flat;
        if (burst.light !== theme.light) theme.set(burst.light);
        if (burst.to && !burst.turned) scrollTo(0, Math.min(toScroll(burst.to[1]), limit()));
      }
      if (trip) scrollTo(0, trip.to);
      burst = crack = swap = trip = null;
    }
    nextBurst = time + rand(2, 4);
    nextCrack = time + rand(5, 8);
    measure();
  });

  /* ---------- time ---------- */
  let started = false;
  const seen = { portrait: false, screens: [false, false] };
  const pace = pacer(level => { detail = level === 1 ? .8 : .62; resize(); });
  function tick(now) {
    if (lost) return;
    const dt = Math.max(0, Math.min(.05, (now - previous) / 1000));
    if (started) pace((now - previous) / 1000);
    previous = now;
    time += dt * motion.pace;
    if (!motion.paused) grain = frame;
    if (trip) {
      const k = Math.min(1, (now - trip.start) / trip.ms);
      scrollTo(0, mix(trip.from, trip.to, k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2));
      if (k >= 1) trip = null;
    }
    else if (pushed && !still && !burst && !entering) settle(now);
    if (entering && entering.back && time - entering.back > .9) entering = null;

    const was = u, target = fromScroll(Math.max(0, scrollY)), jumpThere = still || !started;
    u = jumpThere ? target : mix(u, target, ease(dt, 7));
    if (Math.abs(target - u) < 3e-4) u = target;
    speed = mix(speed, dt ? (u - was) / dt : 0, ease(dt, 9));
    if (Math.abs(speed) < .002) speed = 0;
    here = u > .95 && u < 4.4 ? 1 : u >= 4.4 ? 2 : 0;

    /* going by, 01 breaks and is laid flat; coming back, it stands up again */
    const flat = u > BREAK ? 1 : 0, next = 1 + SWAP.filter(s => u > s).length;
    if (jumpThere) flat01 = flat;
    else if (!burst && flat !== flat01) glitch({ flat });
    if (jumpThere || burst) { open = next; swap = null; } else if (!swap && next !== open) { swap = { start: time, to: next, seed: Math.random() * 99 }; crack = null; }

    if (!still) {
      /* the photo and the screens crack once when they arrive */
      const arrived = (key, i, yes, box) => { const had = i < 0 ? seen[key] : seen[key][i]; if (yes && !had && was < u) breakPiece(box(), 'touched'); if (i < 0) seen[key] = yes; else seen[key][i] = yes; };
      if (pieces.portrait.texture) arrived('portrait', -1, u > 4.98, () => boxOf('portrait'));
      if (shots[0].texture) arrived('screens', 0, u > 1.70 && u < 2.1, () => screenBox(0));
      if (shots[1].texture) arrived('screens', 1, u > 3.16 && u < 4, () => screenBox(1));
    }
    if (u !== was) { moving = true; underline = null; if (px >= 0 && frame % 6 === 0) point(px, py); } else if (moving) { moving = false; if (px >= 0) point(px, py); }
    near.forEach((v, i) => near[i] = mix(v, pointed === i && (i ? u > 3.1 && u < 4 : u > 1.2 && u < 2.3) ? 1 : 0, ease(dt, 7)));
    if (!motion.paused) {
      pointer.sx = mix(pointer.sx, pointer.x, ease(dt, 2.2));
      pointer.sy = mix(pointer.sy, pointer.y, ease(dt, 2.2));
    }
    /* at rest: on the cover the whole picture breaks now and then; further on, where you read, only one piece */
    if (!burst && !still && !speed) {
      if (u < .1 && time > nextBurst) glitch();
      else if (!crack && time > nextCrack) { nextCrack = time + (u < .1 ? rand(2, 5) : rand(5, 10)); breakPiece(anyPiece(), 'alone'); }
    }
    draw(dt * motion.pace);
    sync();
    started = true;
    document.body.dataset.ready = 1;
    requestAnimationFrame(tick);
  }

  /* ---------- start ---------- */
  theme.show();
  resize();
  $('.portrait').addEventListener('load', loadPortrait);
  for (const s of shots) { loadShot(s); s.addEventListener('load', () => loadShot(s)); }
  let wait;
  /* a translator, or styles of the reader's own: the text is drawn again */
  let redraw;
  new MutationObserver(() => { clearTimeout(redraw); redraw = setTimeout(() => lost || measure(), 200); }).observe(root, { subtree: true, childList: true, characterData: true });
  addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(() => { if (canvas.clientWidth !== W || canvas.clientHeight !== H) resize(); }, 120); });
  const arrive = () => { if (location.hash in links) scrollTo(0, Math.min(toScroll(links[location.hash]), limit())); };
  arrive();
  addEventListener('load', arrive);
  Promise.all(['300 40px Hanken', '700 40px Hanken', '400 14px Hanken'].map(f => document.fonts.load(f))).then(measure, () => {});
  requestAnimationFrame(tick);
})();
