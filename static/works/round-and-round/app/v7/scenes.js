// 《一圈又一圈》v7. Two places only: the corner where the cat sleeps, and the track seen from above.
// People never appear in person: they are shadows on the wall and traces of light on the track.
// The lane line is the hinge between the two places. Every frame is a pure function of song time.
import { clamp, lerp, range, mix, noise, rng } from '../cycle/core.js';
import { makeTextures, finish, piece } from '../cycle/paper.js';
import { gaitPose, standPose, kneelPose, blendPose, drawFigure, beatAt, BEAT, BEAT0 } from './figure.js';

export const SONG_END = 186.558435, FILM_END = 190.558435, FPS = 24;
const W = 1920, H = 1080;
const ss = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const S = (T, a, b) => ss(range(T, a, b));
const bump = (T, a, b) => { const u = range(T, a, b); return u > 0 && u < 1 ? Math.sin(u * Math.PI) : 0; };
const hold = (T, a, b, f = 0.4) => S(T, a, a + f) * (1 - S(T, b - f, b));

export const PAL = { paper: '#ece4d2', ink: '#4f4a45', inkSoft: '#7d766c', cream: '#f6efe0', track: '#8798bd', trackDeep: '#6f81a8', infield: '#b4b98f', warm: '#f0c88e', shadow: '#4c5270' };

// ---------- Sections ----------
const CORNER = [[0, 49.55], [79.48, 98.61], [119.54, 138.98], [159.48, SONG_END]];
const inCorner = (T) => CORNER.some(([a, b]) => T >= a && T < b);
export const shots = [
    { from: 0, to: 10.49, name: 'prelude' }, { from: 10.49, to: 30.38, name: 'one-afternoon' },
    { from: 30.38, to: 39.96, name: 'days-and-departures' }, { from: 39.96, to: 49.55, name: 'tree-shadow-and-faces' },
    { from: 49.55, to: 79.48, name: 'track-days-and-years' }, { from: 79.48, to: 98.61, name: 'empty-and-new' },
    { from: 98.61, to: 119.54, name: 'track-rings' }, { from: 119.54, to: 138.98, name: 'memory-and-echo' },
    { from: 138.98, to: 159.48, name: 'spiral' }, { from: 159.48, to: SONG_END, name: 'same-sunlight' },
    { from: SONG_END, to: FILM_END, name: 'real-cat' },
];

let c, IMG = {}, SPR = {}, sh, shc, tmp, tmpc, photo, lay, penA, penB;
const load = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
const canvas = (w = W, h = H) => { const k = document.createElement('canvas'); k.width = w; k.height = h; return k; };

// Cut the cat out of each painted state by comparing it with the empty corner.
function cutCat(img, empty) {
    const x0 = 1040, y0 = 540, w = W - x0, h = 1040 - y0;
    const a = canvas(w, h).getContext('2d', { willReadFrequently: true }), b = canvas(w, h).getContext('2d', { willReadFrequently: true });
    a.drawImage(img, -x0, -y0); b.drawImage(empty, -x0, -y0);
    const da = a.getImageData(0, 0, w, h), db = b.getImageData(0, 0, w, h), m = new ImageData(w, h);
    for (let i = 0; i < da.data.length; i += 4) {
        const d = Math.max(Math.abs(da.data[i] - db.data[i]), Math.abs(da.data[i + 1] - db.data[i + 1]), Math.abs(da.data[i + 2] - db.data[i + 2]));
        m.data[i + 3] = 255 * ss((d - 14) / 30);
    }
    const raw = canvas(w, h); raw.getContext('2d').putImageData(m, 0, 0);
    const soft = canvas(w, h), sc = soft.getContext('2d', { willReadFrequently: true }); sc.filter = 'blur(4px)'; sc.drawImage(raw, 0, 0);
    const sd = sc.getImageData(0, 0, w, h);
    for (let i = 3; i < sd.data.length; i += 4) sd.data[i] = 255 * ss((sd.data[i] / 255 - 0.18) / 0.32);
    sc.putImageData(sd, 0, 0);
    const out = canvas(w, h), oc = out.getContext('2d');
    oc.filter = 'blur(1.2px)'; oc.drawImage(soft, 0, 0); oc.filter = 'none';
    oc.globalCompositeOperation = 'source-in'; oc.drawImage(img, -x0, -y0);
    return { cv: out, x: x0, y: y0 };
}

export async function prepare(ctx, version = 'v7') {
    c = ctx; makeTextures();
    const names = ['lit', 'shade', 'belly', 'mid', 'sleep', 'squint', 'peek', 'stretch', 'memory', 'lib-day', 'lib-night', 'garden-summer', 'garden-autumn', 'cpu-day', 'cpu-dusk', 'ring-day', 'ring-dawn'];
    const imgs = await Promise.all(names.map((n) => load(`art/v7/${n}.webp?v=${version}`)));
    names.forEach((n, i) => (IMG[n] = imgs[i]));
    photo = await load(`art/real-cat.webp?v=${version}`);
    for (const n of ['belly', 'mid', 'sleep', 'squint', 'peek', 'stretch']) SPR[n] = cutCat(IMG[n], IMG.lit);
    sh = canvas(); shc = sh.getContext('2d'); tmp = canvas(); tmpc = tmp.getContext('2d'); lay = canvas().getContext('2d'); penA = canvas().getContext('2d'); penB = canvas().getContext('2d');
}

// ---------- Camera ----------
let CAM = { fx: 960, fy: 540, sx: 960, sy: 540, z: 1 };
function setCam(g, cam = CAM) { g.setTransform(cam.z, 0, 0, cam.z, cam.sx - cam.fx * cam.z, cam.sy - cam.fy * cam.z); }
// Painted plates must always cover the frame: keep the view inside the 1920×1080 picture.
const look = (x, y, z) => { z = Math.max(1, z); const hw = 960 / z, hh = 540 / z; return { fx: clamp(x, hw, W - hw), fy: clamp(y, hh, H - hh), sx: 960, sy: 540, z }; };
const camLerp = (a, b, t) => ({ fx: lerp(a.fx, b.fx, t), fy: lerp(a.fy, b.fy, t), sx: lerp(a.sx, b.sx, t), sy: lerp(a.sy, b.sy, t), z: Math.exp(lerp(Math.log(a.z), Math.log(b.z), t)) });


// ---------- Corner ----------
// Cat states as [time, state, dissolve seconds]. A short dissolve reads as a drawn in-between.
const POSES = [[0, 'belly'], [17.95, 'mid', 0.22], [18.62, 'sleep', 0.3], [23.95, 'peek', 0.18], [24.8, 'sleep', 0.22], [27.55, 'squint', 0.45], [29.75, 'sleep', 0.6],
    [94.62, 'stretch', 0.35], [95.95, 'mid', 0.28], [96.55, 'belly', 0.3], [129.24, 'sleep', 0], [159.48, 'belly', 0], [164.62, 'mid', 0.22], [165.25, 'sleep', 0.3]];
function poseAt(T) {
    let i = 0; while (i < POSES.length - 1 && T >= POSES[i + 1][0]) i++;
    const [t, name, d = 0] = POSES[i], prev = i ? POSES[i - 1][1] : name;
    return { a: prev, b: name, k: d ? clamp((T - t) / d) : 1 };
}
const GY = (x) => 759 + x * 0.02; // where the left wall meets the track
const CAT_HEAD = { sleep: [1522, 822], squint: [1518, 800] };

function drawSprite(name, alpha, T) {
    const s = SPR[name]; if (!s || alpha <= 0) return;
    const br = 1 + 0.007 * Math.sin(T * 2 * Math.PI * 0.4);
    c.save(); c.globalAlpha *= alpha; c.translate(s.x + s.cv.width / 2, s.y + s.cv.height * 0.82); c.scale(1, br);
    c.drawImage(s.cv, -s.cv.width / 2, -s.cv.height * 0.82); c.restore();
}

