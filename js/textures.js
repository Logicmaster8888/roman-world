// textures.js: small procedural canvas textures (no image files needed).
// Mapped planar from above by the baker (see kit.js), so they suit roofs, paving and ground.
import * as THREE from 'three';

function canvasTex(size, draw, repeat = true) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
let seed = 3; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// Terracotta roof tiles: ridged rows (imbrex and tegula), light so the material colour tints it.
export const tiles = canvasTex(128, (g, s) => {
  g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, s, s);
  for (let x = 0; x < s; x += 16) {
    const grd = g.createLinearGradient(x, 0, x + 16, 0);
    grd.addColorStop(0, '#9a9a9a'); grd.addColorStop(.35, '#ffffff'); grd.addColorStop(.6, '#dcdcdc'); grd.addColorStop(1, '#8c8c8c');
    g.fillStyle = grd; g.fillRect(x, 0, 16, s);
  }
  g.fillStyle = 'rgba(0,0,0,.22)'; for (let y = 0; y < s; y += 21) g.fillRect(0, y, s, 2);
  for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '255,255,255'},${r() * .12})`; g.fillRect(r() * s, r() * s, 6 + r() * 10, 4 + r() * 8); }
});
// Irregular stone paving.
export const paving = canvasTex(256, (g, s) => {
  g.fillStyle = '#d0d0d0'; g.fillRect(0, 0, s, s);
  let y = 0;
  while (y < s) {
    const h = 14 + r() * 14; let x = -r() * 20;
    while (x < s) { const w = 18 + r() * 26, v = 190 + r() * 55 | 0; g.fillStyle = `rgb(${v},${v},${v - 4})`; g.fillRect(x + 1.5, y + 1.5, w - 3, h - 3); x += w; }
    y += h;
  }
});
// Soft ground noise to break up flat grass and fields.
export const ground = canvasTex(256, (g, s) => {
  g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 4000; i++) { const v = 170 + r() * 85 | 0; g.fillStyle = `rgba(${v},${v},${v},.5)`; const z = 1 + r() * 4; g.fillRect(r() * s, r() * s, z, z); }
});
// Linen sail with a stripe.
export const sail = canvasTex(64, (g, s) => {
  g.fillStyle = '#efe6cf'; g.fillRect(0, 0, s, s);
  g.fillStyle = '#a8442a'; g.fillRect(0, s * .42, s, s * .16);
  g.strokeStyle = 'rgba(0,0,0,.08)'; for (let x = 0; x < s; x += 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, s); g.stroke(); }
}, false);
