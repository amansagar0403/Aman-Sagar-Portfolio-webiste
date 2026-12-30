// One set of cubes, drawn on a canvas behind the whole page. Every chapter of the
// page gives the cubes a new shape, and scrolling moves them from one to the next.
// All the motion happens on the graphics card, in the vertex shader below.
import {
  BoxGeometry, Color, DataTexture, FloatType, InstancedBufferAttribute, InstancedBufferGeometry, Mesh,
  PerspectiveCamera, RGBAFormat, Scene, ShaderMaterial, TextureLoader, Vector3, WebGLRenderer,
} from 'three';

// Shapes. The page asks for one with data-shape="face", "flow" and so on.
const SHAPES = ['face', 'flow', 'services', 'glucose', 'page', 'groups', 'scan', 'letters'];

// Background and text colour for each shape.
const BLUSH = '#f6c3d4', RASPBERRY = '#83123f', NAVY = '#0f1735', WHITE = '#ffffff';
const GROUND = [BLUSH, RASPBERRY, NAVY, BLUSH, RASPBERRY, NAVY, NAVY, RASPBERRY];

// Where each shape sits on wide screens: x, y and size. 1 is half the height of the window.
const WIDE = [[0.02, -0.29, 0.84], [0, -0.53, 1], [0.82, 0, 0.72], [0.93, -0.1, 0.7], [0.8, -0.02, 0.8], [0.78, 0, 0.8], [0.78, -0.06, 0.76], [0, 0.32, 1]];
// On upright screens shapes fill whatever space the words leave, so only their
// proportions are listed: half the height, and half the width.
const REACH = [[1.09, 0.9], [1, 1], [0.9, 1.12], [0.84, 1.3], [1.08, 0.95], [0.62, 1.12], [1.14, 1], [1, 1]];

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);

