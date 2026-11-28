// Generates flat placeholder art. Run: node tools/make-placeholders.mjs
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';

const OUT = 'public/assets/_placeholder';
mkdirSync(OUT, { recursive: true });
const W = 1344;
const H = 752;

const plate = (cx, cy) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
<defs><radialGradient id="g" cx="${cx}" cy="${cy}" r="0.45">
<stop offset="0" stop-color="#19d3ff" stop-opacity="0.22"/><stop offset="1" stop-color="#19d3ff" stop-opacity="0"/>
</radialGradient></defs>
<rect width="100%" height="100%" fill="#131209"/><rect width="100%" height="100%" fill="url(#g)"/></svg>`;

await sharp(Buffer.from(plate(0.5, 0.42))).webp({ quality: 80 }).toFile(`${OUT}/hero-plate.webp`);
await sharp(Buffer.from(plate(0.68, 0.5))).webp({ quality: 80 }).toFile(`${OUT}/section2-plate.webp`);

// Low, wide double mound: edges start at about 30% of the image height, curve down to a V at bottom centre.
const MID = W / 2;
const LEFT_TOP = Math.round(H * 0.72);
const RIGHT_TOP = Math.round(H * 0.7);
const leftCurve = `M0,${LEFT_TOP} C300,${LEFT_TOP + 10} ${MID - 120},${H - 60} ${MID},${H}`;
const rightCurve = `M${W},${RIGHT_TOP} C${W - 300},${RIGHT_TOP + 10} ${MID + 120},${H - 60} ${MID},${H}`;
const mounds = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
<path d="${leftCurve} L0,${H} Z" fill="#2a2a2a"/>
<path d="${rightCurve} L${W},${H} Z" fill="#202020"/>
<path d="${leftCurve}" fill="none" stroke="#19d3ff" stroke-opacity="0.35" stroke-width="3"/>
<path d="${rightCurve}" fill="none" stroke="#19d3ff" stroke-opacity="0.35" stroke-width="3"/>
</svg>`;
await sharp(Buffer.from(mounds)).png().toFile(`${OUT}/mounds.png`);

const S = 512;
const tint = (x, y, c) => `<rect x="${x}" y="${y}" width="${S}" height="${S}" fill="${c}"/>`;
const cards = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024">
${tint(0, 0, '#1b2430')}${tint(S, 0, '#2a1f1a')}${tint(0, S, '#10262b')}${tint(S, S, '#241a2e')}</svg>`;
await sharp(Buffer.from(cards)).webp({ quality: 80 }).toFile(`${OUT}/cards.webp`);
console.log('placeholders written to', OUT);