// Shadow layer: figures are drawn opaque one by one, then the whole layer is blurred and multiplied.
function shadowBegin() { shc.setTransform(1, 0, 0, 1, 0, 0); shc.clearRect(0, 0, W, H); }
function shadowFigure(pose, x, { alpha = 1, scale = 1.15, flip = 1, look: lk = {}, y = null, skew = -0.6, mirror = 0 } = {}) {
    tmpc.setTransform(1, 0, 0, 1, 0, 0); tmpc.clearRect(0, 0, W, H); setCam(tmpc);
    tmpc.translate(x, y ?? GY(x)); tmpc.transform(1, 0, skew, 1, 0, 0); tmpc.scale(scale * flip, scale * (mirror ? -0.8 : 1));
    const col = '#000';
    drawFigure(tmpc, pose, { shirt: col, pants: col, skin: col, hair: col, shoe: col, sole: col, bag: lk.bag ? col : null, hairStyle: lk.hairStyle || 0 });
    // Real shadows read heavier than the limbs that cast them: spread the silhouette a little.
    shc.setTransform(1, 0, 0, 1, 0, 0); shc.globalAlpha = alpha;
    for (const [dx, dy] of [[0, 0], [2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5]]) shc.drawImage(tmp, dx, dy);
    shc.globalAlpha = 1;
}
function shadowPaint(fn, alpha = 1) { setCam(shc); shc.globalAlpha = alpha; shc.fillStyle = '#000'; shc.strokeStyle = '#000'; fn(shc); shc.globalAlpha = 1; shc.setTransform(1, 0, 0, 1, 0, 0); }
function shadowEnd(strength, blur = 7, ground = null) {
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
    // Turn the black coverage into a cool, translucent shadow tone, then multiply.
    shc.globalCompositeOperation = 'source-in'; shc.fillStyle = PAL.shadow; shc.fillRect(0, 0, W, H); shc.globalCompositeOperation = 'source-over';
    if (ground == null) { c.filter = `blur(${blur}px)`; c.globalCompositeOperation = 'multiply'; c.globalAlpha = strength; c.drawImage(sh, 0, 0); c.restore(); return; }
    // Penumbra: crisp where the feet touch the ground, softer the farther the shadow falls from it.
    const top = ground - 520 * CAM.z, mask = (g, keepTop) => {
        const gr = g.createLinearGradient(0, top, 0, ground);
        gr.addColorStop(0, keepTop ? '#000' : 'rgba(0,0,0,0)'); gr.addColorStop(1, keepTop ? 'rgba(0,0,0,0)' : '#000');
        g.globalCompositeOperation = 'destination-in'; g.fillStyle = gr; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
    };
    for (const [g, b, keepTop] of [[penA, blur * 2.2, true], [penB, blur * 0.45, false]]) {
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.filter = `blur(${b}px)`; g.drawImage(sh, 0, 0); g.filter = 'none'; mask(g, keepTop);
    }
    penA.globalCompositeOperation = 'lighter'; penA.drawImage(penB.canvas, 0, 0); penA.globalCompositeOperation = 'source-over';
    c.globalCompositeOperation = 'multiply'; c.globalAlpha = strength; c.drawImage(penA.canvas, 0, 0);
    c.restore();
}

function hand(g, x, y, ang, open = 0) {
    g.save(); g.translate(x, y); g.rotate(ang);
    // The forearm thins out into the light, so only the hand reads clearly.
    const fa = g.createLinearGradient(-420, 0, -40, 0); fa.addColorStop(0, 'rgba(0,0,0,0)'); fa.addColorStop(1, '#000');
    g.save(); g.fillStyle = fa; g.beginPath(); g.moveTo(-420, -40); g.quadraticCurveTo(-200, -38, -40, -32); g.lineTo(-40, 28); g.quadraticCurveTo(-200, 36, -420, 44); g.closePath(); g.fill(); g.restore();
    g.beginPath(); g.ellipse(0, 0, 58, 36, 0, 0, Math.PI * 2); g.fill();
    for (let i = 0; i < 4; i++) { const yy = -24 + i * 16, len = [64, 74, 70, 56][i]; g.save(); g.translate(40, yy); g.rotate((i - 1.5) * 0.06 * (1 + open)); g.beginPath(); g.ellipse(len / 2, 0, len / 2 + 6, 8, 0, 0, Math.PI * 2); g.fill(); g.restore(); }
    g.save(); g.translate(10, 30); g.rotate(0.7 + open * 0.3); g.beginPath(); g.ellipse(26, 0, 32, 10, 0, 0, Math.PI * 2); g.fill(); g.restore();
    g.restore();
}

function treeShadow(g, T, cx, cy, spread = 1) {
    const r = rng(7);
    g.save(); g.translate(cx, cy);
    g.lineCap = 'round'; g.lineWidth = 9; g.beginPath(); g.moveTo(-600, -420); g.quadraticCurveTo(-200, -160, 120, 40); g.stroke();
    g.lineWidth = 5; g.beginPath(); g.moveTo(-260, -200); g.quadraticCurveTo(-120, -40, -10, 150); g.stroke();
    // Foliage as a few overlapping masses with ragged edges, swaying together.
    for (let m = 0; m < 6; m++) {
        const mx = (r() - 0.6) * 560 * spread, my = (r() - 0.55) * 360 * spread, sw = Math.sin(T * 0.8 + m) * 7;
        for (let i = 0; i < 26; i++) {
            const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 110;
            g.save(); g.translate(mx + Math.cos(a) * d + sw, my + Math.sin(a) * d * 0.7 + sw * 0.3); g.rotate(r() * Math.PI);
            g.beginPath(); g.ellipse(0, 0, 30 + r() * 20, 13 + r() * 7, 0, 0, Math.PI * 2); g.fill(); g.restore();
        }
    }
    g.restore();
}

function leaves(T, t0, t1, n = 6, seed = 3) {
    const u = range(T, t0, t1); if (u <= 0 || u >= 1) return;
    const r = rng(seed);
    for (let i = 0; i < n; i++) {
        const d = r() * 0.35, y0 = 300 + r() * 450, col = ['#c6a160', '#9fa66f', '#b9814f', '#d2b47a'][i % 4];
        const q = clamp((u - d) / 0.65); if (q <= 0 || q >= 1) continue;
        const x = lerp(-80, 2000, q), y = y0 + Math.sin(q * 7 + i) * 50 + q * 260;
        c.save(); c.globalAlpha = Math.sin(q * Math.PI); c.translate(x, y); c.rotate(T * (2 + i % 3) + i); c.scale(1, Math.cos(T * 4 + i));
        c.fillStyle = col; c.beginPath(); c.moveTo(-16, 0); c.quadraticCurveTo(0, -11, 17, 0); c.quadraticCurveTo(0, 11, -16, 0); c.fill(); c.restore();
    }
}

function grade(kind, a) {
    if (a <= 0) return;
    const cols = { morning: ['#c3d2e2', 0.55], dusk: ['#eba882', 0.55], blue: ['#5d7096', 0.8], sunset: ['#f1a879', 0.45], warm: ['#f6dcae', 0.35] };
    const [col, k] = cols[kind];
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'multiply'; c.globalAlpha = a * k; c.fillStyle = col; c.fillRect(0, 0, W, H); c.restore();
}

function glint(T, t0, t1) {
    const u = range(T, t0, t1); if (u <= 0 || u >= 1) return;
    const x = lerp(-200, 2120, ss(u));
    c.save(); c.globalCompositeOperation = 'screen'; c.globalAlpha = Math.sin(u * Math.PI) * 0.9;
    c.translate(x, 1009); c.scale(1, 0.09);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 260); g.addColorStop(0, 'rgba(255,248,226,.95)'); g.addColorStop(1, 'rgba(255,248,226,0)');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, 260, 0, Math.PI * 2); c.fill();
    c.setTransform(1, 0, 0, 1, 0, 0); setCam(c); c.translate(x, 930); c.scale(1, 0.3);
    const g2 = c.createRadialGradient(0, 0, 0, 0, 0, 520); g2.addColorStop(0, 'rgba(214,230,250,.32)'); g2.addColorStop(1, 'rgba(214,230,250,0)');
    c.fillStyle = g2; c.beginPath(); c.arc(0, 0, 520, 0, Math.PI * 2); c.fill(); c.restore();
}

