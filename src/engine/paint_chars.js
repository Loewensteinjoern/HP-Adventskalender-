// ===== Figuren: Menschen 32×40, Hund 32×32 =====
const LOOKS = {
  charly: { hair: '#f0cf6a', hairD: '#c9a040', hairL: '#fbe9a8', long: true, glasses: '#5a3424', skin: '#f6d2b6', skinD: '#e2ae8e',
    robe: '#3e5624', robeD: '#2c3f18', robeL: '#5a7432', trim: '#e09a2c', eye: '#3a5a8a' },
  joern: { hair: '#b86a3c', hairD: '#8a4a26', hairL: '#d8945c', long: false, glasses: '#2a2422', skin: '#f2cdb0', skinD: '#dca888',
    robe: '#3a4f22', robeD: '#283816', robeL: '#55702e', trim: '#d08a26', eye: '#4a6a3a' },
  pit: { hair: '#5a3a22', hairD: '#3a2414', hairL: '#7a5232', long: false, messy: true, skin: '#f0c8a8', skinD: '#d8a684',
    robe: '#425a26', robeD: '#2e4018', robeL: '#5c7834', trim: '#e09a2c', eye: '#3a2a1e' },
  federleicht: { hair: '#ece6da', hairD: '#c8c0b0', hairL: '#ffffff', long: false, messy: true, skin: '#f2cdb0', skinD: '#dca888',
    robe: '#34468a', robeD: '#243266', robeL: '#4a60aa', trim: '#e8c050', eye: '#3a5a8a', hat: '#34468a', hatBand: '#e8c050' },
  pendel: { hair: '#9a9aa2', hairD: '#76767e', hairL: '#c0c0c8', long: false, glasses: '#c8a040', beard: '#b4b4bc', skin: '#eec8a8', skinD: '#d6a482',
    robe: '#5a3a22', robeD: '#3e2614', robeL: '#7a5232', trim: '#c8a040', eye: '#3a2a1e' },
  leisetritt: { hair: '#aaa2ac', hairD: '#847c88', hairL: '#d0c8d4', long: false, bun: true, glasses: '#7a5a8a', skin: '#f0caae', skinD: '#d8a888',
    robe: '#56285e', robeD: '#3c1a42', robeL: '#74407c', trim: '#e8dcc8', eye: '#3a2a1e' },
  knarz: { hair: '#7a6a5a', hairD: '#5a4a3a', hairL: '#9a8a7a', bald: true, beard: '#8a7a6a', skin: '#e8b898', skinD: '#cc9878',
    robe: '#4a4038', robeD: '#342c26', robeL: '#62564a', trim: '#8a6a3a', eye: '#3a2a1e' },
  sternwald: { hair: '#dcdcec', hairD: '#b0b0c4', hairL: '#ffffff', long: true, skin: '#f0caae', skinD: '#d8a888',
    robe: '#2a2458', robeD: '#1c1840', robeL: '#3c3478', trim: '#c8c0e0', eye: '#4a4a8a', hat: '#2a2458', hatBand: '#c8c0e0', hatStar: true },
  uhrmeister: { hair: '#8a6a2a', hairD: '#5a4418', hairL: '#c8a040', bald: true, metal: true, skin: '#c8a040', skinD: '#8a6a2a',
    robe: '#6a5434', robeD: '#4a3a20', robeL: '#8a7044', trim: '#e8c050', eye: '#ff7a2a' },
  mats: { hair: '#4a2c18', hairD: '#2e1a0e', hairL: '#6a4428', long: false, messy: true, skin: '#eec4a2', skinD: '#d6a07e',
    robe: '#2a5a32', robeD: '#1c4024', robeL: '#3c7444', trim: '#c0703a', eye: '#3a5a3a' },
  oskar: { hair: '#e8cc78', hairD: '#c0a050', hairL: '#f8e4a8', long: false, messy: true, skin: '#f4d0b4', skinD: '#e0ac8c',
    robe: '#2a5a32', robeD: '#1c4024', robeL: '#3c7444', trim: '#c0703a', eye: '#3a5a8a' },
  juna: { hair: '#1e1a22', hairD: '#0e0a12', hairL: '#3a3444', long: true, skin: '#d8a882', skinD: '#c08a66',
    robe: '#5a2a5e', robeD: '#3c1a42', robeL: '#74407c', trim: '#c8c8d8', eye: '#2a1a12' },
  ida: { hair: '#c0542a', hairD: '#8a3a1a', hairL: '#e07a4a', long: true, curls: true, skin: '#f6d6c0', skinD: '#e2b29a',
    robe: '#22747a', robeD: '#16545a', robeL: '#3a9aa0', trim: '#eef0f4', eye: '#3a6a5a', glasses: '#3a2a2a' },
  finn: { hair: '#2a2228', hairD: '#16101a', hairL: '#4a3e48', long: false, messy: true, skin: '#c89070', skinD: '#a87454',
    robe: '#3e5624', robeD: '#2c3f18', robeL: '#5a7432', trim: '#e09a2c', eye: '#2a1a12' },
  wurzelgruen: { hair: '#9a4a2a', hairD: '#6a2e18', hairL: '#c8704a', long: false, bun: true, skin: '#f2cdb0', skinD: '#dca888',
    robe: '#4a6a2a', robeD: '#34501c', robeL: '#62863a', trim: '#e09a2c', eye: '#4a6a3a', hat: '#3e5a22', hatBand: '#e09a2c' },
  // Ansgar Moosbrunn, der Wildhüter: wettergegerbt, Bart, Jägerkleidung in Moosgrün
  moosbrunn: { hair: '#6a5a3a', hairD: '#4a3e22', hairL: '#8a7a54', long: false, beard: '#7a6a48', skin: '#d8ac82', skinD: '#c08e62',
    robe: '#3a4a28', robeD: '#283418', robeL: '#546a38', trim: '#6a4a2a', eye: '#3a2a1e' },
  // Raureif, der Winterkönig: blass, silberweißes Haar, Eiskrone, nachtblauer Umhang mit Frostsaum, lange Finger
  raureif: { hair: '#e4ecf8', hairD: '#a8b8d4', hairL: '#ffffff', long: true, skin: '#c8d8ec', skinD: '#9cb0cc',
    robe: '#1a2448', robeD: '#0e1430', robeL: '#2c3a6a', trim: '#9ad0ff', eye: '#5ab8ff', krone: true, krallen: true, kalt: true },
  // Raureif ohne Krone (nach Q23): dieselbe Gestalt, die Augen wärmer, keine Krallen mehr
  raureif_frei: { hair: '#e4ecf8', hairD: '#a8b8d4', hairL: '#ffffff', long: true, skin: '#d8dcec', skinD: '#b0b8d0',
    robe: '#2a3a6a', robeD: '#1c284c', robeL: '#405490', trim: '#ffe0a0', eye: '#4a6a9a' },
  lotte: { hair: '#3a2418', hairD: '#24140c', hairL: '#5a3a26', long: true, curls: true, skin: '#f2cdb0', skinD: '#dca888',
    robe: '#22747a', robeD: '#16545a', robeL: '#3a9aa0', trim: '#eef0f4', eye: '#3a2a1e' },
  // Schwester Linde, die Krankenschwester im Krankenflügel: hellgraues Haar zum Knoten, helle Pflegerobe
  linde: { hair: '#8a7a68', hairD: '#5a4e40', hairL: '#b0a088', long: false, bun: true, skin: '#f0cdae', skinD: '#dca888',
    robe: '#e8eef2', robeD: '#c4ccd4', robeL: '#ffffff', trim: '#6a8a9a', eye: '#3a5a6a' },
  // Grete Zimtstern, Wirtin der Teestube in Schneeweiler: weißes Haar im Knoten, zimtrotes Kleid, cremefarbene Schürzenborte
  grete: { hair: '#e8e4dc', hairD: '#b8b0a4', hairL: '#ffffff', long: false, bun: true, skin: '#f0c8a8', skinD: '#d8a482',
    robe: '#a8482a', robeD: '#7a3018', robeL: '#c8683e', trim: '#f4e6c8', eye: '#4a3020' },
};

