// landmarks.js: famous Greek and Roman buildings, rebuilt from simple shapes as original models.
// Greek: Parthenon, Erechtheion, Theatre of Epidaurus, Temple of Hephaestus, Stoa of Attalos, the Great Library.
// Roman: Hadrian's Villa with its Maritime Theatre, Theatre of Marcellus, Arch of Constantine,
//        Trajan's Market, Temple of Bacchus.
// City builders get (parent, lot, spec); spec.drop = how far the street east of the lot lies below it.
// Site builders get (root, square, site). Front faces +x (east, toward the sea) unless noted.
import { THREE, M, rnd, pick, box, cyl, roof, roofGeo, steps, rail, bld, tree, mk, G, marker } from '../kit.js';
import { statue } from './greek.js';
import { fountain, goods } from './civic.js';

// ---------- shared shapes ----------
const TAPER = new THREE.CylinderGeometry(.8, 1, 1, 16).translate(0, .5, 0);          // shaft that narrows as it rises
const ECHINUS = new THREE.CylinderGeometry(1.35, .82, 1, 16).translate(0, .5, 0);    // Doric cushion capital
const BELL = new THREE.CylinderGeometry(1.4, .92, 1, 12).translate(0, .5, 0);        // Corinthian bell
const LEAF = new THREE.SphereGeometry(1, 5, 3);
// Half cylinder lying along z, flat side down: barrel vaults and arches.
const HALFV = new THREE.CylinderGeometry(1, 1, 1, 18, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2);
// Triangular prism (pediments): base on y=0, apex at y=1, depth along z.
const PRISM = (() => {
  const a = [-.5, 0, .5], b = [.5, 0, .5], c = [0, 1, .5], d = [-.5, 0, -.5], e = [.5, 0, -.5], f = [0, 1, -.5];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([a, b, c, d, f, e, d, e, b, d, b, a, a, c, f, a, f, d, b, e, f, b, f, c].flat(), 3));
  g.computeVertexNormals(); return g;
})();
const flatShade = g => { const n = g.toNonIndexed(); n.computeVertexNormals(); return n; };
const Mx = {
  brick: new THREE.MeshLambertMaterial({ color: 0xa65a3a }), giallo: new THREE.MeshLambertMaterial({ color: 0xe0c27a }),
  pavo: new THREE.MeshLambertMaterial({ color: 0xcfc4cf }), trig: new THREE.MeshLambertMaterial({ color: 0x2b3d5c }),
  ivory: new THREE.MeshLambertMaterial({ color: 0xf3e6cc }), grape: new THREE.MeshLambertMaterial({ color: 0x5a2a5e }),
  grass: new THREE.MeshLambertMaterial({ color: 0x7f9a4c }), scroll: new THREE.MeshLambertMaterial({ color: 0xe8dcb0 }),
};

export function doric(p, x, z, y, h, r = .5, mat = M.marble) {
  mk(p, TAPER, mat, x, y, z, r, h - r * .9, r);
  mk(p, ECHINUS, mat, x, y + h - r * .9, z, r, r * .45, r);
  mk(p, G.box, mat, x, y + h - r * .45, z, r * 2.7, r * .45, r * 2.7);
}
export function ionic(p, x, z, y, h, r = .4, mat = M.marble) {
  mk(p, G.disc, mat, x, y, z, r * 1.45, r * .5, r * 1.45);
  mk(p, G.col, mat, x, y + r * .5, z, r, h - r * 1.25, r);
  const t = y + h - r * .75;
  mk(p, G.box, mat, x, t, z, r * 3.2, r * .45, r * 1.5);
  for (const s of [-1, 1]) { const v = mk(p, G.col, mat, x + s * r * 1.4, t + r * .12, z - r * .8, r * .4, r * 1.6, r * .4); v.rotation.x = Math.PI / 2; }
  mk(p, G.box, mat, x, t + r * .45, z, r * 2.5, r * .3, r * 2.5);
}
export function corinthian(p, x, z, y, h, r = .45, mat = M.marble) {
  mk(p, G.disc, mat, x, y, z, r * 1.5, r * .6, r * 1.5);
  mk(p, G.col, mat, x, y + r * .6, z, r, h - r * 3.1, r);
  const t = y + h - r * 2.5;
  mk(p, BELL, mat, x, t, z, r, r * 2.1, r);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; mk(p, LEAF, mat, x + Math.cos(a) * r * 1.05, t + r * .75, z + Math.sin(a) * r * 1.05, r * .38, r * .6, r * .38); }
  mk(p, G.box, mat, x, t + r * 2.1, z, r * 3, r * .4, r * 3);
}
// fill the masonry above a round-headed opening of width w (centre x, local z depth d), from its spring to yTop
function arch(p, mat, x, z, w, d, spring, yTop, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g);
  const R = w / 2, n = 6;
  for (let k = 0; k < n; k++) {
    const y0 = spring + k * R / n, ym = y0 + R / n / 2, hw = Math.sqrt(Math.max(0, R * R - (ym - spring) ** 2));
    for (const s of [-1, 1]) box(g, mat, s * (hw + (R - hw) / 2), 0, R - hw + .02, d, R / n + .01, y0);
  }
  if (yTop > spring + R) box(g, mat, 0, 0, w + .02, d, yTop - spring - R, spring + R);
}
// ring of wall pieces from angle a0 to a1 (radians, 0 = +x), radius r0..r1, height h at y
function ringWall(p, mat, cx, cz, r0, r1, a0, a1, n, y, h) {
  const rm = (r0 + r1) / 2, da = (a1 - a0) / n;
  for (let i = 0; i < n; i++) { const a = a0 + (i + .5) * da; mk(p, G.box, mat, cx + Math.cos(a) * rm, y, cz + Math.sin(a) * rm, (r1 - r0), h, rm * da * 1.04, -a); }
}
// stepped seating (or any stepped profile) turned around y: prof = [[r, y], ...] from the inside out
// profile runs from the inside out; reversed here so treads face up and risers face the centre
function lathe(p, mat, x, y, z, prof, a0, a1, seg = 48) {
  const pts = prof.map(([r, h]) => new THREE.Vector2(r, h)).reverse();
  const geo = flatShade(new THREE.LatheGeometry(pts, seg, a0, a1 - a0));
  return mk(p, geo, mat, x, y, z);
}
// a flight of steps from (x0, y0) down to (x1, y1) along x, width w across z; solid underneath
function flight(p, mat, x0, x1, y0, y1, z, w, rise = .45) {
  const n = Math.max(1, Math.round(Math.abs(y0 - y1) / rise)), run = (x1 - x0) / n, lo = Math.min(y0, y1) - .5;
  for (let k = 0; k < n; k++) { const xa = x0 + k * run, top = y0 + (y1 - y0) * k / n; box(p, mat, xa + run / 2, z, Math.abs(run) + .02, w, top - lo, lo); }
}
// robed figure: cult statues, caryatids, statues in niches
function figure(p, x, z, y, h, mat = M.marble, head = mat, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g);
  mk(g, G.cone, mat, 0, 0, 0, h * .17, h * .66, h * .15);
  mk(g, G.col, mat, 0, h * .55, 0, h * .1, h * .28, h * .08);
  mk(g, G.sph, head, 0, h * .9, 0, h * .075, h * .09, h * .075);
  return g;
}
// pediment: marble gable frame, blue tympanum and a row of sculptures, at the end of a roof (z = zEnd, facing sign s)
function pediment(p, wid, ph, y, zEnd, s, gold = M.gold) {
  mk(p, PRISM, M.marble, 0, y, zEnd, wid + .4, ph, 1.1);
  mk(p, PRISM, M.blue, 0, y + .25, zEnd + s * .56, wid * .86, ph * .78, .06);
  const n = 9;
  for (let i = 0; i < n; i++) {
    const t = (i - (n - 1) / 2) / ((n - 1) / 2), hh = ph * .72 * (1 - Math.abs(t)) * .86 + .3;
    if (hh < .5) continue;
    figure(p, t * wid * .4, zEnd + s * .75, y + .25, hh, i === 4 ? gold : M.marble, M.marble);
  }
  for (const xx of [-wid / 2, 0, wid / 2]) mk(p, G.sph, gold, xx, y + (xx ? .3 : ph + .3), zEnd, .45, .6, .3);  // acroteria
}
// chryselephantine cult statue: gold robe, ivory face and arms
function cultStatue(p, x, z, y, h, ry, o = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g);
  box(g, M.marble, 0, 0, h * .45, h * .35, h * .08);
  const f = figure(g, 0, 0, h * .08, h, o.robe || M.gold, Mx.ivory);
  if (o.helmet) mk(f, G.dome, M.gold, 0, h * .93, 0, h * .085, h * .07, h * .085);
  if (o.shield) { const s = mk(g, G.disc, M.gold, h * .2, h * .08, -h * .05, h * .16, .2, h * .16); s.rotation.z = Math.PI / 2; }
  if (o.spear) mk(g, G.col, M.gold, -h * .2, h * .08, 0, .08, h * 1.05, .08);
  if (o.nike) figure(g, h * .14, h * .02, h * .62, h * .16, M.gold);
  if (o.grapes) for (let i = 0; i < 5; i++) mk(g, G.sph, Mx.grape, h * .16, h * .55 - i * .12, h * .12 + (i % 2) * .1, .14, .14, .14);
  return g;
}