// The corner at time T. People are added as shadows by the section functions.
function corner(T, { light = 1, cam = look(960, 540, 1), people = null, tree = null, grades = [], showCat = 1, extras = null } = {}) {
    CAM = cam; setCam(c);
    c.drawImage(IMG.shade, 0, 0, W, H);
    if (light > 0) { c.save(); c.globalAlpha = light; c.drawImage(IMG.lit, 0, 0, W, H); c.restore(); }
    const p = poseAt(T);
    if (p.k < 1) drawSprite(p.a, (1 - p.k) * showCat, T);
    drawSprite(p.b, (p.k < 1 ? p.k : 1) * showCat, T);
    shadowBegin();
    if (tree) shadowPaint((g) => treeShadow(g, T, tree[0], tree[1], tree[2] || 1), tree[3] ?? 1);
    if (people) people();
    setCam(c); shadowEnd(0.18 + 0.27 * light, 8, CAM.sy + (GY(960) - CAM.fy) * CAM.z);
    setCam(c);
    if (extras) extras();
    grades.forEach(([k, a]) => grade(k, a));
}

// ---------- Corner sections ----------
const WALK = 282, RUNV = 930;
const runAt = (t, tRef, xRef, v = RUNV) => gaitPose(t, { gait: 'run', tRef, xRef, speed: v });
const walkAt = (t, tRef, xRef, v = WALK) => gaitPose(t, { gait: 'walk', tRef, xRef, speed: v });
// A runner crossing the wall. Local units; world x = 1.25 × local.
// A runner's shadow passes fast: the pose keeps a natural cadence while the shadow sweeps across the wall,
// smeared by a film shutter, so only the rhythm reads, never the joints.
function runnerShadow(T, t0, { dir = 1, look: lk = {}, alpha = 1, v = RUNV, sweep = 1750 } = {}) {
    const span = 2600 / sweep;
    if (T < t0 - 0.1 || T > t0 + span) return;
    const x0 = dir > 0 ? -340 : 2260, tRef = beatAt(Math.round((t0 - 0.205) / BEAT));
    const n = 6, shutter = 0.5 / FPS;
    for (let k = 0; k < n; k++) {
        const t = T - shutter * (k / (n - 1));
        const x = x0 + dir * sweep * (t - t0);
        shadowFigure(runAt(t, tRef, 0, v), x, { alpha: alpha * 0.34, flip: dir, look: lk, scale: 1.25, skew: -0.75 });
    }
}
// A walker is never seen walking: on each beat the shadow is simply somewhere new, a stride further on,
// and the places it has just been stay on the wall a moment, fading — a chain of afterimages.
const strideCache = [];
function stridePose(k) {
    const i = ((k % 2) + 2) % 2;
    if (!strideCache[i]) {
        const p = walkAt(i ? BEAT : 0, 0, 0), dx = p.hip[0];
        p.hip[0] -= dx; p.legs.forEach((l) => (l.ankle[0] -= dx));
        strideCache[i] = p;
    }
    return strideCache[i];
}
const STRIDE = 300;
function ghostSteps(T, t0, t1, x0, dir, { alpha = 1, rate = 1, life = 0.9, endFade = life, pose = null, ...o } = {}) {
    const k0 = Math.ceil((t0 - BEAT0) / BEAT), k1 = Math.floor((Math.min(t1, T) - BEAT0) / BEAT);
    for (let k = Math.max(k0, k1 - 6); k <= k1; k++) {
        const tk = beatAt(k), next = k < Math.floor((t1 - BEAT0) / BEAT) ? beatAt(k + 1) : t1;
        // The present shadow is solid; once it has moved on, it lingers and fades.
        const a = T < next ? ss((T - tk) / 0.07) : 0.55 * Math.exp(-(T - next) / (k === k1 && T >= t1 ? endFade : life));
        if (a < 0.02) continue;
        shadowFigure(pose ? pose(k) : stridePose(k), x0 + dir * STRIDE * rate * (k - k0), { alpha: alpha * a, flip: dir, ...o });
    }
}
// Steps that arrive at x on beat kEnd (the figure then stops there).
const arriveFrom = (x, dir, t0, kEnd, rate = 1) => x - dir * STRIDE * rate * (kEnd - Math.ceil((t0 - BEAT0) / BEAT));
function walkerShadow(T, t0, t1, x0, dir, { look: lk = {}, alpha = 1, rate = 1 } = {}) {
    ghostSteps(T, t0, t1, x0, dir, { alpha, rate, look: lk });
}

function prelude(T) {
    const show = S(T, 2.4, 6.4);
    const cam = look(lerp(1060, 1000, S(T, 0, 10.49)), lerp(620, 560, S(T, 0, 10.49)), lerp(1.16, 1.04, S(T, 0, 10.49)));
    corner(T, { light: S(T, 5.4, 9.6), cam, grades: [['morning', 1 - S(T, 5.4, 9.6)]] });
    // Before the corner, there is only the lane line.
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1 - show; c.fillStyle = PAL.paper; c.fillRect(0, 0, W, H);
    const p = S(T, 0.4, 3.6); c.strokeStyle = PAL.cream; c.lineWidth = 9; c.lineCap = 'round'; c.globalAlpha = 1;
    c.beginPath(); c.moveTo(-20, 1009); c.lineTo(lerp(-20, 1940, p), 1009); c.stroke(); c.restore();
    // Opening title: on the bare paper, then it stays a moment as the corner comes up behind it.
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.textAlign = 'center';
    const t1 = S(T, 0.8, 2.6) * (1 - S(T, 8.4, 9.9)), t2 = S(T, 2.0, 3.6) * (1 - S(T, 8.2, 9.7));
    c.globalAlpha = t1; c.fillStyle = PAL.ink; c.font = '104px VerseHand,"PingFang SC",serif'; c.fillText('一圈又一圈', W / 2, 500 + (1 - t1) * 10);
    c.globalAlpha = t2; c.fillStyle = PAL.inkSoft; c.font = '34px VerseHand,"PingFang SC",serif'; c.fillText('药大田径场的那只猫', W / 2, 580);
    c.restore();
}

