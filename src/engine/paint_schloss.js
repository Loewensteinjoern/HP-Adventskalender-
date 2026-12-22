// ===== Stufe 2: Kacheln und Objekte für Schloss, Große Halle, Bibliothek, Innenhof, Eulen- und Uhrenturm =====

function stoneBlocks(p, R, nb, cols, mortar) {
  p.r(0, 0, 32, 32, mortar);
  for (let row = 0; row < 4; row++) {
    const y = row * 8, off = (row + nb.y) % 2 ? 8 : 0;
    for (let x = -off; x < 32; x += 16) {
      const c = cols[(R() * cols.length) | 0];
      p.r(x + 1, y + 1, 14, 6, c); p.r(x + 1, y + 1, 14, 1, shade(c, 0.14)); p.r(x + 1, y + 6, 14, 1, shade(c, -0.18));
    }
  }
}

Object.assign(PAINT_TILE, {
  marmor(p, R, nb) {
    for (let i = 0; i < 4; i++) {
      const x = (i % 2) * 16, y = (i >> 1) * 16, dark = ((nb.x * 2 + (i % 2)) + (nb.y * 2 + (i >> 1))) % 2;
      const c = dark ? '#8e8274' : '#bcae98';
      p.r(x, y, 16, 16, c); p.r(x, y, 16, 1, shade(c, 0.12)); p.r(x, y + 15, 16, 1, shade(c, -0.2));
      if (R() < 0.5) p.line(x + 2 + ((R() * 6) | 0), y + 3, x + 9 + ((R() * 5) | 0), y + 12, shade(c, -0.08));
    }
  },
  wand_schloss(p, R, nb) {
    stoneBlocks(p, R, nb, ['#a08870', '#988068', '#a88e74'], '#6a5848');
    if (nb.up === 'T') { p.r(0, 0, 32, 5, '#3a2a20'); p.r(0, 5, 32, 1, '#5a4434'); }
    if (!['K', 'O'].includes(nb.down)) { p.r(0, 25, 32, 7, '#5a4434'); p.r(0, 25, 32, 2, '#8a6c54'); p.r(0, 31, 32, 1, '#2e2018'); }
  },
  laeufer(p, R, nb) {
    p.r(0, 0, 32, 32, '#8a2a24');
    for (let y = 2; y < 32; y += 8) for (let x = 4; x < 32; x += 8) { p.r(x, y, 2, 2, '#b8463a'); p.px(x + 1, y + 4, '#6a1e1a'); }
    const edge = ch => ch !== 'R' && ch !== 'O' && ch !== 'd' && ch !== '<' && ch !== '>';
    if (edge(nb.left)) { p.r(0, 0, 3, 32, '#e0a838'); p.r(3, 0, 1, 32, '#6a1e1a'); }
    if (edge(nb.right)) { p.r(29, 0, 3, 32, '#e0a838'); p.r(28, 0, 1, 32, '#6a1e1a'); }
    if (edge(nb.up)) { p.r(0, 0, 32, 3, '#e0a838'); p.r(0, 3, 32, 1, '#6a1e1a'); }
    if (edge(nb.down)) { p.r(0, 29, 32, 3, '#e0a838'); p.r(0, 28, 32, 1, '#6a1e1a'); }
  },
  torbogen(p, R, nb) {
    const side = [nb.left, nb.right];
    if (side.includes('Y')) PAINT_TILE.aussenmauer(p, R, nb);
    else if (side.includes('W')) PAINT_TILE.wand_putz(p, R, Object.assign({}, nb, { down: '.' }));
    else if (side.includes('X')) PAINT_TILE.wand_stein(p, R, Object.assign({}, nb, { down: 'p' }));
    else PAINT_TILE.wand_schloss(p, R, nb);
    const leftHalf = nb.right === 'O', rightHalf = nb.left === 'O';
    const cx = leftHalf ? 32 : rightHalf ? 0 : 16, rx = leftHalf || rightHalf ? 28 : 13;
    p.ell(cx, 10, rx + 3, 10, '#6a5848'); p.r(Math.max(0, cx - rx - 3), 10, Math.min(32, (rx + 3) * 2), 22, '#6a5848');
    p.ell(cx, 11, rx, 9, '#1a120e'); p.r(Math.max(0, cx - rx), 11, Math.min(32, rx * 2), 21, '#1a120e');
    for (let y = 14; y < 32; y += 3) p.r(Math.max(0, cx - rx), y, Math.min(32, rx * 2), 1, 'rgba(255,200,120,' + ((y - 12) / 80).toFixed(2) + ')');
  },
  ausgang_links(p, R, nb) {
    if (nb.right === '.') PAINT_TILE.dielen(p, R, nb); else if (nb.right === 'R') PAINT_TILE.laeufer(p, R, nb); else PAINT_TILE.marmor(p, R, nb);
    for (let x = 0; x < 20; x += 2) p.r(x, 0, 2, 32, 'rgba(10,6,12,' + ((20 - x) / 24).toFixed(2) + ')');
  },
  ausgang_rechts(p, R, nb) {
    if (nb.left === '.') PAINT_TILE.dielen(p, R, nb); else if (nb.left === 'R') PAINT_TILE.laeufer(p, R, nb); else PAINT_TILE.marmor(p, R, nb);
    for (let x = 12; x < 32; x += 2) p.r(x, 0, 2, 32, 'rgba(10,6,12,' + ((x - 10) / 24).toFixed(2) + ')');
  },
  treppe_runter(p) {
    for (let i = 0; i < 4; i++) { const y = i * 8, c = shade('#8e8274', -i * 0.18); p.r(0, y, 32, 5, c); p.r(0, y, 32, 1, shade(c, 0.2)); p.r(0, y + 5, 32, 3, shade(c, -0.4)); }
    p.r(0, 0, 3, 32, '#4a3a2e'); p.r(29, 0, 3, 32, '#4a3a2e');
    for (let y = 16; y < 32; y += 2) p.r(0, y, 32, 2, 'rgba(8,4,10,' + ((y - 14) / 24).toFixed(2) + ')');
  },
  schnee(p, R) {
    p.r(0, 0, 32, 32, '#e2eaf6');
    for (let i = 0; i < 10; i++) p.px((R() * 32) | 0, (R() * 32) | 0, R() < 0.5 ? '#c8d4e8' : '#f4f8ff');
    for (let i = 0; i < 2; i++) { const x = (R() * 28) | 0, y = (R() * 28) | 0; p.r(x, y, 4, 1, '#cfd9ec'); }
    if (R() < 0.3) p.px((R() * 32) | 0, (R() * 32) | 0, '#ffffff');
  },
  // Tiefer Schnee: höhere Verwehungen, blaue Schatten – hier kann es Überfälle geben
  tiefschnee(p, R) {
    p.r(0, 0, 32, 32, '#b8c8e2');
    // hohe Schneewehen mit kräftigen blauen Schatten
    [[2, 6], [16, 2], [9, 17], [22, 18], [0, 27], [18, 28]].forEach(([x, y]) => {
      const dx = (R() * 4) | 0;
      p.ell(x + 7 + dx, y + 4, 8, 4, '#8ea4c8'); p.ell(x + 6 + dx, y + 2, 7, 3, '#eef4ff'); p.r(x + 3 + dx, y + 1, 5, 1, '#ffffff');
    });
    for (let i = 0; i < 6; i++) p.px((R() * 32) | 0, (R() * 32) | 0, '#ffffff');
  },
  weg_schnee(p, R, nb) {
    p.r(0, 0, 32, 32, '#6a6470');
    for (let y = 0; y < 32; y += 8) for (let x = ((y / 8) % 2) * 5 - 5; x < 32; x += 10) {
      const c = ['#8a8290', '#7e7686', '#948c9a'][(R() * 3) | 0]; p.r(x + 1, y + 1, 8, 6, c); p.r(x + 1, y + 1, 8, 1, shade(c, 0.2));
    }
    const sn = ch => ch === 'n' || ch === 'N';
    if (sn(nb.left)) for (let y = 0; y < 32; y += 4) p.r(0, y, 3 + ((R() * 4) | 0), 4, '#e2eaf6');
    if (sn(nb.right)) for (let y = 0; y < 32; y += 4) { const w = 3 + ((R() * 4) | 0); p.r(32 - w, y, w, 4, '#e2eaf6'); }
    for (let i = 0; i < 4; i++) p.r((R() * 28) | 0, (R() * 30) | 0, 3, 2, '#dfe7f4');
  },
  aussenmauer(p, R, nb) {
    if (nb.y < 3) {
      stoneBlocks(p, R, nb, ['#6e7286', '#666a7e', '#767a8e'], '#3e4052');
      if (nb.y === 0) { p.r(0, 0, 32, 6, '#e8f0fc'); for (let x = 0; x < 32; x += 8) p.r(x, 6, 4, 3, '#e8f0fc'); }
      if (nb.y === 2) { p.r(0, 27, 32, 5, '#3e4052'); p.r(0, 30, 32, 2, '#2a2c3a'); }
    } else {
      p.r(0, 0, 32, 32, '#5a5e70');
      for (let x = 0; x < 32; x += 8) { p.r(x, 0, 7, 32, '#666a7e'); p.r(x, 0, 1, 32, '#7a7e92'); }
      p.r(2, 2, 28, 28, '#e8f0fc'); p.r(2, 2, 28, 2, '#ffffff');
      for (let i = 0; i < 4; i++) p.px(4 + ((R() * 24) | 0), 6 + ((R() * 20) | 0), '#c8d4e8');
    }
  },
  stroh(p, R) {
    p.r(0, 0, 32, 32, '#a8884a');
    for (let i = 0; i < 26; i++) { const x = (R() * 30) | 0, y = (R() * 31) | 0, c = ['#c8a85a', '#8a6c34', '#d8b86a'][(R() * 3) | 0]; p.r(x, y, 3 + ((R() * 3) | 0), 1, c); }
  },
  ausgang_unten(p, R, nb) {
    const up = nb.up, draussen = up === 'n' || up === 'w' || up === 'E';
    if (up === '.' || up === 'g') PAINT_TILE.dielen(p, R, nb); else if (draussen) PAINT_TILE.weg_schnee(p, R, nb);
    else if (up === 'M' || up === 'R') PAINT_TILE.marmor(p, R, nb); else PAINT_TILE.steinboden(p, R, nb);
    if (!draussen) { p.r(4, 2, 24, 12, '#4f6b2a'); p.r(5, 3, 22, 10, '#e09a2c'); p.r(7, 5, 18, 6, '#4f6b2a'); }
    for (let y = 16; y < 32; y += 2) p.r(0, y, 32, 2, 'rgba(10,6,12,' + ((y - 14) / 22).toFixed(2) + ')');
  },
  gelaender(p, R, nb) {
    PAINT_TILE.treppe(p);
    p.r(8, 0, 16, 32, '#5e3820');
    for (let y = 2; y < 32; y += 6) { p.r(11, y, 3, 5, '#8a5a34'); p.r(18, y, 3, 5, '#8a5a34'); p.px(11, y, '#b07a48'); p.px(18, y, '#b07a48'); }
    p.r(6, 0, 20, 4, '#7a4a2a'); p.r(6, 0, 20, 1, '#b07a48'); p.r(14, 0, 4, 32, '#6e4226'); p.r(14, 0, 1, 32, '#9a6a42');
    if (nb.down !== 'b') { p.r(9, 24, 14, 8, '#4a2c18'); p.ell(16, 22, 6, 4, '#8a5a34'); p.ell(16, 21, 4, 2, '#e8c050'); }
  },
  steinstufe(p, R, nb) {
    const horiz = (nb.left === 'e' || nb.left === '<') && nb.right === 'e';
    p.r(0, 0, 32, 32, '#5a5260');
    for (let i = 0; i < 4; i++) {
      const c = shade('#7a7282', (i % 2) * -0.08);
      if (horiz) { p.r(i * 8, 0, 6, 32, c); p.r(i * 8, 0, 1, 32, shade(c, 0.2)); p.r(i * 8 + 6, 0, 2, 32, '#3e3846'); }
      else { p.r(0, i * 8, 32, 6, c); p.r(0, i * 8, 32, 1, shade(c, 0.2)); p.r(0, i * 8 + 6, 32, 2, '#3e3846'); }
    }
    if (R() < 0.3) p.r((R() * 26) | 0, (R() * 26) | 0, 4, 2, '#e8f0fc');
  },
  saeule_rund(p, R, nb) {
    p.r(0, 0, 32, 32, '#6e6472');
    for (let y = 0; y < 32; y += 8) for (let x = ((y / 8 + nb.x) % 2) * 8; x < 32; x += 16) p.r(x, y + 1, 15, 6, '#7a7082');
    if (nb.left !== 'k') p.r(0, 0, 6, 32, '#4e4652');
    if (nb.right !== 'k') p.r(26, 0, 6, 32, '#3e3844');
    if (nb.up !== 'k') { p.r(0, 0, 32, 5, '#9a90a2'); p.r(0, 0, 32, 1, '#b8aec0'); }
    if (nb.down !== 'k') p.r(0, 26, 32, 6, '#2e2834');
  },
  arkade(p, R, nb) {
    p.vgrad(0, 0, 32, 22, '#1a2450', '#3a4a7a', 3);
    p.r(0, 14, 32, 8, '#dfe7f4'); for (let x = 0; x < 32; x += 6) p.ell(x + 3, 15, 4, 2, '#eef4ff');
    if (R() < 0.4) p.px((R() * 30) | 0, (R() * 10) | 0, '#eef4ff');
    const even = nb.x % 2 === 0;
    for (let x = 0; x < 32; x++) { const dx = even ? 32 - x : x, y = Math.round(12 - Math.sqrt(Math.max(0, 484 - dx * dx)) * 10 / 22); p.r(x, 0, 1, Math.max(0, y + 3), '#a08870'); p.px(x, y + 3, '#7a6450'); }
    if (even) { p.r(0, 0, 7, 32, '#a88e74'); p.r(0, 0, 2, 32, '#c8ae94'); p.r(5, 0, 2, 32, '#7a6450'); p.r(0, 0, 8, 3, '#c8ae94'); }
    p.r(0, 22, 32, 10, '#988068'); p.r(0, 22, 32, 2, '#e8f0fc'); p.r(0, 30, 32, 2, '#5a4434');
  },
  schneestufe(p, R) {
    for (let i = 0; i < 4; i++) { const y = i * 8, c = shade('#8a8290', -i * 0.04); p.r(0, y, 32, 5, c); p.r(0, y + 5, 32, 3, '#4e4856'); p.r(0, y, 32, 2, '#e8f0fc'); }
    p.r(0, 0, 4, 32, '#e2eaf6'); p.r(28, 0, 4, 32, '#e2eaf6');
    for (let i = 0; i < 3; i++) p.r(6 + ((R() * 18) | 0), 2 + ((R() * 24) | 0), 3, 2, '#ffffff');
  },
  geheimgang(p, R, nb) {
    stoneBlocks(p, R, nb, ['#6e6472', '#675d6b', '#746a78'], '#3a3340');
    p.ell(16, 12, 11, 9, '#0a080e'); p.r(5, 12, 22, 20, '#0a080e');
    for (let y = 18; y < 32; y += 2) p.r(5, y, 22, 1, 'rgba(255,210,120,' + ((y - 16) / 90).toFixed(2) + ')');
  },
});