// ---------- Greek peripteral temple (Doric or Ionic), front toward local +z ----------
export function peripteros(p, x, z, ry, o) {
  const { name, desc, nx = 6, nz = 13, sp = 4.2, ch = 10.4, r = .95, order = 'doric', ns = 3, rise = .55, run = .7, s = 1, y0 = 0,
    roofMat = M.marble, pronaos = nx - 2, walls = true, statueH = 0, statueOpts = {}, pool = false } = o;
  const g = bld(p, name, desc, x, z, ry); g.position.y = y0; g.scale.setScalar(s);
  const w = (nx - 1) * sp, d = (nz - 1) * sp, m = r * 1.6;
  const top = steps(g, M.marble, 0, 0, w + 2 * m + 2 * ns * run, d + 2 * m + 2 * ns * run, ns, rise, run);
  const C = order === 'ionic' ? ionic : doric;
  for (let i = 0; i < nx; i++) { const xx = -w / 2 + i * sp; C(g, xx, -d / 2, top, ch, r); C(g, xx, d / 2, top, ch, r); }
  for (let j = 1; j < nz - 1; j++) { const zz = -d / 2 + j * sp; C(g, -w / 2, zz, top, ch, r); C(g, w / 2, zz, top, ch, r); }
  // cella with a porch of columns at each end
  const cw = w - sp * 1.8, cd = d - sp * 3.2, t = .9, dw = cw * .26, dh = ch * .72;
  if (walls) {
    for (const sx of [-1, 1]) box(g, M.marble, sx * cw / 2, 0, t, cd, ch, top);
    box(g, M.marble, 0, -cd / 2, cw, t, ch, top);
    for (const sx of [-1, 1]) box(g, M.marble, sx * (cw + dw) / 4, cd / 2, (cw - dw) / 2, t, ch, top);
    box(g, M.marble, 0, cd / 2, dw, t, ch - dh, top + dh); box(g, M.bronze, 0, cd / 2 - .3, dw, .2, dh, top);
    const inner = -cd / 2 + cd * .3;                                              // back room behind a cross wall
    for (const sx of [-1, 1]) box(g, M.marble, sx * (cw + dw) / 4, inner, (cw - dw) / 2, t, ch, top);
    box(g, Mx.trig, 0, 0, cw - .2, cd - .2, .6, top + ch - 1.4);                  // painted inner frieze band
    for (const zz of [cd / 2 + sp * .75, -cd / 2 - sp * .75]) for (let i = 0; i < pronaos; i++) C(g, -cw / 2 + .6 + i * (cw - 1.2) / (pronaos - 1), zz, top, ch, r * .92);
    if (statueH) cultStatue(g, 0, inner + 4.5, top, statueH, 0, statueOpts);
    if (pool) { box(g, M.dark, 0, inner + 11, cw * .45, 5, .12, top); box(g, M.pool, 0, inner + 11, cw * .4, 4.4, .14, top); }
  }
  // entablature: architrave, frieze of triglyphs and metopes (Doric) or a carved band (Ionic), cornice
  const W2 = w + 2 * m, D2 = d + 2 * m, e = top + ch;
  box(g, M.marble, 0, 0, W2, D2, 1.3, e);
  box(g, M.marble, 0, 0, W2 - .1, D2 - .1, 1.2, e + 1.3);
  if (order === 'doric') {
    const tri = (xx, zz, along) => box(g, Mx.trig, xx, zz, along ? .62 : .1, along ? .1 : .62, 1.05, e + 1.38);
    for (let k = 0; k <= (nx - 1) * 2; k++) { const xx = -w / 2 + k * sp / 2; tri(xx, D2 / 2 - .02, true); tri(xx, -D2 / 2 + .02, true); }
    for (let k = 0; k <= (nz - 1) * 2; k++) { const zz = -d / 2 + k * sp / 2; tri(W2 / 2 - .02, zz, false); tri(-W2 / 2 + .02, zz, false); }
  } else box(g, M.blue, 0, 0, W2 + .02, D2 + .02, .5, e + 1.6);
  box(g, M.marble, 0, 0, W2 + .8, D2 + .8, .5, e + 2.5);
  const ph = W2 * .13, yr = e + 3;
  mk(g, roofGeo(W2 + .4, D2, ph, true, .3), roofMat, 0, yr, 0);
  for (const sz of [-1, 1]) pediment(g, W2 + .4, ph, yr, sz * (D2 / 2 + .1), sz);
  return g;
}

// ---------- Erechtheion: shrine of Athena and Poseidon on two levels, with the Porch of the Maidens ----------
export function erechtheion(p, x, z, ry, s = 1) {
  const g = bld(p, 'Erechtheion', 'Built 421 to 406 BCE on the north side of the Acropolis. Its plan steps down the uneven rock to house several shrines: Athena\'s olive wood statue, Poseidon\'s trident mark and salt spring. The south porch is held up by six sculpted maidens, the caryatids, instead of columns.', x, z, ry);
  g.scale.setScalar(s);
  const L = 23.5, Wd = 11.6, h = 8.6;
  box(g, M.marble, 0, 0, L + 1.2, Wd + 1.2, .8);                               // stylobate
  box(g, M.marble, -1, 0, L - 2, Wd, h, .8);                                   // main cella
  for (let i = 0; i < 5; i++) box(g, M.dark, -L / 2 + 3 + i * 3.6, -Wd / 2 - .02, 1.2, .1, 2.4, 4.6);   // west windows and north wall openings
  // east porch: six Ionic columns
  for (let i = 0; i < 6; i++) ionic(g, L / 2 - .6, -Wd / 2 + .9 + i * (Wd - 1.8) / 5, .8, h - .2, .38);
  box(g, M.dark, L / 2 - 2.1, 0, .2, 2, 4.8, .8);
  // north porch, lower and deeper: 4 by 2 taller columns, over Poseidon's trident mark
  const nz = -Wd / 2 - 3.6;
  box(g, M.stone, -3, nz, 11, 7.2, .5, -.2);
  for (let i = 0; i < 4; i++) for (const k of [0, 1]) ionic(g, -7.5 + i * 3, nz - 2.6 + k * 4.2, .3, h + .6, .42);
  box(g, M.marble, -3, nz, 11, 7.4, 1.2, h + .9); box(g, M.blue, -3, nz, 11.1, 7.5, .35, h + 1.5);
  mk(g, roofGeo(11, 7.4, 1.3, true, .2), M.marble, -3, h + 2.1, nz).rotation.y = Math.PI / 2;
  box(g, M.dark, -3, nz, 1.6, 1.2, .05, .32);
  // south Porch of the Maidens: six caryatids on a parapet, carrying a flat marble roof
  const sz = Wd / 2 + 2.4;
  box(g, M.marble, -6, sz, 7.2, 4.6, 2.4, 0);
  for (let i = 0; i < 4; i++) for (const k of [0, 1]) {
    if (k === 1 && (i === 1 || i === 2)) continue;
    const cx = -8.7 + i * 1.8, cz = sz + 1.5 - k * 2.6;
    const f = figure(g, cx, cz, 2.4, 2.3, M.marble, M.marble, Math.PI / 2 * 0);
    mk(f, G.disc, M.marble, 0, 2.2, 0, .28, .3, .28); mk(f, G.box, M.marble, 0, 2.5, 0, .7, .2, .7);   // basket capital
  }
  box(g, M.marble, -6, sz, 7.6, 5, .9, 5.1); box(g, M.marble, -6, sz, 8, 5.4, .35, 6);
  // roof of the main block, gables east and west
  box(g, M.marble, -1, 0, L, Wd + .6, 1.1, h + .8); box(g, M.blue, -1, 0, L + .1, Wd + .7, .35, h + 1.3);
  mk(g, roofGeo(L, Wd + .6, 1.8, true, .3), M.marble, -1, h + 1.9, 0);
  mk(g, PRISM, M.marble, L / 2 - .7, h + 1.9, 0, Wd + .9, 1.8, .6).rotation.y = Math.PI / 2;
  tree(g, -L / 2 - 4, -3, 'olive', 1);                                         // Athena's sacred olive in the Pandroseion
  return g;
}