function drawHuman(L, dir, fr) {
  const c = mkCanvas(32, 40), p = Pen(c.getContext('2d'));
  const step = fr === 1 ? 1 : fr === 2 ? -1 : 0;
  const side = dir === 'left' || dir === 'right';
  // Füße
  if (side) {
    p.r(13 + step * 2, 36, 5, 3, '#3a2418'); p.r(14 - step * 2, 36, 5, 3, '#4a2e1e');
  } else {
    p.r(11, 36 - (step > 0 ? 1 : 0), 4, 3, '#3a2418'); p.r(17, 36 - (step < 0 ? 1 : 0), 4, 3, '#3a2418');
  }
  // Umhang
  const top = 20;
  for (let y = top; y < 37; y++) {
    const t = (y - top) / 16, half = side ? 6 + t * 2 : 7 + t * 2.4, x0 = Math.round(16 - half), w = Math.round(half * 2);
    p.r(x0, y, w, 1, L.robe); p.r(x0, y, 2, 1, L.robeD); p.r(x0 + w - 2, y, 2, 1, L.robeD);
  }
  p.r(8, 36, 16, 1, L.robeD);
  if (dir === 'down') { p.r(15, 22, 2, 14, L.trim); p.r(15, 22, 1, 14, shade(L.trim, 0.3)); }
  if (dir === 'up') { p.r(12, 21, 8, 6, L.robeL); p.r(13, 26, 6, 2, L.robeD); }
  // Arme
  const sw = side ? 0 : step;
  if (!side) {
    p.r(6, 22 + sw, 3, 10, L.robeD); p.r(23, 22 - sw, 3, 10, L.robeD);
    p.r(6, 22 + sw, 1, 10, L.robeL); p.r(25, 22 - sw, 1, 10, L.robeL);
    p.r(6, 32 + sw, 3, 2, L.skin); p.r(23, 32 - sw, 3, 2, L.skin);
    if (L.krallen) { [6, 8].forEach(x => { p.r(x, 34 + sw, 1, 3, L.skinD); p.r(x + 17, 34 - sw, 1, 3, L.skinD); }); p.r(7, 34 + sw, 1, 2, L.skinD); p.r(24, 34 - sw, 1, 2, L.skinD); }
  } else {
    p.r(14 + step, 23, 4, 10, L.robeD); p.r(14 + step, 23, 1, 10, L.robeL); p.r(14 + step, 33, 4, 2, L.skin);
    if (L.krallen) { p.r(15 + step, 35, 1, 3, L.skinD); p.r(17 + step, 35, 1, 3, L.skinD); }
  }
  // Schal in Hausfarben
  p.r(10, 19, 12, 3, L.trim); p.r(10, 21, 12, 1, shade(L.trim, -0.25));
  if (dir === 'down') { p.r(18, 22, 3, 6, L.trim); p.r(18, 24, 3, 1, L.robeD); }
  if (dir === 'right') { p.r(12, 22, 3, 5, L.trim); }
  if (dir === 'left') { p.r(17, 22, 3, 5, L.trim); }
  // Lange Haare hinter dem Kopf
  if (L.long && dir !== 'up') {
    if (dir === 'down') { p.r(7, 10, 4, 13, L.hairD); p.r(21, 10, 4, 13, L.hairD); p.r(8, 10, 2, 12, L.hair); p.r(22, 10, 2, 12, L.hair); }
    else { const bx = dir === 'right' ? 8 : 18; p.r(bx, 9, 6, 14, L.hairD); p.r(bx + 1, 9, 4, 13, L.hair); }
  }
  // Kopf
  const hx = side ? (dir === 'right' ? 17 : 15) : 16;
  p.ell(hx, 12, 7, 7, L.skin);
  p.r(hx - 6, 15, 12, 3, L.skin);
  if (dir === 'up') {
    p.ell(16, 11, 8, 8, L.hair); p.r(9, 12, 14, 7, L.hair);
    if (L.long) { p.r(9, 14, 14, 9, L.hair); p.r(10, 21, 12, 2, L.hairD); }
    for (let x = 10; x < 23; x += 3) p.r(x, 6, 1, 12, L.hairD);
    p.r(12, 4, 5, 2, L.hairL);
  } else if (dir === 'down') {
    if (L.bald) { p.ell(16, 8, 7, 4, L.skin); p.r(8, 10, 3, 5, L.hair); p.r(21, 10, 3, 5, L.hair); if (L.metal) { p.ell(16, 7, 7, 4, '#d8b050'); p.r(15, 2, 2, 3, '#e8c050'); p.r(9, 11, 14, 1, '#8a6a2a'); } }
    else { p.ell(16, 8, 8, 5, L.hair); p.r(8, 7, 16, 4, L.hair);
    p.r(8, 9, 3, 6, L.hair); p.r(21, 9, 3, 6, L.hair); }
    if (L.messy) { p.r(12, 2, 2, 2, L.hair); p.r(18, 3, 2, 2, L.hair); p.r(9, 11, 2, 2, L.hair); }
    if (!L.bald) { p.r(11, 10, 10, 1, L.hairD); p.r(12, 4, 6, 2, L.hairL); }
    if (L.curls) for (let x = 8; x < 25; x += 3) p.r(x, 11 + (x % 2), 2, 2, L.hairD);
    // Gesicht
    p.r(12, 13, 2, 2, '#2a1a14'); p.r(18, 13, 2, 2, '#2a1a14'); p.px(12, 13, '#ffffff'); p.px(18, 13, '#ffffff');
    p.px(13, 14, L.eye); p.px(19, 14, L.eye);
    if (L.kalt) { p.r(12, 13, 2, 2, L.eye); p.r(18, 13, 2, 2, L.eye); p.px(12, 13, '#e8f6ff'); p.px(18, 13, '#e8f6ff'); p.r(11, 12, 3, 1, L.hairD); p.r(18, 12, 3, 1, L.hairD); p.r(14, 17, 4, 1, L.skinD); p.r(11, 15, 1, 2, L.skinD); p.r(20, 15, 1, 2, L.skinD); }
    else { p.r(10, 16, 2, 1, '#f0a090'); p.r(20, 16, 2, 1, '#f0a090');
    p.r(15, 17, 3, 1, '#b86a5a'); }
    if (L.metal) { p.r(12, 13, 2, 2, L.eye); p.r(18, 13, 2, 2, L.eye); p.r(13, 17, 6, 1, '#5a4418'); }
    if (L.beard) { p.r(11, 16, 10, 4, L.beard); p.r(12, 20, 8, 2, L.beard); p.r(14, 22, 4, 1, L.beard); p.r(15, 17, 3, 1, shade(L.beard, -0.3)); }
    if (L.glasses) {
      const g = L.glasses;
      p.r(10, 12, 5, 1, g); p.r(10, 15, 5, 1, g); p.r(10, 12, 1, 4, g); p.r(14, 12, 1, 4, g);
      p.r(17, 12, 5, 1, g); p.r(17, 15, 5, 1, g); p.r(17, 12, 1, 4, g); p.r(21, 12, 1, 4, g);
      p.r(15, 13, 2, 1, g); p.px(11, 13, 'rgba(255,255,255,0.6)'); p.px(18, 13, 'rgba(255,255,255,0.6)');
    }
  } else {
    // Seitenansicht (für rechts gemalt, links wird gespiegelt)
    p.ell(15, 8, 8, 5, L.hair); p.r(8, 7, 13, 6, L.hair); p.r(8, 10, 6, 7, L.hair);
    if (L.messy) { p.r(12, 2, 2, 2, L.hair); p.r(17, 3, 2, 2, L.hair); }
    if (L.bald) { p.ell(15, 8, 7, 4, L.skin); p.r(8, 10, 5, 5, L.hair); if (L.metal) p.ell(15, 7, 7, 4, '#d8b050'); }
    else { p.r(11, 4, 6, 2, L.hairL); p.r(9, 13, 4, 2, L.hairD); }
    if (L.curls) for (let y = 9; y < 20; y += 3) p.r(8, y, 2, 2, L.hairD);
    p.r(13, 12, 2, 3, L.skinD); // Ohr
    p.r(20, 13, 2, 2, '#2a1a14'); p.px(21, 13, '#ffffff');
    p.r(23, 15, 1, 2, L.skinD);
    if (L.kalt) { p.r(20, 13, 2, 2, L.eye); p.r(19, 12, 3, 1, L.hairD); p.r(20, 18, 2, 1, L.skinD); }
    else { p.r(19, 16, 2, 1, '#f0a090'); p.r(20, 18, 2, 1, '#b86a5a'); }
    if (L.beard) { p.r(17, 16, 7, 5, L.beard); p.r(18, 21, 5, 2, L.beard); }
    if (L.metal) p.r(20, 13, 2, 2, L.eye);
    if (L.glasses) { const g = L.glasses; p.r(19, 12, 4, 1, g); p.r(19, 15, 4, 1, g); p.r(19, 12, 1, 4, g); p.r(22, 12, 1, 4, g); p.r(14, 13, 5, 1, g); }
  }
  if (L.bun && dir !== 'down') p.circ(side ? 10 : 16, 4, 3, L.hair);
  if (L.bun && dir === 'down') { p.circ(16, 2, 3, L.hair); p.px(15, 1, L.hairL); }
  if (L.beard && dir === 'up') { p.r(10, 17, 2, 3, L.beard); p.r(20, 17, 2, 3, L.beard); }
  // Krone aus Eis (Raureif)
  if (L.krone) {
    const kx = side ? (dir === 'right' ? 15 : 17) : 16;
    p.r(kx - 7, 4, 14, 2, '#7ab8e8'); p.r(kx - 7, 4, 14, 1, '#cfe8ff');
    [-6, -3, 0, 3, 6].forEach((d, i) => { const hgt = i === 2 ? 5 : i % 2 ? 3 : 4; p.r(kx + d - 1, 4 - hgt, 2, hgt, '#cfe8ff'); p.px(kx + d - 1, 4 - hgt, '#ffffff'); });
    p.px(kx, 5, '#5ab8ff');
  }
  // Spitzhut der Lehrkräfte
  if (L.hat) {
    const hx = side ? (dir === 'right' ? 15 : 17) : 16;
    p.r(hx - 10, 6, 20, 3, L.hat); p.r(hx - 10, 6, 20, 1, shade(L.hat, 0.2));
    p.r(hx - 6, 3, 12, 3, L.hat); p.r(hx - 4, 1, 8, 2, L.hat); p.r(hx - 2 + (side ? 2 : 1), 0, 3, 1, L.hat);
    p.r(hx - 6, 5, 12, 1, L.hatBand);
    if (L.hatStar) { p.px(hx + 2, 3, '#ffe890'); p.px(hx + 1, 3, '#fff8d0'); }
  }
  if (dir === 'left') {
    const m = mkCanvas(32, 40), g = m.getContext('2d'); g.translate(32, 0); g.scale(-1, 1); g.drawImage(c, 0, 0);
    outline(m, '#24160f'); return m;
  }
  outline(c, '#24160f');
  return c;
}