// Hauswappen-Tiere für Banner
const HAUS = {
  bernfuchs: { a: '#4f6b2a', b: '#e09a2c' }, eisvogel: { a: '#22747a', b: '#eef0f4' },
  tannenhirsch: { a: '#2a5a32', b: '#c0703a' }, sternbaer: { a: '#5a2a5e', b: '#c8c8d8' },
};
function wappen(p, v, cx, cy) {
  if (v === 'eisvogel') {
    p.ell(cx, cy + 2, 6, 4, '#2a9ab8'); p.ell(cx - 2, cy - 3, 4, 4, '#2a9ab8'); p.r(cx - 4, cy + 1, 7, 3, '#e8762a');
    p.r(cx - 10, cy - 3, 5, 2, '#1a1a1a'); p.px(cx - 3, cy - 4, '#ffffff'); p.r(cx + 4, cy + 4, 5, 2, '#1a6a8a');
  } else if (v === 'tannenhirsch') {
    p.ell(cx, cy + 3, 4, 5, '#c0703a'); p.r(cx - 1, cy + 6, 3, 2, '#2a1a12');
    p.r(cx - 8, cy - 8, 2, 8, '#e8d8b0'); p.r(cx + 6, cy - 8, 2, 8, '#e8d8b0'); p.r(cx - 8, cy - 8, 4, 2, '#e8d8b0'); p.r(cx + 4, cy - 8, 4, 2, '#e8d8b0');
    p.r(cx - 6, cy - 4, 2, 2, '#e8d8b0'); p.r(cx + 4, cy - 4, 2, 2, '#e8d8b0'); p.px(cx - 2, cy + 1, '#1a1a1a'); p.px(cx + 1, cy + 1, '#1a1a1a');
  } else if (v === 'sternbaer') {
    p.ell(cx, cy + 2, 7, 6, '#8a6a4a'); p.circ(cx - 5, cy - 4, 2, '#8a6a4a'); p.circ(cx + 5, cy - 4, 2, '#8a6a4a');
    p.ell(cx, cy + 4, 3, 2, '#c8a882'); p.px(cx, cy + 3, '#1a1a1a'); p.px(cx - 3, cy, '#1a1a1a'); p.px(cx + 3, cy, '#1a1a1a');
    p.r(cx - 1, cy - 12, 3, 3, '#f4e890'); p.px(cx, cy - 13, '#f4e890'); p.px(cx, cy - 9, '#f4e890');
  } else {
    p.ell(cx, cy + 1, 7, 6, '#e8762a');
    for (let i = 0; i < 5; i++) { p.r(cx - 6 + i, cy - 9 + i, 3 - (i > 2 ? 1 : 0), 1, '#e8762a'); p.r(cx + 4 - i, cy - 9 + i, 3 - (i > 2 ? 1 : 0), 1, '#e8762a'); }
    p.ell(cx - 3, cy + 4, 3, 2, '#fff4e0'); p.ell(cx + 3, cy + 4, 3, 2, '#fff4e0'); p.r(cx - 1, cy + 5, 2, 2, '#2a1a12');
    p.r(cx - 4, cy - 1, 2, 2, '#2a1a12'); p.r(cx + 3, cy - 1, 2, 2, '#2a1a12');
  }
}