// ---------- Acropolis: high rock with the Parthenon, Erechtheion, Propylaia and statues ----------
export function acropolis(p, L, spec = {}) {
  const g = bld(p, 'Acropolis', 'The sacred high rock of Atlantis. A great stair climbs through the Propylaia gateway to the Parthenon, the Erechtheion, Athena Promachos and the Golden Poseidon.', L.x, L.z);
  const W = L.w, D = L.d, hp = 6, drop = spec.drop || 0, sw = 22, x1 = W / 2 - sw;
  box(g, M.stone, (-W / 2 + 1 + x1) / 2, 0, x1 + W / 2 - 1, D - 2, hp);
  flight(g, M.marble, x1, W / 2, hp, -drop, 0, 18, .5);
  for (const s of [-1, 1]) { box(g, M.stone, W / 2 - sw / 2, s * 9.6, sw, 1.4, 1.2, -drop); rail(g, x1, s * 9.6, W / 2, s * 9.6, -drop + 1.2, 1.1); }
  const top = new THREE.Group(); top.position.y = hp; g.add(top);
  // Propylaia: the monumental gateway at the head of the stair
  const pr = bld(top, 'Propylaia', 'Monumental gateway to the Acropolis, with six Doric columns facing the city.', x1 - 3, 0);
  box(pr, M.marble, 0, 0, 7, 20, .5);
  for (let i = 0; i < 6; i++) doric(pr, 2.6, -7.5 + i * 3, .5, 8, .62);
  for (const s of [-1, 1]) box(pr, M.marble, -1.5, s * 9.2, 7, 1.6, 8.5, .5);
  box(pr, M.marble, .5, 0, 5.4, 20, 1.6, 8.5); mk(pr, roofGeo(5.4, 20, 1.5, true, .2), M.marble, .5, 10.1, 0);
  for (let i = 0; i < 5; i++) box(pr, M.dark, -2.6, -6 + i * 3, 1.6, .2, 5, .5);
  // Parthenon: 8 by 17 Doric columns, east front toward the sea
  peripteros(top, -14, 12, Math.PI / 2, {
    name: 'Parthenon', s: .78, nx: 8, nz: 17, sp: 4.2, ch: 10.4, r: .95, statueH: 9.4, pool: true,
    statueOpts: { helmet: true, shield: true, spear: true, nike: true },
    desc: 'Doric temple of Athena Parthenos, completed in 432 BCE under Pericles, in Pentelic marble: 8 by 17 columns. Its lines are bent on purpose: columns swell slightly (entasis) and the base domes gently, so it looks perfectly straight to the eye. Inside, a 12 m statue of Athena in gold and ivory stands behind a shallow pool.',
  });
  erechtheion(top, -21, -16, 0, .82);
  statue(top, 7, -11, Math.PI / 2, { name: 'Athena Promachos', desc: 'Bronze Athena "who fights in front", her spear tip the first thing sailors see from the sea.', s: .9 });
  statue(top, 14, -21, -Math.PI / 2, { name: 'Golden Poseidon', desc: 'Poseidon with his trident, gilded so sailors see him flash from the sea. Patron of Atlantis.', mat: M.gold, trident: true, s: 1.1 });
  for (let z = -D / 2 + 4; z < D / 2 - 3; z += 5) tree(top, -W / 2 + 3, z, 'cypress', .9);
  rail(top, x1 - .5, -D / 2 + 1.5, x1 - .5, -10.5, 0, 1.1); rail(top, x1 - .5, 10.5, x1 - .5, D / 2 - 1.5, 0, 1.1);
  // beside the stair: the little Temple of Athena Nike on its bastion (south) and a grove of sacred olives (north)
  const bz = (10.5 + D / 2) / 2, bx = x1 + sw / 2;
  box(g, M.stone, bx, bz, sw - 2, D / 2 - 12, hp - 1); rail(g, x1 + 1, D / 2 - 1.4, W / 2 - 1, D / 2 - 1.4, hp - 1, 1);
  peripteros(g, bx, bz, Math.PI / 2, { name: 'Temple of Athena Nike', desc: 'Tiny Ionic temple to Athena, bringer of victory, on the bastion beside the stair. Four columns at each end.', order: 'ionic', nx: 4, nz: 5, sp: 1.9, ch: 4, r: .26, ns: 2, rise: .3, run: .35, y0: hp - 1, statueH: 2.2 });
  for (let i = 0; i < 6; i++) tree(g, x1 + 3 + (i % 3) * 7, -bz + (i < 3 ? -3.5 : 3.5), 'olive', .8);
  marker(top, 0, -4, { kind: 'crowd', r: 6, n: 14 });
}

// ---------- Temple of Hephaestus on its hill above the agora ----------
export function hephaestion(p, L, spec = {}) {
  const g = bld(p, 'Kolonos hill', 'Low hill above the agora, planted with myrtle and pomegranate around the temple.', L.x, L.z);
  box(g, Mx.grass, 0, 0, L.w, L.d, 1.6); box(g, M.lawn, 0, 0, L.w - 2, L.d - 2, .1, 1.6);
  flight(g, M.stone, L.w / 2 - 6, L.w / 2, 1.6, -(spec.drop || 0), 0, 10, .45);
  for (let z = -L.d / 2 + 3; z < L.d / 2 - 2; z += 4.5) for (const sx of [-1, 1]) tree(g, sx * (L.w / 2 - 2), z, 'olive', .55);
  const top = new THREE.Group(); top.position.y = 1.6; g.add(top);
  peripteros(top, 0, 0, 0, {
    name: 'Temple of Hephaestus', s: 1.15, nx: 6, nz: 13, sp: 2.55, ch: 5.7, r: .5, ns: 2, rise: .4, run: .5, statueH: 4.5, statueOpts: { spear: false },
    desc: 'Doric temple of Hephaestus, god of the forge, and Athena of crafts, finished about 415 BCE above the agora. Pentelic marble, 6 columns on the ends and 13 on the flanks. The best-preserved Doric temple in Greece: it survived because it later became a church.',
  });
}