const vertex = /* glsl */ `
  precision highp float;
  attribute vec2 cell;   // which cube: 0–1 across the portrait
  attribute vec4 rnd;    // four random numbers per cube
  attribute float id;

  uniform sampler2D photo, letters;
  uniform float N, time, jam, phase, t, intro, aspect, shockAge, shockSpeed;
  uniform int from, to;
  uniform vec3 placeA, placeB, shock, mouse;
  uniform vec2 turn;

  varying vec3 vColour, vN;
  varying vec2 vUv;
  varying float vPhoto, vFront, vScan;

  const vec3 RASP = vec3(0.70, 0.10, 0.34), BLUSH = vec3(0.965, 0.765, 0.83), NAVY = vec3(0.06, 0.09, 0.21), WHITE = vec3(1.0);
  const float TAU = 6.28318;

  mat3 rotX(float a) { float s = sin(a), c = cos(a); return mat3(1, 0, 0, 0, c, s, 0, -s, c); }
  mat3 rotY(float a) { float s = sin(a), c = cos(a); return mat3(c, 0, -s, 0, 1, 0, s, 0, c); }
  float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }

  struct Cube { vec3 p; vec3 s; vec3 c; float photo; mat3 r; };

  // The portrait, slightly raised by brightness. Cubes from the background drift around it.
  Cube face(bool dust) {
    Cube o; o.r = mat3(1.0);
    vec4 px = texture2D(photo, cell);
    float lum = dot(px.rgb, vec3(0.3, 0.6, 0.1));
    o.p = vec3(cell * 2.0 - 1.0, lum * 0.012);
    o.s = vec3(2.016 / N, 2.016 / N, 0.03);
    o.c = px.rgb; o.photo = 1.0;
    // The photo ends at the right and the bottom, so there it crumbles into loose cubes.
    float edge = clamp(max((cell.x - 0.78) / 0.16, (0.13 - cell.y) / 0.13), 0.0, 1.0);
    float loose = smoothstep(rnd.x * 0.9, rnd.x * 0.9 + 0.25, edge * edge);
    float drift = loose * (0.35 + 0.65 * fract(rnd.y + time * 0.05));
    vec2 out_ = vec2(smoothstep(0.7, 0.95, cell.x), -0.35 * smoothstep(0.2, 0.0, cell.y));
    o.p += vec3(out_ * drift * (0.08 + 0.4 * rnd.z * rnd.z), (rnd.w - 0.3) * 0.35 * loose);
    o.s *= vec3(vec2(1.0 - 0.75 * drift), 1.0 - 0.4 * loose);
    o.r = rotX(drift * 4.0 * (rnd.z - 0.5)) * rotY(drift * 4.0 * (rnd.w - 0.5));
    vec2 e = vec2(0.5, -0.5) / N;
    float solid = max(px.a, max(max(texture2D(photo, cell + e.xx).a, texture2D(photo, cell + e.xy).a), max(texture2D(photo, cell + e.yx).a, texture2D(photo, cell + e.yy).a)));
    if (solid < 0.4) {
      o.photo = 0.0;
      float a = rnd.x * TAU + time * 0.05 * (0.4 + rnd.y), rad = 0.75 + rnd.z * 1.5;
      o.p = vec3(cos(a) * rad * 1.25, sin(a * 1.3 + rnd.w * 6.0) * 1.05, -0.12 - rnd.w * 1.5); // Always behind the portrait.
      o.s = vec3(dust && rnd.y < 0.045 ? 0.012 + 0.03 * rnd.z * rnd.z : 0.0);
      o.s *= smoothstep(-0.25, 0.25, o.p.y + 0.1); // Keep the words below clear.
      o.c = rnd.x < 0.6 ? RASP : WHITE;
      o.r = rotX(time * rnd.x + rnd.y * 6.0) * rotY(time * rnd.z);
    }
    return o;
  }

  // Requests queueing at one slow point, then running freely once jam reaches 0.
  Cube flow() {
    Cube o; o.photo = 0.0; o.r = mat3(1.0);
    float u = fract(rnd.x + phase * (0.6 + 0.8 * rnd.z));
    float w = aspect + 0.25;
    // Jammed: nearly everything waits on the left of the gap; a few get through.
    float through = step(0.965, rnd.y);
    float q = pow(rnd.x, 0.62);
    vec3 a;
    a.x = mix(mix(-w, 0.02, q), mix(0.0, w, fract(rnd.z + phase * 0.35)), through);
    float mouth = through > 0.5 ? 0.018 : mix(0.45, 0.04, smoothstep(0.45, 1.0, q));
    a.y = (rnd.w * 2.0 - 1.0) * mouth + sin(time * 3.0 + rnd.x * 40.0) * 0.006;
    a.z = (hash(id) * 2.0 - 1.0) * mouth * 0.7;
    // Free: clean lanes across the whole window.
    float lane = floor(rnd.w * 26.0);
    vec3 b = vec3(mix(-w, w, u), (lane / 25.0 - 0.5) * 0.62, (hash(lane) - 0.5) * 0.9);
    b.y += sin(b.x * 1.6 + lane * 0.12 + time * 0.4) * 0.07;
    float k = smoothstep(0.0, 1.0, clamp((1.0 - jam) * 1.7 - (1.0 - rnd.x) * 0.7, 0.0, 1.0));
    o.p = mix(a, b, k);
    o.s = mix(vec3(0.017), vec3(0.075, 0.0085, 0.0085), k) * (0.7 + 0.6 * rnd.z);
    o.c = rnd.z < 0.62 ? WHITE : BLUSH;
    o.c = mix(o.c, mix(vec3(1.0, 0.45, 0.42), WHITE, rnd.z * 0.5), (1.0 - k) * smoothstep(0.35, 1.0, q));
    return o;
  }

  vec3 node(float n, float K) {
    if (K < 3.0) return vec3(n < 0.5 ? -0.62 : 0.62, n < 0.5 ? -0.16 : 0.16, 0.0);
    float a = n / K * TAU;
    return vec3(cos(a) * 0.82, mod(n, 2.0) < 0.5 ? 0.42 : -0.42, sin(a) * 0.82);
  }

  // K solid blocks with messages travelling between them.
  Cube network(float K) {
    Cube o; o.photo = 0.0; o.r = mat3(1.0);
    float n = mod(id, K), k = floor(id / K);
    float side = ceil(pow(N * N / K, 1.0 / 3.0));
    float size = K < 3.0 ? 0.62 : 0.36;
    vec3 g = vec3(mod(k, side), mod(floor(k / side), side), floor(k / side / side));
    if (rnd.y > 0.16) {
      vec3 l = ((g + 0.5) / side - 0.5) * size;
      float a = time * 0.25 + n * 1.3;
      o.r = rotY(a) * rotX(a * 0.7);
      o.p = node(n, K) + o.r * l;
      o.s = vec3(size / side * 0.8);
      o.c = mod(n, 3.0) < 0.5 ? BLUSH : (mod(n, 3.0) < 1.5 ? WHITE : RASP * 1.25);
    } else {
      float other = mod(n + 1.0 + floor(rnd.z * (K < 3.0 ? 1.0 : 3.0)), K);
      float u = fract(rnd.x + time * (0.1 + 0.08 * rnd.w));
      vec3 A = node(n, K), B = node(other, K);
      vec3 mid = (A + B) * 0.5 * (K < 3.0 ? 1.0 : 0.45) + vec3(0.0, K < 3.0 ? (rnd.z - 0.5) * 1.7 : 0.0, K < 3.0 ? (rnd.w - 0.5) * 0.9 : 0.0);
      o.p = mix(mix(A, mid, u), mix(mid, B, u), u);
      o.s = vec3(0.013) * (0.6 + sin(u * 3.14159) * 0.9);
      o.c = WHITE;
    }
    mat3 v = rotX(0.32) * rotY(K < 3.0 ? sin(time * 0.3) * 0.35 : time * 0.12);
    o.p = v * o.p; o.r = v * o.r;
    return o;
  }

  // A day of glucose readings, as a landscape of bars.
  Cube glucose() {
    Cube o; o.photo = 0.0;
    float x = cell.x * 2.0 - 1.0, z = cell.y * 2.0 - 1.0;
    float s = x * 2.2 + time * 0.22 + z * 0.5;
    float h = 0.34 + 0.2 * sin(s * 1.7) + 0.13 * sin(s * 3.9 + 1.0 + z) + 0.1 * sin(s * 0.8 - z * 2.0);
    h = max(h, 0.05) + 0.24 * exp(-pow(fract(s * 0.21) * 9.0 - 4.5, 2.0));
    o.p = vec3(x * 1.05, h * 0.5 - 0.35, z * 0.9);
    o.s = vec3(1.7 / N, h, 1.45 / N);
    o.c = mix(NAVY, vec3(0.32, 0.12, 0.36), smoothstep(0.15, 0.45, h));
    o.c = mix(o.c, vec3(0.86, 0.12, 0.36), smoothstep(0.46, 0.66, h));
    o.c = mix(o.c, WHITE, smoothstep(0.76, 0.98, h) * 0.7);
    o.r = rotX(0.55) * rotY(-0.45 + sin(time * 0.15) * 0.15);
    o.p = o.r * o.p;
    return o;
  }

  // A page of text with a search running over it.
  Cube paper() {
    Cube o; o.photo = 0.0;
    float row = floor(cell.y * N), line = floor(row / 6.0);
    float word = floor(cell.x * 15.0 + hash(line) * 3.0);
    bool ink = mod(row, 6.0) < 2.5 && hash(word + line * 17.0) > 0.2 && cell.x > 0.09 && cell.x < (hash(line * 3.1) > 0.75 ? 0.6 : 0.91) && cell.y > 0.07 && cell.y < 0.93;
    ink = ink && fract(cell.x * 15.0 + hash(line) * 3.0) > 0.12;
    o.p = vec3((cell.x * 2.0 - 1.0) * 0.76, cell.y * 2.0 - 1.0, 0.0);
    o.s = vec3(1.54 / N, 2.02 / N, 0.02);
    o.c = WHITE;
    if (ink) {
      float scan = fract(time * 0.13) * 1.3 - 0.15;
      float hit = step(0.86, hash(word * 1.7 + line * 5.3)) * smoothstep(0.1, 0.0, abs((1.0 - cell.y) - scan) - 0.08);
      o.c = mix(NAVY * 1.6, vec3(0.86, 0.12, 0.36), hit);
      o.p.z = 0.02 + hit * 0.17;
    }
    o.r = rotX(-0.12) * rotY(-0.5 + sin(time * 0.25) * 0.12);
    o.p = o.r * o.p;
    return o;
  }

  Cube words() {
    Cube o; o.photo = 0.0; o.r = mat3(1.0);
    vec4 d = texture2D(letters, (vec2(mod(id, N), floor(id / N)) + 0.5) / N);
    o.p = vec3(d.xy, sin(d.x * 3.0 + time * 0.8) * 0.05);
    o.s = vec3(d.z, d.z, 0.07 * step(0.0001, d.z));
    o.c = mix(WHITE, BLUSH, smoothstep(0.2, -0.2, d.y + sin(d.x * 2.0 + time * 0.5) * 0.1));
    return o;
  }

  Cube shape(int k) {
    if (k == 0) return face(true);
    if (k == 1) return flow();
    if (k == 2) return network(8.0);
    if (k == 3) return glucose();
    if (k == 4) return paper();
    if (k == 5) return network(2.0);
    if (k == 6) return face(false);
    return words();
  }

  void main() {
    Cube a = shape(from), b = shape(to);
    a.p = a.p * placeA.z + vec3(placeA.xy, 0.0); a.s *= placeA.z;
    b.p = b.p * placeB.z + vec3(placeB.xy, 0.0); b.s *= placeB.z;

    // Each cube leaves at its own moment, bursts outwards, tumbles and lands.
    float k = clamp((t - (rnd.w * 0.5 + cell.x * 0.5) * 0.45) / 0.55, 0.0, 1.0);
    k = k * k * (3.0 - 2.0 * k);
    float burst = sin(k * 3.14159);
    vec3 p = mix(a.p, b.p, k), s = mix(a.s, b.s, k);
    vec3 dir = normalize(rnd.xyz - 0.5 + vec3(0.0001));
    p += dir * burst * (0.25 + rnd.w * 0.55);
    p += 0.12 * burst * vec3(sin(p.y * 5.0 + time), cos(p.x * 5.0 + time), sin(p.x * 4.0 - time));
    p.z += burst * 0.35 * rnd.y;
    s = mix(s, vec3(min(max(s.x, max(s.y, s.z)), 0.02)), burst * 0.85);
    mat3 r = k < 0.5 ? a.r : b.r;
    if (burst > 0.001) r = r * rotX(burst * 5.0 * (rnd.x - 0.3)) * rotY(burst * 6.0 * (rnd.z - 0.4));

    // First load: fly in from all around.
    if (intro < 1.0) {
      float q = clamp((intro - rnd.w * 0.45) / 0.55, 0.0, 1.0);
      q = 1.0 - pow(1.0 - q, 3.0);
      p = mix(dir * (1.6 + rnd.y * 2.0) + vec3(0.0, 0.0, 0.6), p, q);
      s = mix(vec3(min(s.x, 0.02)), s, q);
      r = r * rotX((1.0 - q) * 6.0 * rnd.x) * rotY((1.0 - q) * 6.0 * rnd.y);
    }

    // The cursor pushes cubes up and away; a click sends a ring through them.
    vec2 away = p.xy - mouse.xy;
    float near = exp(-dot(away, away) / 0.018) * mouse.z;
    p.z += near * 0.2 * (0.35 + rnd.x);
    p.xy += away * near * 0.55 * rnd.y;
    s *= 1.0 - near * 0.3;
    r = r * rotX(near * (rnd.x - 0.5) * 2.2) * rotY(near * (rnd.y - 0.5) * 2.2);
    if (shockAge < 1.6) {
      vec2 d = p.xy - shock.xy;
      float ring = exp(-pow((length(d) - shockAge * shockSpeed) * 6.0, 2.0)) * (1.0 - shockAge / 1.6);
      p.z += ring * (0.3 + 0.5 * rnd.x);
      p.xy += normalize(d + 0.0001) * ring * 0.16 * rnd.y;
      r = r * rotX(ring * 3.0 * (rnd.x - 0.5)) * rotY(ring * 3.0 * (rnd.z - 0.5));
    }

    p = rotX(turn.x) * rotY(turn.y) * p;
    r = rotX(turn.x) * rotY(turn.y) * r;

    vN = r * normal;
    vFront = step(0.5, normal.z);
    vUv = cell + position.xy / N;
    vPhoto = mix(a.photo, b.photo, k);
    vColour = mix(a.c, b.c, k);
    vScan = (from == 6 ? 1.0 - k : 0.0) + (to == 6 ? k : 0.0);
    gl_Position = projectionMatrix * viewMatrix * vec4(p + r * (position * s), 1.0);
  }`;