// Diego: Straßenhund, kniehoch, blond mit schwarzbraunen Flecken
const DOG = { base: '#e3bd78', light: '#f4dcaa', shadeC: '#c49a58', patch: '#3e2a1c', patchL: '#5a4030', nose: '#1a1210' };
// Mailo: Moosbrunns grauer Jagdhund
// Mailo: Cavalier King Charles Spaniel, braun-weiß (Blenheim-Zeichnung: weißes Fell, kastanienbraune Ohren/Augenflecken)
const MAILO = { base: '#f3ead9', light: '#fffbf2', shadeC: '#d9c9ad', patch: '#8a4a28', patchL: '#b86f3e', nose: '#2a160f' };
function drawDog(dir, fr, pose, pal) {
  const c = mkCanvas(32, 32), p = Pen(c.getContext('2d')), D = pal || DOG;
  const st = fr === 1 ? 1 : fr === 2 ? -1 : 0;
  if (pose === 'schlaf') {
    p.ell(15, 24, 12, 6, D.base); p.ell(15, 22, 10, 4, D.light);
    p.ell(10, 21, 4, 3, D.patch);
    p.ell(24, 23, 6, 5, D.base); p.ell(26, 25, 4, 2, D.light);
    p.r(22, 18, 5, 4, D.patch); p.r(23, 23, 3, 1, '#2a1a14'); p.r(29, 24, 2, 2, D.nose);
    p.r(4, 27, 14, 3, D.shadeC); p.r(3, 26, 4, 2, D.base);
    outline(c, '#2a1a12'); return c;
  }
  const side = dir === 'left' || dir === 'right';
  if (side) {
    const sn = pose === 'schnueffeln' ? 5 : 0;
    // Beine
    [[8, st], [12, -st], [18, -st], [22, st]].forEach(([x, o], i) => { p.r(x, 23, 3, 6 - Math.max(0, o), i === 1 ? D.patch : D.base); p.r(x, 28 - Math.max(0, o), 3, 1, D.shadeC); });
    // Körper
    p.ell(15, 19, 10, 5, D.base); p.ell(15, 17, 9, 3, D.light); p.r(8, 21, 16, 2, D.shadeC);
    p.ell(14, 16, 4, 3, D.patch); p.ell(8, 19, 3, 3, D.patch);
    // Schwanz (wedelt)
    const tw = fr % 2 ? -1 : 1;
    p.r(4, 12 + tw, 2, 6, D.base); p.r(3, 10 + tw * 2, 2, 3, D.light);
    // Kopf
    const hy = 11 + sn;
    p.ell(24, hy, 5, 5, D.base); p.r(26, hy + 1, 5, 4, D.light); p.r(29, hy + 1, 2, 2, D.nose);
    p.r(23, hy - 1, 2, 2, '#1a1210'); p.px(23, hy - 1, '#ffffff');
    p.r(19, hy - 4, 4, 7, D.patch); p.r(20, hy - 5, 2, 2, D.patchL);
    if (pose !== 'schnueffeln' && fr === 1) p.r(27, hy + 5, 2, 2, '#e87a8a');
  } else if (dir === 'down') {
    p.ell(16, 21, 7, 6, D.base); p.ell(16, 21, 4, 5, D.light);
    p.r(11, 23, 3, 6 - (st > 0 ? 1 : 0), D.base); p.r(18, 23, 3, 6 - (st < 0 ? 1 : 0), D.patch);
    p.ell(16, 12, 6, 6, D.base);
    p.r(8, 9, 4, 8, D.patch); p.r(20, 8, 4, 7, D.base); p.r(21, 14, 2, 2, D.shadeC);
    p.ell(16, 16, 3, 2, D.light); p.r(15, 14, 3, 2, D.nose);
    p.r(12, 11, 2, 2, '#1a1210'); p.r(18, 11, 2, 2, '#1a1210'); p.px(12, 11, '#ffffff'); p.px(18, 11, '#ffffff');
    p.r(12, 9, 3, 3, D.patch); p.r(12, 11, 2, 2, '#1a1210'); p.px(12, 11, '#ffffff');
    if (fr === 1) p.r(15, 18, 2, 2, '#e87a8a');
  } else {
    p.r(11, 24, 3, 5 - (st > 0 ? 1 : 0), D.base); p.r(18, 24, 3, 5 - (st < 0 ? 1 : 0), D.base);
    p.ell(16, 19, 7, 8, D.base); p.ell(16, 18, 5, 6, D.light); p.ell(14, 17, 3, 4, D.patch);
    p.ell(16, 9, 5, 5, D.base); p.r(10, 6, 4, 7, D.patch); p.r(19, 6, 4, 6, D.base);
    const tw = fr % 2 ? -2 : 2;
    p.r(15 + tw, 25, 2, 5, D.base); p.r(15 + tw, 29, 2, 2, D.light);
  }
  if (dir === 'left') {
    const m = mkCanvas(32, 32), g = m.getContext('2d'); g.translate(32, 0); g.scale(-1, 1); g.drawImage(c, 0, 0);
    outline(m, '#2a1a12'); return m;
  }
  outline(c, '#2a1a12');
  return c;
}

