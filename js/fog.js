/* Shared by every page: the fog, its light, the thin lines that fall from a screen, and the theme.
   Plain WebGL 2, no libraries. If a browser cannot run it, the page stays a normal document. */
const Fog = (() => {
  const clamp = x => Math.min(1, Math.max(0, x));
  const mix = (a, b, k) => a + (b - a) * k;
  const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const ease = (dt, rate) => 1 - Math.exp(-dt * rate);

  /* ---------- motion ---------- */
  /* still: no glitches and no trips, because the reader's system asks for it or because it is paused in the menu. Paused, the fog stops too */
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const motion = {
    paused: (() => { try { return localStorage.motion === 'paused'; } catch { return false; } })(),
    get still() { return reduced || this.paused; },
    get pace() { return this.paused ? 0 : reduced ? .25 : 1; },
    show() {
      document.documentElement.classList.toggle('paused', this.paused);
      document.getElementById('motion').setAttribute('aria-pressed', this.paused);
    },
    /* changed: what each page does when it stops or starts again */
    listen(changed) {
      document.getElementById('motion').addEventListener('click', () => {
        this.paused = !this.paused;
        try { this.paused ? localStorage.motion = 'paused' : localStorage.removeItem('motion'); } catch {}
        this.show();
        changed();
      });
    },
  };
  motion.show();

  /* ---------- theme ---------- */
  const theme = {
    light: document.documentElement.classList.contains('light'),
    set(light) {
      this.light = light;
      try { localStorage.theme = light ? 'light' : 'dark'; } catch {}
      this.show();
    },
    show(light = this.light) {
      document.documentElement.classList.toggle('light', light);
      const button = document.getElementById('theme');
      button.setAttribute('aria-pressed', light);
    },
  };

  /* ---------- shaders ---------- */
  const TRIANGLE = `#version 300 es
in vec2 a;
void main() { gl_Position = vec4(a, 0., 1.); }`;

  /* bicubic sampling: the fog is drawn small and has to look smooth at full size */
  const CUBIC = `
vec2 cubic(sampler2D s, vec2 u, float l) {
  vec2 Z = vec2(textureSize(s, int(l))), p = u * Z - .5, i = floor(p), f = p - i;
  vec2 w0 = (1. - f) * (1. - f) * (1. - f) / 6., w1 = (4. - 6. * f * f + 3. * f * f * f) / 6., w3 = f * f * f / 6., w2 = 1. - w0 - w1 - w3;
  vec2 g0 = w0 + w1, g1 = w2 + w3, h0 = (i + w1 / g0 - .5) / Z, h1 = (i + 1.5 + w3 / g1) / Z;
  return (textureLod(s, vec2(h0.x, h0.y), l).rg * g0.x + textureLod(s, vec2(h1.x, h0.y), l).rg * g1.x) * g0.y
       + (textureLod(s, vec2(h0.x, h1.y), l).rg * g0.x + textureLod(s, vec2(h1.x, h1.y), l).rg * g1.x) * g1.y;
}
/* evens out the exposure, so the page is never too dark or too bright to read */
float exposure(sampler2D s) { return clamp(.27 / max(textureLod(s, vec2(.5), 9.).r, .01), .45, 6.); }`;

  /* light(c) gives [light, fog] at a point of the page; ground() turns it into colour.
     Dark: light over black. Light: the same light in white over a mid grey. */
  const LIGHT = `
uniform sampler2D F;
uniform float close;
float W, H;
${CUBIC}
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 light(vec2 c) {
  vec2 n = cubic(F, vec2(c.x / W, 1. - c.y / H), 0.);
  n.x *= exposure(F) * (1. + close * .75);
  float l = 1. - exp(-n.x * 1.5), b = pow(l, 1.75) * .745;
  return vec2(.44 * (1. - exp(-b / .36)), smoothstep(.3, 1.6, n.y) * (1. - l));
}
vec3 ground(vec2 L, float t) {
  if (t < .5) return vec3(.0165, .0205, .0200) + vec3(.90, 1., 1.) * L.x;
  float l = pow(min(1., -.36 * log(1. - min(.999, L.x / .44)) / .745), 1. / 1.75);
  return mix(vec3(.61, .645, .655), vec3(.975, .982, .982), pow(smoothstep(.0, .80, l), .85)) - vec3(.06, .05, .047) * L.y;
}
vec3 ink(float t) { return t < .5 ? vec3(.914, .937, .902) : vec3(.035, .05, .045); }
vec3 grain(vec3 x, vec2 c, vec2 px, float frame, float a, float b) {
  vec2 g = floor(c);
  float f = mod(frame, 64.), y = dot(x, vec3(.3, .59, .11));
  x += (hash(g + f * 17.3) + hash(g + f * 31.7 + 9.) - 1.) * (a + b * sqrt(max(y, 0.)) * max(0., 1. - y));
  return x + (hash(px + f) - .5) / 255.;
}`;

  /* light marching through noise. bend: how each page makes the fog go around what is in front of it;
     it may move u (the ray) and set thick / thin (where fog piles up or clears) */
  const fogShader = (uniforms, bend) => `#version 300 es
precision highp float;
precision highp sampler3D;
uniform sampler3D N;
uniform sampler2D A;
uniform vec2 R, cam;
uniform vec4 L;
uniform float T, z, frame, close;
${uniforms}
out vec4 o;
const float STEPS = 22.;
const mat3 TURN = mat3(.00, .80, .60, -.80, .36, -.48, -.60, -.48, .64);
float noise(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.); return texture(N, (i + f + .5) / 32.).r; }
float density(vec3 p, bool fine) {
  vec3 q = TURN * (p * vec3(1., .62, 1.) + vec3(T * .26, -T * .075, T * .205));
  q += .9 * (noise(q * .33 + 5.) - .5);
  float n = noise(q * .31) * .66 + noise(TURN * q * .78 + 3.) * .27;
  return smoothstep(.42, .72, n + (fine ? noise(TURN * q * 2.1 + 11.) * .07 : .035));
}
float dither(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
void main() {
  vec2 u = (gl_FragCoord.xy - .5 * R) / R.y;
  float thick = 0., thin = 0.;
  ${bend}
  vec3 ray = normalize(vec3(u * 1.25, 1.)), eye = vec3(cam, z), lamp = vec3(L.xy, z + L.z);
  float j = fract(dither(gl_FragCoord.xy) + frame * .618), clear = 1., lit = 0., mass = 0.;
  for (float i = 0.; i < STEPS; i++) {
    float k = (i + j) / STEPS, s = .5 + 7.5 * k * k, ds = 7.5 * 2. * max(k, .02) / STEPS;
    vec3 p = eye + ray * s;
    float d = density(p, true);
    if (close > 0.) d = mix(d, .06 + 1.45 * d, close);
    d = d * (1. + 1.3 * thick) * (1. - .75 * min(thin, 1.)) + .13 * thick;
    vec3 w = lamp - p;
    w.y = sign(w.y) * max(abs(w.y) - 1.6, 0.) * .9;
    w.x *= 1.25;
    float dl = length(w), shade = 0.;
    vec3 h = (lamp - p) * .16;
    for (float q = 1.; q < 4.; q++) shade += density(p + h * q * .9, false);
    float glow = L.w * (.10 + .90 * exp(-shade * 1.5)) / (1. + dl * dl * .62) + close * L.w * .035 + thick * L.w * .040;
    lit += clear * glow * (.24 + d * .85) * ds;
    mass += clear * d * ds;
    clear *= exp(-d * ds * .55);
  }
  o = vec4(mix(texture(A, gl_FragCoord.xy / R).rg, vec2(lit, mass * .5), .12 + .88 * step(frame, 3.)), 0., 1.);
}`;

  /* The bottom edge of a screen repeats and comes loose. The first line is as straight as the screen; from there down the fog decides:
     lines open and show where there is light, and close and fade where it is dark. Gaps are added up, so lines never cross. */
  const LINES_V = `#version 300 es
precision highp float;
uniform sampler2D F;
uniform vec2 S;
uniform vec4 B;
uniform float alpha, count, stroke;
out float vd, va;
${CUBIC}
vec2 fog(vec2 c, float l, float e) { vec2 n = cubic(F, vec2(c.x / S.x, 1. - c.y / S.y), l); return vec2(1. - exp(-n.x * e * 1.5), n.y); }
void main() {
  float q = float(gl_VertexID >> 1) / 120., side = float(gl_VertexID & 1) * 2. - 1., e = exposure(F), x = B.x + q * B.z, y = B.y, t = 0., last = 0.;
  for (int k = 1; k <= gl_InstanceID + 1; k++) {
    t = float(k) / count;
    vec2 f = fog(vec2(x, y), 4., e), mean = vec2(0.);
    float yb = B.y + B.w * pow(t, 1.35);
    for (float i = .1; i < 1.; i += .2) { vec2 g = textureLod(F, vec2((B.x + i * B.z) / S.x, 1. - yb / S.y), 5.).rg; mean += vec2(1. - exp(-g.x * e * 1.5), g.y) * .2; }
    float m = smoothstep(0., 1., .5 + (f.x - mean.x) * 2.4 + (f.y - mean.y) * .35 + (mean.x - .35) * .5);
    y += B.w * (pow(t, 1.35) - pow(last, 1.35)) * mix(1., mix(.30, 1.45, m), pow(t, .6));
    last = t;
  }
  float fade = .015 + .30 * pow(t, 1.1), ends = mix(1., smoothstep(0., fade, q) * smoothstep(0., fade, 1. - q), smoothstep(0., .35, t));
  va = alpha * ends * pow(1. - t, .8) * mix(.16, 1., smoothstep(.05, .62, fog(vec2(x, y), 3., e).x));
  vd = side * (stroke * .5 + 1.5);
  gl_Position = vec4(x / S.x * 2. - 1., (y + vd) / S.y * 2. - 1., 0., 1.);
}`;
  const LINES_F = `#version 300 es
precision highp float;
uniform float stroke, dpr;
in float vd, va;
out vec4 o;
void main() { float d = abs(vd) / length(vec2(dFdx(vd), dFdy(vd))); o = vec4(va * clamp(stroke * dpr * .5 + .5 - d, 0., 1.), 0., 0., 0.); }`;

  /* ---------- the engine ---------- */
  function create(canvas) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
    if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return null;

    const program = (fragment, vertex = TRIANGLE) => {
      const p = gl.createProgram(), u = {};
      for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
        const s = gl.createShader(type);
        gl.shaderSource(s, source);
        gl.compileShader(s);
        gl.attachShader(p, s);
      }
      gl.bindAttribLocation(p, 0, 'a');
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getAttachedShaders(p).map(s => gl.getShaderInfoLog(s)).join('\n') || gl.getProgramInfoLog(p));
      for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) {
        const { name } = gl.getActiveUniform(p, i);
        u[name.replace('[0]', '')] = gl.getUniformLocation(p, name);
      }
      return { p, u };
    };
    const filter = (min, mag = min, wrap = gl.CLAMP_TO_EDGE) => {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mag);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    };
    /* somewhere to draw: half floats for the fog, bytes for everything else */
    const target = (w, h, half = false) => {
      const x = gl.createTexture(), f = gl.createFramebuffer();
      gl.bindTexture(gl.TEXTURE_2D, x);
      gl.texImage2D(gl.TEXTURE_2D, 0, half ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, half ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
      filter(gl.LINEAR);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x, 0);
      return { x, f, w, h };
    };
    const drop = t => { if (t) { gl.deleteTexture(t.x); gl.deleteFramebuffer(t.f); } };
    const clear = t => { gl.bindFramebuffer(gl.FRAMEBUFFER, t.f); gl.viewport(0, 0, t.w, t.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); };
    const mipmap = t => { gl.bindTexture(gl.TEXTURE_2D, t.x); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); };
    const upload = source => {
      const x = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, x);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.generateMipmap(gl.TEXTURE_2D);
      filter(gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR);
      return x;
    };
    /* start a pass: program, where it draws (null: the page) and the textures it reads */
    const use = (P, to, textures) => {
      gl.useProgram(P.p);
      gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.f : null);
      gl.viewport(0, 0, to ? to.w : canvas.width, to ? to.h : canvas.height);
      textures.forEach(([name, x, type], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(type || gl.TEXTURE_2D, x); gl.uniform1i(P.u[name], i); });
      gl.activeTexture(gl.TEXTURE0);
      return P.u;
    };
    const fill = () => gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    /* the same 32³ of noise every time, so the fog always starts the same */
    const noise = gl.createTexture();
    {
      let seed = 7;
      const cube = new Uint8Array(32768).map(() => (seed = (seed * 16807) % 2147483647) / 2147483647 * 256);
      gl.bindTexture(gl.TEXTURE_3D, noise);
      gl.texImage3D(gl.TEXTURE_3D, 0, gl.R8, 32, 32, 32, 0, gl.RED, gl.UNSIGNED_BYTE, cube);
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    }

    /* the fog keeps a bit of its last frame, so two buffers take turns; [0] is always the newest */
    const fog = {
      buffers: [],
      resize(W, H, quality = 1) {
        this.buffers.forEach(drop);
        const w = Math.round(400 * quality * Math.sqrt(W / H / 1.778)), h = Math.round(w * H / W);
        this.buffers = [target(w, h, true), target(w, h, true)];
      },
      get texture() { return this.buffers[0].x; },
      draw(P, { frame, time, depth, close = 0, lamp, pointer, textures = [], set }) {
        const to = this.buffers[1], u = use(P, to, [['N', noise, gl.TEXTURE_3D], ['A', this.buffers[0].x], ...textures]);
        gl.uniform2f(u.R, to.w, to.h);
        gl.uniform1f(u.T, time);
        gl.uniform1f(u.z, depth);
        gl.uniform1f(u.frame, frame);
        gl.uniform1f(u.close, close);
        gl.uniform4f(u.L, ...lamp);
        gl.uniform2f(u.cam, (pointer.x - .5) * .5, (.5 - pointer.y) * .3);
        set(u);
        fill();
        this.buffers.reverse();
        mipmap(this.buffers[0]);
      },
    };

    const Lines = program(LINES_F, LINES_V);
    /* edges: [left, bottom, width, how far down they reach, how much they show] */
    const lines = (edges, { W, H, dpr, stroke, unit }) => {
      const u = Lines.u, count = Math.max(7, Math.round(14 * Math.min(1, unit * 1.9)));
      gl.useProgram(Lines.p);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, fog.texture);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(u.F, 1);
      gl.uniform2f(u.S, W, H);
      gl.uniform1f(u.count, count);
      gl.uniform1f(u.stroke, stroke);
      gl.uniform1f(u.dpr, dpr);
      for (const [x, y, w, reach, show] of edges) {
        gl.uniform1f(u.alpha, .52 * show);
        gl.uniform4f(u.B, x, y, w, reach);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 242, count);
      }
    };

    return { gl, program, target, drop, clear, mipmap, upload, use, fill, fog, lines, noise };
  }

  /* if frames keep arriving late, ask for less detail; twice at most */
  const pacer = lower => {
    let late = 0, level = 0;
    return dt => {
      if (level > 1 || document.hidden) return;
      late = dt > .024 ? late + 1 : Math.max(0, late - 2);
      if (late > 45) { late = 0; lower(++level); }
    };
  };

  return { motion, clamp, mix, smooth, ease, theme, create, pacer, fogShader, LIGHT };
})();