const fragment = /* glsl */ `
  precision highp float;
  uniform sampler2D photo; uniform float cut, px;
  varying vec3 vColour, vN; varying vec2 vUv; varying float vPhoto, vFront, vScan;

  // What a camera sees when it photographs a monitor: subpixels, moiré, raised blacks.
  vec3 screen(vec3 c, vec2 uv) {
    vec2 w = uv + 0.012 * vec2(sin(uv.y * 5.0), sin(uv.x * 4.0 + 1.0));
    vec3 phase = vec3(0.0, 2.1, 4.2);
    vec3 moire = 0.5 + 0.5 * cos(6.2832 * (w.x * 13.0 + w.y * 5.0 + 6.0 * w.x * w.y) + phase);
    float n = max(floor(px / 5.0), 60.0);
    vec3 sub = smoothstep(0.1, 0.6, 0.5 + 0.5 * cos(6.2832 * uv.x * n - phase));
    float line = 0.82 + 0.18 * smoothstep(-0.4, 0.4, cos(6.2832 * uv.y * n));
    c = mix(vec3(dot(c, vec3(0.3, 0.6, 0.1))), c, 0.82) * vec3(0.86, 0.98, 1.12);
    return c * (0.72 + 0.62 * sub) * line * (0.84 + 0.34 * moire) + vec3(0.05, 0.06, 0.09);
  }

  void main() {
    vec3 n = normalize(vN);
    float light = 0.5 + 0.5 * max(dot(n, normalize(vec3(-0.4, 0.7, 0.75))), 0.0) + 0.12 * max(n.z, 0.0);
    // Shadows lean towards raspberry instead of grey.
    vec3 shade = mix(vec3(0.62, 0.34, 0.5), vec3(1.0), smoothstep(0.45, 1.08, light));
    vec3 c = vColour * shade;
    if (vPhoto > 0.01) {
      vec4 full = texture2D(photo, vUv);
      if (vPhoto > 0.97 && full.a < 0.5) discard; // Smooth outline while assembled.
      vec3 f = full.rgb;
      f = mix(f, screen(f, vUv), vScan * smoothstep(cut - 0.001, cut + 0.001, vUv.x));
      f = mix(f, vec3(1.0), vScan * (1.0 - smoothstep(0.002, 0.004, abs(vUv.x - cut))));
      float flat_ = smoothstep(0.86, 0.99, n.z);
      c = mix(c, f * mix(shade, vec3(1.0), max(flat_, (1.0 - vFront) * 0.7)), vPhoto);
    }
    gl_FragColor = vec4(c, 1.0);
  }`;