// Pimpernell: zerzauste Eule mit schiefem Blick
function drawOwl(dir, fr) {
  const c = mkCanvas(32, 32), p = Pen(c.getContext('2d'));
  const flap = fr === 1;
  p.ell(16, 20, 8, 9, '#8a6a4a'); p.ell(16, 22, 5, 6, '#dcc4a2');
  for (let y = 18; y < 28; y += 3) for (let x = 13; x < 20; x += 3) p.px(x + (y % 2), y, '#a88a66');
  p.r(flap ? 4 : 7, flap ? 13 : 17, 4, 9, '#6e5236'); p.r(flap ? 24 : 21, flap ? 13 : 17, 4, 9, '#6e5236');
  if (dir !== 'up') {
    p.circ(12, 15, 4, '#f4ead8'); p.circ(20, 15, 4, '#f4ead8');
    p.r(13, 14, 2, 2, '#1a1210'); p.r(18, 16, 2, 2, '#1a1210'); // schielt verwirrt
    p.r(15, 18, 2, 3, '#e09a2c');
  } else { p.ell(16, 16, 7, 5, '#7a5c3e'); }
  p.r(9, 9, 3, 4, '#6e5236'); p.r(20, 9, 3, 4, '#6e5236'); p.px(9, 8, '#6e5236'); p.px(22, 8, '#6e5236');
  p.r(14, 9, 2, 2, '#a88a66'); p.r(17, 8, 1, 3, '#a88a66'); // zerzauste Federn
  p.r(12, 29, 3, 2, '#e09a2c'); p.r(17, 29, 3, 2, '#e09a2c');
  outline(c, '#2a1a12');
  return c;
}