// ---------- Stoa of Attalos: 115 m, two storeys, 42 shops ----------
export function stoaAttalos(p, L) {
  const g = bld(p, 'Stoa of Attalos', 'Gift of King Attalos II of Pergamon, about 150 BCE. A two-storey covered promenade 115 m long with 42 shops, 21 on each floor. Doric columns outside and Ionic inside on the ground floor, Ionic above: shade for strolling, shopping and talk.', L.x, L.z);
  const len = Math.min(115, L.d - 4), D = 19.5, x0 = -L.w / 2 + 2, xb = x0 + D;      // front (west) at x0, back wall at xb
  box(g, M.marble, x0 + D / 2, 0, D + 1, len + 1, .6);
  steps(g, M.marble, x0 - .6, 0, 2.4, len + 1, 2, .3, .5);
  box(g, M.marble, xb, 0, 1, len, 11.4, .6);                                   // back wall
  for (const s of [-1, 1]) box(g, M.marble, x0 + D / 2, s * len / 2, D + 1, 1, 11.4, .6);
  const shopD = 5, sx = xb - shopD, n = 21, sl = len / n;
  for (let i = 0; i <= n; i++) for (const y of [.6, 6.6]) box(g, M.marble, sx + shopD / 2, -len / 2 + i * sl, shopD, .4, 6, y);
  for (const y of [.6, 6.6]) for (let i = 0; i < n; i++) {
    const zc = -len / 2 + (i + .5) * sl;
    box(g, M.marble, sx, zc, .5, sl, 6, y); box(g, M.dark, sx - .26, zc, .05, 1.4, 2.6, y);
    if (y < 1) goods(g, sx - 1.2, zc, 2, .5);
  }
  box(g, M.marble, x0 + (D - shopD) / 2, 0, D - shopD, len, .5, 6.1);          // upper floor
  const nc = 45, cs = len / (nc - 1);
  for (let i = 0; i < nc; i++) {
    const zc = -len / 2 + i * cs;
    doric(g, x0 + .8, zc, .6, 5.4, .36);
    ionic(g, x0 + .8, zc, 6.6, 4.6, .28);
    if (i < nc - 1) { box(g, M.marble, x0 + .8, zc + cs / 2, .2, cs - .7, .9, 6.6); }
  }
  for (let i = 0; i < 22; i++) { const zc = -len / 2 + 2.6 + i * (len - 5.2) / 21; ionic(g, x0 + D / 2 - 2.5, zc, .6, 5.5, .32); if (i % 2 === 0) ionic(g, x0 + D / 2 - 2.5, zc, 6.6, 4.8, .26); }
  box(g, M.marble, x0 + .8, 0, 1.6, len, .9, 6); box(g, Mx.trig, x0 + .02, 0, .1, len, .5, 6.1);
  box(g, M.marble, x0 + .8, 0, 1.6, len, .8, 11.2);
  roof(g, M.roofA, x0 + D / 2, 0, D + .6, len + .6, 12, 2.6);
  flight(g, M.marble, x0 + D - 2, x0 + 4, 6.6, .6, len / 2 + 2, 2.6);          // outside stair to the upper gallery
  marker(g, x0 + 4, -len / 4, { kind: 'crowd', r: 8, n: 18 }); marker(g, x0 + 4, len / 4, { kind: 'crowd', r: 8, n: 18 });
  marker(g, x0 - 6, 0, { kind: 'crowd', r: 10, n: 20 });
}

// ---------- the Great Library (Greek quarter) ----------
export function library(p, L, spec = {}) {
  const g = bld(p, 'Great Library', 'The Great Library of Atlantis: a hundred thousand papyrus rolls in wall cupboards, a reading hall lit from high windows, copying rooms, lecture halls and a garden walk where scholars argue. Its facade follows the Library of Celsus; its collection rivals Alexandria and Pergamon.', L.x, L.z);
  const W = L.w, D = L.d, drop = spec.drop || 0, fx = W / 2 - 11;
  box(g, M.pave, 0, 0, W, D, .12);
  flight(g, M.marble, fx + 1, W / 2, .9, -drop, 0, 26, .4);
  for (const s of [-1, 1]) box(g, M.stone, (fx + W / 2) / 2 + .5, s * 13.8, W / 2 - fx - 1, 1.6, 1.2, -drop);
  // facade: two storeys of paired columns, three doors, four Virtues in niches
  const F = bld(g, 'Library facade', 'Two storeys of paired columns. Statues of Wisdom, Virtue, Knowledge and Thought stand in the niches.', fx, 0);
  box(F, M.marble, 0, 0, 3, 28, 1.2);
  box(F, M.marble, -1.2, 0, 1.4, 26, 16.5, 1.2);
  for (const z of [-6.6, 0, 6.6]) box(F, M.dark, -.45, z, .2, 2.6, z ? 4.2 : 5.2, 1.2);
  for (const z of [-9.9, -3.3, 3.3, 9.9]) { box(F, M.dark, -.45, z, .3, 1.8, 3.6, 2.6); figure(F, -.2, z, 2.6, 2.9); }
  for (const pz of [-11.6, -5, 5, 11.6]) for (const d of [-1, 1]) { box(F, M.marble, .6, pz + d * .95, 1.1, 1.1, 1.2, 1.2); corinthian(F, .6, pz + d * .95, 2.4, 6.6, .38); }
  for (const pz of [-11.6, -5, 5, 11.6]) box(F, M.marble, .5, pz, 1.6, 3.6, 1.1, 9);
  box(F, M.marble, -.6, 0, 1.4, 26, .8, 9);
  for (const pz of [-8.3, 0, 8.3]) {
    for (const d of [-1, 1]) corinthian(F, .4, pz + d * 1.1, 10.1, 5.2, .32);
    box(F, M.marble, .3, pz, 1.4, 3.6, .8, 15.3); mk(F, PRISM, M.marble, .3, 16.1, pz, 3.8, 1.2, 1.2).rotation.y = Math.PI / 2;
  }
  for (const pz of [-12, 12]) box(F, M.dark, -.4, pz, .2, 1.4, 2.4, 11.6);
  // reading hall behind the facade: scroll cupboards on two levels, a gallery, tables, Athena at the far end
  const R = bld(g, 'Reading hall', 'Scroll cupboards line the walls on two levels, reached by a wooden gallery. Readers sit at long tables under the clerestory windows.', fx - 13.5, 0);
  const rl = 25, rw = 26, rh = 15;
  for (const s of [-1, 1]) box(R, M.plaster, 0, s * rw / 2, rl, 1, rh);
  box(R, M.plaster, -rl / 2, 0, 1, rw, rh);
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) for (const y of [1.2, 6.4]) {
    const xx = -rl / 2 + 2 + i * 2.6; box(R, M.dark, xx, s * (rw / 2 - .52), 1.6, .1, 3.2, y);
    for (let k = 0; k < 3; k++) box(R, Mx.scroll, xx, s * (rw / 2 - .56), 1.4, .08, .12, y + .5 + k * 1);
  }
  for (const s of [-1, 1]) { box(R, M.wood, 0, s * (rw / 2 - 1.6), rl - 2, 2.2, .3, 5.2); rail(R, -rl / 2 + 1, s * (rw / 2 - 2.6), rl / 2 - 1.5, s * (rw / 2 - 2.6), 5.5, .9); }
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { box(R, M.wood, -6 + i * 4.4, s * 4.5, 3, 1, .8); box(R, M.wood, -6 + i * 4.4, s * 3.4, 3, .4, .45); box(R, M.wood, -6 + i * 4.4, s * 5.6, 3, .4, .45); }
  cultStatue(R, -rl / 2 + 2.6, 0, 0, 6, Math.PI / 2, { helmet: true, shield: true, spear: true, robe: M.marble });
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) box(R, M.dark, -rl / 2 + 3 + i * 3.8, s * (rw / 2 + .02), 1.6, .1, 1.6, rh - 2.6);
  box(R, M.marble, 0, 0, rl + 1, rw + 1, .8, rh);
  roof(R, M.roofA, 0, 0, rl + 1, rw + 1, rh + .8, 3, true, .3);
  marker(R, 0, 0, { kind: 'crowd', r: 5, n: 12, sit: true });
  // wings: copying rooms and lecture halls
  for (const s of [-1, 1]) {
    const k = bld(g, s < 0 ? 'Scriptorium' : 'Lecture hall', s < 0 ? 'Copyists make fresh copies of every book that arrives on a ship.' : 'Scholars teach astronomy, geometry, medicine and poetry here.', fx - 13.5, s * 20.5);
    box(k, M.plaster2, 0, 0, 25, 13, 9);
    for (let i = 0; i < 6; i++) for (const y of [1.4, 5.4]) box(k, M.dark, -10 + i * 4, s * 6.52, 1.1, .1, 1.8, y);
    roof(k, M.roofB, 0, 0, 25, 13, 9, 2.2);
  }
  // garden walk: peristyle, lawn, fountain and an exedra bench
  const gx = (-W / 2 + fx - 26) / 2, gw = fx - 26 + W / 2 - 1;
  const K = bld(g, 'Scholars\' garden', 'Colonnaded garden walk (peripatos) where teachers and students talk as they stroll.', gx, 0);
  box(K, M.lawn, 0, 0, gw - 8, D - 10, .2);
  for (let z = -D / 2 + 3; z <= D / 2 - 3; z += 3.4) for (const sx of [-1]) ionic(K, sx * (gw / 2 - 2), z, .12, 4.6, .3);
  for (let x = -gw / 2 + 2; x <= gw / 2 - 2; x += 3.4) for (const s of [-1, 1]) ionic(K, x, s * (D / 2 - 3), .12, 4.6, .3);
  for (const s of [-1, 1]) roof(K, M.roofC, 0, s * (D / 2 - 1.6), gw, 3.6, 4.7, 1, false, .2);
  roof(K, M.roofC, -gw / 2 + .6, 0, 3.6, D - 6, 4.7, 1, false, .2);
  fountain(K, 0, 0, .7);
  for (let i = 0; i < 9; i++) { const a = Math.PI / 2 + i / 8 * Math.PI; box(K, M.marble, -gw / 2 + 6 + Math.cos(a) * 4, Math.sin(a) * 4, 1.2, 1.2, .5); }
  for (const [tx, tz] of [[-4, -10], [4, -12], [-4, 10], [4, 12]]) tree(K, tx, tz, 'olive', .7);
  marker(K, 0, 0, { kind: 'crowd', r: Math.min(gw, D) / 2 - 5, n: 26 });
}