// Fill the closing words with cubes: draw them once, then place one cube per square.
function spell(lines, N) {
  const c = document.createElement('canvas');
  c.width = 1400; c.height = 760 * lines.length;
  const x = c.getContext('2d', { willReadFrequently: true });
  let size = 700;
  const font = () => { x.font = `800 ${size}px 'Mona Sans Variable', sans-serif`; if ('fontStretch' in x) x.fontStretch = 'expanded'; };
  font();
  const widest = Math.max(...lines.map((l) => x.measureText(l).width));
  size *= Math.min(1, 1360 / widest); font();
  x.textAlign = 'center'; x.textBaseline = 'middle';
  lines.forEach((l, i) => x.fillText(l, 700, size * 0.55 + i * size * 0.95));
  const px = x.getImageData(0, 0, c.width, c.height).data;
  let area = 0;
  for (let i = 3; i < px.length; i += 4) if (px[i] > 127) area++;
  const spots = [];
  let step = Math.sqrt(area / (N * N * 0.97));
  for (let y = step / 2; y < c.height; y += step) {
    for (let u = step / 2; u < c.width; u += step) {
      if (px[(Math.floor(y) * c.width + Math.floor(u)) * 4 + 3] > 127) spots.push([u, y]);
    }
  }
  const scale = 1 / 700, // The words are 2 units wide; place() sizes them.
     mid = (size * 0.95 * lines.length) / 2;
  const data = new Float32Array(N * N * 4);
  spots.sort(() => Math.random() - 0.5);
  for (let i = 0; i < Math.min(spots.length, N * N); i++) {
    data.set([(spots[i][0] - 700) * scale, (mid - spots[i][1]) * scale, step * scale * 0.94, 1], i * 4);
  }
  return data;
}

