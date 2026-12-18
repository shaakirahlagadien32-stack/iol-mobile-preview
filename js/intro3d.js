/**
 * IOL opening: the 3D scene (WebGL 1, no library).
 *
 * About 21 large editorial photo cards run nose to tail along one track:
 * flat across the screen, then curving into a tight 3D coil, each card
 * bending to follow it. The coil then unspools in order while the camera
 * pulls back, and every card lands on its slot in a mosaic that fills the EXACT
 * red element of the IOL logo (the triangle 0,0 / 83,0 / 0,184 in logo
 * units). The mosaic turns red along the logo's diagonal, its gaps close, and
 * a solid triangle of the exact geometry settles on top, landing on the
 * pixel box where the SVG logo takes over.
 *
 * World units are logo units (the logo is 609 x 459). y points down, the
 * logo lies in the plane z = 0, and the camera sits at negative z.
 * Everything is a pure function of time: render(t) works for any t.
 */

const TRI_W = 83, TRI_H = 184;
const LOGO_W = 609;

/* -------------------------------- timing (ms) ----------------------- */
export const S = {
  fadeIn: [80, 520],                // the first cards emerge from the black
  launch: [1750, 2550],             // the coil unspools, card by card, in a diagonal sweep
  fly: 650,                         // each card's flight to its slot
  fog: [2600, 3150],                // depth fog lifts as the mosaic forms
  clip: [2700, 3150],               // landed cards are cut to the exact silhouette
  red: [3000, 3550],                // the mosaic turns red along the diagonal
  close: [3100, 3500],              // the gaps between cards close
  solid: [3400, 3750],              // the exact solid triangle settles on top
  keys: [150, 1000, 1900, 3050, 3750], // camera keyframes
};
export const SCENE_END = 3750;

/* -------------------------------- maths ----------------------------- */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, p) => a + (b - a) * p;
const prog = (t, a, b) => clamp((t - a) / (b - a));
const smooth = (p) => p * p * (3 - 2 * p);
const inOutCubic = (p) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);
const outCubic = (p) => 1 - (1 - p) ** 3;

function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mix3 = (a, b, p) => [lerp(a[0], b[0], p), lerp(a[1], b[1], p), lerp(a[2], b[2], p)];

/** Rotate v about the unit axis k by angle a (Rodrigues). */
function rotAxis(v, k, a) {
  const c = Math.cos(a), s = Math.sin(a), kv = cross(k, v), kd = dot(k, v) * (1 - c);
  return [v[0] * c + kv[0] * s + k[0] * kd, v[1] * c + kv[1] * s + k[1] * kd, v[2] * c + kv[2] * s + k[2] * kd];
}
function perspective(fovy, aspect, near, far) {
  const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
  return [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0];
}
function lookAt(eye, target, up) {
  const z = norm(sub(eye, target)), x = norm(cross(up, z)), y = cross(z, x);
  return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1];
}
function mat4mul(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  }
  return o;
}
/** Cubic Hermite through keyframes (Catmull-Rom tangents, at rest at both ends). */
function spline(times, vals, t) {
  const n = times.length;
  if (t <= times[0]) return vals[0];
  if (t >= times[n - 1]) return vals[n - 1];
  let i = 0;
  while (t > times[i + 1]) i++;
  const tan = (j) => (j <= 0 || j >= n - 1 ? 0 : (vals[j + 1] - vals[j - 1]) / (times[j + 1] - times[j - 1]));
  const h = times[i + 1] - times[i], u = (t - times[i]) / h, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * vals[i] + (u3 - 2 * u2 + u) * h * tan(i)
    + (-2 * u3 + 3 * u2) * vals[i + 1] + (u3 - u2) * h * tan(i + 1);
}