function afternoon(T) {
    // One afternoon, in real time.
    let cam;
    if (T < 12.86) cam = look(lerp(1000, 1060, S(T, 10.49, 12.86)), 560, lerp(1.04, 1.1, S(T, 10.49, 12.86)));
    else if (T < 15.49) cam = look(lerp(1420, 1440, S(T, 12.86, 15.49)), lerp(720, 728, S(T, 12.86, 15.49)), lerp(1.55, 1.65, S(T, 12.86, 15.49)));
    else if (T < 17.8) cam = look(960, 540, lerp(1.0, 1.02, S(T, 15.49, 17.8)));
    else if (T < 20.44) cam = look(lerp(1440, 1450, S(T, 17.8, 20.44)), 760, lerp(1.5, 1.58, S(T, 17.8, 20.44)));
    else if (T < 22.89) cam = look(lerp(1200, 960, S(T, 20.44, 22.89)), lerp(640, 540, S(T, 20.44, 22.89)), lerp(1.25, 1.0, S(T, 20.44, 22.89)));
    else if (T < 25.06) cam = look(lerp(960, 1180, S(T, 22.89, 25.06)), lerp(540, 620, S(T, 22.89, 25.06)), lerp(1.0, 1.22, S(T, 22.89, 25.06)));
    else if (T < 27.42) cam = look(lerp(1300, 1330, S(T, 25.06, 27.42)), 700, lerp(1.32, 1.38, S(T, 25.06, 27.42)));
    else cam = look(lerp(1470, 1480, S(T, 27.42, 30.38)), lerp(790, 795, S(T, 27.42, 30.38)), lerp(1.8, 1.9, S(T, 27.42, 30.38)));
    const tStop = beatAt(39);
    corner(T, {
        cam, light: 1,
        people: () => {
            runnerShadow(T, 15.0);
            // Someone walks up, stops by the pillar and kneels; only the shadow reaches the cat.
            if (T >= 19.6 && T < 30.38) {
                const xStop = 1020, fx = 0;
                const lk = { hairStyle: 1, bag: 1 };
                ghostSteps(T, 19.6, tStop - 0.01, arriveFrom(xStop, 1, 19.6, 39), 1, { look: lk });
                if (T >= tStop) {
                    const st = standPose(0);
                    const pose = T > 24.95 ? blendPose(st, kneelPose(0, [150, -175]), S(T, 24.95, 25.6) * (1 - S(T, 29.6, 30.3))) : st;
                    shadowFigure(pose, xStop - 0 * fx, { alpha: ss((T - tStop) / 0.07), look: lk });
                }
            }
            // Two strokes on the beat, then the hand rests while the cat squints.
            const handIn = S(T, 25.3, 25.7) * (1 - S(T, 29.5, 30.1));
            if (handIn > 0) {
                const b = beatAt, st = T < b(42) ? S(T, b(41), b(42)) : T < b(42.5) ? 1 - S(T, b(42), b(42.5)) : T < b(43.5) ? S(T, b(42.5), b(43.5)) : T < b(44) ? 1 - 0.6 * S(T, b(43.5), b(44)) : 0.4 + 0.04 * Math.sin((T - b(44)) * 8);
                const head = T > 27.5 ? CAT_HEAD.squint : CAT_HEAD.sleep;
                shadowPaint((g) => hand(g, lerp(head[0] - 30, head[0] + 60, st) - (1 - handIn) * 500, head[1] - 34 - 20 * bump(T, beatAt(42), beatAt(42.5)), 0.32), 0.92);
            }
        },
        extras: () => { leaves(T, 10.49, 13.4, 5, 4); leaves(T, 16.0, 18.3, 4, 9); glint(T, 20.6, 22.8); },
    });
}

// Draw one scene into an offscreen layer and lay it over the frame, for dissolves between places.
function layered(fn, alpha) {
    if (alpha <= 0) return; if (alpha >= 1) { fn(); return; }
    const main = c; c = lay; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, W, H);
    fn(); c = main;
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = alpha; c.drawImage(lay.canvas, 0, 0); c.restore();
}
function plate(day, night, k, cam) {
    CAM = cam; setCam(c); c.drawImage(IMG[day], 0, 0, W, H);
    if (k > 0) { c.save(); c.globalAlpha = k; c.drawImage(IMG[night], 0, 0, W, H); c.restore(); }
}

// The library across the lake: days pass in a few seconds, the windows come on, small figures pass along the shore.
function library(T) {
    const night = S(T, 31.9, 34.2);
    plate('lib-day', 'lib-night', night, look(lerp(960, 1000, S(T, 30.38, 35.2)), lerp(520, 500, S(T, 30.38, 35.2)), lerp(1.0, 1.08, S(T, 30.38, 35.2))));
    shadowBegin();
    const r = rng(53);
    for (let i = 0; i < 9; i++) {
        const t0 = 29.0 + i * 0.6 + r() * 0.3, dir = r() < 0.5 ? 1 : -1, x0 = 120 + r() * 1500, rate = 1.0 + 0.25 * r();
        const o = { scale: 0.2, skew: 0, rate: rate * 0.2, look: { hairStyle: i % 3, bag: i % 2 } };
        ghostSteps(T, t0, t0 + 6, x0, dir, { ...o, alpha: 0.9, y: 834 });
        ghostSteps(T, t0, t0 + 6, x0, dir, { ...o, alpha: 0.22, y: 846, mirror: 1 });
    }
    setCam(c); shadowEnd(0.75 - 0.25 * night, 1.2);
    grade('morning', 0.5 * (1 - S(T, 30.38, 31.6)));
}

// The medicinal garden: one summer turns to autumn; long afternoon shadows of passers-by cross the path.
function garden(T) {
    const autumn = S(T, 41.6, 43.6);
    plate('garden-summer', 'garden-autumn', autumn, look(lerp(960, 960, 0), lerp(560, 520, S(T, 39.96, 45)), lerp(1.04, 1.12, S(T, 39.96, 45))));
    shadowBegin();
    walkerShadow(T, 39.7, 43.2, -260, 1, { rate: 1, look: { hairStyle: 1, bag: 1 } });
    if (T > 42.2) runnerShadow(T, 42.6, { dir: -1, look: { hairStyle: 2 } });
    groundShadow(0.55);
    leaves(T, 42.0, 44.6, 9, 41);
}
// Cast on the ground, not on a wall: flatten the shadow layer toward the bottom of the frame.
function groundShadow(strength, blur = 5) {
    setCam(c);
    tmpc.setTransform(1, 0, 0, 1, 0, 0); tmpc.clearRect(0, 0, W, H); tmpc.drawImage(sh, 0, 0);
    shc.setTransform(1, 0, 0, 1, 0, 0); shc.clearRect(0, 0, W, H); shc.setTransform(1, 0, 0, 0.42, 0, 1080 * 0.6); shc.drawImage(tmp, 0, 0); shc.setTransform(1, 0, 0, 1, 0, 0);
    shadowEnd(strength, blur);
}

// I ♥ CPU by the lake: the afternoon someone leaves turns to dusk.
function stoneByLake(T) {
    const dusk = S(T, 81.8, 84.6);
    plate('cpu-day', 'cpu-dusk', dusk, look(lerp(960, 940, S(T, 79.48, 85.8)), 540, lerp(1.02, 1.1, S(T, 79.48, 85.8))));
    shadowBegin();
    walkerShadow(T, 79.6, 84.6, 300, 1, { rate: 1, look: { bag: 1, hairStyle: 0 } });
    walkerShadow(T, 80.4, 85.0, 1500, -1, { rate: 1.1, look: { hairStyle: 2 } });
    groundShadow(0.5 * (1 - 0.6 * dusk));
    leaves(T, 81.0, 85.4, 8, 21);
}

// 我是中国药大人: a ring of falling water on a new morning; newcomers arrive, one stops to look.
function ringFountain(T) {
    const morning = 1 - S(T, 89.7, 92.2);
    plate('ring-day', 'ring-dawn', morning, look(960, lerp(560, 540, S(T, 89.45, 94.6)), lerp(1.12, 1.04, S(T, 89.45, 94.6))));
    // The water curtain keeps falling: thin bright streaks drifting down inside the ring.
    c.save(); c.globalCompositeOperation = 'screen'; const r = rng(91);
    for (let i = 0; i < 70; i++) {
        const x = 360 + r() * 1200, len = 30 + r() * 40, y = 520 + ((r() * 230 + T * (260 + r() * 120)) % 230);
        c.globalAlpha = 0.18 + 0.2 * r(); c.strokeStyle = '#f4f7fb'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + len); c.stroke();
    }
    c.restore();
    shadowBegin();
    const r2 = rng(17);
    for (let i = 0; i < 4; i++) { const t0 = 90.2 + i * 0.7, dir = i % 2 ? -1 : 1; walkerShadow(T, t0, t0 + 5, dir > 0 ? -300 : 2100, dir, { rate: 1.05 + r2() * 0.2, alpha: 0.8, look: { hairStyle: i % 3, bag: 1 } }); }
    const tStop = beatAt(147);
    ghostSteps(T, 89.45, tStop - 0.01, arriveFrom(820, 1, 89.45, 147), 1, { look: { hairStyle: 2, bag: 1 } });
    if (T >= tStop) { const pose = standPose(0, { lean: 0.08 }); pose.head = 0.18 * S(T, tStop + 0.4, tStop + 1.2); shadowFigure(pose, 820, { alpha: ss((T - tStop) / 0.07), look: { hairStyle: 2, bag: 1 } }); }
    groundShadow(0.5 * (1 - 0.5 * morning));
}

