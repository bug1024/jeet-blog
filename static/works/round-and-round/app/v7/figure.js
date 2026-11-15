// Side-view human rig. Legs are driven by planted foot paths (no sliding) and two-bone IK;
// the upper body follows the gait phase with lean, bob, counter-swinging arms and overlap.
import { clamp, lerp, mix } from '../cycle/core.js';
import { piece } from '../cycle/paper.js';

export const BEAT = 60 / 96.8, BEAT0 = 0.205;
export const beatAt = (n) => BEAT0 + n * BEAT;
const TH = 125, SH = 122, ANK = 14, UP = 98, FORE = 90, TORSO = 150;
export const LEG = TH + SH, ARM = UP + FORE;
const ss = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const frac = (x) => x - Math.floor(x);

// Gait tables. Swing points are [fraction of swing, x relative to hip, ankle height].
const GAITS = {
    run: { cycle: 1, stance: 0.32, td: 62, liftH: 40, hip: 249, bob: 9, low: 0.3, lean: 0.2, sway: 0.03, arm: 0.72, elbow: 1.5, elbowFwd: 0.4,
        swing: [[0.32, -112, 150], [0.62, 18, 132], [0.86, 92, 52]], rotSwing: [0.65, 0.35, -0.12] },
    walk: { cycle: 2, stance: 0.62, td: 92, liftH: 36, hip: 236, bob: 9, low: 0, lean: 0.06, sway: 0.02, arm: 0.34, elbow: 0.28, elbowFwd: 0.35,
        swing: [[0.3, -45, 78], [0.65, 45, 62], [0.9, 106, 26]], rotSwing: [0.35, 0.05, -0.25] },
};

function catmull(pts, u) {
    // pts: [[u,x,y]...] with increasing u; centripetal-free uniform Catmull–Rom per segment.
    let i = 0;
    while (i < pts.length - 2 && u > pts[i + 1][0]) i++;
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    const t = clamp((u - p1[0]) / (p2[0] - p1[0] || 1)), t2 = t * t, t3 = t2 * t;
    const f = (k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3);
    return [f(1), f(2)];
}

// Pose for a gait at time t. P = 0 at tRef is a touchdown of the near leg; hip x = xRef at tRef.
export function gaitPose(t, { gait = 'run', tRef = 0, xRef = 0, speed } = {}) {
    const g = GAITS[gait], cT = g.cycle * BEAT, stT = g.stance * cT;
    const v = speed ?? (g.td * 2 + 10) / stT; // default keeps stance travel symmetric-ish
    const lo = g.td - v * stT, P = (t - tRef) / cT, hipX = xRef + v * (t - tRef);
    const s = frac(P * 2);
    const hipY = -(g.hip - g.bob * Math.cos(2 * Math.PI * (s - g.low)));
    const legs = [];
    for (let i = 0; i < 2; i++) {
        const ph = P - i * 0.5, k = Math.floor(ph), p = ph - k;
        const tTd = tRef + (k + i * 0.5) * cT, plant = xRef + v * (tTd - tRef) + g.td;
        let ax, ah, rot;
        if (p < g.stance) {
            const q = p / g.stance;
            ax = plant;
            ah = lerp(ANK, g.liftH, ss((q - 0.5) / 0.5));
            rot = Math.asin(clamp((ah - ANK) / 50, 0, 0.9));
            if (gait === 'walk') rot += g.rotSwing[2] * (1 - ss(q / 0.18));
        } else {
            const u = (p - g.stance) / (1 - g.stance);
            const path = [[0, lo, g.liftH], ...g.swing, [1, g.td, ANK]];
            const [rx, h] = catmull(path, u);
            ax = hipX + rx; ah = h;
            const r0 = Math.asin(clamp((g.liftH - ANK) / 50, 0, 0.9));
            rot = u < 0.4 ? lerp(r0, g.rotSwing[0], ss(u / 0.4)) : u < 0.8 ? lerp(g.rotSwing[0], g.rotSwing[1], ss((u - 0.4) / 0.4)) : lerp(g.rotSwing[1], g.rotSwing[2], ss((u - 0.8) / 0.2));
        }
        legs.push({ ankle: [ax, -ah], rot, knee: [1, -0.25], p, contact: p < g.stance });
    }
    // Arms swing against the leg on their side, a touch late (overlap from the shoulders).
    const pn = legs[0].p, arms = [];
    for (let i = 0; i < 2; i++) {
        const a = (i ? 1 : -1) * g.arm * Math.cos(2 * Math.PI * (pn - 0.06));
        const e = g.elbow + g.elbowFwd * Math.max(0, a / g.arm);
        arms.push({ a, e });
    }
    const lean = g.lean + g.sway * Math.sin(2 * Math.PI * (s - g.low - 0.15));
    return { hip: [hipX, hipY], lean, head: -lean * 0.55 + 0.02 * Math.sin(2 * Math.PI * (s - 0.25)), legs, arms, phase: P, step: s, v };
}