Object.assign(PAINT_OBJ, {
  // Hausflamme (Q14): Schale auf Sockel, Wappen vorn. v = "<haus>" oder "<haus>:an" oder "<haus>:blau"
  hausflamme(p, f, R, W, H, v) {
    const [h, status] = String(v || 'bernfuchs').split(':'), c = HAUS[h] || HAUS.bernfuchs;
    p.r(10, 30, 12, 10, '#6a5a4a'); p.r(10, 30, 12, 2, '#8a7a6a'); p.r(10, 38, 12, 2, '#4a3e32');
    p.r(6, 22, 20, 6, '#5a4a3a'); p.r(6, 22, 20, 2, '#7a6a5a');
    wappen(p, h, 16, 44);
    const sway = [0, 1, 0, -1][f % 4];
    if (status === 'blau') {
      p.r(10, 16, 12, 8, 'rgba(120,200,255,0.3)');
      p.r(14, 10, 4, 13, '#2a8fd8'); p.r(14 + sway, 8, 3, 4, '#6ad0ff'); p.r(15, 15, 2, 7, '#eaffff');
    } else if (status === 'an') {
      p.r(10, 18, 12, 6, 'rgba(255,220,150,0.25)');
      p.r(14, 12, 4, 11, c.a); p.r(14 + sway, 10, 3, 4, c.b); p.r(15, 16, 2, 6, '#fff2b0');
    } else {
      p.r(13, 20, 6, 3, '#4a4038'); p.px(14, 19, '#6a5a4a');
    }
  },
  banner_haus(p, f, R, W, H, v) {
    const c = HAUS[v] || HAUS.bernfuchs;
    p.r(3, 5, 26, 2, '#5a3a20'); p.r(2, 4, 2, 4, '#e8c050'); p.r(28, 4, 2, 4, '#e8c050');
    p.r(5, 7, 22, 46, c.b); p.r(7, 7, 18, 44, c.a);
    for (let i = 0; i < 6; i++) { p.r(5 + i, 53 + i, 11 - i * 2 + 1, 1, c.b); p.r(16 + i, 53 + i, 11 - i * 2, 1, c.b); }
    wappen(p, v, 16, 28);
    p.r(9, 42, 14, 1, c.b); p.r(11, 45, 10, 1, c.b);
  },
  torbogen_gross(p) {
    for (let a = 0; a <= 16; a++) { const ang = Math.PI + a * Math.PI / 16; p.r(64 + Math.cos(ang) * 46 - 3, 40 + Math.sin(ang) * 32 - 3, 7, 6, a % 2 ? '#c8b090' : '#b09878'); }
    p.r(14, 38, 8, 26, '#b09878'); p.r(106, 38, 8, 26, '#b09878'); p.r(14, 38, 8, 2, '#d8c0a0'); p.r(106, 38, 8, 2, '#d8c0a0');
    p.r(56, 4, 16, 12, '#e8c050'); p.r(58, 6, 12, 8, '#4f6b2a'); p.r(62, 8, 4, 4, '#e8c050');
    for (let x = 22; x < 106; x += 6) { p.ell(x, 20 + Math.sin(x / 13) * 3, 4, 3, '#2f6a32'); if (x % 18 === 4) p.r(x - 1, 21, 2, 2, '#c8282a'); }
  },
  girlande(p) {
    for (let x = 2; x < 62; x += 4) { const y = 10 + Math.sin((x - 2) / 60 * Math.PI) * 8; p.ell(x, y, 4, 3, '#2f6a32'); p.px(x, y - 2, '#4a8a3e'); }
    [10, 24, 38, 52].forEach((x, i) => { const y = 12 + Math.sin((x - 2) / 60 * Math.PI) * 8; p.r(x - 1, y, 3, 3, ['#c8282a', '#e8c050', '#c8282a', '#e8c050'][i]); });
    p.r(0, 6, 4, 8, '#c8282a'); p.r(60, 6, 4, 8, '#c8282a');
  },
  saeule(p) {
    p.r(6, 68, 20, 8, '#8e8274'); p.r(6, 68, 20, 2, '#b0a490');
    p.r(9, 8, 14, 60, '#b0a490'); p.r(9, 8, 3, 60, '#ccc0aa'); p.r(19, 8, 4, 60, '#8e8274');
    for (let x = 12; x < 20; x += 3) p.r(x, 10, 1, 56, '#9e9282');
    p.r(5, 2, 22, 7, '#8e8274'); p.r(5, 2, 22, 2, '#ccc0aa');
    p.r(7, 26, 18, 4, '#2f6a32'); p.r(14, 30, 4, 6, '#c8282a');
  },
  kerzen_schwebend(p, f) {
    [[8, 6], [24, 14], [40, 4], [56, 12]].forEach(([x, y], i) => {
      const b = (f + i) % 2;
      p.r(x - 2, y + 8 + b, 4, 12, '#f4ead8'); p.r(x - 2, y + 8 + b, 1, 12, '#ffffff');
      flame(p, x, y + 8 + b, f + i, false);
    });
  },
  tannenbaum_gross(p, f) {
    p.r(24, 104, 16, 10, '#b8322a'); p.r(24, 104, 16, 2, '#e85a4a'); p.r(31, 104, 2, 10, '#e8c050');
    p.r(30, 96, 4, 8, '#5e3820');
    for (let i = 0; i < 5; i++) {
      const top = 8 + i * 18, w = 8 + i * 6;
      for (let y = 0; y < 22; y++) p.r(32 - (w * y / 22) - 2, top + y, (w * y / 22) * 2 + 4, 1, y % 5 === 4 ? '#1f5a26' : (i % 2 ? '#2f6a32' : '#2a6230'));
      for (let x = 32 - w; x < 32 + w; x += 3) p.px(x, top + 21, '#eef4ff');
    }
    for (let i = 0; i < 18; i++) { const y = 20 + ((i * 37) % 76), sp = 6 + (y - 8) / 3.2, x = 32 + (((i * 53) % 100) / 100 - 0.5) * sp * 2; p.r(x, y, 2, 2, ['#ff5a4a', '#ffd36a', '#6ab0ff', '#ff9ad0'][(i + f) % 4]); }
    [[26, 40], [38, 58], [22, 76], [42, 84]].forEach(([x, y]) => { p.circ(x, y, 3, '#c8282a'); p.px(x - 1, y - 1, '#ff8a8a'); });
    p.r(29, 0, 6, 6, '#ffd36a'); p.r(27, 2, 10, 2, '#ffd36a'); p.px(31, 0, '#fff8d0');
  },
  fenster_hoch(p, f, R, W, H, v) {
    const aussen = v === 'aussen';
    p.ell(32, 14, 26, 12, '#4a3a2e'); p.r(6, 14, 52, 46, '#4a3a2e');
    p.ell(32, 15, 22, 10, aussen ? '#c8862a' : '#16204a'); p.vgrad(10, 15, 44, 40, aussen ? '#e8a840' : '#16204a', aussen ? '#ffd27a' : '#3a5a9a', 5);
    if (aussen) { p.r(14, 34, 8, 16, 'rgba(90,50,20,0.35)'); p.circ(44, 24, 3, '#fff2b0'); }
    else for (let i = 0; i < 16; i++) p.px(10 + ((i * 29 + f * (i % 3 + 1) * 2) % 44), 8 + ((i * 17 + f * 4 + i) % 46), '#eef4ff');
    p.r(31, 6, 2, 50, '#4a3a2e'); p.r(10, 30, 44, 2, '#4a3a2e');
    p.r(10, 50, 44, 5, '#c8d8f0'); p.r(4, 56, 56, 5, '#8a7a6a'); p.r(4, 56, 56, 1, '#b0a090'); p.r(6, 54, 52, 3, '#eef4ff');
  },
  lehrertisch(p) {
    p.r(0, 12, 256, 26, '#5e3820'); p.r(0, 12, 256, 4, '#8a5a34'); p.r(0, 16, 256, 2, '#3a2214');
    p.r(4, 18, 248, 20, '#4a2c18'); for (let x = 8; x < 250; x += 30) { p.r(x, 20, 24, 16, '#5a361e'); p.r(x, 20, 24, 1, '#7a4a2a'); }
    p.r(0, 6, 256, 7, '#e8dcc8'); p.r(0, 6, 256, 1, '#ffffff');
    for (let x = 18; x < 250; x += 34) { p.circ(x, 8, 4, '#c8c0b0'); p.circ(x, 8, 3, '#f4ead8'); p.r(x + 8, 2, 3, 7, '#c8a040'); p.r(x + 8, 1, 3, 2, '#e8c050'); }
    p.r(120, 0, 16, 7, '#c8a040'); p.r(122, -2, 12, 3, '#e8c050');
  },
  langtisch(p, f, R, W, H, v) {
    const c = HAUS[v] || HAUS.bernfuchs;
    p.r(0, 30, W, 6, '#5e3820'); p.r(0, 30, W, 1, '#7a4a2a');
    p.r(0, 8, W, 20, '#7a4a2a'); p.r(0, 8, W, 2, '#a86d40'); p.r(0, 26, W, 2, '#4a2c18');
    p.r(0, 13, W, 9, c.a); p.r(0, 13, W, 1, c.b); p.r(0, 21, W, 1, c.b);
    for (let x = 10; x < W - 4; x += 22) {
      p.circ(x, 11, 4, '#c8c0b0'); p.circ(x, 11, 3, '#f4ead8');
      const food = R(); if (food < 0.3) p.r(x - 2, 9, 4, 3, '#c87a3a'); else if (food < 0.6) p.r(x - 2, 9, 4, 2, '#e8c050');
      p.r(x + 6, 6, 3, 6, '#c8c0d0'); p.r(x + 6, 6, 3, 1, '#ffffff');
    }
    for (let x = 4; x < W; x += 40) { p.r(x + 16, 10, 8, 6, '#c8a040'); p.r(x + 17, 6, 6, 4, ['#c84a3a', '#e8c050', '#7ac04a'][(x / 40) % 3]); }
    p.r(0, 36, W, 6, '#4a2c18'); p.r(0, 36, W, 1, '#6a4428'); p.r(0, 0, W, 6, '#4a2c18'); p.r(0, 0, W, 1, '#6a4428');
  },
  singkerze(p, f, R, W, H, v) {
    const on = v === 'an', bob = f % 2;
    p.ell(16, 64, 6, 2, 'rgba(0,0,0,0.25)');
    p.r(11, 14 + bob, 10, 26, '#f4ead8'); p.r(11, 14 + bob, 3, 26, '#ffffff'); p.r(19, 14 + bob, 2, 26, '#d8ccb8');
    p.r(10, 38 + bob, 12, 3, '#c8a040'); p.r(12, 41 + bob, 8, 2, '#a8862a');
    p.r(13, 22 + bob, 2, 6, '#e8dcc8'); p.r(18, 16 + bob, 2, 4, '#e8dcc8');
    p.r(15, 10 + bob, 2, 4, '#3a2a1e');
    if (on) { p.r(13, 1 + bob, 6, 10, '#ff9a2a'); p.r(14, -1 + bob + 2, 4, 4, '#ffd36a'); p.r(15, 4 + bob, 2, 6, '#fff2b0'); }
    else { p.px(14 + bob, 6, '#a8a0b0'); p.px(16 - bob, 3, '#9890a0'); }
    // Notenzeichen
    if (on && f % 2) { p.r(25, 6, 1, 6, '#ffd36a'); p.r(23, 11, 3, 2, '#ffd36a'); }
  },
  spieluhr(p, f) {
    p.r(6, 28, 20, 14, '#6a3a1e'); p.r(6, 28, 20, 2, '#9a6a3a'); p.r(8, 32, 16, 1, '#e8c050');
    p.r(4, 40, 24, 3, '#4a2c18');
    p.r(8, 16, 16, 13, '#7a4a2a'); p.r(8, 16, 16, 2, '#a86d40'); p.r(15, 10, 2, 6, '#c8a040');
    p.circ(16, 8, 3, '#e8c050'); p.px(15, 7, '#fff2b0');
    p.r(26, 32, 4, 2, '#c8a040'); p.r(28, 30 + (f % 2) * 2, 2, 4, '#c8a040');
  },
  lesetisch(p, f) {
    p.r(4, 28, 4, 14, '#4a2c18'); p.r(88, 28, 4, 14, '#4a2c18');
    p.r(0, 12, 96, 18, '#7a4a2a'); p.r(0, 12, 96, 2, '#a86d40'); p.r(0, 28, 96, 2, '#4a2c18');
    p.r(10, 14, 16, 10, '#f4ead8'); p.r(18, 14, 1, 10, '#c8b898'); p.r(12, 16, 5, 1, '#6a5a4a'); p.r(20, 16, 5, 1, '#6a5a4a');
    p.r(40, 10, 12, 8, '#2a4a8a'); p.r(40, 7, 12, 3, '#8a2a2a'); p.r(42, 4, 10, 3, '#3a6a3a');
    p.r(70, 6, 4, 10, '#f4ead8'); flame(p, 72, 6, f, false); p.r(68, 15, 8, 2, '#c8a040');
  },
  pult(p, f) {
    p.r(2, 18, 60, 30, '#5e3820'); p.r(2, 18, 60, 3, '#8a5a34'); p.r(4, 24, 56, 1, '#3a2214');
    p.r(6, 28, 24, 8, '#6e4428'); p.r(34, 28, 24, 8, '#6e4428'); p.r(16, 31, 4, 2, '#e8c050'); p.r(44, 31, 4, 2, '#e8c050');
    p.r(8, 10, 22, 9, '#f4ead8'); p.r(19, 10, 1, 9, '#c8b898');
    p.r(40, 8, 8, 10, '#1a1a2a'); p.r(41, 6, 6, 3, '#3a3a4a'); p.r(46, 0, 1, 10, '#eef0f4'); p.r(45, 0, 3, 3, '#f4ead8');
    p.r(52, 4, 4, 12, '#f4ead8'); flame(p, 54, 4, f, false);
    p.r(28, 2, 10, 8, '#e8c050'); p.px(33, 1, '#f4ead8');
  },
  globus(p) {
    p.r(10, 44, 12, 4, '#4a2c18'); p.r(15, 30, 2, 14, '#c8a040');
    p.circ(16, 18, 11, '#c8a040'); p.circ(16, 18, 9, '#3a6a9a');
    p.r(10, 12, 6, 5, '#5a8a3a'); p.r(17, 19, 5, 6, '#5a8a3a'); p.r(12, 21, 3, 2, '#5a8a3a'); p.px(13, 13, '#7aaa5a');
  },
  mauseloch(p) {
    p.ell(16, 28, 5, 4, '#1a120e'); p.r(11, 28, 10, 4, '#1a120e'); p.px(14, 27, '#3a2a20');
  },
  // Gandalfs Nest im geheimen Archiv: ein Loch unter schiefen alten Büchern, mit Fäden aus Papierstreifen
  gandalf_nest(p, f, R) {
    p.r(2, 2, 28, 26, '#3a2414'); p.r(2, 2, 28, 4, '#5a3a22');
    [[3, 2, 10, 4], [15, 4, 9, 2], [22, 3, 7, 3]].forEach(([x, y, w, h]) => p.r(x, y, w, h, '#2a1810'));
    p.ell(16, 40, 10, 8, '#120a06'); p.r(8, 36, 16, 8, '#120a06');
    const blink = f % 2 === 0;
    if (blink) { p.px(12, 36, '#ffcf6a'); p.px(20, 36, '#ffcf6a'); p.px(12, 37, '#c89a3a'); p.px(20, 37, '#c89a3a'); }
    p.r(2, 30, 6, 1, '#8a5a2a'); p.r(24, 32, 6, 1, '#8a5a2a'); p.r(6, 33, 4, 1, '#c8c0a0');
    p.px(28, 28, '#c8c0a0'); p.px(4, 44, '#c8c0a0');
  },
  tanne(p, f, R) {
    p.r(14, 66, 4, 10, '#5e3820');
    for (let i = 0; i < 4; i++) {
      const top = 4 + i * 16, w = 5 + i * 3.5;
      for (let y = 0; y < 18; y++) p.r(16 - (w * y / 18) - 2, top + y, (w * y / 18) * 2 + 4, 1, y % 5 === 4 ? '#1a4a24' : '#25582e');
      for (let x = 16 - w; x < 16 + w; x += 2) p.px(x, top + 16 + (x % 3 === 0 ? 1 : 0), '#eef4ff');
      p.r(16 - w / 2, top + 6, w, 2, '#e8f0fc');
    }
    p.r(13, 2, 6, 4, '#e8f0fc');
  },
  brunnen_eis(p) {
    p.ell(32, 46, 30, 16, '#6e7286'); p.ell(32, 44, 28, 14, '#8a8ea2'); p.ell(32, 44, 24, 11, '#a8d0ec'); p.ell(30, 42, 16, 6, '#c8e4f8');
    p.r(20, 41, 10, 1, '#ffffff'); p.r(36, 47, 8, 1, '#ffffff');
    p.r(28, 14, 8, 30, '#8a8ea2'); p.r(28, 14, 3, 30, '#a8acbe');
    p.ell(32, 14, 10, 4, '#8a8ea2'); p.ell(32, 12, 8, 3, '#e8f0fc');
    for (let i = 0; i < 5; i++) p.r(24 + i * 4, 16, 2, 4 + (i % 3) * 3, '#c8e4f8');
    p.ell(32, 33, 30, 6, 'rgba(0,0,0,0)'); p.r(4, 34, 56, 4, '#e8f0fc');
  },
  laterne(p, f) {
    p.r(15, 22, 3, 40, '#2a2a34'); p.r(11, 60, 11, 4, '#2a2a34');
    p.r(9, 6, 15, 16, '#2a2a34'); p.r(11, 8, 11, 12, '#ffcf6a'); p.r(12, 9, 3, 10, '#fff2b0');
    p.r(7, 4, 19, 3, '#2a2a34'); p.r(13, 1, 7, 3, '#2a2a34'); p.r(8, 2, 17, 3, '#e8f0fc');
    p.r(6, 22, 6, 4, '#2f6a32'); p.r(8, 25, 2, 3, '#c8282a');
  },
  // Schneemann im Innenhof: roh (Oskar baut noch) oder fertig mit Schal und Kohleknöpfen (N02)
  schneemann(p, f, R, W, H, v) {
    p.ell(16, 46, 11, 9, '#f4f8ff'); p.ell(16, 44, 10, 7, '#ffffff');
    p.ell(16, 30, 8, 7, '#f4f8ff'); p.circ(16, 17, 6, '#f4f8ff'); p.circ(15, 16, 5, '#ffffff');
    p.line(6, 30, 0, 24, '#5e3820'); p.line(26, 30, 31, 23, '#5e3820');
    if (v === 'roh') { p.px(12, 13, '#dce8f8'); p.px(19, 20, '#dce8f8'); return; }
    p.r(13, 15, 2, 2, '#1a1a1a'); p.r(18, 15, 2, 2, '#1a1a1a'); p.r(16, 18, 5, 2, '#e8762a');
    if (v === 'fertig') {
      p.r(10, 22, 13, 3, '#b8322a'); p.r(10, 22, 13, 1, '#e85a4a'); p.r(19, 24, 3, 8, '#b8322a'); p.r(19, 30, 3, 1, '#ffd36a');
      p.r(11, 8, 10, 3, '#2a2a34'); p.r(13, 3, 6, 6, '#2a2a34'); p.r(13, 7, 6, 1, '#b8322a');
      [28, 33, 38].forEach(y => p.r(15, y, 3, 3, '#1a1a1a'));
      return;
    }
    p.r(10, 22, 13, 3, '#4f6b2a'); p.r(19, 24, 3, 7, '#4f6b2a'); p.r(20, 24, 2, 7, '#e09a2c');
    p.r(11, 8, 10, 3, '#2a2a34'); p.r(13, 3, 6, 6, '#2a2a34');
    p.r(16, 29, 2, 2, '#2a2a2a'); p.r(16, 34, 2, 2, '#2a2a2a');
  },
  baum_kahl(p, f, R, W, H, v) {
    p.r(13, 30, 6, 48, '#4a3424'); p.r(13, 30, 2, 48, '#5e4430');
    const br = [[16, 34, 4, 18], [16, 40, 28, 22], [16, 26, 6, 6], [16, 26, 26, 4], [16, 30, 16, 2], [5, 19, 2, 12], [27, 23, 30, 14]];
    br.forEach(([x1, y1, x2, y2]) => { p.line(x1, y1, x2, y2, '#4a3424'); p.line(x1 + 1, y1, x2 + 1, y2, '#4a3424'); });
    [[4, 18], [6, 6], [26, 4], [16, 2], [28, 22], [2, 12]].forEach(([x, y]) => p.r(x - 2, y - 1, 5, 2, '#e8f0fc'));
    if (v === 'band') { p.r(20, 44, 3, 6, '#c8282a'); p.r(22, 48 + (f % 2), 2, 6, '#c8282a'); p.r(18, 46, 3, 2, '#e85a4a'); }
  },
  stange(p, f, R, W, H, v) {
    p.r(4, 30, 3, 20, '#5e3820'); p.r(57, 30, 3, 20, '#5e3820'); p.r(0, 28, 64, 4, '#7a4a2a'); p.r(0, 28, 64, 1, '#a86d40');
    const owls = v === 'leer' ? [] : [[14, '#8a8a92'], [36, '#a07a50'], [52, '#d8d0c0']];
    owls.forEach(([x, col], i) => {
      const blink = (f + i) % 3 === 0;
      p.ell(x, 20, 6, 8, col); p.ell(x, 22, 4, 5, shade(col, 0.3));
      p.r(x - 4, 14, 3, 3, blink ? col : '#f4ead8'); p.r(x + 1, 14, 3, 3, blink ? col : '#f4ead8');
      if (!blink) { p.px(x - 3, 15, '#1a1a1a'); p.px(x + 2, 15, '#1a1a1a'); }
      p.r(x - 1, 17, 2, 2, '#e09a2c'); p.r(x - 3, 27, 2, 2, '#e09a2c'); p.r(x + 1, 27, 2, 2, '#e09a2c');
      p.px(x - 5, 11, col); p.px(x + 4, 11, col);
    });
    for (let x = 6; x < 60; x += 7) p.px(x, 34 + (x % 3), '#eef0f4');
  },
  zifferblatt(p, f, R, W, H, v) {
    p.circ(64, 34, 31, '#5a4434'); p.circ(64, 34, 29, '#c8a040'); p.circ(64, 34, 26, '#f0e6c8');
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; p.r(64 + Math.cos(a) * 21 - 1, 34 + Math.sin(a) * 21 - 2, 3, 4, '#3a2a1e'); }
    const back = (v === 'ok' ? -1 : 1) * f / 4 * 6.283;
    p.line(64, 34, 64 + Math.round(Math.cos(-back - 1.57) * 18), 34 + Math.round(Math.sin(-back - 1.57) * 18), '#2a1a12');
    p.line(64, 34, 64 + Math.round(Math.cos(back * 0.25) * 12), 34 + Math.round(Math.sin(back * 0.25) * 12), '#2a1a12');
    p.circ(64, 34, 2, '#c8a040');
    p.r(20, 4, 14, 56, '#4a3424'); p.r(94, 4, 14, 56, '#4a3424'); for (let y = 8; y < 60; y += 8) { p.r(22, y, 10, 1, '#6a5040'); p.r(96, y, 10, 1, '#6a5040'); }
  },
  uhrwerk(p, f, R, W, H, v) {
    const ok = v !== 'kaputt', ang = ok ? f * 0.4 : 0;
    p.r(2, 40, 92, 42, '#4a3424'); p.r(2, 40, 92, 3, '#6a5040');
    const gear = (cx, cy, r, teeth, rot, col) => {
      p.circ(cx, cy, r, col); p.circ(cx, cy, r - 3, shade(col, -0.2)); p.circ(cx, cy, 3, '#2a1a12');
      for (let i = 0; i < teeth; i++) { const a = rot + i / teeth * 6.283; p.r(cx + Math.cos(a) * (r + 1) - 2, cy + Math.sin(a) * (r + 1) - 2, 4, 4, col); }
      for (let i = 0; i < 4; i++) { const a = rot + i * 1.57; p.line(cx, cy, cx + Math.round(Math.cos(a) * (r - 4)), cy + Math.round(Math.sin(a) * (r - 4)), shade(col, 0.2)); }
    };
    gear(24, 36, 14, 10, ang, '#c8a040');
    gear(56, 26, 10, 8, -ang * 1.4, '#b89040');
    if (ok || v === 'neu') gear(74, 44, 12, 9, ang * 1.2, '#d8b050');
    else { p.circ(74, 44, 12, '#2a1a12'); p.circ(74, 44, 3, '#5a4434'); }
    p.r(10, 70, 76, 8, '#3a2618'); p.r(44, 50, 4, 30, '#8a6a3a');
  },
  zahnrad(p, f) {
    const cx = 16, cy = 22;
    p.circ(cx, cy, 7, '#d8b050'); p.circ(cx, cy, 2, '#5a4434');
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; p.r(cx + Math.cos(a) * 8 - 1, cy + Math.sin(a) * 8 - 1, 3, 3, '#d8b050'); }
    if (f % 2) { p.px(cx - 4, cy - 5, '#ffffff'); p.px(cx + 5, cy - 3, '#fff2b0'); }
  },
  loser_stein(p) {
    p.r(4, 6, 24, 20, '#746a78'); p.r(4, 6, 24, 2, '#8a8090'); p.r(4, 24, 24, 2, '#4e4652');
    p.r(2, 4, 28, 1, '#2a2430'); p.r(2, 27, 28, 1, '#2a2430'); p.r(2, 4, 1, 24, '#2a2430'); p.r(29, 4, 1, 24, '#2a2430');
    p.px(10, 12, '#5e5464'); p.px(20, 18, '#5e5464');
  },
  werkbank(p) {
    p.r(2, 14, 60, 8, '#7a4a2a'); p.r(2, 14, 60, 2, '#a86d40'); p.r(4, 22, 4, 22, '#4a2c18'); p.r(56, 22, 4, 22, '#4a2c18');
    p.r(8, 8, 8, 6, '#9aa0a8'); p.r(20, 10, 14, 3, '#c8a040'); p.circ(44, 10, 4, '#c8a040'); p.circ(44, 10, 1, '#5a4434'); p.r(50, 6, 2, 8, '#5a5a62');
    p.r(6, 36, 52, 3, '#5e3820');
  },
  statue(p, f, R, W, H, v) {
    const S = '#a8a4b0', SD = '#7a7682', SL = '#ccc8d4';
    p.r(5, 50, 22, 22, '#6a6472'); p.r(5, 50, 22, 2, '#8a8494'); p.r(3, 46, 26, 5, '#7a7482'); p.r(3, 46, 26, 1, '#a09aa8');
    p.r(7, 70, 18, 2, '#4a4452');
    if (v === 'eule') {
      p.ell(16, 32, 10, 13, S); p.ell(16, 35, 6, 8, SL); p.circ(12, 26, 4, SL); p.circ(20, 26, 4, SL); p.r(11, 25, 2, 2, SD); p.r(19, 25, 2, 2, SD);
      p.r(15, 29, 2, 3, SD); p.r(8, 16, 3, 5, S); p.r(21, 16, 3, 5, S); p.r(6, 28, 4, 14, SD); p.r(22, 28, 4, 14, SD);
    } else if (v === 'ritter') {
      p.r(11, 30, 10, 16, S); p.r(9, 18, 14, 14, S); p.r(11, 6, 10, 12, S); p.r(12, 11, 8, 2, SD); p.r(15, 7, 2, 10, SL);
      p.r(5, 20, 4, 14, SD); p.r(23, 4, 2, 42, SD); p.r(20, 4, 8, 2, SL); p.r(9, 18, 14, 2, SL);
    } else {
      p.ell(16, 36, 9, 9, S); p.ell(16, 24, 7, 6, S); p.r(10, 14, 3, 6, S); p.r(19, 14, 3, 6, S);
      p.ell(13, 28, 3, 2, SL); p.ell(19, 28, 3, 2, SL); p.r(15, 27, 2, 2, SD); p.r(12, 23, 2, 2, SD); p.r(18, 23, 2, 2, SD);
      for (let i = 0; i < 10; i++) p.r(24 + (i > 5 ? i - 5 : 0), 40 - i * 2, 4, 3, i > 6 ? SL : S);
    }
    p.r(6, 44, 20, 4, '#2f6a32'); p.r(10, 45, 3, 2, '#c8282a'); p.r(20, 45, 3, 2, '#c8282a'); p.r(15, 42, 3, 3, '#e8c050');
  },
  buffet(p, f) {
    p.r(0, 14, 128, 26, '#5e3820'); p.r(0, 14, 128, 3, '#8a5a34');
    p.r(0, 17, 128, 16, '#b8322a'); for (let x = 0; x < 128; x += 8) p.r(x, 31, 4, 3, '#b8322a'); p.r(0, 17, 128, 1, '#e85a4a');
    p.r(4, 36, 4, 10, '#3a2214'); p.r(120, 36, 4, 10, '#3a2214');
    p.ell(18, 12, 12, 4, '#c8c0b0'); for (let i = 0; i < 6; i++) p.r(9 + i * 3, 8 + (i % 2), 3, 3, i % 2 ? '#c87a3a' : '#e8c890');
    p.ell(46, 12, 10, 4, '#c8c0b0'); [[40, 7], [46, 6], [52, 8]].forEach(([x, y]) => { p.r(x - 3, y, 6, 6, '#a8602a'); p.px(x - 1, y + 2, '#f4ead8'); p.px(x + 1, y + 2, '#f4ead8'); });
    p.ell(74, 10, 12, 5, '#c8a040'); p.ell(74, 8, 10, 3, '#b8322a'); for (let i = 0; i < 3; i++) p.px(68 + i * 5 + (f % 2), 2 - i % 2, 'rgba(255,255,255,0.7)');
    p.r(92, 4, 4, 9, '#f4ead8'); flame(p, 94, 4, f, false); p.r(100, 6, 7, 7, '#f4ead8'); p.r(100, 6, 7, 2, '#6a3a1e'); p.r(110, 6, 7, 7, '#e09a2c'); p.r(110, 4, 7, 3, '#ffffff');
    p.r(60, 15, 8, 3, '#2f6a32'); p.r(63, 14, 2, 2, '#c8282a');
  },
  gemaelde(p, f, R, W, H, v) {
    const w = W - 6, h = 24, x0 = 3, y0 = H - h - 4;
    p.r(x0 - 2, y0 - 2, w + 4, h + 4, '#c8a040'); p.r(x0 - 2, y0 - 2, w + 4, 1, '#f0d070'); p.r(x0 - 2, y0 + h + 1, w + 4, 1, '#8a6a20');
    const k = v || 'landschaft';
    if (k === 'landschaft') { p.vgrad(x0, y0, w, h, '#5a7ab0', '#c8d8f0', 3); p.r(x0, y0 + 15, w, 9, '#e8f0fc'); for (let x = x0 + 2; x < x0 + w; x += 7) { p.r(x + 2, y0 + 9, 3, 7, '#2f6a32'); p.r(x + 1, y0 + 12, 5, 4, '#2f6a32'); } }
    else if (k === 'schloss') { p.vgrad(x0, y0, w, h, '#1a2450', '#4a5a8a', 3); p.r(x0 + w / 2 - 6, y0 + 8, 12, 14, '#2a2240'); p.r(x0 + w / 2 - 9, y0 + 12, 4, 10, '#2a2240'); p.r(x0 + w / 2 + 5, y0 + 12, 4, 10, '#2a2240'); p.r(x0 + w / 2 - 1, y0 + 12, 2, 3, '#ffcf6a'); p.px(x0 + 4, y0 + 4, '#eef4ff'); p.px(x0 + w - 6, y0 + 6, '#eef4ff'); }
    else if (k === 'dame') { p.r(x0, y0, w, h, '#3a2a40'); p.ell(x0 + w / 2, y0 + 10, 5, 6, '#f0caae'); p.r(x0 + w / 2 - 6, y0 + 4, 12, 5, '#8a4a2a'); p.r(x0 + w / 2 - 8, y0 + 16, 16, 8, '#7a2a3a'); p.r(x0 + w / 2 - 1, y0 + 18, 2, 2, '#e8c050'); }
    else if (k === 'herr') { p.r(x0, y0, w, h, '#2a3a2a'); p.ell(x0 + w / 2, y0 + 10, 5, 6, '#eec4a2'); p.r(x0 + w / 2 - 5, y0 + 3, 10, 4, '#3a3a3a'); p.r(x0 + w / 2 - 4, y0 + 13, 8, 2, '#c8c8c8'); p.r(x0 + w / 2 - 8, y0 + 16, 16, 8, '#2a2a4a'); }
    else if (k === 'hund') { p.r(x0, y0, w, h, '#4a5a3a'); p.ell(x0 + w / 2, y0 + 15, 8, 6, '#e3bd78'); p.ell(x0 + w / 2 + 6, y0 + 9, 5, 5, '#e3bd78'); p.r(x0 + w / 2 + 2, y0 + 5, 3, 6, '#3e2a1c'); p.r(x0 + w / 2 - 4, y0 + 12, 5, 4, '#3e2a1c'); p.px(x0 + w / 2 + 7, y0 + 8, '#1a1210'); }
    else if (k === 'hirsch') { p.r(x0, y0, w, h, '#24402a'); p.ell(x0 + w / 2, y0 + 15, 6, 5, '#9a6a3a'); p.r(x0 + w / 2 - 2, y0 + 16, 5, 8, '#9a6a3a'); p.r(x0 + w / 2 - 8, y0 + 3, 2, 8, '#d8c8a0'); p.r(x0 + w / 2 + 6, y0 + 3, 2, 8, '#d8c8a0'); p.r(x0 + w / 2 - 10, y0 + 5, 4, 1, '#d8c8a0'); p.r(x0 + w / 2 + 6, y0 + 5, 4, 1, '#d8c8a0'); p.r(x0 + w / 2 - 6, y0 + 10, 12, 2, '#d8c8a0'); p.px(x0 + w / 2 - 2, y0 + 14, '#1a1210'); p.px(x0 + w / 2 + 2, y0 + 14, '#1a1210'); }
    else if (k === 'eisvogel') { p.vgrad(x0, y0, w, h, '#1a3a4a', '#5a8a9a', 3); p.r(x0 + 2, y0 + 17, w - 4, 2, '#5a3a20'); p.ell(x0 + w / 2, y0 + 12, 6, 5, '#2a9ab8'); p.ell(x0 + w / 2 + 4, y0 + 8, 4, 4, '#2a9ab8'); p.r(x0 + w / 2 - 3, y0 + 13, 7, 3, '#e8762a'); p.r(x0 + w / 2 + 7, y0 + 8, 5, 1, '#2a2a2a'); p.px(x0 + w / 2 + 5, y0 + 7, '#ffffff'); }
    else if (k === 'obst') { p.r(x0, y0, w, h, '#2a1e18'); p.ell(x0 + w / 2, y0 + 18, 10, 3, '#c8a040'); p.circ(x0 + w / 2 - 4, y0 + 14, 3, '#c83a2a'); p.circ(x0 + w / 2 + 3, y0 + 14, 3, '#e8b030'); p.circ(x0 + w / 2, y0 + 11, 3, '#6a9a3a'); }
    else { p.r(x0, y0, w, h, '#2a3a5a'); p.r(x0, y0 + 16, w, 8, '#1a4a6a'); p.r(x0 + w / 2 - 5, y0 + 10, 10, 6, '#7a4a2a'); p.r(x0 + w / 2 - 1, y0 + 2, 1, 9, '#5a3a20'); p.r(x0 + w / 2, y0 + 3, 5, 6, '#f4ead8'); }
  },
  kronleuchter(p, f) {
    p.r(31, 0, 2, 14, '#5a4a30');
    p.ell(32, 22, 26, 5, '#c8a040'); p.ell(32, 21, 24, 3, '#8a6a20'); p.ell(32, 16, 6, 4, '#c8a040');
    [6, 16, 26, 38, 48, 58].forEach((x, i) => { p.r(x - 1, 12 + (i % 2) * 3, 3, 7, '#f4ead8'); flame(p, x, 12 + (i % 2) * 3, f + i, false); p.r(x - 2, 18 + (i % 2) * 3, 5, 2, '#c8a040'); });
    for (let x = 10; x < 56; x += 8) p.r(x, 25, 2, 3, 'rgba(220,240,255,0.8)');
  },
  garderobe(p) {
    p.r(4, 40, 56, 4, '#4a2c18'); p.r(8, 6, 4, 36, '#5e3820'); p.r(52, 6, 4, 36, '#5e3820'); p.r(4, 6, 56, 4, '#7a4a2a'); p.r(4, 6, 56, 1, '#a86d40');
    [[12, '#4f6b2a', '#e09a2c'], [24, '#22747a', '#eef0f4'], [36, '#5a2a5e', '#c8c8d8'], [46, '#2a5a32', '#c0703a']].forEach(([x, a, b]) => {
      p.r(x, 10, 9, 22, a); p.r(x, 10, 9, 2, shade(a, 0.2)); p.r(x + 3, 12, 3, 16, b); p.r(x + 1, 26, 2, 8, b); });
    p.r(14, 34, 8, 6, '#3a2418'); p.r(24, 35, 8, 5, '#3a2418'); p.r(15, 33, 6, 2, '#e8f0fc'); p.r(40, 34, 9, 6, '#5a2a2a');
    p.r(20, 0, 10, 6, '#b8322a'); p.r(18, 5, 14, 2, '#b8322a'); p.r(24, -1, 2, 2, '#ffffff');
  },
  schiessscharte(p, f) {
    p.r(12, 4, 8, 24, '#3a3440'); p.r(14, 6, 4, 20, '#1a2450');
    p.px(15, 8 + f * 5 % 16, '#eef4ff'); p.px(16, 14 + f * 7 % 10, '#eef4ff'); p.r(14, 22, 4, 4, '#e8f0fc');
  },
  federn(p) {
    [[8, 12, '#a88a66'], [22, 20, '#d8d0c0'], [14, 26, '#8a8a92']].forEach(([x, y, c]) => { p.line(x, y, x + 5, y - 4, c); p.px(x + 1, y - 2, c); p.px(x + 3, y - 1, c); p.px(x + 2, y - 3, c); });
  },
  // Probekampf: zitternder Schneehaufen mit Glitzern
  schneehaufen_zitter(p, f) {
    const dx = [0, 1, 0, -1][f % 4];
    p.ell(16, 33, 15, 5, '#5a6e96');
    p.ell(16 + dx, 30, 14, 9, '#8ea4c8'); p.ell(15 + dx, 28, 12, 8, '#eef4ff'); p.ell(12 + dx, 24, 6, 4, '#ffffff');
    // zwei leuchtende Äuglein schauen heraus
    p.r(17 + dx, 26, 2, 2, '#1a2a4a'); p.r(21 + dx, 26, 2, 2, '#1a2a4a'); p.px(17 + dx, 26, '#9cf0ff'); p.px(21 + dx, 26, '#9cf0ff');
    // Glitzer
    const g = f % 2 ? [[4, 14], [27, 18], [14, 10]] : [[8, 18], [24, 12], [29, 24]];
    g.forEach(([x, y]) => { p.px(x, y, '#ffffff'); p.px(x - 1, y, '#bfe8ff'); p.px(x + 1, y, '#bfe8ff'); p.px(x, y - 1, '#bfe8ff'); p.px(x, y + 1, '#bfe8ff'); });
  },
  schneehaufen(p) {
    p.ell(16, 30, 13, 6, '#cfd9ec'); p.ell(16, 28, 11, 6, '#eef4ff'); p.ell(13, 25, 6, 4, '#ffffff');
  },
  wegweiser(p) {
    p.r(15, 16, 3, 40, '#5e3820'); p.r(4, 18, 24, 7, '#8a5a34'); p.r(4, 18, 24, 1, '#a86d40'); p.r(26, 19, 4, 5, '#8a5a34');
    p.r(6, 28, 22, 6, '#8a5a34'); p.r(2, 29, 4, 4, '#8a5a34'); p.r(4, 16, 24, 2, '#eef4ff');
    p.r(7, 21, 14, 1, '#3a2418'); p.r(9, 31, 14, 1, '#3a2418');
  },
  // Zwei Schneetrolle, die den Weg blockieren (dieselbe Form wie im Kampf, Seite an Seite)
  schneetroll_duo(p, f) {
    const b = f % 2 ? 1 : 0;
    const troll = (ox, oy) => {
      p.r(ox + 7, oy + 37, 7, 3, '#a8b8cc'); p.r(ox + 18, oy + 37, 7, 3, '#a8b8cc');
      p.ell(ox + 16, oy + 29 + b, 13, 11, '#dfe8f4'); p.ell(ox + 16, oy + 27 + b, 11, 9, '#eef4fb');
      p.ell(ox + 11, oy + 23 + b, 4, 4, '#ffffff'); p.ell(ox + 22, oy + 24 + b, 3, 3, '#ffffff');
      p.r(ox + 1, oy + 24 + b, 6, 5, '#dfe8f4'); p.r(ox + 25, oy + 24 + b, 6, 5, '#dfe8f4');
      p.ell(ox + 16, oy + 13 + b, 10, 8, '#eef4fb'); p.ell(ox + 16, oy + 12 + b, 9, 7, '#f6fafe');
      p.r(ox + 11, oy + 12 + b, 3, 2, '#2a3a52'); p.r(ox + 19, oy + 12 + b, 3, 2, '#2a3a52');
      p.px(ox + 11, oy + 12 + b, '#9cc0e8'); p.px(ox + 19, oy + 12 + b, '#9cc0e8');
      p.ell(ox + 16, oy + 16 + b, 3, 2, '#c4d2e4');
      [[9, 5], [13, 2], [17, 2], [21, 5]].forEach(([x, y]) => p.r(ox + x, oy + y + b, 2, 4, '#cfeaff'));
      p.r(ox + 8, oy + 8 + b, 17, 2, '#9cc8ec');
    };
    troll(0, 16); troll(32, 16 - (f % 2 ? 0 : 2));
  },
  raureif(p, f) {
    // Abdruck mit langen Fingern: bläulicher Rand, heller Kern – sichtbar auf hellem Marmor und dunklem Holz
    const g = (x, y) => {
      p.r(x - 1, y - 1, 5, 6, 'rgba(70,130,200,0.55)'); p.r(x, y, 3, 4, 'rgba(225,242,255,0.95)');
      [[-1, -3], [1, -4], [3, -3]].forEach(([dx, dy]) => { p.r(x + dx, y + dy, 1, 2, 'rgba(70,130,200,0.7)'); p.px(x + dx, y + dy, '#eef8ff'); });
    };
    g(8, 14); g(19, 24);
    if (f % 2) { p.px(12, 10, '#ffffff'); p.px(24, 19, '#ffffff'); } else { p.px(6, 20, '#ffffff'); p.px(22, 28, '#ffffff'); }
  },
});