// Kater Zimt: rot getigert
function drawCat(dir, fr, pose) {
  const c = mkCanvas(32, 32), p = Pen(c.getContext('2d')), B = '#e0883a', D = '#b0602a', L = '#f4c08a';
  if (pose === 'schlaf') {
    p.ell(16, 25, 10, 5, B); for (let x = 9; x < 24; x += 4) p.r(x, 21, 2, 7, D);
    p.ell(23, 23, 5, 4, B); p.r(20, 19, 2, 2, B); p.r(25, 19, 2, 2, B); p.r(22, 23, 3, 1, '#3a2010');
    p.r(6, 27, 14, 3, L); outline(c, '#2a1a12'); return c;
  }
  const st = fr === 1 ? 1 : 0;
  if (dir === 'left' || dir === 'right') {
    p.ell(15, 22, 8, 4, B); for (let x = 10; x < 21; x += 4) p.r(x, 19, 2, 5, D);
    [9, 12, 18, 21].forEach((x, i) => p.r(x, 25, 2, 5 - ((i + st) % 2), B));
    p.ell(24, 17, 5, 4, B); p.r(21, 11, 2, 3, B); p.r(26, 11, 2, 3, B); p.r(25, 16, 2, 2, '#4a8a3a'); p.px(28, 18, '#e87a8a');
    p.r(5, 14 - st, 2, 9, B); p.r(4, 12 - st, 2, 3, D);
  } else {
    p.ell(16, 22, 6, 6, B); p.ell(16, 13, 6, 5, B); p.r(10, 7, 3, 4, B); p.r(19, 7, 3, 4, B);
    if (dir === 'down') { p.r(12, 12, 2, 2, '#4a8a3a'); p.r(18, 12, 2, 2, '#4a8a3a'); p.px(16, 15, '#e87a8a'); p.ell(16, 23, 3, 4, L); }
    else { p.r(15, 9, 2, 8, D); p.r(15 + (fr % 2 ? 2 : -2), 26, 2, 5, B); }
    p.r(12, 27, 2, 3, B); p.r(18, 27, 2, 3, B);
  }
  if (dir === 'left') { const m = mkCanvas(32, 32), g = m.getContext('2d'); g.translate(32, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); outline(m, '#2a1a12'); return m; }
  outline(c, '#2a1a12'); return c;
}
// Rotkehlchen: klein, hüpft
function drawRobin(dir, fr) {
  const c = mkCanvas(32, 32), p = Pen(c.getContext('2d')), h = fr === 1 ? 2 : 0;
  p.ell(16, 24 - h, 5, 4, '#7a5a3a'); p.ell(17, 25 - h, 3, 3, '#e05a2a'); p.circ(19, 20 - h, 3, '#7a5a3a'); p.circ(19, 21 - h, 2, '#e05a2a');
  p.px(20, 19 - h, '#1a1a1a'); p.r(22, 20 - h, 2, 1, '#3a2a1e'); p.r(10, 22 - h, 3, 2, '#5a4028');
  p.r(15, 28 - h, 1, 2, '#3a2a1e'); p.r(18, 28 - h, 1, 2, '#3a2a1e');
  if (dir === 'left') { const m = mkCanvas(32, 32), g = m.getContext('2d'); g.translate(32, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); outline(m, '#2a1a12'); return m; }
  outline(c, '#2a1a12'); return c;
}
// Vereiste Rüstung: eisengrau, klappert, mit eisig blau glühendem Visier-Schlitz
// dunkel: schwere Garde-Rüstung (Arkadengang) – dunkleres Eisen, violett glimmender Kamm und Visier statt Eisblau
function drawArmor(dir, fr, dunkel) {
  const c = mkCanvas(32, 40), p = Pen(c.getContext('2d'));
  const st = fr === 1 ? 1 : fr === 2 ? -1 : 0, side = dir === 'left' || dir === 'right';
  const plate = dunkel ? '#5a4a72' : '#7a8292', plateL = dunkel ? '#7a6a92' : '#9aa2b2', plateD = dunkel ? '#3a2e52' : '#5a6270';
  const plateM = dunkel ? '#4a3a62' : '#6a7280', glow = dunkel ? '#c79aff' : '#5ab8ff', frost = dunkel ? '#d8c2ff' : '#cfe8ff';
  // Füße
  if (side) { p.r(12 + st, 36, 6, 3, '#4a5260'); p.r(14 - st, 36, 6, 3, '#3a4250'); }
  else { p.r(10, 36 - (st > 0 ? 1 : 0), 5, 3, '#3a4250'); p.r(17, 36 - (st < 0 ? 1 : 0), 5, 3, '#3a4250'); }
  // Beine
  p.r(11, 28, 4, 9, plateM); p.r(17, 28, 4, 9, plateD); p.r(11, 28, 1, 9, plateL);
  // Brustpanzer
  p.r(8, 17, 16, 13, plate); p.r(8, 17, 16, 3, plateL); p.r(14, 20, 4, 9, plateD);
  // Schultern
  p.r(5, 16, 7, 6, plateL); p.r(20, 16, 7, 6, plateM);
  // Arme
  const ao = side ? 0 : st;
  p.r(5, 22 + ao, 4, 9, plateM); p.r(23 - ao * 0, 22 - ao, 4, 9, plateD);
  // Helm
  p.ell(16, 11, 8, 8, plateL); p.r(9, 13, 14, 4, plate); p.r(9, 9, 14, 2, plateL);
  if (dir === 'down') { p.r(11, 11, 10, 2, '#0e1a3a'); p.px(13, 12, glow); p.px(18, 12, glow); }
  else if (dir === 'up') { p.r(9, 6, 14, 6, plate); }
  else { const ex = dir === 'right' ? 19 : 11; p.r(ex, 11, 3, 2, '#0e1a3a'); p.px(ex + 1, 12, glow); }
  // Helmkamm, vereist
  p.r(14, 3, 4, 4, frost); p.px(15, 2, '#ffffff'); p.px(17, 2, '#ffffff');
  // Frostflecken auf dem Eisen
  [[8, 19], [23, 25], [12, 32], [20, 30]].forEach(([x, y]) => p.px(x, y, frost));
  if (dir === 'left') { const m = mkCanvas(32, 40), g = m.getContext('2d'); g.translate(32, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); outline(m, '#1a2230'); return m; }
  outline(c, '#1a2230');
  return c;
}
// Frostwicht-Wächter: größer und furchteinflößender als ein gewöhnlicher Frostwicht – steht reglos auf dem Eis (Q07)
function drawWichtWache(dir, fr) {
  const c = mkCanvas(32, 40), p = Pen(c.getContext('2d'));
  const b = fr % 2 ? 1 : 0;
  // Füße, breit und schwer
  p.r(8, 35, 7, 4, '#5a84b8'); p.r(17, 35, 7, 4, '#5a84b8');
  // Körper aus Eis, massiger als beim gewöhnlichen Frostwicht
  p.ell(16, 27 + b, 11, 10, '#7aa8d8'); p.ell(15, 25 + b, 10, 8, '#b0d4f4'); p.ell(13, 22 + b, 4, 4, '#dcf0ff');
  [[11, 28], [20, 25], [16, 32]].forEach(([x, y]) => p.px(x, y + b, '#5a84b8'));
  // Arme mit langen Eiskrallen
  const ay = b ? 17 : 21;
  p.r(2, ay, 5, 4, '#8cb8e8'); p.r(25, ay, 5, 4, '#8cb8e8');
  [[0, ay - 3], [2, ay - 5], [27, ay - 5], [29, ay - 3]].forEach(([x, y]) => p.r(x, y, 1, 4, '#ffffff'));
  // Kopf, breiter, mit glühend roten Augen statt blauer
  p.ell(16, 14 + b, 8, 6, '#bfe0f8');
  p.r(10, 12 + b, 4, 3, '#ff6a3a'); p.r(18, 12 + b, 4, 3, '#ff6a3a'); p.px(11, 12 + b, '#ffd9b0'); p.px(19, 12 + b, '#ffd9b0');
  p.r(9, 11 + b, 5, 1, '#1a2a4a'); p.r(18, 11 + b, 5, 1, '#1a2a4a');
  p.r(13, 17 + b, 6, 1, '#1a3a5a');
  // Eiszapfen-Bart, länger
  [[9, 19, 5], [12, 19, 6], [16, 19, 6], [20, 19, 5]].forEach(([x, y, h]) => { for (let i = 0; i < h; i++) p.r(x + Math.floor(i / 2), y + i + b, Math.max(1, 3 - Math.floor(i / 2)), 1, '#f4fbff'); });
  // Zackige, hohe Eiskrone
  for (let i = 0; i < 13; i++) { const w = Math.max(1, 2 + ((i * 1.3) | 0)); p.r(16 - (w >> 1) + (i < 4 ? 3 - i : 0), i + b, w, 1, i % 3 === 0 ? '#7aa8d8' : '#e8f6ff'); }
  p.r(6, 11 + b, 20, 2, '#ffffff');
  outline(c, '#0a1626');
  return c;
}
// Klirr, der Frostpoltergeist: ein frecher, halb durchsichtiger Spukgeist mit Eiszapfen-Zipfelmütze und
// klirrenden Eiszapfen am Saum. Schwebt (wippt auf und ab), grinst breit.
function drawKlirr(dir, fr) {
  const c = mkCanvas(32, 40), p = Pen(c.getContext('2d')), b = fr % 2 ? 1 : 0, dx = dir === 'left' ? -2 : dir === 'right' ? 2 : 0;
  // Saum mit Zipfeln und Eiszapfen
  const zipfel = b ? [[6, 31], [12, 33], [18, 31], [24, 33]] : [[7, 33], [13, 31], [19, 33], [25, 31]];
  zipfel.forEach(([x, y]) => { p.r(x, y - 6, 4, 6, 'rgba(214,236,255,0.82)'); p.r(x + 1, y, 2, 2, 'rgba(214,236,255,0.6)'); p.r(x + 1, y + 2, 1, 3, '#eaf8ff'); });
  // Körper (Laken)
  for (let y = 12; y < 30; y++) { const w = Math.round(8 + (y - 12) * 0.35); p.r(16 - w, y, w * 2, 1, 'rgba(214,236,255,0.86)'); }
  p.ell(16, 13, 9, 8, 'rgba(226,242,255,0.92)');
  p.r(9, 16, 2, 10, 'rgba(255,255,255,0.5)');
  // Ärmchen, eins winkt frech
  p.r(4, 18 + b, 5, 3, 'rgba(214,236,255,0.85)'); p.r(23, 14 - b, 5, 3, 'rgba(214,236,255,0.85)'); p.r(26, 11 - b, 2, 3, 'rgba(214,236,255,0.85)');
  if (dir !== 'up') {
    // große Augen, schräg und listig
    p.ell(12 + dx, 13, 3, 3, '#0e1a34'); p.ell(20 + dx, 13, 3, 3, '#0e1a34');
    p.px(13 + dx, 12, '#bfe6ff'); p.px(21 + dx, 12, '#bfe6ff');
    p.r(9 + dx, 9, 5, 1, '#5a7aa8'); p.r(18 + dx, 9, 5, 1, '#5a7aa8');
    // breites Grinsen mit einem Zahn
    p.r(11 + dx, 18, 10, 2, '#0e1a34'); p.px(10 + dx, 17, '#0e1a34'); p.px(21 + dx, 17, '#0e1a34'); p.r(14 + dx, 18, 2, 1, '#ffffff');
  }
  // Zipfelmütze aus Eis, schief
  p.r(11, 5, 10, 2, '#9cc8ec'); p.r(13, 3, 7, 2, '#cfeaff'); p.r(16, 1, 4, 2, '#eaf8ff'); p.r(19, 0, 3, 1, '#ffffff'); p.px(22, 1, '#ffffff');
  outline(c, 'rgba(70,110,170,0.9)');
  return c;
}
// Frostschatten in der Welt: wie im Kampf, aber zur Seite gedreht
function drawFrostschattenWelt(dir, fr) {
  const c = mkCanvas(32, 40), p = Pen(c.getContext('2d')), b = fr % 2 ? 1 : 0;
  for (let y = 10; y < 38; y++) { const w = Math.round(5 + (y - 10) * 0.35 + Math.sin(y * 0.8 + b * 2) * 1.2); p.r(16 - w, y, w * 2, 1, y < 22 ? 'rgba(14,16,34,0.95)' : 'rgba(20,22,44,' + (0.9 - (y - 22) * 0.04).toFixed(2) + ')'); }
  p.ell(16, 10 + b, 6, 6, '#0e1024');
  if (dir !== 'up') { const ex = dir === 'left' ? -2 : dir === 'right' ? 2 : 0; p.r(12 + ex, 10 + b, 2, 2, '#bfe6ff'); p.r(18 + ex, 10 + b, 2, 2, '#bfe6ff'); }
  return c;
}
// Starker Frostschatten in der Welt (Q18): mit Eisdornen-Krone
function drawFrostschattenStarkWelt(dir, fr) {
  const c = drawFrostschattenWelt(dir, fr), p = Pen(c.getContext('2d')), b = fr % 2 ? 1 : 0;
  [[11, 3], [14, 2], [17, 1], [20, 3]].forEach(([x, y]) => { p.r(x, y + b, 1, 3, '#9ad0ff'); p.px(x, y + b, '#ffffff'); });
  return c;
}
// Mailo mit den Hamstern Frieda (dreifarbig) und Gandalf (braun-weiß) auf dem Rücken (Q23)
function drawMailoReiter(dir, fr, pose) {
  const c = mkCanvas(32, 40), g = c.getContext('2d'); g.drawImage(drawDog(dir, fr, pose, MAILO), 0, 8); const p = Pen(g);
  const ham = (x, y, a, b) => { p.ell(x, y, 4, 4, a); p.ell(x, y + 1, 3, 2, '#fff6ea'); p.px(x - 3, y - 4, a); p.px(x + 2, y - 4, a); p.r(x - 3, y - 2, 2, 2, b); p.px(x - 2, y - 1, '#1a1a1a'); p.px(x + 1, y - 1, '#1a1a1a'); p.px(x, y, '#e08a8a'); };
  ham(11, 14, '#ffffff', '#2a2020'); ham(20, 13, '#b87a42', '#8a5a2e');
  return c;
}
const ANIMALS = { skarn: (dir, fr) => drawSkarnKopf(fr), eisgolem: (dir, fr) => drawEisgolem(fr), frostschatten_stark: drawFrostschattenStarkWelt, klirr: drawKlirr, frostschatten: drawFrostschattenWelt, diego: drawDog, mailo: (dir, fr, pose) => drawDog(dir, fr, pose, MAILO), mailo_reiter: drawMailoReiter, pimpernell: drawOwl, kater: drawCat, rotkehlchen: drawRobin, ruestung: drawArmor, ruestung_stark: (dir, fr) => drawArmor(dir, fr, true), frostwicht_wache: drawWichtWache, pixie_wache: (dir, fr) => drawPixie(fr), beissendes_buch: (dir, fr) => drawBuch(fr), fliegendes_tintenfass: (dir, fr) => drawTintenfass(fr) };

