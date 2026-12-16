// ===== Dorf Schneeweiler und Wintergewölbe (Q18) =====
// Kacheln: Dach, Fachwerk, Haustür, Eiswand. Objekte: Dorfbrunnen, Teestube, Eisorgel, Liedkristall, blauer Gang.

Object.assign(PAINT_TILE, {
  // Verschneites Schindeldach; oberste Dachreihe trägt eine dicke Schneekappe
  dach(p, R, nb) {
    p.r(0, 0, 32, 32, '#6a3a2a');
    for (let y = 0; y < 32; y += 6) {
      const off = (y / 6) % 2 ? 4 : 0;
      for (let x = -off; x < 32; x += 8) { p.r(x, y, 7, 5, '#7e4632'); p.r(x, y + 4, 7, 1, '#4a2418'); p.px(x + 1, y + 1, '#94583e'); }
    }
    if (nb.up !== 'u') { p.r(0, 0, 32, 9, '#eef4fc'); p.r(0, 0, 32, 2, '#ffffff'); for (let x = 2; x < 32; x += 7) p.r(x, 9, 3, 2 + ((R() * 3) | 0), '#e2ecf8'); }
    else for (let i = 0; i < 4; i++) p.r((R() * 28) | 0, (R() * 28) | 0, 4, 2, '#e8f0fa');
    if (nb.down !== 'u') { p.r(0, 28, 32, 4, '#3a1e14'); for (let x = 3; x < 32; x += 8) p.r(x, 30, 1, 2 + ((R() * 2) | 0), '#cfe6f8'); }
  },
  // Fachwerkwand mit warm erleuchtetem Fenster (jedes zweite Feld)
  fachwerk(p, R, nb) {
    p.r(0, 0, 32, 32, '#e8dcc0');
    for (let i = 0; i < 6; i++) p.px((R() * 30) | 0, (R() * 30) | 0, '#d4c6a6');
    p.r(0, 0, 32, 3, '#5a3420'); p.r(0, 29, 32, 3, '#4a2a18');
    p.r(0, 0, 3, 32, '#5a3420'); p.r(29, 0, 3, 32, '#5a3420');
    if ((nb.x + nb.y) % 2) {
      p.r(9, 7, 14, 14, '#4a2a18'); p.r(11, 9, 10, 10, '#ffcf6a'); p.r(11, 9, 10, 3, '#ffe39a');
      p.r(15, 9, 2, 10, '#4a2a18'); p.r(11, 13, 10, 2, '#4a2a18');
      p.r(8, 21, 16, 3, '#eef4fc'); p.r(8, 21, 16, 1, '#ffffff');
    } else { p.line(3, 3, 28, 28, '#5a3420'); p.line(4, 3, 29, 28, '#5a3420'); p.line(28, 3, 3, 28, '#5a3420'); p.line(29, 3, 4, 28, '#5a3420'); }
  },
  // Haustür im Fachwerk (begehbar = Eingang)
  haustuer(p, R, nb) {
    PAINT_TILE.fachwerk(p, R, Object.assign({}, nb, { x: 0, y: 0 }));
    p.r(5, 3, 22, 29, '#3a2014'); p.r(7, 5, 18, 27, '#7a4a2a'); p.r(7, 5, 18, 2, '#9a623a');
    p.r(15, 5, 2, 27, '#5a3420'); p.r(20, 18, 2, 3, '#ffd36a');
    p.r(11, 9, 3, 4, '#ffcf6a'); p.r(18, 9, 3, 4, '#ffcf6a');
    p.r(9, 0, 14, 3, '#eef4fc');
  },
  // Wand aus altem, blauem Gewölbe-Eis mit Facetten
  eiswand(p, R, nb) {
    p.r(0, 0, 32, 32, '#5a86b4');
    for (let i = 0; i < 5; i++) {
      const x = (R() * 26) | 0, y = (R() * 24) | 0, w = 6 + ((R() * 8) | 0), h = 6 + ((R() * 8) | 0);
      p.r(x, y, w, h, R() < 0.5 ? '#6a98c6' : '#4e78a6'); p.r(x, y, w, 1, '#9cc8ec');
    }
    for (let i = 0; i < 4; i++) p.px((R() * 30) | 0, (R() * 30) | 0, '#e8f6ff');
    if (nb.up !== 'B') { p.r(0, 0, 32, 3, '#bfe0f6'); for (let x = 3; x < 32; x += 9) p.r(x, 3, 2, 5 + ((R() * 4) | 0), '#cfeaff'); }
    if (nb.down !== 'B') { p.r(0, 26, 32, 6, '#2e4c78'); p.r(0, 26, 32, 1, '#7aa6d4'); }
  },
});