// ---------- Theatre of Epidaurus: 55 tiers cut into a hillside ----------
export function epidaurus(p, L, S) {
  const g = bld(p, 'Theatre of Epidaurus', 'Designed by Polykleitos the Younger in the late 4th century BCE. 14,000 people sit on 55 limestone tiers: 34 below the walkway, 21 above. The stepped rows damp the low murmur of the crowd, so an actor\'s voice carries clearly to the top row.', 0, 0, S.ry || 0);
  const r0 = 10.2, dep = .72, a0 = Math.PI * .45, a1 = Math.PI * 1.55, prof = [[r0 - .6, 0], [r0 - .6, .5], [r0, .5]];
  let r = r0, y = .5; const rows = [];
  for (let k = 0; k < 55; k++) {
    if (k === 34) { prof.push([r, y + .9], [r + 1.8, y + .9]); r += 1.8; y += .9; }
    const rise = k < 34 ? .4 : .47;
    prof.push([r, y + rise], [r + dep, y + rise]); rows.push({ r: r + dep / 2, y: y + rise }); r += dep; y += rise;
  }
  const rOut = r + 1.2; prof.push([rOut, y + .4], [rOut, -1]);
  // the cavea is a hollow in the hill: an earth bank behind, stone seats facing south toward the stage
  const bank = [[rOut, -1], [rOut, y + .4], [rOut + 8, y - 1.5], [rOut + 22, y * .45], [rOut + 34, -1.5]];
  lathe(g, Mx.grass, 0, 0, 0, bank, a0 - .25, a1 + .25, 40);
  const bankH = rr => { for (let i = 1; i < bank.length; i++) if (rr <= bank[i][0]) { const [ra, ha] = bank[i - 1], [rb, hb] = bank[i]; return ha + (hb - ha) * (rr - ra) / (rb - ra || 1); } return 0; };
  lathe(g, M.stone, 0, 0, 0, prof, a0, a1, 72);
  const stair = (a, rA, rB, yA, yB) => { const len = Math.hypot(rB - rA, yB - yA), m = mk(g, G.box, M.marble, Math.sin(a) * (rA + rB) / 2, (yA + yB) / 2 - .05, Math.cos(a) * (rA + rB) / 2, .9, .14, len, a); m.rotation.order = 'YXZ'; m.rotation.x = -Math.atan2(yB - yA, rB - rA); };
  const rd = rows[33].r + 1.3;
  for (let i = 0; i <= 12; i++) stair(a0 + (a1 - a0) * i / 12, r0, rows[33].r + dep / 2, .5, rows[33].y);
  for (let i = 0; i <= 22; i++) stair(a0 + (a1 - a0) * i / 22, rd + .4, r, rows[34].y - .4, y);
  // orchestra: a full circle of beaten earth with a marble rim and the altar of Dionysos
  mk(g, G.disc, M.dirt, 0, 0, 0, r0 - .6, .12, r0 - .6); mk(g, G.disc, M.marble, 0, 0, 0, r0 - .2, .08, r0 - .2);
  box(g, M.marble, 0, 0, 1.2, 1.2, 1);
  // stage building (skene) with a colonnaded front (proskenion), and the two gateways (parodoi)
  const sk = bld(g, 'Skene', 'The stage building. Actors in masks play on the raised platform; scenery hangs between the columns.', 0, r0 + 8);
  box(sk, M.marble, 0, 0, 26, 8, 8); box(sk, M.marble, 0, -5.2, 22, 2.6, 3.5);
  for (let i = 0; i < 14; i++) ionic(sk, -10.4 + i * 1.6, -6.4, 0, 3.5, .22);
  for (const x of [-6, 0, 6]) box(sk, M.dark, x, -4.02, 1.8, .1, 2.8, 3.5);
  roof(sk, M.roofA, 0, 0, 26, 8, 8, 1.8, true);
  for (const s of [-1, 1]) {
    const gt = new THREE.Group(); gt.position.set(s * 15.5, 0, r0 + 2.5); g.add(gt);
    for (const d of [-1.9, 1.9]) box(gt, M.marble, d, 0, .9, 1.2, 5.2);
    box(gt, M.marble, 0, 0, 4.7, 1.3, .9, 5.2);
  }
  marker(g, 0, 0, { kind: 'theatre', rows: rows.filter((_, k) => k % 2 === 0), a0, a1, r0, ry: S.ry || 0, stage: [0, r0 + 2.8, 3.5] });
  for (let a = a0; a <= a1; a += .2) tree(g, Math.sin(a) * (rOut + 14), Math.cos(a) * (rOut + 14), 'pine', .9).position.y = bankH(rOut + 14) - .3;
}