// Charly von der Seite für den Blüten-Lauf (läuft nach rechts, Blüte in der Hand), 44×48, Fußsohle auf Zeile 47
// pose: 'lauf' (fr 0–3), 'sprung', 'duck' (fr 0–1). Trefferbox: stehend ab x 14 (16 breit), geduckt ab x 12 (22 breit)
function drawLaeufer(pose, fr, farbe) {
  const L = LOOKS.charly, c = mkCanvas(48, 48), p = Pen(c.getContext('2d'));
  const dick = (a, b, col, w) => { const n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]), 1); for (let i = 0; i <= n; i++) p.r(Math.round(a[0] + (b[0] - a[0]) * i / n) - (w >> 1), Math.round(a[1] + (b[1] - a[1]) * i / n) - (w >> 1), w, w, col); };
  const bein = (hip, knie, fuss, col, schuh) => { dick(hip, knie, col, 3); dick(knie, fuss, col, 3); p.r(fuss[0] - 2, fuss[1] - 1, 6, 2, schuh); p.r(fuss[0] + 3, fuss[1], 1, 1, schuh); };
  const blume = (x, y) => {
    const dunkel = shade(farbe, -0.35), hell = shade(farbe, 0.45);
    p.circ(x, y, 4, farbe); p.r(x - 3, y - 1, 2, 2, dunkel); p.r(x + 1, y - 3, 2, 2, dunkel); p.r(x, y + 1, 2, 1, dunkel); p.px(x, y, dunkel);
    p.r(x - 2, y - 4, 3, 1, hell); p.px(x + 3, y + 1, hell);
  };
  const stiel = (a, b) => { p.line(a[0], a[1], b[0], b[1], '#2f6a2a'); p.line(a[0] + 1, a[1], b[0] + 1, b[1], '#3f8a34'); const m = [Math.round((a[0] + b[0]) / 2), Math.round((a[1] + b[1]) / 2)]; p.r(m[0] + 1, m[1], 3, 2, '#4a9a3a'); };
  const BEIN = ['#3a2a22', '#241a16'], SCHUH = ['#4a2e1e', '#2a1a10'];
  if (pose === 'duck') {
    const b = fr % 2;
    // hinteres Bein, Körper geduckt, vorderes Bein
    bein([21, 42], [17, 44], b ? [15, 46] : [19, 46], BEIN[1], SCHUH[1]);
    p.r(9, 30 + b, 5, 3, L.hairD); p.r(11, 29 + b, 9, 4, L.hair);                       // Haare wehen nach hinten
    for (let y = 33; y <= 43; y++) { const xb = Math.round(15 - (y - 33) * 0.5), xf = Math.round(30 + (y - 33) * 0.2); p.r(xb, y, xf - xb, 1, L.robe); p.r(xb, y, 2, 1, L.robeD); p.r(xf - 1, y, 1, 1, L.robeL); }
    p.r(10, 43, 23, 1, L.robeD);
    bein([25, 42], [29, 43], b ? [26, 46] : [30, 46], BEIN[0], SCHUH[0]);
    p.r(17, 34 + b, 8, 2, L.trim); p.r(24, 33, 7, 2, L.trim);                             // Schal
    p.circ(31, 32, 6, L.skin); p.ell(30, 29, 7, 4, L.hair); p.r(23, 28, 6, 6, L.hair); p.r(26, 27, 5, 1, L.hairL);
    p.r(27, 31, 2, 3, L.skinD);                                                              // Ohr
    p.r(34, 31, 2, 2, '#2a1a14'); p.px(35, 31, '#ffffff');
    const g = L.glasses; p.r(33, 30, 4, 1, g); p.r(33, 33, 4, 1, g); p.r(33, 30, 1, 4, g); p.r(36, 30, 1, 4, g); p.r(28, 31, 5, 1, g);
    p.r(34, 35, 2, 1, '#b86a5a'); p.r(32, 34, 2, 1, '#f0a090');
    dick([28, 37], [35, 40], L.robeD, 3); p.r(35, 39, 3, 3, L.skin);                       // Arm nach vorn
    stiel([37, 40], [41, 36]); blume(42, 34);
  } else {
    const sprung = pose === 'sprung', f = fr % 4, wehe = sprung ? -1 : (f % 2);
    const hip = [22, 37];
    const beine = sprung ? [[[27, 40], [25, 44]], [[21, 41], [18, 44]]]
      : [[[26, 41], [29, 46]], [[23, 42], [23, 46]], [[19, 41], [15, 45]], [[21, 40], [18, 43]]];
    const nah = sprung ? beine[0] : beine[f], fern = sprung ? beine[1] : beine[(f + 2) % 4];
    bein(hip, fern[0], fern[1], BEIN[1], SCHUH[1]);
    // Haare und Schal wehen hinter Charly her
    p.r(12, 10, 6, 11, L.hair);                                                              // Haare über dem Rücken
    p.r(8, 11 + wehe, 5, 4, L.hair); p.r(5, 13 + wehe, 4, 3, L.hair); p.r(3, 15 + wehe, 3, 2, L.hairD);
    p.r(9, 16 + wehe, 4, 2, L.hairD); p.r(10, 12 + wehe, 2, 1, L.hairL);
    p.r(11, 21 + wehe, 6, 2, L.trim); p.r(6, 22 + (wehe ? 0 : 1), 6, 2, shade(L.trim, -0.15));
    const flatter = sprung ? 3 : f % 2;
    for (let y = 20; y <= 38; y++) {
      const xf = Math.round(27 + (y - 20) * 0.12), xb = Math.round(17 - (y - 20) * 0.22 - Math.max(0, y - 31) * (0.45 + flatter * 0.15));
      p.r(xb, y, xf - xb, 1, L.robe); p.r(xb, y, 2, 1, L.robeD); p.r(xf - 1, y, 1, 1, L.robeL);
    }
    p.r(Math.round(17 - 18 * 0.22 - 7 * (0.45 + flatter * 0.15)), 38, 14, 1, L.robeD);
    bein(hip, nah[0], nah[1], BEIN[0], SCHUH[0]);
    p.r(17, 19, 11, 3, L.trim); p.r(17, 21, 11, 1, shade(L.trim, -0.25));                // Schal am Hals
    // Kopf (Seitenansicht wie im Spiel)
    p.ell(23, 13, 7, 7, L.skin); p.r(17, 16, 12, 3, L.skin);
    p.ell(22, 9, 8, 5, L.hair); p.r(14, 8, 9, 7, L.hair); p.r(14, 11, 6, 8, L.hair); p.r(18, 5, 6, 2, L.hairL); p.r(15, 14, 4, 2, L.hairD);
    p.r(20, 12, 2, 3, L.skinD);
    p.r(27, 13, 2, 2, '#2a1a14'); p.px(28, 13, '#ffffff'); p.r(30, 15, 1, 2, L.skinD);
    const g = L.glasses; p.r(26, 12, 4, 1, g); p.r(26, 15, 4, 1, g); p.r(26, 12, 1, 4, g); p.r(29, 12, 1, 4, g); p.r(21, 13, 5, 1, g);
    p.r(26, 16, 2, 1, '#f0a090'); p.r(27, 18, 2, 1, '#b86a5a');
    // Arm nach vorn, in der Hand die Blüte
    const hand = sprung ? [31, 21] : [31, 29 + (f === 1 || f === 3 ? 1 : 0)];
    dick([23, 23], hand, L.robeD, 3); p.r(23, 22, 2, 2, L.robeL); p.r(hand[0], hand[1] - 1, 3, 3, L.skin);
    stiel([hand[0] + 2, hand[1]], [hand[0] + 4, hand[1] - 6]); blume(hand[0] + 5, hand[1] - 8);
  }
  outline(c, '#24160f');
  return c;
}

// Sprite-Speicher: SPR.get('charly', 'down', 0, pose)
const SPR = {
  cache: {},
  get(key, dir, fr, pose) {
    const k = key + dir + fr + (pose || '');
    if (!this.cache[k]) this.cache[k] = ANIMALS[key] ? ANIMALS[key](dir, fr, pose) : drawHuman(LOOKS[key], dir, fr);
    return this.cache[k];
  },
  laeufer(pose, fr, farbe) {
    const k = 'lauf' + pose + fr + farbe;
    if (!this.cache[k]) this.cache[k] = drawLaeufer(pose, fr, farbe);
    return this.cache[k];
  },
};