/* ------------------------------- shaders ---------------------------- */
// aKind: 0 a card in flight, 1 a card on its slot, 2 the solid red element.
const VS = `
attribute vec3 aPos; attribute vec2 aUv; attribute float aKind; attribute float aAlpha;
uniform mat4 uMVP;
varying vec2 vUv; varying vec3 vW; varying float vKind; varying float vA;
void main() { vUv = aUv; vW = aPos; vKind = aKind; vA = aAlpha; gl_Position = uMVP * vec4(aPos, 1.0); }`;
const FS = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uTex; uniform vec3 uEye; uniform vec3 uRedCol;
uniform float uFade, uFog, uFogFar, uRed, uClip, uSolid;
varying vec2 vUv; varying vec3 vW; varying float vKind; varying float vA;
void main() {
  if (vKind > 1.5) { gl_FragColor = vec4(uRedCol, uSolid); return; }
  vec3 c = min(texture2D(uTex, vUv).rgb * 1.15 + 0.02, 1.0);
  if (!gl_FrontFacing) c *= 0.8;
  float dist = distance(uEye, vW);
  c *= mix(1.0, clamp(1.35 - dist / uFogFar, 0.1, 1.0), uFog) * uFade;
  if (vKind > 0.5) {
    // The exact silhouette: whatever lies outside the triangle fades to black, then goes.
    float d = vW.x / ${TRI_W}.0 + vW.y / ${TRI_H}.0;
    bool outside = vW.x < 0.0 || vW.y < 0.0 || d > 1.0;
    if (outside) { if (uClip > 0.999) discard; c *= 1.0 - uClip; }
    // The red sweeps from the triangle's corner to its diagonal edge.
    float r = smoothstep(0.0, 0.16, uRed * 1.32 - 0.16 - d);
    c = mix(c, uRedCol, r);
  }
  gl_FragColor = vec4(c, vA);
}`;

/* ------------------------------ the atlas --------------------------- */
const ATLAS = 2048, CELL_W = 512, CELL_H = 341, COLS = 4, ROWS = 6;
export const CELLS = COLS * ROWS;
const PLATE_COLOURS = [['#5B0A12', '#0A0203'], ['#2A2A2A', '#050505'], ['#7A0E18', '#120204'], ['#3B070D', '#000'], ['#1C1C1C', '#000']];

/* ------------------------------- the cards -------------------------- */
// About 21 large cards. Each lands in one tile of a clean mosaic that covers
// the red element: rows of equal height, each row split evenly across its
// width, so the photos meet in straight seams and the triangle's diagonal
// cuts the last card of each row.
const ROW_H = 17.3, GAP = 1.2, CARD_W = 26;
const BEND = 0.75;  // radians of curve while a card rides the coil (flat on the straight and on landing)
const SEG = 12;     // columns per card, for the curve

function buildSlots() {
  const slots = [];
  const rows = Math.ceil(TRI_H / (ROW_H + GAP));
  const rh = (TRI_H - (rows - 1) * GAP) / rows;
  for (let r = 0; r < rows; r++) {
    const y0 = r * (rh + GAP);
    const w = TRI_W * (1 - y0 / TRI_H); // the row is widest at its top edge
    const n = Math.max(1, Math.ceil(w / (CARD_W + GAP) - 0.1));
    const cw = (w - (n - 1) * GAP) / n;
    for (let c = 0; c < n; c++) {
      slots.push({ p: [c * (cw + GAP) + cw / 2, y0 + rh / 2, 0], w: cw, h: rh });
    }
  }
  return slots;
}

/* ------------------------------- the scene -------------------------- */
/**
 * createScene(canvas) -> null when WebGL is unavailable, else
 *   { cards, setImage(cell, img, focal), useCells(n), render(t, L), destroy() }
 * L = { vw, vh, home: { x, y, w } }: home is the logo's on-screen box (px)
 * where the SVG logo takes over at SCENE_END.
 */
export function createScene(canvas, { red = [236, 27, 37], seed = 11, maxDpr = 2 } = {}) {
  const gl = canvas.getContext('webgl', { antialias: true, alpha: false, depth: true, powerPreference: 'high-performance' });
  if (!gl) return null;

  const compile = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, VS));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const U = {};
  for (const n of ['uMVP', 'uTex', 'uEye', 'uRedCol', 'uFade', 'uFog', 'uFogFar', 'uRed', 'uClip', 'uSolid']) U[n] = gl.getUniformLocation(program, n);
  const A = { pos: gl.getAttribLocation(program, 'aPos'), uv: gl.getAttribLocation(program, 'aUv'), kind: gl.getAttribLocation(program, 'aKind'), alpha: gl.getAttribLocation(program, 'aAlpha') };

  /* ---------- atlas: graphic plates until photos are drawn in ---------- */
  const atlas = document.createElement('canvas');
  atlas.width = ATLAS; atlas.height = ATLAS;
  const actx = atlas.getContext('2d');
  for (let i = 0; i < CELLS; i++) {
    const [a, b] = PLATE_COLOURS[i % PLATE_COLOURS.length];
    const x = (i % COLS) * CELL_W, y = Math.floor(i / COLS) * CELL_H;
    const g = actx.createLinearGradient(x, y, x + CELL_W, y + CELL_H);
    g.addColorStop(0, a); g.addColorStop(1, b);
    actx.fillStyle = g; actx.fillRect(x, y, CELL_W, CELL_H);
  }
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  let atlasDirty = true;

  /** Draw a photo into an atlas cell, cover-cropped around its focal point. */
  function setImage(i, img, focal = [0.5, 0.5]) {
    if (i < 0 || i >= CELLS) return;
    const x = (i % COLS) * CELL_W, y = Math.floor(i / COLS) * CELL_H;
    const w = img.naturalWidth || img.videoWidth || img.width, h = img.naturalHeight || img.videoHeight || img.height;
    if (!w || !h) return;
    const s = Math.max(CELL_W / w, CELL_H / h), sw = CELL_W / s, sh = CELL_H / s;
    const sx = clamp(focal[0] * w - sw / 2, 0, w - sw), sy = clamp(focal[1] * h - sh / 2, 0, h - sh);
    actx.drawImage(img, sx, sy, sw, sh, x, y, CELL_W, CELL_H);
    atlasDirty = true;
  }

  /* ---------- the cards ---------- */
  const rnd = mulberry32(seed);
  const slots = buildSlots();
  const N = slots.length;
  // Launch order: a diagonal sweep from the triangle's corner.
  const order = slots.map((s, i) => ({ i, k: s.p[0] / TRI_W + s.p[1] / TRI_H + rnd() * 0.08 })).sort((a, b) => a.k - b.k);
  const rank = new Array(N);
  order.forEach((o, r) => { rank[o.i] = r; });
  const G = [TRI_W / 3, TRI_H / 3, 0]; // the triangle's centroid: everything happens around it
  // ONE TRACK. The cards run nose to tail as a single train: flat along a
  // straight line across the screen (right to left), then into a tight coil
  // round a vertical axis, the track curving smoothly (same direction, no
  // jump), each card bending to follow it. The train order is also the order
  // the cards fill the triangle, so the coil unspools in sequence.
  const TRACK = {
    R: 50,                  // coil radius
    rise: 3.8,              // drop per radian (one turn: 24 units, clears a card's height)
    gapS: CARD_W + 3,       // spacing along the track
    speed: 0.35,            // units per ms
    y0: G[1] - 30,          // height where the straight meets the coil
    z0: G[2],               // the straight runs at the coil's front
    t0: 290,                // when the lead card is 100 units right of the join
  };
  const cards = slots.map((s, i) => ({
    slot: s.p, sw: s.w, sh: s.h,
    q: rank[i],                                      // place in the train = fill order
    arc: [0, -6, -45],                               // every card leaves on the same gentle swoop
    launch: lerp(S.launch[0], S.launch[1], rank[i] / Math.max(1, N - 1)),
    uv: [0, 0, 1, 1],
  }));

  /** Cards take the first n cells (the photos that are ready), neighbours never sharing one. */
  function useCells(n) {
    const cells = clamp(Math.round(n), 1, CELLS);
    let step = 5; while (cells > 1 && gcd(step, cells) !== 1) step++;
    cards.forEach((c, i) => {
      const cell = (i * step) % cells;
      const cx = (cell % COLS) * CELL_W, cy = Math.floor(cell / COLS) * CELL_H;
      // Crop the cell to this card's shape (landed shape), centred.
      const a = c.sw / c.sh;
      let w = CELL_W, h = CELL_H;
      if (a < CELL_W / CELL_H) w = CELL_H * a; else h = CELL_W / a;
      const x = cx + (CELL_W - w) / 2 + 1, y = cy + (CELL_H - h) / 2 + 1;
      c.uv = [x / ATLAS, y / ATLAS, (x + w - 2) / ATLAS, (y + h - 2) / ATLAS];
    });
  }
  useCells(5);

  /** Position on the track at arc length s (s < 0: the straight; s > 0: the coil). */
  function track(sArc) {
    const { R, rise, y0, z0 } = TRACK;
    if (sArc <= 0) return { p: [G[0] - sArc, y0 + (rise / R) * sArc, z0], a: 0, bend: 0 };
    const th = sArc / R;
    return {
      p: [G[0] - R * Math.sin(th), y0 + rise * th, z0 + R - R * Math.cos(th)],
      a: -th,                                        // the card's width follows the curve
      bend: BEND * smooth(clamp(sArc / CARD_W)),     // bends in as it enters the curve
    };
  }
  const trackS = (c, t) => TRACK.speed * (t - TRACK.t0) - 100 - c.q * TRACK.gapS;
  const angLerp = (a, b, e) => { const d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * e; };
  const widthDir = (a) => [Math.cos(a), 0, Math.sin(a)];

  /* ---------- geometry: each card is SEG columns, curved like a cylinder strip */
  const FLOATS = 7; // x y z u v kind alpha
  const CARD_VERTS = SEG * 6;
  const data = new Float32Array((N * CARD_VERTS + 3) * FLOATS);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(A.pos); gl.vertexAttribPointer(A.pos, 3, gl.FLOAT, false, FLOATS * 4, 0);
  gl.enableVertexAttribArray(A.uv); gl.vertexAttribPointer(A.uv, 2, gl.FLOAT, false, FLOATS * 4, 12);
  gl.enableVertexAttribArray(A.kind); gl.vertexAttribPointer(A.kind, 1, gl.FLOAT, false, FLOATS * 4, 20);
  gl.enableVertexAttribArray(A.alpha); gl.vertexAttribPointer(A.alpha, 1, gl.FLOAT, false, FLOATS * 4, 24);

  /* ---------- the camera ---------- */
  const fovy = (50 * Math.PI) / 180, tanH = Math.tan(fovy / 2);
  function camera(t, L) {
    const { vw, vh, home } = L;
    const k = home.w / LOGO_W;                       // px per logo unit with the logo at home
    const dFinal = vh / 2 / (tanH * k);
    const tFinal = [(vw / 2 - home.x) / k, (vh / 2 - home.y) / k, 0];
    const sc2 = Math.min((0.74 * vh) / TRI_H, (0.86 * vw) / TRI_W); // the mosaic, framed
    const d2 = vh / 2 / (tanH * sc2);
    const mid = [TRI_W * 0.4, TRI_H * 0.5, 0];
    // A wide screen shows more, so the camera can sit a little closer.
    const fit = clamp(Math.sqrt(vh / vw) / 1.47, 0.85, 1);
    const K = S.keys;
    // Square on to the train; rising a little to look down into the coil as
    // it winds; back as it unspools into the red element; square onto the
    // logo plane. Distance in log space, so the moves feel like even zooms.
    const dist = Math.exp(spline(K, [Math.log(190 * fit), Math.log(200 * fit), Math.log(235 * fit), Math.log(d2), Math.log(dFinal)], t));
    const yaw = spline(K, [0, 0.05, 0.22, 0.05, 0], t);
    const pitch = spline(K, [-0.05, -0.3, -0.28, 0.02, 0], t); // negative: from above
    const roll = spline(K, [0, 0, 0.03, 0.01, 0], t);
    const C = [G[0], G[1] - 8, G[2] + TRACK.R * 0.6]; // the coil
    const target = [0, 1, 2].map((j) => spline(K, [C[j], C[j], C[j], mid[j], tFinal[j]], t));
    const off = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
    const eye = add(target, mul(off, dist));
    const up = rotAxis([0, -1, 0], norm(sub(target, eye)), roll);
    return { eye, target, up, dist };
  }

  /* ---------- render ---------- */
  let size = '';
  function render(t, L) {
    const dpr = Math.min(maxDpr, window.devicePixelRatio || 1);
    const W = Math.round(L.vw * dpr), H = Math.round(L.vh * dpr);
    if (size !== `${W}x${H}`) { size = `${W}x${H}`; canvas.width = W; canvas.height = H; }
    gl.viewport(0, 0, W, H);
    if (atlasDirty) {
      atlasDirty = false;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, atlas);
      gl.generateMipmap(gl.TEXTURE_2D);
    }

    const cam = camera(t, L);
    const proj = perspective(fovy, L.vw / L.vh, Math.max(0.5, cam.dist * 0.03), cam.dist * 1.6 + 700);
    const mvp = mat4mul(proj, lookAt(cam.eye, cam.target, cam.up));
    const gs = smooth(prog(t, S.close[0], S.close[1])); // gaps close

    const poses = cards.map((c) => {
      const e2 = inOutCubic(prog(t, c.launch, c.launch + S.fly)); // track -> slot
      const down = [0, 1, 0];
      let p, a, bend, s = 1, kind = 0;
      if (e2 >= 1) {
        p = c.slot; a = 0; bend = 0; kind = 1;
      } else {
        // While flying, the card's point on the track freezes where it left.
        const tr = track(trackS(c, Math.min(t, c.launch)));
        p = add(mix3(tr.p, c.slot, e2), mul(c.arc, Math.sin(Math.PI * e2)));
        a = angLerp(tr.a, 0, e2);
        bend = tr.bend * (1 - e2);
        s = 1 + 0.08 * Math.sin(Math.PI * e2);
      }
      const right = widthDir(a);
      const d = Math.hypot(p[0] - cam.eye[0], p[1] - cam.eye[1], p[2] - cam.eye[2]);
      return { c, p, right, down, s, kind, d, bend };
    });
    // Back to front, so a card brushing past the lens can fade out cleanly.
    poses.sort((a, b) => b.d - a.d);

    let o = 0;
    const put = (p, u, v, kind, al = 1) => { data[o++] = p[0]; data[o++] = p[1]; data[o++] = p[2]; data[o++] = u; data[o++] = v; data[o++] = kind; data[o++] = al; };
    for (const { c, p, right, down, s, kind, d, bend } of poses) {
      const sw = c.sw * s * (kind ? lerp(1, (c.sw + GAP) / c.sw * 1.01, gs) : 1);
      const sh = c.sh * s * (kind ? lerp(1, (c.sh + GAP) / c.sh * 1.01, gs) : 1);
      const al = smooth(prog(d, sw * 0.5, sw * 1.4));
      const n = cross(right, down);           // towards the ring's centre: the card curves round it
      const hd = mul(down, sh / 2);
      const [u0, v0, u1, v1] = c.uv;
      // A strip of SEG columns along the card's width, bent through `bend` radians.
      const col = (j) => {
        const f = j / SEG - 0.5;               // -0.5 .. 0.5 across the width
        if (bend < 1e-3) return add(p, mul(right, f * sw));
        const rad = sw / bend, a = f * bend;   // arc length is preserved
        return add(add(p, mul(right, rad * Math.sin(a))), mul(n, rad * (1 - Math.cos(a))));
      };
      let prev = col(0);
      for (let j = 1; j <= SEG; j++) {
        const cur = col(j);
        const ua = lerp(u0, u1, (j - 1) / SEG), ub = lerp(u0, u1, j / SEG);
        const tl = sub(prev, hd), bl = add(prev, hd), tr = sub(cur, hd), br = add(cur, hd);
        put(tl, ua, v0, kind, al); put(tr, ub, v0, kind, al); put(br, ub, v1, kind, al);
        put(tl, ua, v0, kind, al); put(br, ub, v1, kind, al); put(bl, ua, v1, kind, al);
        prev = cur;
      }
    }
    // The exact red element (drawn last, over the mosaic, without depth).
    put([0, 0, 0], 0, 0, 2); put([TRI_W, 0, 0], 0, 0, 2); put([0, TRI_H, 0], 0, 0, 2);

    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniformMatrix4fv(U.uMVP, false, mvp);
    gl.uniform1i(U.uTex, 0);
    gl.uniform3fv(U.uEye, cam.eye);
    gl.uniform3f(U.uRedCol, red[0] / 255, red[1] / 255, red[2] / 255);
    gl.uniform1f(U.uFade, smooth(prog(t, S.fadeIn[0], S.fadeIn[1])));
    gl.uniform1f(U.uFog, 1 - smooth(prog(t, S.fog[0], S.fog[1])));
    gl.uniform1f(U.uFogFar, cam.dist * 2.2 + 160);
    gl.uniform1f(U.uRed, inOutCubic(prog(t, S.red[0], S.red[1])));
    gl.uniform1f(U.uClip, smooth(prog(t, S.clip[0], S.clip[1])));
    gl.uniform1f(U.uSolid, smooth(prog(t, S.solid[0], S.solid[1])));
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true);
    gl.drawArrays(gl.TRIANGLES, 0, N * CARD_VERTS);
    if (t >= S.solid[0]) { gl.disable(gl.DEPTH_TEST); gl.drawArrays(gl.TRIANGLES, N * CARD_VERTS, 3); }
  }

  function destroy() {
    gl.deleteBuffer(buf); gl.deleteTexture(tex); gl.deleteProgram(program);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  }

  return { cards: N, setImage, useCells, render, destroy };
}

function gcd(a, b) { return b ? gcd(b, a % b) : a; }