// ---------- Theatre of Marcellus: a freestanding Roman theatre of stacked arcades ----------
export function marcellus(p, L, S) {
  const g = bld(p, 'Theatre of Marcellus', 'Dedicated by Augustus in 13 BCE to his nephew Marcellus. It stands free on a frame of concrete and travertine vaults instead of a hillside, and seats some 11,000 to 20,000. Its stacked Doric and Ionic arcades were the model for the Colosseum a century later.', 0, 0, S.ry || 0);
  const R = S.r - 3, r0 = 9, a0 = Math.PI / 2, a1 = Math.PI * 1.5, n = 27, da = (a1 - a0) / n;
  // seating inside: a stepped half-bowl from the orchestra up to the top of the arcades
  const prof = [[r0, 0], [r0, .5]]; let y = .5;
  const rows = [];
  for (let r = r0; r < R - 4; r += .8) { prof.push([r, y + .45], [r + .8, y + .45]); rows.push({ r: r + .4, y: y + .45 }); y += .45; }
  prof.push([R - 3.2, y], [R - 3.2, 17.5], [R - 1.6, 17.5]);
  lathe(g, M.stone, 0, 0, 0, prof, a0, a1, 48);
  marker(g, 0, 0, { kind: 'theatre', rows: rows.filter((_, k) => k % 2 === 0), a0: a0 + .06, a1: a1 - .06, r0, stage: [0, 3, 1.4] });   // seats for the audience
  // outer facade: 3 storeys. Doric arcade, Ionic arcade, then a solid attic with pilasters
  const levels = [[0, 7.2, doric, .45], [7.2, 6.6, ionic, .4], [13.8, 4.6, null, 0]];
  for (const [y0, h, C, cr] of levels) {
    const ring = new THREE.Group(); g.add(ring);
    for (let i = 0; i < n; i++) {
      const a = a0 + (i + .5) * da, bw = R * da;
      const bay = new THREE.Group(); bay.position.set(Math.sin(a) * R, y0, Math.cos(a) * R); bay.rotation.y = a + Math.PI; ring.add(bay);
      if (C) {
        box(bay, M.dark, 0, .9, bw * .62, .2, h * .7);
        arch(bay, M.stone, 0, 0, bw * .62, 1.8, h * .7 - bw * .31, h - .9);
        for (const s of [-1, 1]) box(bay, M.stone, s * bw * .405, 0, bw * .19, 1.8, h - .9);
        C(bay, bw / 2, -1.05, 0, h - 1, cr);
        box(bay, M.stone, 0, -.1, bw + .05, 2.2, .9, h - .9);
      } else {
        box(bay, M.stone, 0, 0, bw + .05, 1.8, h);
        box(bay, M.stone, bw / 2, -.95, .5, .2, h - .6);
        if (i % 2) box(bay, M.dark, 0, -.92, 1, .1, 1, h * .45);
      }
    }
  }
  // stage building across the diameter, as tall as the seating, with a columned front (scaenae frons)
  const sc = bld(g, 'Scaenae frons', 'The tall stage wall, three tiers of columns framing the actors\' doors.', 0, 3.5);
  box(sc, M.stone, 0, 0, 2 * R, 7, 18.5); box(sc, M.marble, 0, -4.6, 2 * r0 + 10, 2.4, 1.4);
  for (let t = 0; t < 3; t++) for (let i = 0; i < 10; i++) corinthian(sc, -13.5 + i * 3, -3.9, 1.4 + t * 5.4, 5.2, .26);
  for (const x of [-7, 0, 7]) box(sc, M.dark, x, -3.52, 2, .1, 3.6, 1.4);
  // the outer face: pilasters, service doors and two rows of windows
  for (let x = -R + 3; x <= R - 3; x += 6) box(sc, M.marble, x, 3.62, .9, .35, 17.6);
  for (let x = -R + 6; x <= R - 6; x += 6) { for (const y of [7.5, 13]) box(sc, M.dark, x, 3.53, 1.1, .1, 1.8, y); if (Math.abs(x) % 12 === 0 || Math.abs(x) % 12 === 6 && Math.abs(x) < 20) box(sc, M.dark, x, 3.53, 2, .1, 3.4); }
  box(sc, M.marble, 0, 3.6, 2 * R, .5, .6, 17.6);
  roof(sc, M.roofA, 0, 0, 2 * R, 7, 18.5, 1.6, true);
  mk(g, G.disc, M.marble, 0, 0, 0, r0, .1, r0);
  marker(g, 0, -1, { kind: 'crowd', r: 2, n: 5 }, 1.4);
}

// ---------- Arch of Constantine: triple-bay triumphal arch, 21 m high (set across a road) ----------
export function archConstantine(p, L, S) {
  const g = bld(p, 'Arch of Constantine', 'Dedicated in 315 CE to mark Constantine\'s victory at the Milvian Bridge. 21 m high with three bays, the largest Roman triumphal arch to survive. Its builders reused carvings from monuments of Trajan, Hadrian and Marcus Aurelius beside the new Constantinian friezes. In Rome it stands beside the Colosseum; here it spans the road from the legion camp to the Campus Martius, where triumphs set out.', 0, 0, S.ry || 0);
  g.scale.setScalar(S.scale || 1.25);
  const D = 7.4, Hm = 15.4, half = 12.95;
  box(g, M.stone, 0, 0, 2 * half + 1, D + 6, .5, -1.6);
  // piers between the three openings; masonry above the openings
  for (const [a, b] of [[-half, -9.75], [-6.35, -3.25], [3.25, 6.35], [9.75, half]]) box(g, M.marble, (a + b) / 2, 0, b - a, D, Hm + 1.6, -1.6);
  arch(g, M.marble, 0, 0, 6.5, D, 8.25, Hm);
  for (const s of [-1, 1]) arch(g, M.marble, s * 8.05, 0, 3.4, D, 5.7, Hm);
  box(g, M.marble, 0, 0, 2 * half + .6, D + .6, .9, Hm);                      // cornice
  box(g, M.marble, 0, 0, 2 * half, D, 5.6, Hm + .9);                          // attic
  for (const s of [-1, 1]) {
    box(g, M.dark, 0, s * (D / 2 + .02), 7, .1, 3.2, Hm + 2);                // dedication inscription
    box(g, M.gold, 0, s * (D / 2 + .05), 6, .05, .3, Hm + 3.2); box(g, M.gold, 0, s * (D / 2 + .05), 6, .05, .3, Hm + 4);
    for (const x of [-9.8, -6.3, 6.3, 9.8]) box(g, Mx.pavo, x, s * (D / 2 + .02), 2.6, .12, 3.2, Hm + 1.9);   // reused relief panels
    for (const x of [-8.05, 8.05]) for (const d of [-1.05, 1.05]) { const t = mk(g, G.disc, M.marble, x + d, 11.8, s * (D / 2 + .05), 1.15, .1, 1.15); t.rotation.x = Math.PI / 2; }   // Hadrianic roundels
    box(g, Mx.pavo, 0, s * (D / 2 + .03), 2 * half - .4, .1, .9, 9.6);       // Constantinian frieze
    // freestanding columns of yellow marble on carved pedestals, captive statues on top
    for (const x of [-11.35, -4.8, 4.8, 11.35]) {
      const z = s * (D / 2 + .9);
      box(g, M.marble, x, z, 1.8, 1.8, 3.7, -1.6); box(g, Mx.pavo, x, z + s * .91, 1.5, .05, 2.6, -1);
      corinthian(g, x, z, 2.1, 8.4, .5, Mx.giallo);
      box(g, M.marble, x, z, 1.6, 1.6, 1.4, 10.5);
      box(g, M.marble, x, z - s * .25, 1.4, 1.1, .6, Hm + .9); figure(g, x, z - s * .2, Hm + 1.5, 3, Mx.pavo, M.marble);
    }
  }
}