function daysAndDepartures(T) {
    const toCorner = S(T, 34.75, 35.35);
    if (toCorner < 1) library(T);
    layered(() => cornerDays(T), toCorner);
}
function cornerDays(T) {
    // Time begins to hurry: many shadows, morning to evening, then a pair, then one leaves.
    const cam = look(lerp(900, 960, S(T, 30.38, 39.96)), 540, lerp(1.06, 1.0, S(T, 30.38, 39.96)));
    const dusk = S(T, 32.0, 34.5);
    corner(T, {
        cam, light: lerp(0.55, 0.85, dusk),
        grades: [['morning', 1 - dusk], ['dusk', dusk]],
        people: () => {
            const r = rng(31);
            for (let i = 0; i < 11; i++) {
                const t0 = 30.2 + i * 0.42 + r() * 0.2, dir = r() < 0.55 ? 1 : -1, rate = 1.0 + r() * 0.25;
                walkerShadow(T, t0, t0 + 3.2, dir > 0 ? -300 : 2000, dir, { rate, alpha: 0.85, look: { hairStyle: i % 3, bag: i % 2 } });
            }
            if (T >= 34.6) {
                const sway = Math.sin(T * 2.1) * 4, talk = Math.sin(T * 5) * 0.5 + 0.5;
                const a = standPose(0); a.hip[0] += sway; a.arms[0] = { hand: [70 + 20 * talk, -250 - 30 * talk], elbow: [-1, 0.6] };
                const b = standPose(0); b.hip[0] -= sway * 0.6;
                const leave = T > 38.2;
                shadowFigure(a, 520, { alpha: hold(T, 34.6, 40.2), look: { hairStyle: 2 } });
                if (!leave) shadowFigure(b, 780, { alpha: S(T, 34.6, 35.0), flip: -1, look: { hairStyle: 0, bag: T > 37.6 ? 1 : 0 } });
                else walkerShadow(T, 38.2, 41, 780, -1, { look: { bag: 1 } });
            }
        },
        extras: () => leaves(T, 32.6, 35.0, 5, 12),
    });
}

function treeAndFaces(T) {
    const fromLib = 1 - S(T, 39.96, 40.5), toCorner = S(T, 44.2, 44.8);
    if (toCorner < 1) { garden(T); if (fromLib > 0) layered(() => cornerDays(T), fromLib); }
    layered(() => cornerFaces(T), toCorner);
}
function cornerFaces(T) {
    const cam = look(lerp(1080, 1180, S(T, 39.96, 49.55)), lerp(560, 600, S(T, 39.96, 49.55)), lerp(1.05, 1.14, S(T, 39.96, 49.55)));
    const crawl = S(T, 44.4, 48.8);
    corner(T, {
        cam, light: 1, tree: [lerp(200, 1500, crawl), lerp(320, 560, crawl), 1, hold(T, 44.4, 48.6, 1)],
        people: () => {
            // One place on the wall, a face that keeps changing on the beat.
            if (T < 44.6) return;
            const n0 = Math.floor((T - beatAt(0)) / BEAT), f = ((T - beatAt(0)) / BEAT) % 1, k = ss((f - 0.65) / 0.35);
            const alpha = hold(T, 44.6, 49.5, 0.5);
            const looks = [{ hairStyle: 0 }, { hairStyle: 1, bag: 1 }, { hairStyle: 2 }, { hairStyle: 0, bag: 1 }, { hairStyle: 1 }];
            const pose = standPose(0, { lean: 0.02 }), sc = (n) => 1.18 + ((n * 37) % 5) * 0.03;
            shadowFigure(pose, 640, { alpha: alpha * (1 - k), scale: sc(n0), look: looks[n0 % 5] });
            shadowFigure(pose, 640, { alpha: alpha * k, scale: sc(n0 + 1), look: looks[(n0 + 1) % 5] });
        },
    });
}

function emptyAndNew(T) {
    const toNight = S(T, 85.2, 85.8), toRing = S(T, 89.2, 89.7), toCorner = S(T, 94.0, 94.6);
    if (toNight < 1) stoneByLake(T);
    if (toNight > 0 && toRing < 1) layered(() => cornerEmpty(T), toNight);
    if (toRing > 0 && toCorner < 1) layered(() => ringFountain(T), toRing);
    if (toCorner > 0) layered(() => cornerEmpty(T), toCorner);
}
function cornerEmpty(T) {
    // Someone leaves; the field empties; summer's last light goes; a new morning, a new passer-by.
    const blue = S(T, 85.5, 89.0), morning = S(T, 89.0, 90.4);
    const cam = T < 89.45 ? look(lerp(980, 900, S(T, 79.48, 89.45)), 540, lerp(1.1, 1.0, S(T, 79.48, 89.45))) : look(lerp(1000, 1200, S(T, 89.45, 98.61)), lerp(560, 640, S(T, 89.45, 98.61)), lerp(1.0, 1.2, S(T, 89.45, 98.61)));
    corner(T, {
        cam, light: T < 89.45 ? lerp(0.8, 0, blue) : lerp(0, 0.95, S(T, 89.6, 93.5)),
        grades: T < 89.45 ? [['dusk', 1 - blue * 0.3], ['blue', blue]] : [['blue', 1 - morning], ['morning', morning * (1 - S(T, 92, 95))]],
        people: () => {
            walkerShadow(T, 79.3, 83.5, 900, -1, { look: { bag: 1, hairStyle: 0 } });
            // The newcomer stops, looks for a while, and walks on.
            if (T >= 89.45 && T < 96.2) {
                const tStop = beatAt(147);
                const lk = { hairStyle: 2, bag: 1 }, out = S(T, 95.2, 96.2);
                ghostSteps(T, 89.45, tStop - 0.01, arriveFrom(820, 1, 89.45, 147), 1, { look: lk });
                if (T >= tStop) {
                    const pose = standPose(0, { lean: 0.08 }); pose.head = 0.18 * S(T, tStop + 0.4, tStop + 1.2);
                    shadowFigure(pose, 820, { alpha: ss((T - tStop) / 0.07) * (1 - out), look: lk });
                }
            }
            runnerShadow(T, 97.1, { look: { hairStyle: 1 } });
        },
        extras: () => { leaves(T, 84.4, 88.6, 8, 21); },
    });
}