Object.assign(PAINT_OBJ, {
  // Dorfbrunnen mit Holzdach, zugefroren unter dickem, blauem Eis, aus dem kalter Hauch steigt (Leinwand 64×72)
  brunnen_dorf(p, f) {
    const by = 72 - 32;
    p.ell(32, 70, 28, 4, 'rgba(0,0,0,0.3)');
    p.r(6, by + 2, 52, 26, '#6e7286'); p.r(6, by + 2, 52, 3, '#8a8ea2');
    for (let x = 6; x < 58; x += 9) p.r(x, by + 5, 1, 23, '#4e5266');
    p.r(6, by + 14, 52, 1, '#4e5266');
    p.ell(32, by + 3, 24, 5, '#3a6aa8'); p.ell(32, by + 3, 21, 4, '#8ac4f0'); p.r(20, by + 1, 10, 1, '#e8f6ff');
    p.r(9, 6, 4, by - 4, '#5a3420'); p.r(51, 6, 4, by - 4, '#5a3420');
    for (let i = 0; i < 7; i++) p.r(3 + i, 8 - i, 58 - i * 2, 1, '#7e4632');
    p.r(2, 0, 60, 4, '#eef4fc'); p.r(2, 0, 60, 1, '#ffffff');
    p.r(30, 8, 4, 12, '#5a3420'); p.r(26, 18, 12, 2, '#7a4a2a');
    const b = f % 2;
    [[22, 24 - b * 3], [32, 20 - b * 2], [42, 25 - b * 4]].forEach(([x, y]) => { p.ell(x, y, 4, 3, 'rgba(180,220,255,0.35)'); p.ell(x + 2, y - 5, 3, 2, 'rgba(200,232,255,0.25)'); });
  },
  // Offener Brunnen: Eis geschmolzen, eine alte Leiter führt hinab
  brunnen_offen(p) {
    const by = 72 - 32;
    p.r(6, by + 2, 52, 26, '#6e7286'); p.r(6, by + 2, 52, 3, '#8a8ea2');
    for (let x = 6; x < 58; x += 9) p.r(x, by + 5, 1, 23, '#4e5266');
    p.ell(32, by + 3, 24, 5, '#1a1420'); p.ell(32, by + 4, 20, 3, '#0a080e');
    p.r(28, by - 2, 2, 12, '#8a5a34'); p.r(36, by - 2, 2, 12, '#8a5a34'); for (let y = by - 1; y < by + 9; y += 3) p.r(28, y, 10, 1, '#8a5a34');
    p.r(9, 6, 4, by - 4, '#5a3420'); p.r(51, 6, 4, by - 4, '#5a3420');
    for (let i = 0; i < 7; i++) p.r(3 + i, 8 - i, 58 - i * 2, 1, '#7e4632');
    p.r(2, 0, 60, 4, '#eef4fc');
    p.r(30, 8, 4, 12, '#5a3420');
  },
  // Theke der Teestube: Samowar, Teekannen, Gläser mit Zimtstangen (Leinwand 96×46)
  theke(p, f) {
    p.r(0, 22, 96, 24, '#6e4226'); p.r(0, 22, 96, 3, '#9a623a'); p.r(0, 43, 96, 3, '#4a2c18');
    for (let x = 6; x < 96; x += 22) p.r(x, 28, 16, 12, '#5a3420');
    p.r(8, 4, 14, 18, '#c8a040'); p.r(8, 4, 14, 2, '#f0d070'); p.r(12, 0, 6, 4, '#c8a040'); p.r(22, 12, 5, 2, '#c8a040');
    const b = f % 2; p.ell(15, -1 - b, 3, 2, 'rgba(255,255,255,0.4)');
    [[34, '#b8322a'], [52, '#33508a'], [70, '#3a6a3a']].forEach(([x, c]) => { p.ell(x, 16, 7, 6, c); p.r(x - 2, 8, 4, 3, c); p.r(x + 6, 13, 4, 2, c); p.px(x - 3, 13, shade(c, 0.4)); });
    [84, 89].forEach(x => { p.r(x, 12, 4, 9, 'rgba(220,240,255,0.6)'); p.r(x + 1, 8, 1, 6, '#8a4a20'); });
  },
  // Teetisch mit dampfenden Tassen; v = 'eis': Tee zu Eis gefroren (Haken 18)
  teetisch(p, f, R, W, H, v) {
    const eis = v === 'eis';
    p.ell(32, H - 3, 26, 4, 'rgba(0,0,0,0.3)');
    p.r(28, H - 20, 8, 18, '#5a3420');
    p.ell(32, H - 22, 28, 9, '#7a4a2a'); p.ell(32, H - 23, 26, 7, '#9a623a');
    p.ell(32, H - 23, 18, 4, '#f4e6c8');
    [[20, H - 27], [42, H - 26]].forEach(([x, y]) => {
      p.r(x - 4, y, 9, 7, eis ? '#bfe0f6' : '#f4f0e8'); p.r(x + 5, y + 2, 2, 3, eis ? '#bfe0f6' : '#f4f0e8');
      p.r(x - 3, y, 7, 2, eis ? '#6ab4ff' : '#a8482a');
      if (eis) { p.px(x - 2, y - 1, '#ffffff'); p.r(x, y - 3, 1, 3, '#cfeaff'); }
      else { const b = (f + x) % 2; p.ell(x, y - 4 - b, 2, 2, 'rgba(255,255,255,0.4)'); p.ell(x + 1, y - 8 + b, 2, 1, 'rgba(255,255,255,0.25)'); }
    });
    p.r(30, H - 28, 5, 3, '#8a5a34'); p.r(29, H - 29, 7, 1, '#6e4226');
  },
  // Säule aus uraltem Eis im Gewölbe (Leinwand 32×72)
  eissaeule(p, f, R, W, H) {
    p.ell(16, H - 3, 13, 3, 'rgba(0,0,0,0.3)');
    p.r(5, H - 8, 22, 6, '#4e78a6'); p.r(7, 6, 18, H - 14, '#7aa6d4'); p.r(7, 6, 4, H - 14, '#bfe0f6'); p.r(21, 6, 4, H - 14, '#4e78a6');
    p.r(4, 0, 24, 7, '#5a86b4'); p.r(4, 0, 24, 2, '#cfeaff');
    for (let i = 0; i < 4; i++) p.px(9 + ((R() * 12) | 0), 12 + ((R() * (H - 30)) | 0), '#ffffff');
  },
  // Pfeife der Eisorgel (Leinwand 32×88); v = 1…5 bestimmt Höhe und Ton
  eispfeife(p, f, R, W, H, v) {
    const n = +v || 1, h = 34 + n * 9, top = H - 6 - h;
    p.ell(16, H - 3, 12, 3, 'rgba(0,0,0,0.3)');
    p.r(6, H - 10, 20, 8, '#4e78a6'); p.r(6, H - 10, 20, 2, '#9cc8ec');
    p.r(9, top, 14, h, '#8ac4f0'); p.r(9, top, 3, h, '#d8f0ff'); p.r(20, top, 3, h, '#5a90c4');
    p.r(8, top - 3, 16, 4, '#bfe0f6'); p.r(8, top - 3, 16, 1, '#ffffff');
    p.r(11, H - 20, 10, 4, '#1e3a5e'); p.r(12, H - 19, 8, 1, '#0e1e34');
    for (let i = 0; i < n; i++) p.r(14, top + 4 + i * 4, 4, 1, '#e8f8ff');
  },
  // Die Winterstimme: großer gefrorener Kristall in der Wand, der die alte Melodie vorsingt (Leinwand 64×64)
  winterstimme(p, f) {
    const b = f % 2;
    p.ell(32, 36, 26, 26, '#2e4c78'); p.ell(32, 36, 22, 22, '#5a86b4');
    [[32, 10, 10], [18, 20, 8], [46, 20, 8], [24, 40, 9], [40, 40, 9], [32, 30, 12]].forEach(([x, y, r], i) => {
      for (let k = 0; k < r; k++) p.r(x - k / 2, y + k, k, 1, i === 5 ? '#d8f0ff' : '#8ac4f0');
    });
    p.ell(32, 44, 8, 3 + b, '#0e1e34'); p.ell(32, 44, 5, 1 + b, '#4ab0ff');
    [[14, 34], [50, 30], [30, 56], [44, 50]].forEach(([x, y]) => p.px(x, y - b, '#ffffff'));
  },
  // Kristall, in dem eine Zeile des Phönixlieds golden leuchtet (Leinwand 32×56)
  liedkristall(p, f) {
    const b = f % 2;
    p.ell(16, 53, 10, 3, 'rgba(0,0,0,0.3)');
    for (let y = 8; y < 50; y++) { const w = Math.round(10 - Math.abs(y - 28) * 0.42); p.r(16 - w, y, w * 2, 1, y < 28 ? '#9cd0f4' : '#6aa0d4'); }
    p.r(12, 14, 2, 26, '#e8f8ff');
    p.r(10, 26 + b, 12, 2, '#ffd36a'); p.r(12, 30 + b, 8, 1, '#ffd36a');
    p.px(16, 6 - b, '#ffffff'); p.px(24, 18 + b, '#ffffff');
  },
  // Raureifs neuer Gang: eisblau leuchtende Öffnung in der Eiswand (Leinwand 64×32, Wandobjekt);
  // v = 'zu': von Custodias goldener Kuppel versiegelt
  blauer_gang(p, f, R, W, H, v) {
    const b = f % 2;
    p.ell(32, 22, 22, 18, '#1e3a6e'); p.ell(32, 23, 18, 15, '#0a1430');
    for (let i = 0; i < 6; i++) p.px(20 + i * 5, 14 + ((i * 7 + b * 3) % 12), '#6ab4ff');
    p.ell(32, 30, 14, 2, 'rgba(106,180,255,0.6)');
    if (v === 'zu') {
      p.ell(32, 22, 22, 18, 'rgba(255,211,106,0.35)');
      for (let a = 0; a < 16; a++) { const ang = Math.PI + a * Math.PI / 15; p.px(32 + Math.round(Math.cos(ang) * 21), 26 + Math.round(Math.sin(ang) * 18), '#ffe9a8'); }
      p.r(12, 26, 40, 2, '#ffd36a');
    }
  },
  // Blaue Eisspur auf dem Boden (Abziehbild): Raureifs Weg durchs Gewölbe
  eisspur(p, f, R) {
    const b = f % 2;
    for (let i = 0; i < 5; i++) { const x = 3 + ((R() * 22) | 0), y = 4 + ((R() * 22) | 0); p.r(x, y, 5, 2, 'rgba(106,180,255,0.55)'); p.px(x + 1 + b, y, '#e8f8ff'); }
    p.r(0, 14, 32, 4, 'rgba(90,160,255,0.35)'); p.r(0, 15, 32, 1, 'rgba(200,232,255,0.6)');
  },
  // Lebkuchen-Zutaten für Grete (N11): Honigtopf, Zimtstangen, Nussbeutel (Leinwand 32×40)
  zutat(p, f, R, W, H, v) {
    p.ell(16, H - 3, 9, 2, 'rgba(0,0,0,0.3)');
    if (v === 'honig') { p.ell(16, H - 12, 9, 9, '#c8862a'); p.ell(16, H - 13, 8, 7, '#e8a63a'); p.r(9, H - 22, 14, 4, '#f4e6c8'); p.r(14, H - 18, 4, 3, '#6a4210'); p.px(12, H - 14, '#ffe08a'); }
    else if (v === 'zimt') { [[9, '#8a4a20'], [14, '#a85a2a'], [19, '#8a4a20']].forEach(([x, c]) => { p.r(x, H - 22, 4, 18, c); p.r(x, H - 22, 1, 18, shade(c, 0.3)); }); p.r(8, H - 12, 16, 2, '#b8322a'); }
    else { p.ell(16, H - 10, 10, 8, '#a8885a'); p.r(12, H - 20, 8, 4, '#a8885a'); p.r(11, H - 17, 10, 2, '#6a4a2a'); [[12, H - 22], [17, H - 23], [20, H - 21]].forEach(([x, y]) => p.ell(x, y, 2, 2, '#7a4a20')); }
  },
});
