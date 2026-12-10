// aqueduct.js: an arched aqueduct that carries water at a steady fall from a mountain spring to the city.
import { THREE, M, box, bld, mk, G, roof, cyl } from '../kit.js';
import { path } from '../terrain.js';

// spec: {from:[x,z], to:[x,z], y0, y1, wob}. Built in world coordinates.
export function aqueduct(H, spec) {
  const root = new THREE.Group();
  const g = bld(root, 'Aqueduct', 'Stone aqueduct. Water falls about one metre in every hundred all the way from the mountain spring.', 0, 0);
  const pts = path(spec.from, spec.to, spec.wob ?? 30, 9);
  let total = 0; const dist = [0];
  for (let i = 1; i < pts.length; i++) { total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); dist.push(total); }
  const yAt = i => spec.y0 + (spec.y1 - spec.y0) * dist[i] / total;
  for (let i = 0; i < pts.length; i++) {
    const [x, z] = pts[i], y = yAt(i), gy = H(x, z), a = i < pts.length - 1 ? Math.atan2(pts[i + 1][0] - x, pts[i + 1][1] - z) : 0;
    if (y - gy > 3.2) {
      mk(g, G.box, M.stone, x, gy - 2, z, 3, y - 1.8 - gy + 2, 2.6, a);                   // pier
      for (let t = y - 12; t > gy + 6; t -= 11) mk(g, G.box, M.stone, x, t - .9, z, 3.4, .9, 3, a);   // impost band
    }
    if (i < pts.length - 1) {
      const [x2, z2] = pts[i + 1], y2 = yAt(i + 1), l = Math.hypot(x2 - x, z2 - z), mx = (x + x2) / 2, mz = (z + z2) / 2, my = (y + y2) / 2, mg = Math.min(gy, H(x2, z2));
      if (my > mg - .5) {
        mk(g, G.box, M.stone, mx, my - 1.8, mz, 3, 2.1, l + .3, a);                          // channel and arch crown
        mk(g, G.box, M.wall, mx, my + .3, mz, 3.2, .4, l + .3, a);                           // covering slabs
        for (let t = my - 12; t > mg + 6; t -= 11) mk(g, G.box, M.stone, mx, t - 1.6, mz, 2.6, 1.6, l + .3, a);   // lower arch tiers
      } else if (i % 5 === 0) cyl(g, M.stone, x, z, .9, 1.2, gy);                           // shaft over the buried channel
    }
  }
  // castellum: distribution tank where the water enters the city
  const [ex, ez] = spec.to, c = bld(root, 'Castellum aquae', 'Water tower that splits the aqueduct into pipes for fountains, baths and houses.', ex, ez);
  box(c, M.white2, 0, 0, 7, 7, spec.y1 - H(ex, ez) + 1, H(ex, ez)); roof(c, M.roofA, 0, 0, 7, 7, spec.y1 + 1, 2);
  return root;
}