function memoryAndEcho(T) {
    const toSleep = T >= 129.24;
    const cam = T < 129.24 ? look(lerp(900, 980, S(T, 119.54, 129.24)), lerp(520, 540, S(T, 119.54, 129.24)), lerp(1.05, 1.0, S(T, 119.54, 129.24)))
        : look(lerp(1300, 1060, S(T, 129.24, 138.98)), lerp(700, 580, S(T, 129.24, 138.98)), lerp(1.4, 1.06, S(T, 129.24, 138.98)));
    const crawl = S(T, 119.54, 124.3);
    corner(T, {
        cam, light: T < 129.24 ? 0.9 : 1, grades: T < 129.24 ? [['warm', 0.6]] : [],
        tree: T < 129.24 ? [lerp(-200, 900, crawl), lerp(380, 520, crawl), 1.1, 1 - S(T, 127.5, 129.2)] : null,
        people: () => {
            // Everyone who once passed walks away at once, in every direction.
            if (T >= 124.3 && T < 129.24) {
                const r = rng(77);
                for (let i = 0; i < 9; i++) { const dir = i % 2 ? 1 : -1, x0 = 300 + r() * 800; walkerShadow(T, 124.3 + i * 0.18, 129.3, x0, dir, { rate: 1.15, alpha: 0.55 * (1 - S(T, 127.6, 129.2)), look: { hairStyle: i % 3, bag: (i + 1) % 2 } }); }
            }
            // In the dream, all the passers-by of the film replay at once, faintly.
            if (T >= 134.27) {
                const a = hold(T, 134.27, 138.9, 0.8) * 0.5;
                runnerShadow(T - 134.27 + 15.0, 15.0, { alpha: a });
                walkerShadow(T - 134.27 + 30.4, 30.4, 34, -300, 1, { rate: 1.1, alpha: a });
                walkerShadow(T - 134.27 + 30.8, 30.8, 34.5, 2000, -1, { rate: 1.2, alpha: a, look: { bag: 1 } });
                runnerShadow(T - 134.27 + 1.2 + 97.1, 97.1, { alpha: a, dir: -1 });
            }
        },
        extras: () => {
            // A painted memory pinned to the wall: the same corner, the same cat, young.
            const a = hold(T, 121.5, 128.6, 0.9);
            if (a > 0) {
                c.save(); c.globalAlpha = a; c.translate(560, 330); c.rotate(-0.035 + 0.01 * Math.sin(T * 0.7));
                const w = 560, h = 315; c.shadowColor = 'rgba(60,40,20,.25)'; c.shadowBlur = 18; c.shadowOffsetY = 8;
                c.fillStyle = '#f7f1e3'; c.fillRect(-w / 2 - 18, -h / 2 - 18, w + 36, h + 70); c.shadowColor = 'transparent';
                c.drawImage(IMG.memory, -w / 2, -h / 2, w, h); c.restore();
            }
            const pins = [['lib-day', 122.6, 250, 640, 0.05], ['garden-autumn', 123.6, 820, 590, -0.06]];
            for (const [n, t0, x, y, rot] of pins) {
                const b = hold(T, t0, 128.6, 0.9); if (b <= 0) continue;
                c.save(); c.globalAlpha = b; c.translate(x, y); c.rotate(rot + 0.008 * Math.sin(T * 0.6 + x));
                const w = 380, h = 214; c.shadowColor = 'rgba(60,40,20,.25)'; c.shadowBlur = 14; c.shadowOffsetY = 6;
                c.fillStyle = '#f7f1e3'; c.fillRect(-w / 2 - 14, -h / 2 - 14, w + 28, h + 52); c.shadowColor = 'transparent';
                c.globalAlpha = b * 0.92; c.drawImage(IMG[n], -w / 2, -h / 2, w, h); c.restore();
            }
        },
    });
}

function sameSunlight(T) {
    let cam;
    if (T < 164.43) cam = look(lerp(1000, 1060, S(T, 159.48, 164.43)), 560, lerp(1.04, 1.1, S(T, 159.48, 164.43)));
    else if (T < 169.8) cam = look(lerp(1440, 1450, S(T, 164.43, 169.8)), 760, lerp(1.5, 1.55, S(T, 164.43, 169.8)));
    else cam = look(lerp(1300, 960, S(T, 169.8, 178)), lerp(700, 540, S(T, 169.8, 178)), lerp(1.4, 1.0, S(T, 169.8, 178)));
    const sunset = S(T, 172, 184);
    corner(T, {
        cam, light: 1 - 0.5 * S(T, 180, 185.5), grades: [['sunset', sunset]],
        people: () => runnerShadow(T, 161.77, { look: { hairStyle: 2 } }),
        extras: () => { glint(T, 167.2, 169.6); },
    });
    // Title and dedication, set quietly on the wall.
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
    const a1 = S(T, 173.0, 175.0), a2 = S(T, 175.6, 177.6), out = S(T, 184.2, 186.4);
    c.fillStyle = PAL.ink; c.textAlign = 'left';
    c.globalAlpha = a1 * (1 - out); c.font = '76px VerseHand,"PingFang SC",serif'; c.fillText('一圈又一圈', 170, 390);
    c.globalAlpha = a2 * (1 - out); c.font = '30px VerseHand,"PingFang SC",serif'; c.fillStyle = PAL.inkSoft; c.fillText('1936 — 2026', 174, 456);
    c.globalAlpha = out; c.fillStyle = '#1f2a30'; c.fillRect(0, 0, W, H);
    c.restore();
}

// ---------- Track from above ----------
const A = 360, R0 = 190, LANE = 18, NL = 6;
const perim = (r) => 4 * A + 2 * Math.PI * r;
function stadium(s, r) {
    const L = perim(r); s = ((s % L) + L) % L;
    if (s < 2 * A) return [-A + s, r, 1, 0];
    s -= 2 * A; if (s < Math.PI * r) { const f = Math.PI / 2 - s / r; return [A + r * Math.cos(f), r * Math.sin(f), Math.sin(f), -Math.cos(f)]; }
    s -= Math.PI * r; if (s < 2 * A) return [A - s, -r, -1, 0];
    s -= 2 * A; const f = -Math.PI / 2 - s / r; return [-A + r * Math.cos(f), r * Math.sin(f), Math.sin(f), -Math.cos(f)];
}
let VIEW = { pitch: Math.PI / 2, rot: 0, cam: { fx: 0, fy: 0, sx: 960, sy: 560, z: 1 }, lift: 0 };
function proj(x, y, z = 0) {
    const cr = Math.cos(VIEW.rot), sr = Math.sin(VIEW.rot), X = x * cr - y * sr, Y = x * sr + y * cr;
    const py = Y * Math.sin(VIEW.pitch) - (z - VIEW.lift) * Math.cos(VIEW.pitch), k = VIEW.cam;
    return [k.sx + (X - k.fx) * k.z, k.sy + (py - k.fy) * k.z];
}
function ringPath(r, z = 0, n = 160) { const L = perim(r), out = []; for (let i = 0; i <= n; i++) { const p = stadium((i / n) * L, r); out.push(proj(p[0], p[1], z)); } return out; }
function polyFill(pts, col) { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.closePath(); c.fillStyle = col; c.fill(); }
function polyLine(pts, col, w, alpha = 1) { c.save(); c.globalAlpha *= alpha; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.strokeStyle = col; c.lineWidth = w; c.lineJoin = 'round'; c.stroke(); c.restore(); }

