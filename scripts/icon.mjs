/** Draws the app icon: the rosette of the purchase gate. Prints one SVG. */
let g = '';
for (let i = 0; i < 8; i++) {
  let e = '';
  for (let k = 0; k < 4; k++) e += `<ellipse cy="-54" rx="${6 + k * 8}" ry="${44 - k * 2.6}"/>`;
  g += `<g transform="rotate(${i * 45})"${i === 0 ? ' stroke="#F4BE4F"' : ''}>${e}</g>`;
}
console.log(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-150 -150 300 300"><rect x="-150" y="-150" width="300" height="300" fill="#0C3530"/><g fill="none" stroke="#8FE0BE" stroke-width="3">${g}</g></svg>`);