// ---------- Trajan's Market: multi-level brick market built into a hillside ----------
export function trajanMarket(p, L, spec = {}) {
  const g = bld(p, 'Trajan\'s Market', 'Built about 107 to 110 CE by Apollodorus of Damascus, cut into the slope of the hill. Brick-faced concrete on several levels: a great curved front of shops, a street of shops behind, and the vaulted Great Hall. An office and shopping centre run by the emperor\'s officials.', L.x, L.z);
  const W = L.w, D = L.d, drop = spec.drop || 0, B = Mx.brick, cx = W / 2 - 4, R = 25;
  box(g, M.pave, 0, 0, W, D, .12);
  flight(g, M.stone, W / 2 - 4, W / 2, .12, -drop, 0, 30, .5);
  // the great hemicycle: three storeys, each stepping back, opening east onto a paved exedra
  const H = bld(g, 'Great Hemicycle', 'Curved front of shops on three levels. Arched shop doors with stone frames below, tall arched windows on the corridor above.', cx, 0);
  const a0 = Math.PI / 2, a1 = Math.PI * 1.5;
  ringWall(H, B, 0, 0, R - 6, R, a0, a1, 22, 0, 6.2);
  ringWall(H, B, 0, 0, R - 3.4, R, a0, a1, 22, 6.2, 5.2);
  ringWall(H, B, 0, 0, R - .8, R + 2, a0, a1, 22, 11.4, 4.6);
  for (let i = 0; i < 11; i++) {
    const a = a0 + (i + .5) / 11 * (a1 - a0), r = R - 6.05, x = Math.cos(a) * r, z = Math.sin(a) * r;
    mk(H, G.box, M.dark, x, 0, z, .1, 3.2, 2.2, -a); mk(H, G.box, M.stone, x, 3.2, z, .2, .4, 2.8, -a);
    const r2 = R - 3.45, x2 = Math.cos(a) * r2, z2 = Math.sin(a) * r2; mk(H, G.box, M.dark, x2, 7.2, z2, .1, 3, 1.6, -a);
    mk(H, HALFV, M.dark, x2, 10.2, z2, .8, .8, .1, -a + Math.PI / 2);
  }
  for (const y of [6.2, 11.4]) ringWall(H, M.stone, 0, 0, R - 6.4 + (y > 7 ? 2.6 : 0), R - 5.6 + (y > 7 ? 2.6 : 0), a0, a1, 22, y - .3, .35);
  for (const s of [-1, 1]) box(H, B, -R / 2, s * R, R + 2, 4, 15.4);
  // Via Biberatica: a street of shops behind the hemicycle, on the upper level
  const vx = cx - R - 6;
  box(g, M.street, vx, 0, 5, D - 6, .3, 0);
  // the Great Hall: a barrel vault over a nave with two storeys of shops each side, lit by clerestory windows.
  // Its east row of shops also opens onto the Via Biberatica.
  const A = bld(g, 'Great Hall', 'Two storeys of shops face a long nave under a concrete barrel vault, lit by windows above the side roofs: an ancient shopping arcade. The outer shops open onto the Via Biberatica.', vx - 12.5, 0);
  const hl = D - 10, nw = 8;
  for (const s of [-1, 1]) {
    box(A, B, s * (nw / 2 + 3), 0, 6, hl, 9);
    for (let i = 0; i < 6; i++) for (const y of [0, 4.6]) box(A, M.dark, s * (nw / 2 + .02), -hl / 2 + 3.5 + i * (hl - 7) / 5, .1, 2, 2.8, y + .2);
    box(A, M.stone, s * (nw / 2 + .6), 0, 1.2, hl, .3, 4.4);
    box(A, M.roofA, s * (nw / 2 + 3), 0, 6.4, hl + .4, .3, 9);
    for (let i = 0; i < 6; i++) box(A, M.dark, s * (nw / 2 + .45), -hl / 2 + 3.5 + i * (hl - 7) / 5, .1, 1.8, 1.6, 10);
  }
  for (let i = 0; i < 7; i++) { const z = -hl / 2 + 3.5 + i * (hl - 7) / 6; box(A, M.dark, nw / 2 + 6.02, z, .1, 2, 2.8); box(A, M.dark, nw / 2 + 6.02, z, .1, 1.2, 1.2, 5.4); }
  for (const s of [-1, 1]) box(A, B, s * (nw / 2 + .2), 0, .6, hl, 12.4);
  mk(A, HALFV, B, 0, 12.4, 0, nw / 2 + .5, nw / 2 + .5, hl);
  for (const s of [-1, 1]) box(A, B, 0, s * hl / 2, nw + 13, .8, 12.4);
  marker(A, 0, 0, { kind: 'crowd', r: 3, n: 14 });
  marker(g, cx - R * .45, 0, { kind: 'crowd', r: 9, n: 22 });
}

// ---------- Temple of Bacchus (Baalbek): Corinthian temple on a high podium ----------
export function templeBacchus(p, L, spec = {}) {
  const s = .68, drop = spec.drop || 0;
  const g = bld(p, 'Temple of Bacchus', 'Built in the 2nd century CE at Roman Heliopolis (Baalbek), rivalling the Parthenon in size. A high podium, 19 m Corinthian columns and a richly carved 13 m doorway. Inside, two tiers of half-columns frame niches that once held statues of the gods.', L.x, L.z);
  box(g, M.pave, 0, 0, L.w, L.d, .12);
  const T = new THREE.Group(); T.position.x = -6.5; T.scale.setScalar(s); g.add(T);
  const len = 66, wid = 35, pod = 5.5, nx = 15, nz = 8, ch = 19, sx = (len - 6) / (nx - 1), sz = (wid - 6) / (nz - 1);
  box(T, M.stone, 0, 0, len, wid, pod); box(T, M.stone, 0, 0, len + .8, wid + .8, .8); box(T, M.stone, 0, 0, len + .8, wid + .8, .7, pod - .7);
  for (let i = 0; i < nx; i++) for (const zz of [-wid / 2 + 3, wid / 2 - 3]) corinthian(T, -len / 2 + 3 + i * sx, zz, pod, ch, .95, M.stone);
  for (let j = 1; j < nz - 1; j++) for (const xx of [-len / 2 + 3, len / 2 - 3]) corinthian(T, xx, -wid / 2 + 3 + j * sz, pod, ch, .95, M.stone);
  for (let j = 1; j < nz - 1; j++) corinthian(T, len / 2 - 3 - sx, -wid / 2 + 3 + j * sz, pod, ch, .95, M.stone);
  // cella walls and the great portal
  const cl = len - 2 * sx - 8, cw = wid - 2 * sz - 1, cx0 = -3;
  for (const z of [-1, 1]) box(T, M.stone, cx0, z * cw / 2, cl, 1.6, ch - 1, pod);
  box(T, M.stone, cx0 - cl / 2, 0, 1.6, cw, ch - 1, pod);
  const pw = 6.5, phh = 13;
  for (const z of [-1, 1]) { box(T, M.stone, cx0 + cl / 2, z * (cw + pw) / 4, 1.6, (cw - pw) / 2, ch - 1, pod); box(T, M.marble, cx0 + cl / 2 + .85, z * (pw / 2 + .7), .3, 1.4, phh + 1.4, pod); }
  box(T, M.stone, cx0 + cl / 2, 0, 1.6, pw, ch - 1 - phh, pod + phh);
  box(T, M.marble, cx0 + cl / 2 + .85, 0, .3, pw + 2.8, 1.4, pod + phh); box(T, M.gold, cx0 + cl / 2 + 1.02, 0, .05, 2.2, .9, pod + phh + .25);
  box(T, M.dark, cx0 + cl / 2 - .4, 0, .2, pw, phh, pod);
  // interior: two tiers of half-columns framing niches, and the raised shrine (adyton) at the back
  for (const z of [-1, 1]) for (let i = 0; i < 6; i++) {
    const xx = cx0 - cl / 2 + 4 + i * (cl - 8) / 5;
    corinthian(T, xx, z * (cw / 2 - 1), pod, 8, .5, M.stone); corinthian(T, xx, z * (cw / 2 - 1), pod + 8.6, 6.4, .42, M.stone);
    if (i < 5) { const nx2 = xx + (cl - 8) / 10; box(T, M.dark, nx2, z * (cw / 2 - .82), 1.6, .1, 3.6, pod + 2.4); box(T, M.dark, nx2, z * (cw / 2 - .82), 1.3, .1, 2.6, pod + 10.6); }
  }
  const ax = cx0 - cl / 2 + 5;
  steps(T, M.stone, ax + 3, 0, 4, cw - 4, 6, .4, .3, pod);
  box(T, M.stone, ax, 0, 6, cw - 3, 2.4, pod);
  for (const [dx, dz] of [[-2, -4], [-2, 4], [2, -4], [2, 4]]) corinthian(T, ax + dx, dz, pod + 2.4, 6, .35, M.marble);
  box(T, M.marble, ax, 0, 5, 9.2, 1, pod + 8.4);
  cultStatue(T, ax - .5, 0, pod + 2.4, 4.6, Math.PI / 2, { robe: M.gold, grapes: true });
  // entablature, carved frieze, roof and pediment
  box(T, M.stone, 0, 0, len - 3.4, wid - 3.4, 2.2, pod + ch); box(T, M.gold, 0, 0, len - 3.3, wid - 3.3, .5, pod + ch + 1);
  box(T, M.stone, 0, 0, len - 2, wid - 2, .9, pod + ch + 2.2);
  const yr = pod + ch + 3.1, ph = 5.2;
  mk(T, roofGeo(len - 2, wid - 2, ph, true, .4), M.roofA, 0, yr, 0);
  const pd = new THREE.Group(); pd.rotation.y = Math.PI / 2; T.add(pd);
  pediment(pd, wid - 2, ph, yr, len / 2 - .5, 1); pediment(pd, wid - 2, ph, yr, -len / 2 + .5, -1);
  // front stair from the podium down to the street
  const x0 = (-6.5 + len / 2 * s), stairDrop = drop;
  flight(g, M.stone, x0, L.w / 2, pod * s, -stairDrop, 0, 18, .5);
  // the sacred court: cypress rows down both sides, and twin altar towers before the stair
  for (const sz of [-1, 1]) {
    for (let x = -L.w / 2 + 4; x < L.w / 2 - 4; x += 6) tree(g, x, sz * (L.d / 2 - 3), 'cypress', .9);
    const a = bld(g, 'Altar tower', 'Priests climb the tower to burn offerings where the god can see them.', x0 + 6, sz * 15);
    box(a, M.stone, 0, 0, 4.2, 4.2, 1); box(a, M.marble, 0, 0, 3.4, 3.4, 5.5, 1); box(a, M.stone, 0, 0, 4, 4, .6, 6.5); mk(a, G.sph, M.fire, 0, 7.2, 0, .6, .5, .6);
  }
  marker(g, x0 + 3, 12, { kind: 'crowd', r: 4, n: 8 });
}