export function shoulderOf(pose) {
    return [pose.hip[0] + Math.sin(pose.lean) * TORSO, pose.hip[1] - Math.cos(pose.lean) * TORSO];
}
// Convert angle-described arms to hand targets so poses can blend.
export function handTargets(pose) {
    const S = shoulderOf(pose);
    return pose.arms.map((arm) => {
        if (arm.hand) return { hand: arm.hand.slice(), elbow: arm.elbow || [-1, 0.4] };
        const a = arm.a + pose.lean * 0.4, e = arm.e;
        const el = [S[0] + Math.sin(a) * UP, S[1] + Math.cos(a) * UP];
        return { hand: [el[0] + Math.sin(a + e) * FORE, el[1] + Math.cos(a + e) * FORE], elbow: [-1, 0.4] };
    });
}
const L2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
export function blendPose(A, B, t) {
    const ha = handTargets(A), hb = handTargets(B);
    return {
        hip: L2(A.hip, B.hip, t), lean: lerp(A.lean, B.lean, t), head: lerp(A.head, B.head, t),
        legs: A.legs.map((l, i) => ({ ankle: L2(l.ankle, B.legs[i].ankle, t), rot: lerp(l.rot, B.legs[i].rot, t), knee: L2(l.knee, B.legs[i].knee, t) })),
        arms: ha.map((h, i) => ({ hand: L2(h.hand, hb[i].hand, t), elbow: L2(h.elbow, hb[i].elbow, t) })),
        bag: lerp(A.bag || 0, B.bag || 0, t),
    };
}

export function ik(a, b, l1, l2, dir) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dist = Math.hypot(dx, dy);
    const d = clamp(dist, Math.abs(l1 - l2) + 0.01, l1 + l2 - 0.01);
    const ang = Math.atan2(dy, dx), v = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
    const k1 = [a[0] + Math.cos(ang + v) * l1, a[1] + Math.sin(ang + v) * l1];
    const k2 = [a[0] + Math.cos(ang - v) * l1, a[1] + Math.sin(ang - v) * l1];
    const dot = (k) => (k[0] - a[0]) * dir[0] + (k[1] - a[1]) * dir[1];
    const joint = dot(k1) >= dot(k2) ? k1 : k2;
    const end = [a[0] + Math.cos(ang) * d, a[1] + Math.sin(ang) * d];
    return { joint, end, over: dist - (l1 + l2) };
}

// Capsule outline with different end radii, for limbs.
function capsule(a, b, r1, r2, n = 7) {
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), out = [];
    for (let i = 0; i <= n; i++) { const t = ang + Math.PI / 2 + (i / n) * Math.PI; out.push([a[0] + Math.cos(t) * r1, a[1] + Math.sin(t) * r1]); }
    for (let i = 0; i <= n; i++) { const t = ang - Math.PI / 2 + (i / n) * Math.PI; out.push([b[0] + Math.cos(t) * r2, b[1] + Math.sin(t) * r2]); }
    return out;
}
function poly(c, pts, color, tex = 0.4) { piece(c, pts, color, { shadow: false, tex }); }
function line(c, pts, color, w) { c.save(); c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.stroke(); c.restore(); }
function shoe(c, at, rot, color, sole) {
    c.save(); c.translate(...at); c.rotate(rot);
    const p = new Path2D('M -20 -12 Q 2 -17 14 -8 L 44 4 Q 58 8 58 18 L -22 18 Q -26 4 -20 -12 Z');
    c.fillStyle = color; c.fill(p); c.strokeStyle = '#6d746c'; c.lineWidth = 1.6; c.stroke(p);
    line(c, [[-22, 15], [57, 15]], sole, 4); c.restore();
}

