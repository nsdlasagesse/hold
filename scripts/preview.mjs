/** Draws the picture shown under a shared link, 1200 by 630. Prints one page: public/preview.png is a capture of it. */
const PETALS = 8, LIT = 6;
let g = '';
for (let i = 0; i < PETALS; i++) {
  let e = '';
  for (let k = 0; k < 7; k++) e += `<ellipse cy="-54" rx="${(4 + k * 4.6).toFixed(1)}" ry="${(44 - k * 1.6).toFixed(1)}"/>`;
  g += `<g transform="rotate(${i * 45})" stroke="${i < LIT ? '#8FE0BE' : '#2B6157'}">${e}</g>`;
}
console.log(`<!doctype html><meta charset="utf-8"><title>Hold preview</title><style>
@font-face{font-family:B;src:url("/fonts/BricolageGrotesque-latin.woff2");font-weight:200 800}
body{margin:0;width:1200px;height:630px;background:#0C3530;color:#E6F4EA;font-family:B;display:grid;grid-template-columns:1fr 520px;align-items:center;gap:20px;padding:0 60px 0 80px;box-sizing:border-box;overflow:hidden}
h1{margin:0;font-size:104px;line-height:.98;letter-spacing:-.04em;font-weight:700}
p{margin:32px 0 0;font-size:36px;line-height:1.3;color:#A9CDBF}
svg{fill:none;stroke-width:1.2;width:520px}</style>
<div><h1>Pause<br>before<br>you buy</h1><p>Eight questions, then a wait.</p></div>
<svg viewBox="-104 -104 208 208">${g}</svg>`);