// ---------- Hadrian's Villa: an emperor's retreat of palaces, baths, libraries and water gardens ----------
export function hadrianVilla(p, L, S) {
  const g = bld(p, 'Hadrian\'s Villa', 'Imperial retreat built 118 to 134 CE outside Rome over more than 120 hectares: palaces, baths, libraries and Greek-inspired gardens. Hadrian filled it with copies of places he loved on his travels.', 0, 0, S.ry || 0);
  const R = S.r - 4;
  box(g, M.lawn, 0, 0, 2 * R, 2 * R, .08);
  // paths
  box(g, M.pave, 0, 0, 2 * R - 10, 4, .12); box(g, M.pave, 0, 0, 4, 2 * R - 10, .12);
  // Maritime Theatre: a round portico around a ring-shaped moat and an island villa, crossed by swing bridges
  const mt = bld(g, 'Maritime Theatre', 'Hadrian\'s private island. A circular colonnaded portico rings a moat of water; inside the moat a small villa with its own garden, baths and study. Two wooden swing bridges could be pulled back to cut it off.', -R * .45, -R * .42);
  ringWall(mt, M.plaster, 0, 0, 22, 23, 0, Math.PI * 2, 40, 0, 7);
  mk(mt, G.disc, M.stone, 0, 0, 0, 22, .3, 22);
  mk(mt, G.disc, M.pool, 0, .12, 0, 17.6, .3, 17.6);
  for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; ionic(mt, Math.cos(a) * 18.6, Math.sin(a) * 18.6, .3, 5.2, .26); }
  ringWall(mt, M.marble, 0, 0, 18, 22.4, 0, Math.PI * 2, 40, 5.5, .6);
  ringWall(mt, M.roofA, 0, 0, 18.4, 22.8, 0, Math.PI * 2, 40, 6.1, .35);
  mk(mt, G.disc, M.marble, 0, 0, 0, 11, .9, 11);                                 // the island
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; ionic(mt, Math.cos(a) * 9.6, Math.sin(a) * 9.6, .9, 3.6, .2); }
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; mk(mt, G.box, M.plaster2, Math.cos(a) * 6, .9, Math.sin(a) * 6, 4.4, 3.6, 3.4, -a); }
  ringWall(mt, M.roofB, 0, 0, 4, 10.4, 0, Math.PI * 2, 16, 4.5, .3);
  mk(mt, G.disc, M.pool, 0, .9, 0, 2.2, .3, 2.2); mk(mt, G.col, M.marble, 0, .9, 0, .25, 1.4, .25);
  for (const a of [Math.PI / 2, -Math.PI / 2]) { const b = mk(mt, G.box, M.wood, Math.cos(a) * 14.4, .7, Math.sin(a) * 14.4, 1.8, .25, 7.4, -a + Math.PI / 2); b.rotation.order = 'YXZ'; }
  // Pecile: a huge garden pool inside a double portico wall
  const pe = bld(g, 'Pecile', 'A vast walled garden with a long pool, modelled on the Painted Stoa of Athens. Hadrian walked its covered colonnade after dinner.', R * .2, R * .52);
  box(pe, M.lawn, 0, 0, 74, 30, .15); box(pe, M.stone, 0, 0, 50, 11, .3); box(pe, M.pool, 0, 0, 48, 9.4, .34);
  for (const s of [-1, 1]) { box(pe, M.plaster, 0, s * 15.6, 76, 1.2, 8); box(pe, M.plaster, s * 37.6, 0, 1.2, 32, 8); }
  for (let x = -35; x <= 35; x += 3.5) for (const s of [-1, 1]) doric(pe, x, s * 12.6, .15, 5, .28);
  for (const s of [-1, 1]) roof(pe, M.roofA, 0, s * 13.9, 76, 3.6, 5.2, 1, false, .2);
  for (const x of [-30, -15, 15, 30]) tree(pe, x, 0, 'cypress', .7);
  // Canopus: a long pool lined with columns and statues, closed by the half-domed Serapeum
  const ca = bld(g, 'Canopus', 'A long pool framed by columns, caryatids and statues, named after a canal near Alexandria. At its end the half-domed Serapeum, a summer dining room cooled by cascades of water.', R * .5, -R * .25);
  box(ca, M.stone, 0, 0, 14, 64, .3); box(ca, M.pool, 0, 0, 12, 62, .34);
  for (let z = -28; z <= 28; z += 4) for (const s of [-1, 1]) { corinthian(ca, s * 7.8, z, .3, 4.4, .24); if (z % 8 === 0) figure(ca, s * 9.8, z, .3, 2.2); }
  for (let i = 0; i < 6; i++) corinthian(ca, -5 + i * 2, 33, .3, 4.4, .24);
  box(ca, M.marble, 0, 33, 12, .9, .6, 4.7);
  const se = new THREE.Group(); se.position.set(0, 0, -36); ca.add(se);
  box(se, M.plaster, 0, -6, 16, 3, 9); for (const s of [-1, 1]) box(se, M.plaster, s * 7, -1, 2, 10, 9);
  mk(se, G.dome, M.plaster, 0, 9, -1.5, 7.2, 6, 5.5); mk(se, G.disc, M.pool, 0, 0, -2, 3, .4, 3);
  for (let i = 0; i < 4; i++) box(se, M.white, -3 + i * 2, -4.4, .8, .6, .1 + i * .3, 3 + i * .5);
  // Great Baths, the Imperial Palace and the twin Greek and Latin libraries
  const ba = bld(g, 'Great Baths', 'Vaulted halls for hot, warm and cold bathing, heated from below by furnaces.', -R * .5, R * .5);
  box(ba, Mx.brick, 0, 0, 30, 18, 9); mk(ba, HALFV, Mx.brick, -6, 9, 0, 6, 4, 18); mk(ba, G.dome, Mx.brick, 9, 9, 0, 6, 5, 6);
  box(ba, M.pool, 0, 12, 22, 5, .4); box(ba, M.stone, 0, 12, 23, 6, .3);
  const pa = bld(g, 'Imperial Palace', 'Hadrian\'s own rooms around a peristyle garden, with the throne hall and dining rooms.', R * .05, -R * .1);
  for (const [x, z, w, d] of [[0, -11, 26, 4], [0, 11, 26, 4], [-11, 0, 4, 18], [11, 0, 4, 18]]) { box(pa, M.plaster, x, z, w, d, 7); roof(pa, M.roofA, x, z, w, d, 7, 1.8); }
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { doric(pa, -7.5 + i * 3, s * 8, 0, 4, .25); doric(pa, s * 8, -7.5 + i * 3, 0, 4, .25); }
  box(pa, M.garden, 0, 0, 14, 14, .15); fountain(pa, 0, 0, .6);
  for (const [i, nm] of [[-1, 'Greek Library'], [1, 'Latin Library']]) {
    const lb = bld(g, nm, 'One of the villa\'s twin libraries, a tower of book rooms with a lookout on top.', -R * .1 + i * 9, -R * .79);
    box(lb, M.plaster2, 0, 0, 8, 8, 12); roof(lb, M.roofB, 0, 0, 8, 8, 12, 2.4);
    for (const y of [2, 6.5]) box(lb, M.dark, 0, 4.02, 1.4, .1, 2.2, y);
  }
  for (let x = -R + 6; x < R - 4; x += 9) for (const s of [-1, 1]) tree(g, x, s * (R + 2), 'cypress', .9);
  marker(g, R * .2, R * .52, { kind: 'crowd', r: 12, n: 14 }); marker(g, R * .5, -R * .25, { kind: 'crowd', r: 8, n: 10 });
}