// Draws a pose in local units (ground at y = 0, facing +x). Records limb checks into `report`.
export function drawFigure(c, pose, look = {}, report = null) {
    const L = { shirt: '#c69879', pants: '#365564', skin: '#c9ac8c', hair: '#3e4748', shoe: '#f3ecdb', sole: '#8d9489', bag: null, hairStyle: 0, ...look };
    const far = (col) => mix(col, '#3e4748', 0.2);
    const hip = pose.hip, S = shoulderOf(pose), u = [Math.sin(pose.lean), -Math.cos(pose.lean)], n = [-u[1], u[0]];
    const arms = handTargets(pose);
    const at = (p, a, b) => [p[0] + n[0] * a + u[0] * b, p[1] + n[1] * a + u[1] * b];
    const shoulderJ = at(S, 2, -14);
    const drawArm = (i, color, skin) => {
        const r = ik(shoulderJ, arms[i].hand, UP, FORE, arms[i].elbow);
        if (report) report.push({ kind: 'arm', over: r.over });
        poly(c, capsule(r.joint, r.end, 9.5, 8.5), skin);
        poly(c, capsule(shoulderJ, L2(shoulderJ, r.joint, 0.82), 15, 13), color);
        c.fillStyle = skin; c.beginPath(); c.ellipse(r.end[0], r.end[1], 10, 11, 0, 0, Math.PI * 2); c.fill();
    };
    const drawLeg = (i, pants, shoeCol) => {
        const lg = pose.legs[i], hj = at(hip, i ? -4 : 4, 0);
        const r = ik(hj, lg.ankle, TH, SH, lg.knee);
        if (report) report.push({ kind: 'leg', over: r.over });
        poly(c, capsule(r.joint, r.end, 15, 11), pants);
        poly(c, capsule(hj, r.joint, 20, 15.5), pants);
        shoe(c, r.end, lg.rot, shoeCol, L.sole);
    };
    drawArm(1, far(L.shirt), far(L.skin));
    drawLeg(1, far(L.pants), far(L.shoe));
    drawLeg(0, L.pants, L.shoe);
    // Neck and head.
    const ht = pose.head + pose.lean, hu = [Math.sin(ht), -Math.cos(ht)];
    const neck = at(S, 7, 6), headC = [neck[0] + hu[0] * 44 + n[0] * 4, neck[1] + hu[1] * 44];
    poly(c, capsule(neck, headC, 11, 11), mix(L.skin, '#8a7560', 0.12));
    // Backpack sits behind the shirt edge and lags the torso.
    if (L.bag) {
        c.save(); c.translate(...at(S, -30, -62)); c.rotate(pose.lean + (pose.bag || 0));
        poly(c, [[-26, -50], [8, -54], [12, 56], [-30, 60]], L.bag, 0.6);
        line(c, [[-12, -44], [-14, 50]], mix(L.bag, '#3e4748', 0.25), 3); c.restore();
    }
    const shirt = [at(S, -15, 7), at(S, 18, 8), at(S, 31, -44), at(hip, 27, -14), at(hip, -27, -16), at(S, -27, -32)];
    poly(c, shirt, L.shirt, 0.55);
    line(c, [at(hip, 27, -12), at(hip, -26, -14)], mix(L.shirt, '#3e4748', 0.18), 2.2);
    c.save(); c.translate(...headC); c.rotate(ht);
    c.fillStyle = L.skin; c.beginPath(); c.ellipse(2, 0, 27, 33, 0, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.moveTo(26, -2); c.lineTo(34, 7); c.lineTo(25, 10); c.fill();
    c.fillStyle = L.hair;
    const hairPath = L.hairStyle === 1
        ? 'M -27 6 Q -34 -40 4 -38 Q 33 -38 30 -10 L 10 -20 L -8 -6 Q -18 26 -26 52 Q -40 28 -27 6 Z'
        : L.hairStyle === 2 ? 'M -27 6 Q -33 -40 4 -38 Q 33 -38 30 -10 L 12 -21 L -6 -4 Z M -36 -2 a 13 15 0 1 0 1 0'
        : 'M -26 8 Q -33 -40 4 -38 Q 33 -38 30 -10 L 12 -20 L -4 -8 L -12 6 Z';
    c.fill(new Path2D(hairPath));
    c.fillStyle = mix(L.skin, '#8a7560', 0.2); c.beginPath(); c.ellipse(-4, 2, 5, 7, 0, 0, Math.PI * 2); c.fill();
    c.restore();
    drawArm(0, L.shirt, L.skin);
    return { shoulder: S, head: headC, hand: arms[0].hand };
}

// Standing, kneeling: explicit key poses in the same format.
export function standPose(fx, { lean = 0.03 } = {}) {
    return { hip: [fx - 22, -256], lean, head: -0.02, legs: [{ ankle: [fx, -ANK], rot: 0, knee: [1, -0.2] }, { ankle: [fx - 46, -ANK], rot: 0, knee: [1, -0.2] }],
        arms: [{ a: 0.06, e: 0.18 }, { a: -0.04, e: 0.15 }] };
}
export function kneelPose(fx, hand, { lean = 0.5 } = {}) {
    return { hip: [fx - 96, -128], lean, head: -0.18, legs: [{ ankle: [fx, -ANK], rot: 0, knee: [1, -0.3] }, { ankle: [fx - 232, -18], rot: 0.15, knee: [1, 0.6] }],
        arms: [{ hand, elbow: [-0.4, 1] }, { hand: [fx - 18, -150], elbow: [-0.6, 1] }] };
}