// ===== Prolog: Hauslaternen, Festgäste, Haupttor =====
function hausTeile(v) { const [h, rest] = String(v || 'bernfuchs').split(':'); return { h, an: rest === 'an', luecken: rest && rest !== 'an' ? rest.split(',').map(Number) : [] }; }
const GAST_HAAR = ['#3a2418', '#f0cf6a', '#1e1a22', '#c0542a', '#7a5232', '#e8cc78', '#5a3a22', '#2a2228'];
const GAST_HAUT = ['#f6d2b6', '#f0c8a8', '#d8a882', '#c89070', '#f2cdb0', '#eec4a2'];

Object.assign(PAINT_OBJ, {
  hauslaterne(p, f, R, W, H, v) {
    const T = hausTeile(v), c = HAUS[T.h] || HAUS.bernfuchs;
    for (let y = 0; y < 30; y += 3) { p.r(15, y, 2, 2, '#6a5a4a'); p.px(15, y + 2, '#8a7a6a'); }
    p.r(9, 28, 14, 3, '#5a4a3a'); p.r(11, 26, 10, 2, '#7a6a5a'); p.r(7, 31, 18, 2, c.b);
    p.r(5, 33, 22, 25, '#3a2c22');
    if (T.an) {
      p.r(7, 35, 18, 21, '#ffc85a'); p.r(9, 37, 14, 17, '#ffe6a0');
      p.r(14, 41 - (f % 2), 4, 9, '#ff9a2a'); p.r(15, 43 - (f % 2), 2, 6, '#fff2b0');
    } else { p.r(7, 35, 18, 21, '#2a2430'); p.r(8, 36, 3, 18, '#3a3444'); }
    wappen(p, T.h, 16, 47);
    if (!T.an) { p.r(7, 35, 18, 21, 'rgba(20,16,28,0.45)'); }
    p.r(5, 33, 22, 2, c.b); p.r(5, 56, 22, 2, c.b); p.r(5, 33, 2, 25, c.b); p.r(25, 33, 2, 25, c.b);
    p.r(15, 33, 2, 25, 'rgba(40,30,20,0.5)');
    p.r(11, 58, 10, 2, '#5a4a3a'); p.r(14, 60, 4, 2, c.b);
  },
  gaeste_hinten(p, f, R, W, H, v) {
    const T = hausTeile(v), c = HAUS[T.h] || HAUS.bernfuchs;
    for (let i = 0; i < 6; i++) {
      if (T.luecken.indexOf(i) >= 0) continue;
      const x = 16 + i * 32, hair = GAST_HAAR[Math.floor(R() * GAST_HAAR.length)], skin = GAST_HAUT[Math.floor(R() * GAST_HAUT.length)], b = (i + f) % 3 === 0 ? 1 : 0, lang = R() < 0.45;
      p.ell(x, 34, 10, 9, '#2a2228'); p.r(x - 10, 34, 20, 6, '#2a2228'); p.r(x - 8, 26, 16, 3, c.b); p.r(x - 8, 28, 16, 1, c.a);
      if (lang) { p.r(x - 7, 12 + b, 3, 14, hair); p.r(x + 4, 12 + b, 3, 14, hair); }
      p.ell(x, 16 + b, 6, 6, skin); p.r(x - 5, 19 + b, 10, 3, skin);
      p.ell(x, 11 + b, 7, 4, hair); p.r(x - 7, 11 + b, 3, 5, hair); p.r(x + 4, 11 + b, 3, 5, hair);
      p.r(x - 3, 16 + b, 2, 2, '#2a1a14'); p.r(x + 2, 16 + b, 2, 2, '#2a1a14');
      p.r(x - 1, 20 + b, 3, 1, '#b86a5a');
      if (i % 2 === f % 2 && R() < 0.5) { p.r(x + 9, 22, 3, 6, skin); }
    }
  },
  gaeste_vorn(p, f, R, W, H, v) {
    const T = hausTeile(v), c = HAUS[T.h] || HAUS.bernfuchs;
    for (let i = 0; i < 6; i++) {
      if (T.luecken.indexOf(i) >= 0) continue;
      const x = 16 + i * 32, hair = GAST_HAAR[Math.floor(R() * GAST_HAAR.length)], lang = R() < 0.45;
      p.ell(x, 30, 11, 9, '#2a2228'); p.r(x - 11, 30, 22, 8, '#2a2228'); p.r(x - 11, 30, 2, 8, '#1c161c');
      p.r(x - 9, 17, 18, 3, c.b); p.r(x - 9, 19, 18, 1, c.a);
      p.ell(x, 10, 7, 7, hair); p.r(x - 6, 10, 12, 7, hair); if (lang) p.r(x - 6, 14, 12, 8, hair);
      p.r(x - 3, 5, 4, 2, shade(hair, 0.25));
    }
  },
  // Zuschauer bei der Hausprüfung: ein stehender Schüler mit Schal in Hausfarbe, jubelt abwechselnd
  zuschauer(p, f, R, W, H, v) {
    const T = hausTeile(v), c = HAUS[T.h] || HAUS.bernfuchs;
    R(); R(); // erste Werte bei kleinem Startwert fast gleich
    const hair = GAST_HAAR[Math.floor(R() * GAST_HAAR.length)], skin = GAST_HAUT[Math.floor(R() * GAST_HAUT.length)], lang = R() < 0.45, takt = Math.floor(R() * 2);
    const x = 16, fuss = H - 3, jubel = (f + takt) % 2 === 1, hupf = jubel ? 1 : 0;
    p.ell(x, fuss, 9, 3, 'rgba(0,0,0,0.25)');
    p.r(x - 5, fuss - 7 - hupf, 4, 7, '#2a2a34'); p.r(x + 1, fuss - 7 - hupf, 4, 7, '#2a2a34');
    p.r(x - 6, fuss - 2 - hupf, 5, 2, '#1a1218'); p.r(x + 1, fuss - 2 - hupf, 5, 2, '#1a1218');
    const by = fuss - 24 - hupf;
    p.r(x - 8, by, 16, 18, '#2a2228'); p.r(x - 9, by + 4, 18, 13, '#2a2228'); p.r(x - 1, by + 2, 2, 15, '#1c161c');
    if (jubel) { p.r(x - 12, by - 8, 4, 12, '#2a2228'); p.r(x - 12, by - 11, 4, 4, skin); p.r(x + 8, by - 8, 4, 12, '#2a2228'); p.r(x + 8, by - 11, 4, 4, skin); }
    else { p.r(x - 11, by + 3, 3, 12, '#2a2228'); p.r(x - 11, by + 14, 3, 3, skin); p.r(x + 8, by + 3, 3, 12, '#2a2228'); p.r(x + 8, by + 14, 3, 3, skin); }
    p.r(x - 8, by - 1, 16, 4, c.b); p.r(x - 8, by + 1, 16, 1, c.a); p.r(x + 3, by + 2, 4, 9, c.b); p.r(x + 3, by + 5, 4, 1, c.a); p.r(x + 3, by + 8, 4, 1, c.a);
    const hy = by - 9;
    if (lang) { p.r(x - 7, hy - 3, 3, 12, hair); p.r(x + 4, hy - 3, 3, 12, hair); }
    p.ell(x, hy, 6, 6, skin); p.r(x - 5, hy + 2, 10, 3, skin);
    p.ell(x, hy - 5, 7, 4, hair); p.r(x - 7, hy - 5, 3, 5, hair); p.r(x + 4, hy - 5, 3, 5, hair);
    p.r(x - 3, hy, 2, 2, '#2a1a14'); p.r(x + 2, hy, 2, 2, '#2a1a14');
    if (jubel) p.r(x - 1, hy + 3, 3, 2, '#8a3a2a'); else p.r(x - 1, hy + 4, 3, 1, '#b86a5a');
  },
  // Haupttor in der rechten Seitenwand (von oben-schräg gesehen): Steinrahmen, zwei Holzflügel, Eisenbänder
  haupttor_seite(p, f, R, W, H, v) {
    // Steinrahmen oben und unten, Leibung links
    for (let y = 0; y < 14; y += 7) for (let x = (y / 7) % 2 ? 0 : 5; x < 32; x += 10) { p.r(x, y, 9, 6, '#8e8274'); p.r(x, y, 9, 1, '#b0a490'); }
    for (let y = 114; y < 128; y += 7) for (let x = (y / 7) % 2 ? 0 : 5; x < 32; x += 10) { p.r(x, y, 9, 6, '#8e8274'); p.r(x, y, 9, 1, '#b0a490'); }
    p.r(0, 12, 6, 104, '#a89a86'); p.r(0, 12, 2, 104, '#c8bca8'); p.r(5, 12, 1, 104, '#6a5e50');
    if (v === 'offen') {
      p.vgrad(6, 14, 26, 100, '#141c40', '#2a3a6a', 6);
      p.r(18, 14, 14, 100, '#d8e4f4'); p.r(18, 14, 1, 100, '#eef4ff');
      for (let i = 0; i < 18; i++) p.px(7 + ((i * 13 + f * 3) % 24), 16 + ((i * 29 + f * 7) % 96), '#eef4ff');
      p.r(6, 14, 24, 5, '#5e3820'); p.r(6, 109, 24, 5, '#5e3820'); p.r(6, 14, 24, 1, '#7a4a2a'); p.r(6, 109, 24, 1, '#7a4a2a');
      return;
    }
    // Holzflügel
    p.r(6, 14, 24, 100, '#6a4228');
    for (let y = 18; y < 112; y += 7) p.r(6, y, 24, 1, '#5a361e');
    p.r(6, 63, 24, 2, '#3a2214');
    [26, 46, 82, 102].forEach(y => { p.r(6, y, 24, 3, '#3a3a40'); p.r(6, y, 24, 1, '#6a6a74'); for (let x = 9; x < 30; x += 6) p.px(x, y + 1, '#9a9aa4'); });
    p.circ(12, 56, 4, '#3a3a40'); p.circ(12, 56, 2, '#1a1218'); p.circ(12, 72, 4, '#3a3a40'); p.circ(12, 72, 2, '#1a1218');
    p.r(28, 14, 2, 100, '#3a2214');
    if (v === 'eis') {
      p.r(6, 14, 26, 100, 'rgba(150,200,250,0.72)');
      // Eiszapfen und Eisblumen in Kronenform
      for (let i = 0; i < 12; i++) { const y = 18 + i * 8, l = 6 + (i % 3) * 4; for (let k = 0; k < l; k++) p.r(30 - k * 1.5, y + Math.floor(k / 3), Math.max(1, 3 - Math.floor(k / 3)), 2, 'rgba(220,240,255,0.85)'); }
      [[16, 32], [18, 64], [16, 96]].forEach(([x, y]) => {
        p.r(x - 1, y - 8, 2, 17, '#eef8ff');
        for (let k = -8; k <= 8; k += 4) { p.r(x - 6 + Math.abs(k) / 4, y + k, 6 - Math.abs(k) / 4, 1, '#eef8ff'); p.px(x - 7 + Math.abs(k) / 4, y + k, '#ffffff'); }
      });
      for (let i = 0; i < 16; i++) p.px(7 + ((i * 11) % 23), 16 + ((i * 37) % 96), '#ffffff');
      p.r(2, 14, 4, 100, '#c8e0f8');
    }
  },
  // Raureif-Hand auf dem Seitentor (Finger zeigen nach oben)
  frosthand_seite(p) {
    const C = 'rgba(220,240,255,0.95)', D = 'rgba(160,200,240,0.85)', x = 18, y = 72;
    p.ell(x, y, 7, 10, D); p.ell(x, y, 5, 8, C);
    [[-5, -1, 18], [-2, -1, 24], [1, 0, 26], [4, 1, 22]].forEach(([dx, sl, len]) => {
      for (let k = 0; k < len; k++) p.r(x + dx + Math.round(sl * k / len), y - 8 - k, 1, 1, C);
      p.px(x + dx + sl, y - 8 - len, '#ffffff');
    });
    for (let k = 0; k < 11; k++) p.r(x - 7 - Math.round(k * 0.4), y + 2 - k, 1, 1, C);
    for (let i = 0; i < 12; i++) { const a = i * 0.52, r = 12 + (i % 3) * 3; p.px(x + Math.round(Math.cos(a) * r * 0.6), y - 6 + Math.round(Math.sin(a) * r), D); }
  },

  // Frostgesicht am Fenster (Haken Tag 1): ein hohles Gesicht aus Raureif, das haucht
  frostgesicht(p, f) {
    // hager und abgehärmt: langes schmales Gesicht, hohle Augen, eingefallene Wangen, spitzes Kinn
    const C = 'rgba(206,228,252,0.8)', L = 'rgba(240,250,255,0.9)', H = 'rgba(140,180,228,0.7)', S = 'rgba(40,64,110,0.8)', cx = 32;
    for (let y = 1; y < 31; y++) {
      const w = y < 12 ? 8 : Math.max(1, Math.round(8 - (y - 12) * 0.42));
      p.r(cx - w, y, w * 2, 1, C); p.px(cx - w, y, H); p.px(cx + w - 1, y, H);
    }
    p.ell(cx - 4, 11, 3, 3, S); p.ell(cx + 4, 11, 3, 3, S);                     // hohle Augen
    p.ell(cx - 4, 12, 2, 2, '#060c1c'); p.ell(cx + 4, 12, 2, 2, '#060c1c');
    p.px(cx - 4, 12, '#7ec8ff'); p.px(cx + 4, 12, '#7ec8ff');                  // kaltes Glimmen tief drin
    p.r(cx - 7, 7, 5, 1, S); p.r(cx + 3, 7, 5, 1, S); p.px(cx - 2, 8, S); p.px(cx + 2, 8, S); // gequälte Brauen
    p.r(cx - 7, 15, 3, 1, L); p.r(cx + 5, 15, 3, 1, L);                         // Wangenknochen
    for (let i = 0; i < 6; i++) { p.px(cx - 6 + (i >> 1), 17 + i, S); p.px(cx + 5 - (i >> 1), 17 + i, S); } // eingefallene Wangen
    p.r(cx, 13, 1, 6, L); p.px(cx - 1, 19, S); p.px(cx + 1, 19, S);            // lange Nase
    if (f % 2) { p.ell(cx, 24, 1, 2, '#060c1c'); for (let i = 0; i < 3; i++) p.px(cx - 2 + i * 2, 28 + (i % 2), '#eef8ff'); }
    else { p.r(cx - 3, 23, 6, 1, '#060c1c'); p.px(cx - 4, 24, S); p.px(cx + 3, 24, S); }
    p.r(cx - 1, 29, 2, 1, H);
    [[-6, 4], [-3, 6], [0, 7], [3, 6], [6, 4]].forEach(([dx, l]) => { p.r(cx + dx, 2 - Math.min(2, l - 4), 1, l - 2, '#eef8ff'); p.px(cx + dx, 0, '#ffffff'); });
    for (let i = 0; i < 6; i++) p.px(cx - 13 + ((i * 7) % 26), 3 + ((i * 11) % 26), 'rgba(230,245,255,0.6)');
  },
  // Eiskrone über der Sternenuhr (Haken Tag 5): kurze Vision, die an den Schatten aus Tag 0 erinnert
  krone(p, f) {
    const C = 'rgba(206,228,252,0.85)', L = 'rgba(240,250,255,0.95)', G = f % 2 ? '#8ad8ff' : '#bdeeff', cx = 32, baseY = 42;
    p.r(cx - 15, baseY, 30, 4, C);
    p.r(cx - 15, baseY, 30, 1, L);
    [[-13, 9], [-6, 15], [0, 19], [6, 15], [13, 9]].forEach(([dx, h]) => {
      for (let k = 0; k < h; k++) { const w = Math.max(1, Math.round((h - k) / h * 3)); p.r(cx + dx - Math.floor(w / 2), baseY - k, w, 1, C); }
      p.px(cx + dx, baseY - h, L);
    });
    p.ell(cx, baseY - 8, 3, 3, G); p.px(cx, baseY - 8, '#ffffff');
    for (let i = 0; i < 6; i++) p.px(cx - 18 + ((i * 23) % 36), baseY - 28 + ((i * 13) % 20), 'rgba(230,245,255,0.5)');
  },
  // Eisblumen an einem Fenster (Bedrohung Woche 1): in den Ecken wachsen Frostranken
  eisblume(p, f, R, W) {
    const C = 'rgba(225,242,255,0.9)', D = 'rgba(170,210,250,0.75)';
    const ranke = (x, y, sx, sy, n) => { for (let k = 0; k < n; k++) { const xx = x + sx * k, yy = y + sy * Math.round(k * 0.7); p.px(xx, yy, C); if (k % 3 === 1) { p.px(xx + sx, yy - sy, D); p.px(xx, yy + sy * 2, D); p.px(xx - sx, yy + sy, D); } } };
    const xs = W > 64 ? [5, W - 6] : [5, 58];
    ranke(xs[0], 5, 1, 1, 10); ranke(xs[0], 6, 1, 0, 8); ranke(xs[1], 5, -1, 1, 10); ranke(xs[1], 20, -1, -1, 9); ranke(xs[0], 20, 1, -1, 8);
    for (let i = 0; i < 8; i++) p.px(6 + ((i * 29) % (W - 12)), 6 + ((i * 17) % 16), '#ffffff');
  },
  // Haken 21: frische Eisblume mitten auf der Scheibe, in ihrer Mitte eine winzige Krone aus Eis (glitzert)
  eiskrone(p, f, R, W) {
    const C = 'rgba(232,246,255,0.95)', D = 'rgba(170,215,255,0.8)', cx = 32, cy = 15;
    // sechs Frostarme mit Seitenzweigen
    [[1, 0], [-1, 0], [0.5, 0.87], [-0.5, 0.87], [0.5, -0.87], [-0.5, -0.87]].forEach(([dx, dy]) => {
      for (let k = 5; k < 13; k++) {
        const x = Math.round(cx + dx * k), y = Math.round(cy + dy * k * 0.8);
        p.px(x, y, C);
        if (k === 8 || k === 11) { p.px(Math.round(x - dy * 2), Math.round(y + dx * 1.6), D); p.px(Math.round(x + dy * 2), Math.round(y - dx * 1.6), D); }
      }
    });
    // Krone: Reif, fünf Zacken mit Kugeln, kleine Steine (groß genug, dass man sie im Raum erkennt)
    const G = '#ffd968', H = '#fff8dc', S = '#c89a30', B = '#8fd0ff';
    p.r(cx - 8, cy + 1, 17, 5, G); p.r(cx - 8, cy + 1, 17, 1, H); p.r(cx - 8, cy + 5, 17, 1, S);
    [[-8, 6], [-4, 4], [0, 9], [4, 4], [8, 6]].forEach(([dx, h]) => { p.r(cx + dx - (h > 5 ? 1 : 0), cy + 1 - h, h > 5 ? 2 : 1, h, G); p.r(cx + dx - 1, cy - h, 2, 2, H); });
    p.r(cx - 5, cy + 3, 2, 2, B); p.r(cx - 1, cy + 2, 2, 3, '#ff7f9e'); p.r(cx + 4, cy + 3, 2, 2, B);
    // Glitzern (wandert mit dem Bild)
    const pts = [[cx, cy - 7], [cx - 11, cy - 4], [cx + 12, cy + 3], [cx - 6, cy + 9], [cx + 7, cy - 9]];
    const a = pts[f % pts.length], b = pts[(f + 2) % pts.length];
    [a, b].forEach(([x, y]) => { p.px(x, y, '#ffffff'); p.px(x - 1, y, D); p.px(x + 1, y, D); p.px(x, y - 1, D); p.px(x, y + 1, D); });
  },
  // Weihnachtsbaum am Eingang der Großen Halle (64×156): voll und hoch, nur Lichter – der Schmuck kommt Tag für Tag dazu
  schmuckbaum(p, f) {
    p.ell(32, 150, 30, 5, 'rgba(0,0,0,0.25)');
    p.r(20, 136, 24, 18, '#b8322a'); p.r(20, 136, 24, 3, '#e85a4a'); p.r(31, 136, 2, 18, '#e8c050'); p.r(20, 144, 24, 2, '#e8c050');
    p.r(28, 126, 8, 10, '#5e3820'); p.r(28, 126, 2, 10, '#7a4a28');
    for (let i = 0; i < 6; i++) {
      const top = 10 + i * 19, w = 9 + i * 4.6;
      for (let y = 0; y < 26; y++) {
        const hw = Math.min(31, w * (y + 3) / 28), c = y % 6 === 5 ? '#1f5a26' : (i % 2 ? '#2f6a32' : '#2a6230');
        p.r(Math.round(32 - hw), top + y, Math.round(hw * 2), 1, c);
        p.px(Math.round(32 - hw), top + y, '#1a4a20'); p.px(Math.round(32 + hw) - 1, top + y, '#3a7a3c');
      }
      for (let x = Math.round(32 - Math.min(31, w)); x < 32 + Math.min(31, w); x += 3) p.px(x, top + 25, '#eef4ff');
    }
    for (let i = 0; i < 22; i++) { const y = 20 + ((i * 37) % 108), hw = Math.min(28, 4 + (y - 10) * 0.24), x = 32 + (((i * 53) % 100) / 100 - 0.5) * hw * 2; p.px(Math.round(x), y, (i + f) % 2 ? '#fff2b0' : '#ffd36a'); }
    p.r(30, 2, 4, 6, '#8a7a50');
  },
  // Ein Schmuckstück am Baum. v = Tag (1–24) oder Nebenquest-Schmuck; deutlich erkennbar (ca. 8 Pixel)
  baumschmuck(p, f, R, W, H, v) {
    const n = +v, slot = { stern: [32, 4], schneemann: [17, 120], zimtstern: [47, 116], paeckchen: [32, 123] };
    let x, y;
    if (slot[v]) [x, y] = slot[v];
    else { const k = (n - 1) % 24, row = Math.floor(k / 4), col = k % 4, yy = 34 + row * 17, hw = Math.min(26, 6 + (yy - 10) * 0.22); y = yy + (col % 2) * 5; x = Math.round(32 + (((col + row) % 4) / 3 - 0.5) * hw * 1.6); }
    const art = slot[v] ? v : ['kugel', 'strohstern', 'eule', 'gloeckchen'][(n - 1) % 4], col = ['#d8282a', '#2a7ad8', '#e8c050', '#c04ab8', '#f07a2a', '#3aaab0'][(n - 1) % 6];
    const glanz = f % 2 ? '#ffffff' : '#fff2d0';
    if (art === 'kugel') { p.r(x, y - 6, 1, 2, '#c8c0a0'); p.r(x - 1, y - 4, 3, 1, '#e8c050'); p.circ(x, y, 4, col); p.circ(x + 1, y + 1, 2, shade(col, -0.25)); p.px(x - 2, y - 2, glanz); p.px(x - 1, y - 2, '#ffffff'); }
    if (art === 'strohstern') { p.r(x - 4, y, 9, 1, '#e8c050'); p.r(x, y - 4, 1, 9, '#e8c050'); for (let k = 1; k <= 3; k++) { p.px(x - k, y - k, '#d0a840'); p.px(x + k, y + k, '#d0a840'); p.px(x + k, y - k, '#d0a840'); p.px(x - k, y + k, '#d0a840'); } p.px(x, y, '#c8282a'); }
    if (art === 'eule') { p.r(x - 3, y - 3, 7, 8, 'rgba(200,232,255,0.95)'); p.px(x - 3, y - 4, '#ffffff'); p.px(x + 3, y - 4, '#ffffff'); p.r(x - 2, y - 1, 2, 2, '#2a2a34'); p.r(x + 1, y - 1, 2, 2, '#2a2a34'); p.px(x, y + 1, '#e8c050'); p.r(x - 2, y + 3, 5, 1, 'rgba(150,200,240,0.9)'); p.px(x + 2, y - 2, glanz); }
    if (art === 'gloeckchen') { p.r(x, y - 6, 1, 2, '#c8282a'); p.r(x - 1, y - 4, 3, 1, '#a88a3a'); p.r(x - 2, y - 3, 5, 3, '#e8c050'); p.r(x - 3, y, 7, 2, '#e8c050'); p.r(x - 4, y + 2, 9, 1, '#c8a040'); p.px(x, y + 3, '#8a6a2a'); p.px(x - 1, y - 2, glanz); }
    if (art === 'schneemann') { p.circ(x, y + 4, 4, '#ffffff'); p.circ(x, y - 2, 3, '#f4f8ff'); p.px(x - 1, y - 3, '#1a1a1a'); p.px(x + 1, y - 3, '#1a1a1a'); p.r(x, y - 2, 2, 1, '#e8762a'); p.r(x - 3, y + 1, 7, 1, '#b8322a'); p.r(x - 2, y - 6, 5, 2, '#2a2a34'); }
    if (art === 'zimtstern') { p.r(x - 4, y, 9, 3, '#a0602a'); p.r(x - 1, y - 4, 3, 10, '#a0602a'); p.r(x - 3, y - 2, 7, 6, '#a0602a'); p.r(x - 2, y - 1, 5, 3, '#fff8e8'); p.px(x, y - 6, '#c8282a'); }
    if (art === 'paeckchen') { p.r(x - 4, y - 3, 9, 8, '#2f62b4'); p.r(x - 4, y - 3, 9, 1, '#5a8ad8'); p.r(x, y - 3, 1, 8, '#ffd36a'); p.r(x - 4, y, 9, 1, '#ffd36a'); p.r(x - 3, y - 5, 3, 2, '#ffd36a'); p.r(x + 1, y - 5, 3, 2, '#ffd36a'); p.px(x, y - 7, '#c8c0a0'); }
    if (art === 'stern') { p.r(x - 1, y - 4, 3, 10, '#ffd36a'); p.r(x - 5, y - 1, 11, 3, '#ffd36a'); p.r(x - 3, y - 3, 7, 7, '#ffd36a'); p.px(x, y, '#ffffff'); p.px(x - 1, y - 1, glanz); }
  },
  // Eingefrorener Zimtstern (N04): kleiner Eisblock mit Stern darin
  zimtstern_eis(p, f) {
    p.ell(16, 28, 9, 3, 'rgba(0,0,0,0.2)');
    p.r(8, 14, 16, 14, 'rgba(170,215,250,0.8)'); p.r(8, 14, 16, 2, 'rgba(230,245,255,0.95)'); p.r(8, 14, 2, 14, 'rgba(230,245,255,0.8)');
    p.r(13, 19, 6, 3, '#a0602a'); p.r(15, 17, 2, 7, '#a0602a'); p.r(15, 20, 2, 1, '#fff8e8');
    p.px(10 + (f % 2) * 10, 16, '#ffffff'); p.px(21 - (f % 2) * 8, 25, '#ffffff');
  },
  // Sternenuhr: Messing-Astrolabium auf hölzernem Fuß, hinter dem Regal verstaubt
  sternenuhr(p, f) {
    p.r(18, 50, 28, 10, '#4a2c18'); p.r(18, 50, 28, 2, '#6a4428');
    p.r(28, 20, 8, 32, '#4a2c18'); p.r(28, 20, 2, 32, '#6a4428');
    p.circ(32, 20, 20, '#8a6a2a'); p.circ(32, 20, 17, '#c8a040'); p.circ(32, 20, 14, '#1a2458');
    for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; p.px(Math.round(32 + Math.cos(a) * 12), Math.round(20 + Math.sin(a) * 12), '#eef4ff'); }
    const ang = f ? 0.6 : -0.6, zx = Math.round(32 + Math.cos(ang) * 10), zy = Math.round(20 + Math.sin(ang) * 10);
    p.line(32, 20, zx, zy, '#ffd36a'); p.px(32, 20, '#ffd36a');
    p.r(16, 6, 32, 3, 'rgba(180,180,190,0.35)');
  },
  // Lady Rosalind Rahmenreich: hochgesteckte Haare, Handspiegel
  portraet_rosalind(p, f) {
    p.r(4, 2, 56, 58, '#c8a040'); p.r(4, 2, 56, 2, '#f0d070'); p.r(4, 58, 56, 2, '#8a6a20');
    p.r(9, 7, 46, 48, '#3a2a4a');
    p.ell(32, 26, 11, 13, '#f0cdae');
    p.r(18, 8, 28, 20, '#5a2a5e'); p.r(16, 20, 4, 14, '#5a2a5e'); p.r(44, 20, 4, 14, '#5a2a5e'); p.r(26, 10, 12, 6, '#5a2a5e');
    p.r(27, 24, 3, 2, '#2a1a14'); p.r(34, 24, 3, 2, '#2a1a14'); p.r(29, 30, 5, 2, '#b86a5a');
    p.r(20, 40, 24, 18, '#7a2a3a'); p.r(20, 40, 24, 2, '#c8c0d8');
    const sx = f ? 44 : 42;
    p.circ(sx, 44, 5, '#c8a040'); p.circ(sx, 44, 3, '#eef4ff'); p.r(sx - 1, 49, 2, 7, '#8a6a20');
    p.r(27, 5, 10, 3, '#e8c050');
  },
  // Meister Alwin Bogenstein, der Baumeister: Bart, graue Haare, Bauplan in der Hand
  portraet_bogenstein(p, f) {
    p.r(4, 2, 56, 58, '#c8a040'); p.r(4, 2, 56, 2, '#f0d070'); p.r(4, 58, 56, 2, '#8a6a20');
    p.r(9, 7, 46, 48, '#4a3a28');
    p.ell(32, 24, 10, 12, '#e4c0a0');
    p.r(21, 10, 22, 8, '#8a8a92'); p.r(19, 12, 4, 10, '#8a8a92'); p.r(41, 12, 4, 10, '#8a8a92');
    p.r(24, 30, 16, 6, '#c8c0b4'); p.r(26, 22, 3, 2, '#2a1a14'); p.r(35, 22, 3, 2, '#2a1a14');
    p.r(20, 38, 24, 20, '#4a3a28'); p.r(20, 38, 24, 2, '#8a6a4a');
    const x2 = f ? 44 : 42;
    p.r(x2 - 3, 42, 6, 14, '#e8dcc0'); p.r(x2 - 3, 42, 6, 1, '#ffffff'); p.px(x2 - 1, 46, '#5a4a3a'); p.px(x2 + 1, 50, '#5a4a3a');
    p.px(14, 10, '#c8a040'); p.px(50, 10, '#c8a040');
  },
  // Schilf am Ufer des Spiegelsees
  schilf(p, f) {
    for (let i = 0; i < 4; i++) { const x = 6 + i * 7 + (f ? 1 : 0); p.r(x, 10, 1, 20, '#8a7a4a'); p.ell(x, 9, 2, 4, '#c8a858'); }
  },
  // Eisklotz: Sternwald oder Wurzelgrün, mitten im Schritt vom Frostwicht eingefroren (Q07)
  eisklotz(p, f, R, W, H, v) {
    const pal = v === 'wurzelgruen' ? { robe: '#4a6a2a', robeD: '#34501c', hair: '#9a4a2a' } : { robe: '#2a2458', robeD: '#1c1840', hair: '#dcdcec' };
    const y0 = H - 32;
    // Robe und starre Beine
    p.r(11, y0 + 22, 10, 8, pal.robeD); p.r(9, y0 + 6, 14, 18, pal.robe); p.r(9, y0 + 6, 2, 18, pal.robeD);
    // Arme, starr seitlich erhoben
    p.r(5, y0 + 7, 4, 11, pal.robe); p.r(23, y0 + 7, 4, 11, pal.robe);
    // Kopf und Haar, erschrockener Blick
    p.ell(16, y0, 6, 6, '#eec4a2'); p.r(10, y0 - 5, 12, 6, pal.hair);
    p.px(13, y0 - 1, '#1a1a1a'); p.px(19, y0 - 1, '#1a1a1a');
    // Eisblock darüber: halbdurchsichtig mit Rissen und Glanzkanten
    p.r(3, y0 - 8, 26, 40, 'rgba(190,224,248,0.5)');
    p.r(3, y0 - 8, 26, 2, 'rgba(255,255,255,0.8)'); p.r(3, y0 - 8, 2, 40, 'rgba(255,255,255,0.55)');
    p.line(8, y0 - 2, 14, y0 + 14, 'rgba(255,255,255,0.45)'); p.line(21, y0 - 4, 25, y0 + 18, 'rgba(255,255,255,0.35)');
    [[3, y0 - 8], [27, y0 - 8], [3, y0 + 30], [27, y0 + 30]].forEach(([x, y]) => p.r(x - 1, y - 2, 3, 4, '#eaf6ff'));
  },
  // Eisbuckel auf dem Spiegelsee mit einem eingefrorenen, schwach leuchtenden Runensplitter (Q10)
  eisrune(p, f, R, W, H) {
    const y0 = H - 30;
    p.ell(16, y0 + 22, 14, 7, 'rgba(120,170,210,0.35)');
    p.ell(16, y0 + 17, 13, 11, 'rgba(190,224,248,0.85)');
    p.ell(13, y0 + 13, 8, 6, 'rgba(232,246,255,0.75)');
    // Splitter im Eis, mit eingeritzter Rune
    p.r(14, y0 + 9, 5, 12, f ? '#a8ecff' : '#7ccff2'); p.r(15, y0 + 7, 3, 2, f ? '#a8ecff' : '#7ccff2');
    p.px(15, y0 + 11, '#ffffff'); p.px(16, y0 + 13, '#1a3a5a'); p.px(16, y0 + 14, '#1a3a5a'); p.px(17, y0 + 15, '#1a3a5a'); p.px(15, y0 + 16, '#1a3a5a');
    // Glanzkanten und Risse
    p.line(5, y0 + 15, 10, y0 + 8, 'rgba(255,255,255,0.85)');
    p.line(20, y0 + 20, 26, y0 + 16, 'rgba(140,180,210,0.6)');
    p.px(24, y0 + 10, '#ffffff'); if (f) p.px(9, y0 + 20, '#ffffff');
  },
});

Object.assign(PAINT_TILE, {
  // Zugefrorener Spiegelsee: Eisfläche mit feinen Rissen
  eis(p, R) {
    p.r(0, 0, 32, 32, '#bfe0f2');
    for (let i = 0; i < 5; i++) p.px((R() * 30) | 0, (R() * 30) | 0, '#eaf6ff');
    if (R() < 0.5) p.line(2 + ((R() * 6) | 0), 2 + ((R() * 6) | 0), 20 + ((R() * 8) | 0), 18 + ((R() * 10) | 0), 'rgba(140,180,210,0.5)');
    p.r(0, 0, 32, 3, 'rgba(255,255,255,0.25)');
  },
});