export async function start(canvas, page, src, cubes) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const N = cubes || (Math.min(innerWidth, innerHeight) <= 600 ? 96 : 128); // Cubes per side.
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  const [photo] = await Promise.all([new TextureLoader().loadAsync(src), document.fonts?.load("800 100px 'Mona Sans Variable'", 'Let’s talk')]);
  photo.anisotropy = renderer.capabilities.getMaxAnisotropy();
  photo.premultiplyAlpha = false;

  const box = new BoxGeometry(1, 1, 1);
  const geometry = new InstancedBufferGeometry();
  geometry.index = box.index;
  geometry.setAttribute('position', box.attributes.position);
  geometry.setAttribute('normal', box.attributes.normal);
  geometry.instanceCount = N * N;
  const cell = new Float32Array(N * N * 2), rnd = new Float32Array(N * N * 4), id = new Float32Array(N * N);
  for (let n = 0; n < N * N; n++) {
    cell.set([((n % N) + 0.5) / N, (Math.floor(n / N) + 0.5) / N], n * 2);
    rnd.set([Math.random(), Math.random(), Math.random(), Math.random()], n * 4);
    id[n] = n;
  }
  geometry.setAttribute('cell', new InstancedBufferAttribute(cell, 2));
  geometry.setAttribute('rnd', new InstancedBufferAttribute(rnd, 4));
  geometry.setAttribute('id', new InstancedBufferAttribute(id, 1));

  const letters = new DataTexture(new Float32Array(N * N * 4), N, N, RGBAFormat, FloatType);
  const v = (value) => ({ value });
  const u = {
    photo: v(photo), letters: v(letters), N: v(N), time: v(0), jam: v(1), phase: v(0), t: v(0), intro: v(0), aspect: v(1),
    from: v(0), to: v(0), placeA: v(new Vector3()), placeB: v(new Vector3()), shock: v(new Vector3()), shockAge: v(9), shockSpeed: v(1.7),
    mouse: v(new Vector3(9, 9, 0)), turn: v({ x: 0, y: 0 }), cut: v(0.5), px: v(500),
  };
  const material = new ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms: u });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  const scene = new Scene();
  scene.add(mesh);
  const camera = new PerspectiveCamera(30, 1, 0.1, 30);
  camera.position.z = 1 / Math.tan((15 * Math.PI) / 180); // z = 0 is 2 units tall.

  const root = document.documentElement;
  const bar = document.querySelector('meta[name=theme-color]'); // The phone's address bar.
  const chapters = [...page.querySelectorAll('[data-shape]')].map((el) => ({ el, shape: SHAPES.indexOf(el.dataset.shape) }));
  const sheets = [...page.querySelectorAll('.sheet')];
  // Words fade out while the cubes are in the air, so the two never fight.
  const words = chapters.map(({ el }) => [...el.querySelectorAll('[data-words]')]);
  const speed = page.querySelector('[data-speed]');
  const clock = page.querySelector('[data-clock]');
  const grounds = GROUND.map((g) => new Color().setStyle(g, ''));
  const ground = new Color();
  const pointer = { x: 0, y: 0, on: 0 };
  // Changing a style makes the browser recalculate the page, so skip repeats.
  const written = new Map();
  const write = (el, name, value) => {
    let seen = written.get(el);
    if (!seen) written.set(el, (seen = {}));
    if (seen[name] === value) return;
    seen[name] = value;
    el.style.setProperty(name, value);
  };
  const room = SHAPES.map(() => [0, 1]);
  let lighter = null; // Set if this scene hands over to one with fewer cubes.
  let spelt = null, drawn = '';
  let w = 0, h = 0, tall = false, ratio = 1, frame = 0, last = 0, began = 0, pos = 0, slow = 0, said = '';

  const place = (k, out) => {
    const a = w / h;
    if (k === 7) return out.set(0, tall ? 0.42 : 0.32, a * (tall ? 0.88 : 0.86));
    if (tall && k === 1) return out.set(0, -0.42, 0.62);
    if (tall) {
      const [top, bottom] = room[k];
      const s = Math.min((bottom - top) / h / REACH[k][0], a / REACH[k][1]);
      return out.set(0, 1 - (top + bottom) / h, Math.max(s, 0.08));
    }
    const [x, y, s] = WIDE[k];
    // x is measured towards the right edge, so shapes stay clear of the text.
    return out.set(k === 0 ? x : x * (a / 1.67), y, k === 1 ? s : s * Math.min(1, a / 1.45));
  };

  // The empty space above the words of each chapter, in pixels.
  const measure = () => {
    const nav = 54;
    for (const { el, shape } of chapters) {
      if (shape === 0) {
        const at = el.getBoundingClientRect().top;
        room[0] = [el.querySelector('h1').getBoundingClientRect().bottom - at, el.querySelector('.intro').getBoundingClientRect().top - at - 14];
      } else {
        const text = el.querySelector('.text');
        if (text) room[shape] = [nav, text.firstElementChild.getBoundingClientRect().top - text.getBoundingClientRect().top - 12];
      }
    }
  };

  const resize = () => {
    w = canvas.clientWidth; h = canvas.clientHeight;
    tall = innerWidth <= 820 && innerHeight > innerWidth; // Same rule as styles.css.
    measure();
    ratio = Math.min(devicePixelRatio, tall ? 1.75 : 2);
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    camera.aspect = u.aspect.value = w / h;
    u.shockSpeed.value = tall ? 0.75 : 1.7; // The portrait is smaller on phones, so the ripple is slower.
    if (tall) u.aspect.value = w / h / 0.62;
    camera.updateProjectionMatrix();
    // Slow, so only when the layout changes, not each time a phone hides its address bar.
    if (spelt !== tall) {
      spelt = tall;
      letters.image.data = spell(tall ? ['Let’s', 'talk'] : ['Let’s talk'], N);
      letters.needsUpdate = true;
    }
  };

  // Which chapter we are in, as a number: 2.5 is halfway between chapters 2 and 3.
  const where = () => {
    let at = 0;
    for (let n = 1; n < chapters.length; n++) {
      const top = chapters[n].el.getBoundingClientRect().top;
      const k = clamp((h * 0.92 - top) / (h * 0.86));
      if (k > 0) at = n - 1 + k;
    }
    return at;
  };

  const draw = (now) => {
    frame = requestAnimationFrame(draw);
    const real = (now - last) / 1000;
    const dt = Math.min(real, 0.05);
    last = now;
    began ||= now;

    const target = where();
    // Jump, rather than play every shape, when a link skips several chapters.
    if (still || Math.abs(target - pos) > 1.6) pos = still ? Math.round(target) : target - Math.sign(target - pos) * 0.9;
    pos = still ? pos : mix(pos, target, 1 - Math.exp(-dt * 7));
    if (Math.abs(target - pos) < 0.0005) pos = target;
    const i = Math.min(Math.floor(pos), chapters.length - 1), j = Math.min(i + 1, chapters.length - 1);
    const t = pos - i, from = chapters[i].shape, to = chapters[j].shape;

    ground.copy(grounds[from]).lerp(grounds[to], smooth(clamp((t - 0.25) / 0.5)));
    write(root, '--ground', `rgb(${[ground.r, ground.g, ground.b].map((c) => Math.round(c * 255)).join()})`);
    const hex = `#${ground.getHexString('')}`;
    if (Math.abs(target - pos) < 0.02 && bar && bar.content !== hex) bar.content = hex;
    write(root, '--ink', ground.r * 0.3 + ground.g * 0.6 + ground.b * 0.1 > 0.5 ? NAVY : WHITE);

    words.forEach((list, n) => {
      const seen = still ? 1 : smooth(clamp((0.4 - Math.abs(target - n)) / 0.16));
      for (const el of list) {
        write(el, 'opacity', seen.toFixed(3));
        write(el, '--seen', seen.toFixed(3));
        write(el, 'pointer-events', seen < 0.3 ? 'none' : 'auto');
      }
    });

    // The 20-minute story follows the scroll through its own chapter.
    const s = speed.getBoundingClientRect();
    const q = still ? 1 : clamp((-s.top - h * 0.12) / (s.height - h * 1.45));
    const jam = 1 - smooth(clamp((q - 0.3) / 0.5));
    const left = Math.round(1200 * jam);
    const say = jam > 0.004 ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'seconds';
    if (say !== said) { clock.textContent = said = say; clock.parentElement.dataset.done = say === 'seconds'; }

    // Nothing to draw while a white section covers the whole window.
    if (sheets.some((el) => { const r = el.getBoundingClientRect(); return r.top <= 0 && r.bottom >= h; })) return;

    // Reduced motion: one picture per chapter is enough.
    const view = `${pos} ${w} ${h} ${pointer.on ? pointer.x : ''}`;
    if (still && view === drawn) return;
    drawn = view;

    // Slow device: draw fewer pixels first, then use fewer cubes.
    slow = mix(slow, Math.min(real, 0.2), 0.03);
    if (now - began > 4000 && slow > 0.03 && !document.hidden) {
      slow = 0; began = now - 2400;
      if (ratio > 1) { ratio = Math.max(1, ratio - 0.5); renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); }
      else if (N > 64) { stop(); lighter = start(canvas, page, src, N > 96 ? 96 : 64); return; }
    }

    if (!still) { u.time.value += dt; u.phase.value += dt * mix(0.55, 0.12, jam); u.shockAge.value += dt; }
    u.intro.value = still || cubes ? 1 : clamp((now - began) / 2400);
    u.jam.value = jam;
    u.from.value = from; u.to.value = to; u.t.value = t;
    place(from, u.placeA.value); place(to, u.placeB.value);

    const a = w / h, mx = ((pointer.x / w) * 2 - 1) * a, my = 1 - (pointer.y / h) * 2;
    const ease = 1 - Math.exp(-dt * 10);
    const m = u.mouse.value;
    m.x = m.x > 8 ? mx : mix(m.x, mx, ease); m.y = m.y > 8 ? my : mix(m.y, my, ease);
    m.z = mix(m.z, pointer.on && !still && to !== 6 ? 1 : 0, ease * 0.6);
    const turn = u.turn.value;
    turn.x = mix(turn.x, pointer.on && !still ? -my * 0.05 : 0, ease * 0.4);
    turn.y = mix(turn.y, pointer.on && !still ? (mx / a) * 0.09 : 0, ease * 0.4);

    const f = to === 6 ? u.placeB.value : u.placeA.value;
    const over = (mx - f.x) / f.z / 2 + 0.5;
    const cut = pointer.on && over > 0 && over < 1 ? over : still ? 0.5 : 0.5 + 0.24 * Math.sin(u.time.value * 0.7);
    u.cut.value = mix(u.cut.value, cut, ease);
    u.px.value = f.z * h;
    renderer.render(scene, camera);
  };

  const move = (e) => { if (fine) { pointer.x = e.clientX; pointer.y = e.clientY; pointer.on = 1; } };
  const leave = () => { pointer.on = 0; };
  // iPhones don't send "click" for plain areas, so watch for a short tap instead.
  let down = null;
  const press = (e) => { down = e.isPrimary ? [e.clientX, e.clientY] : null; };
  const release = (e) => {
    const tap = down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 10;
    down = null;
    if (!tap || still || e.target.closest?.('a, button, .sheet')) return;
    u.shock.value.set(((e.clientX / w) * 2 - 1) * (w / h), 1 - (e.clientY / h) * 2, 0);
    u.shockAge.value = 0;
  };
  addEventListener('pointermove', move, { passive: true });
  addEventListener('pointerdown', press);
  addEventListener('pointerup', release);
  root.addEventListener('pointerleave', leave);
  addEventListener('resize', resize);
  resize();
  pos = where();
  frame = requestAnimationFrame(draw);

  function stop() {
    cancelAnimationFrame(frame);
    removeEventListener('pointermove', move);
    removeEventListener('pointerdown', press);
    removeEventListener('pointerup', release);
    root.removeEventListener('pointerleave', leave);
    removeEventListener('resize', resize);
    geometry.dispose(); material.dispose(); photo.dispose(); letters.dispose();
  }
  return () => {
    stop();
    lighter?.then((end) => end());
    words.flat().forEach((el) => { el.style.opacity = el.style.pointerEvents = ''; });
  };
}