// A runner is a point that travels along a lane; its past is a trace that never fully fades.
function runnerPos(rn, t) {
    const dt = Math.max(0, t - rn.t0), s = rn.s0 + rn.v * dt + 0.5 * (rn.acc || 0) * dt * dt;
    const r = R0 + LANE * (rn.lane + 0.5);
    if (rn.leave != null && t > rn.leave) {
        const sl = rn.s0 + rn.v * (rn.leave - rn.t0) + 0.5 * (rn.acc || 0) * (rn.leave - rn.t0) ** 2, p = stadium(sl, r), d = (t - rn.leave) * rn.v * 1.1;
        const ang = rn.angle ?? 0, tx = p[2] * Math.cos(ang) - p[3] * Math.sin(ang), ty = p[2] * Math.sin(ang) + p[3] * Math.cos(ang);
        return { x: p[0] + tx * d, y: p[1] + ty * d, z: (sl / perim(r)) * (rn.rise || 0) + d * (rn.up || 0), s: sl, r };
    }
    const p = stadium(s, r);
    return { x: p[0], y: p[1], z: ((s - rn.s0) / perim(r)) * (rn.rise || 0), s, r };
}
function drawRunner(rn, T, { trail = 1.4, history = 0, col = PAL.cream } = {}) {
    if (T < rn.t0) return;
    const pts = [], t1 = T, step = 1 / 40;
    const from = history ? rn.t0 : Math.max(rn.t0, T - trail);
    for (let t = from; t <= t1; t += step) { const p = runnerPos(rn, t); pts.push([...proj(p.x, p.y, p.z), (t - from) / (t1 - from || 1)]); }
    c.save(); c.lineCap = 'round';
    const zf = Math.min(2.2, VIEW.cam.z);
    for (const [wk, ak] of [[3.2, 0.18], [1, 1]]) {
        for (let i = 1; i < pts.length; i++) {
            const a = pts[i][2], age = t1 - (from + i * step);
            const alpha = history ? Math.max(0.28, Math.exp(-age / 9)) * 0.9 : a * 0.95;
            c.globalAlpha = alpha * ak * (rn.alpha ?? 1); c.strokeStyle = rn.col || col; c.lineWidth = (history ? 3 : 4.4) * zf * wk;
            c.beginPath(); c.moveTo(pts[i - 1][0], pts[i - 1][1]); c.lineTo(pts[i][0], pts[i][1]); c.stroke();
        }
    }
    const p = runnerPos(rn, T), q = proj(p.x, p.y, p.z);
    c.globalAlpha = rn.alpha ?? 1; c.fillStyle = 'rgba(60,70,95,.25)'; c.beginPath(); c.ellipse(q[0] + 3, q[1] + 3, 7, 4, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = rn.dot || '#fffaf0'; c.beginPath(); c.arc(q[0], q[1], 5.5 * Math.min(2, VIEW.cam.z), 0, Math.PI * 2); c.fill();
    c.restore();
}

function trackBase(T, { infield = PAL.infield, rings = 0, ringSeed = 1, z = 0, night = 0 } = {}) {
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = PAL.paper; c.fillRect(0, 0, W, H);
    // Stand wall above the top straight, with the pillar corner where the cat lives.
    const wallA = proj(-A - 340, -R0 - LANE * NL - 120), wallB = proj(A + 340, -R0 - LANE * NL - 120);
    c.save(); c.strokeStyle = '#ddd2bd'; c.lineWidth = 26 * VIEW.cam.z; c.beginPath(); c.moveTo(...wallA); c.lineTo(...wallB); c.stroke(); c.restore();
    // Cut-paper track: textured pieces with a soft lift, so it belongs with the painted corner.
    piece(c, ringPath(R0 + LANE * NL + 14, z), PAL.trackDeep, { shadow: true, lift: 1, tex: 0.7 });
    piece(c, ringPath(R0 + LANE * NL, z), PAL.track, { shadow: false, tex: 0.6 });
    piece(c, ringPath(R0, z), infield, { shadow: true, lift: 0.4, tex: 0.7 });
    for (let l = 0; l <= NL; l++) polyLine(ringPath(R0 + l * LANE, z), PAL.cream, Math.max(1.2, 1.5 * VIEW.cam.z), 0.9);
    // Growth rings: every lap ever run leaves a line, slightly offset, like a tree.
    const r = rng(ringSeed);
    for (let i = 0; i < rings; i++) { const rr = R0 + 4 + ((i * 7.3 + r() * 6) % (LANE * NL - 8)); polyLine(ringPath(rr, z, 120), '#fbf4e4', 1.4 * Math.min(2, VIEW.cam.z), 0.22 + 0.14 * r()); }
    if (night > 0) { c.save(); c.globalCompositeOperation = 'multiply'; c.globalAlpha = night; c.fillStyle = '#5f6f95'; c.fillRect(0, 0, W, H); c.restore(); }
}

const CAM_TOP = { fx: 0, fy: 0, sx: 960, sy: 560, z: 1 }, CAM_LANE = { fx: 0, fy: R0 + LANE * 3, sx: 960, sy: 640, z: 5 };
function dayNight(T, a, b) { const u = range(T, a, b); return u > 0 && u < 1 ? 0.55 * (0.5 - 0.5 * Math.cos(((T - a) / (2 * BEAT)) * Math.PI * 2)) * Math.sin(u * Math.PI) ** 0.3 : 0; }

const R1 = [
    { lane: 1, s0: 0, t0: 49.0, v: 820, acc: 60 }, { lane: 3, s0: 900, t0: 50.4, v: 760, acc: 70, col: '#f3e1c2' },
    { lane: 4, s0: 300, t0: 54.84, v: 900, leave: 56.3, angle: -0.25 }, { lane: 0, s0: 1500, t0: 59.55, v: 950, acc: 120 },
    { lane: 2, s0: 200, t0: 60.5, v: 900, acc: 140, col: '#f3e1c2' }, { lane: 5, s0: 2100, t0: 61.2, v: 880, acc: 150 },
    { lane: 4, s0: 600, t0: 64.76, v: 1000, leave: 66.1, angle: 0.35 }, { lane: 2, s0: 2400, t0: 65.1, v: 1000, leave: 66.8, angle: -0.5, col: '#f3e1c2' },
];
function trackOne(T) {
    // Chorus one: days (light flickers on the beat), then years (seasons in the infield, rings pile up).
    const intro = S(T, 49.55, 51.6), outro = S(T, 76.6, 79.48);
    VIEW = { pitch: Math.PI / 2, rot: lerp(0, -0.12, S(T, 49.55, 79.48)) + 0.25 * S(T, 72.04, 79.48) * (1 - outro), lift: 0, cam: camLerp(CAM_LANE, CAM_TOP, intro * (1 - outro)) };
    if (outro > 0) VIEW.rot = lerp(VIEW.rot, 0, outro);
    const seasons = ['#b9c48f', '#a1b07a', '#c7a46c', '#e0e0d6'], si = range(T, 59.55, 69.55) * 4;
    const i0 = Math.min(3, Math.floor(si)), inf = T < 59.55 ? PAL.infield : T > 69.55 ? PAL.infield : mix(seasons[i0], seasons[Math.min(3, i0 + 1)], ss((si - i0 - 0.75) / 0.25));
    const laps = Math.floor(clamp((T - 49.55) / 22) ** 1.6 * 60);
    trackBase(T, { infield: inf, rings: laps, night: dayNight(T, 52.4, 54.9) });
    R1.forEach((rn) => drawRunner(rn, T, { trail: 1.2 }));
    if (T > 66.5) R1.slice(6).forEach((rn) => drawRunner(rn, T, { history: 1 }));
    weather(T, 59.55, 69.55);
}
function weather(T, a, b) {
    const si = range(T, a, b) * 4; if (si <= 0 || si >= 4) return;
    const r = rng(5);
    c.save();
    for (let i = 0; i < 40; i++) {
        const x = r() * W, y0 = r() * H, sp = 60 + r() * 80, y = (y0 + (T - a) * sp) % H;
        if (si > 2 && si < 3) { c.fillStyle = ['#c4925a', '#b97b4c', '#d2aa6b'][i % 3]; c.globalAlpha = 0.7 * Math.sin((si - 2) * Math.PI); c.save(); c.translate(x + Math.sin(T + i) * 30, y); c.rotate(T * 2 + i); c.beginPath(); c.ellipse(0, 0, 9, 4, 0, 0, Math.PI * 2); c.fill(); c.restore(); }
        if (si > 3) { c.fillStyle = '#ffffff'; c.globalAlpha = 0.8 * Math.sin((si - 3) * Math.PI); c.beginPath(); c.arc(x + Math.sin(T * 0.8 + i) * 20, y, 2.4, 0, Math.PI * 2); c.fill(); }
    }
    c.restore();
}

const R2 = [
    { lane: 2, s0: 0, t0: 98.3, v: 1100, acc: 160 }, { lane: 0, s0: 1300, t0: 99.0, v: 1050, acc: 180, col: '#f3e1c2' },
    { lane: 5, s0: 700, t0: 104.37, v: 1000, leave: 105.6, angle: 0.15 }, { lane: 3, s0: 2000, t0: 108.9, v: 1200, acc: 200 },
    ...Array.from({ length: 6 }, (_, i) => ({ lane: i, s0: 400 + i * 470, t0: 115.6 + i * 0.12, v: 1000, leave: 116.77 + i * 0.22, angle: -0.9 + i * 0.36, col: i % 2 ? '#f3e1c2' : null })),
];
function trackTwo(T) {
    // Chorus two: the rings are already many; footsteps stay; stories leave in every direction.
    const intro = S(T, 98.61, 100.6), outro = S(T, 118.0, 119.54);
    VIEW = { pitch: Math.PI / 2, rot: 0.08 * Math.sin((T - 98.61) * 0.2), lift: 0, cam: camLerp(CAM_LANE, CAM_TOP, intro * (1 - outro)) };
    trackBase(T, { rings: 60 + Math.floor(range(T, 98.61, 116) * 70), ringSeed: 2, night: dayNight(T, 102.0, 104.4) + 0.12, infield: '#acb487' });
    R2.forEach((rn) => drawRunner(rn, T, { trail: 1.2, history: T > 116.77 && rn.leave ? 1 : 0 }));
    if (T >= 114.29) {
        // Footprints left on the inside lane stay lit.
        const n = Math.floor(range(T, 114.29, 116.6) * 24);
        for (let i = 0; i < n; i++) { const p = stadium(i * 70 + 200, R0 + 9 + (i % 2 ? 4 : -4)), q = proj(p[0], p[1]); c.save(); c.fillStyle = '#fbf3df'; c.globalAlpha = 0.8 * (1 - outro); c.beginPath(); c.ellipse(q[0], q[1], 4 * VIEW.cam.z, 2.4 * VIEW.cam.z, Math.atan2(p[3], p[2]), 0, Math.PI * 2); c.fill(); c.restore(); }
    }
}

const R3 = Array.from({ length: 4 }, (_, i) => ({ lane: [1, 2, 4, 5][i], s0: i * 740, t0: 138.4 + i * 0.3, v: 1100, acc: 120, rise: 90, col: i % 2 ? '#f6e6c8' : null }));
function spiral(T) {
    // The laps lift off the ground: seen from the side, going round is also going up.
    const tilt = S(T, 139.4, 143.2), collapse = S(T, 156.0, 158.4), dive = S(T, 158.0, 159.48);
    const pitch = lerp(Math.PI / 2, 0.42, tilt * (1 - collapse));
    R3.forEach((rn, i) => { rn.rise = 90 * (1 - collapse); if (T > 154.17) { rn.leave = 154.17 + i * 0.35; rn.angle = (i - 1.5) * 0.5; rn.up = 0.35 * (1 - collapse); } else { rn.leave = null; } });
    const top = runnerPos(R3[0], T).z;
    VIEW = { pitch, rot: 0.5 * S(T, 139.4, 156) * (1 - collapse), lift: top * 0.55 * (1 - collapse), cam: camLerp(camLerp(CAM_LANE, CAM_TOP, S(T, 138.98, 140.4)), CAM_LANE, dive) };
    VIEW.cam = { ...VIEW.cam, z: VIEW.cam.z * lerp(1, 0.82, tilt * (1 - collapse)) };
    trackBase(T, { rings: 130, ringSeed: 3, infield: '#aab387', night: dayNight(T, 141.8, 144.4) });
    R3.forEach((rn) => drawRunner(rn, T, { history: 1 }));
    if (T > 151.69 && T < 156.9) R3.forEach((rn) => drawRunner(rn, T, { trail: 0.8 }));
}

function realCat(T) {
    // The real photo, printed and laid on the same paper as the film; the line sits beside it.
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = PAL.paper; c.fillRect(0, 0, W, H);
    const a = S(T, SONG_END, SONG_END + 0.8), b = S(T, SONG_END + 0.9, SONG_END + 1.8);
    const h = 780, w = (h * photo.width) / photo.height, m = 26;
    c.save(); c.globalAlpha = a; c.translate(700, 545 + (1 - a) * 12); c.rotate(-0.03);
    c.shadowColor = 'rgba(70,50,30,.28)'; c.shadowBlur = 26; c.shadowOffsetY = 10;
    c.fillStyle = '#f8f4ea'; c.fillRect(-w / 2 - m, -h / 2 - m, w + 2 * m, h + 2 * m + 40); c.shadowColor = 'transparent';
    c.drawImage(photo, -w / 2, -h / 2, w, h);
    // Warm the cold blue of the phone photo a little toward the film's light.
    c.globalCompositeOperation = 'soft-light'; c.globalAlpha = a * 0.35; c.fillStyle = '#f0c88e'; c.fillRect(-w / 2, -h / 2, w, h);
    c.restore();
    c.save(); c.globalAlpha = b; c.fillStyle = PAL.ink; c.textAlign = 'left';
    c.font = '44px VerseHand,"PingFang SC",serif'; c.fillText('献给药大田径场的', 1130, 500);
    c.fillText('那只猫', 1130, 570); c.restore();
}

// ---------- Captions ----------
function caption(T, lyrics) {
    const i = lyrics.findIndex((l) => T >= l.t && T < l.end); if (i < 0) return null;
    const l = lyrics[i], age = T - l.t, dur = l.end - l.t, out = clamp((age - dur + 0.3) / 0.3);
    // One place and one voice for every line: bottom centre, warm white serif, a soft shadow instead of an outline.
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.font = '42px Film,"Songti SC",serif';
    const chars = [...l.text], ws = chars.map((ch) => c.measureText(ch).width + 4), total = ws.reduce((a, b) => a + b, 0);
    const x0 = (W - total) / 2, y = 1012; let x = x0;
    // A faint dark haze behind the line keeps it readable on pale paper and wall.
    const hz = c.createRadialGradient(W / 2, y - 14, 0, W / 2, y - 14, total * 0.75 + 80);
    hz.addColorStop(0, 'rgba(28,30,38,.5)'); hz.addColorStop(0.55, 'rgba(28,30,38,.28)'); hz.addColorStop(1, 'rgba(28,30,38,0)');
    c.globalAlpha = 1 - out; c.save(); c.translate(0, y - 14); c.scale(1, 0.2); c.translate(0, -(y - 14)); c.fillStyle = hz; c.fillRect(0, y - 14 - total, W, total * 2); c.restore();
    c.fillStyle = '#fbf4e4'; c.shadowColor = 'rgba(20,18,16,.6)'; c.shadowBlur = 8; c.shadowOffsetY = 1.5;
    chars.forEach((ch, j) => { const k = ss((age - j * 0.03) / 0.3); c.globalAlpha = k * (1 - out); c.fillText(ch, x, y + (1 - k) * 6); x += ws[j]; });
    c.restore();
    return { index: i, x: x0, y, width: total };
}

export function draw(T, lyrics, subtitles = true) {
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.filter = 'none';
    if (T >= SONG_END) { realCat(T); c.setTransform(1, 0, 0, 1, 0, 0); finish(c, Math.floor(T * 12), W, H); return { scene: 'real-cat' }; }
    if (T < 10.49) prelude(T);
    else if (T < 30.38) afternoon(T);
    else if (T < 39.96) daysAndDepartures(T);
    else if (T < 49.55) treeAndFaces(T);
    else if (T < 79.48) trackOne(T);
    else if (T < 98.61) emptyAndNew(T);
    else if (T < 119.54) trackTwo(T);
    else if (T < 138.98) memoryAndEcho(T);
    else if (T < 159.48) spiral(T);
    else sameSunlight(T);
    // The lane line hand-off: a short dissolve to the corner's own lane line.
    const fadeIn = [[49.55, 0.5], [98.61, 0.5], [138.98, 0.5]].find(([t, d]) => T >= t && T < t + d);
    const fadeOut = [[79.48, 0.45], [119.54, 0.45], [159.48, 0.45]].find(([t, d]) => T >= t && T < t + d);
    if (fadeIn || fadeOut) {
        const [t, d] = fadeIn || fadeOut, k = (T - t) / d;
        c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = fadeIn ? 1 - k : 1 - k;
        c.fillStyle = PAL.paper; c.fillRect(0, 0, W, H); c.strokeStyle = PAL.cream; c.lineWidth = 9; c.beginPath(); c.moveTo(0, 1009); c.lineTo(W, 1009); c.stroke(); c.restore();
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
    finish(c, Math.floor((T + 4) * 12), W, H);
    const cap = subtitles ? caption(T, lyrics) : null;
    return { scene: (shots.find((s) => T >= s.from && T < s.to) || shots.at(-1)).name, caption: cap };
}
