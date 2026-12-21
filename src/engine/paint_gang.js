// ===== Der letzte Geheimgang (Q22): unter der Großen Halle zum Phönixheiligtum =====
// Kachel: Abgrund. Objekte: Phönixplatte (Eingang), Gittertor, Hängebrücke, Felsblock, Fallgitter, Eiswind,
// Tafel der Hüterinnen, Glutschalen, Siegel der Gründer, Tor zum Heiligtum, Gründerfackel.

Object.assign(PAINT_TILE, {
  // Tiefer Spalt im Fels: oben eine Kante, darunter Schwärze mit kaltem Schimmer
  abgrund(p, R, nb) {
    p.r(0, 0, 32, 32, '#06070c');
    for (let i = 0; i < 6; i++) p.px((R() * 30) | 0, 8 + ((R() * 22) | 0), R() < 0.5 ? '#1a2238' : '#121828');
    if (nb.up !== '_') { p.r(0, 0, 32, 5, '#4a4250'); p.r(0, 0, 32, 1, '#6e6472'); p.r(0, 5, 32, 2, '#1a1620'); }
    if (nb.down !== '_') { p.r(0, 28, 32, 4, '#2a2430'); }
  },
});

Object.assign(PAINT_OBJ, {
  // Marmorplatte mitten im Läufer, ein Phönix ganz fein eingeritzt; v = 'offen': Treppe ins Dunkle
  phoenixplatte(p, f, R, W, H, v) {
    if (v === 'offen') {
      p.r(1, 1, 30, 30, '#120e14'); p.r(1, 1, 30, 2, '#6a5a3a');
      for (let i = 0; i < 4; i++) { const y = 6 + i * 6, c = ['#5a5060', '#4a4250', '#3a3440', '#2a2430'][i]; p.r(4 + i * 2, y, 24 - i * 4, 4, c); p.r(4 + i * 2, y, 24 - i * 4, 1, shade(c, 0.25)); }
      p.ell(16, 28, 6, 2, f ? 'rgba(255,190,90,0.45)' : 'rgba(255,190,90,0.3)');
      return;
    }
    p.r(1, 1, 30, 30, '#d8d0c4'); p.r(1, 1, 30, 1, '#f4ece0'); p.r(1, 30, 30, 1, '#9a9084'); p.r(30, 1, 1, 30, '#aaa094');
    if (v === 'schlicht') return;
    const g = f ? '#c8a050' : '#b89040';
    p.line(16, 7, 16, 24, g); p.line(16, 11, 8, 7, g); p.line(16, 11, 24, 7, g); p.line(8, 7, 11, 14, g); p.line(24, 7, 21, 14, g);
    p.line(16, 24, 13, 27, g); p.line(16, 24, 19, 27, g); p.circ(16, 9, 1, g);
    [[5, 5], [26, 5], [5, 26], [26, 26]].forEach(([x, y]) => { p.circ(x, y, 2, '#8a8074'); p.px(x, y, '#5a5248'); });
  },
  // Gittertor mit großem Schloss (Clavis)
  gittertor(p, f, R, W, H) {
    p.r(0, 4, 32, H - 4, 'rgba(0,0,0,0)');
    p.r(1, 2, 30, 3, '#4a4048'); p.r(1, H - 4, 30, 3, '#4a4048');
    for (let x = 3; x < 30; x += 5) { p.r(x, 4, 2, H - 8, '#5a5260'); p.px(x, 4, '#8a8290'); p.r(x - 1, 0, 4, 4, '#5a5260'); }
    p.r(1, Math.round(H / 2) - 2, 30, 2, '#5a5260');
    const y = Math.round(H / 2) + 2;
    p.r(11, y, 10, 9, '#b08a3a'); p.r(11, y, 10, 2, '#e0be6a'); p.r(15, y + 3, 2, 4, '#2a1a0a'); p.circ(16, y + 3, 1, '#2a1a0a');
    p.r(13, y - 5, 6, 2, '#8a6a2a'); p.r(13, y - 5, 1, 5, '#8a6a2a'); p.r(18, y - 5, 1, 5, '#8a6a2a');
  },
  // Steg über dem Abgrund (1×2); v = 'kaputt': Bretter fehlen, Seile hängen lose
  bruecke(p, f, R, W, H, v) {
    const kaputt = v === 'kaputt';
    p.r(2, 0, 2, H, '#6a4a2a'); p.r(28, 0, 2, H, '#6a4a2a');
    for (let y = 2; y < H; y += 6) {
      if (kaputt && (y > 14 && y < 46)) { if (y % 12 === 2) { p.r(5, y + 2, 8, 3, '#5a3a20'); p.line(5, y + 2, 3, y + 8, '#5a3a20'); } continue; }
      p.r(4, y, 24, 4, '#8a5a32'); p.r(4, y, 24, 1, '#a87543'); p.r(4, y + 3, 24, 1, '#5a3a20');
    }
    if (kaputt) { p.line(3, 16, 9, 30, '#c8b088'); p.line(29, 18, 24, 34, '#c8b088'); }
    else { p.r(1, 0, 1, H, '#c8b088'); p.r(30, 0, 1, H, '#c8b088'); }
  },
  // Riesiger Felsblock, aus der Decke gebrochen (Levitas)
  felsblock(p, f, R, W, H) {
    p.ell(16, H - 3, 15, 3, 'rgba(0,0,0,0.4)');
    p.ell(16, H - 16, 15, 14, '#5e5662'); p.ell(13, H - 20, 10, 9, '#746a78'); p.ell(11, H - 23, 4, 3, '#8a8090');
    p.line(6, H - 12, 14, H - 18, '#3a3440'); p.line(20, H - 8, 26, H - 20, '#3a3440');
    for (let i = 0; i < 4; i++) p.r(4 + ((R() * 22) | 0), H - 4 - ((R() * 4) | 0), 3, 2, '#4a4250');
  },
  // Fallgitter, ganz heruntergelassen; die Kurbel liegt weit hinten (Advoco)
  fallgitter(p, f, R, W, H) {
    p.r(0, 0, 32, 4, '#3a3440');
    for (let x = 2; x < 32; x += 6) { p.r(x, 2, 3, H - 4, '#4a4450'); p.r(x, 2, 1, H - 4, '#6e6878'); p.r(x, H - 5, 3, 4, '#2a2630'); p.px(x + 1, H - 2, '#8a8290'); }
    for (let y = 10; y < H - 6; y += 10) p.r(0, y, 32, 2, '#4a4450');
  },
  // Eiswind aus einem Spalt: weiße Streifen jagen quer (Custodia)
  eiswind(p, f, R, W, H) {
    p.r(0, 6, 32, H - 6, 'rgba(160,200,255,0.18)');
    for (let i = 0; i < 9; i++) {
      const y = 8 + ((i * 7 + f * 5) % (H - 12)), x = (i * 11 + f * 9) % 28;
      p.r(x, y, 8 + (i % 3) * 3, 1, i % 2 ? '#e8f6ff' : '#9cc8ec');
    }
    for (let i = 0; i < 6; i++) p.px((i * 13 + f * 7) % 30, 10 + ((i * 17 + f * 3) % (H - 14)), '#ffffff');
  },
  // Steinerne Tafel der Hüterinnen auf einem Sockel, mit goldenen Zeichen; v = 'leer': Sockel ohne Tafel
  phoenixtafel(p, f, R, W, H, v) {
    p.ell(16, H - 3, 12, 3, 'rgba(0,0,0,0.35)');
    p.r(8, H - 14, 16, 12, '#5a5260'); p.r(8, H - 14, 16, 2, '#7a7280'); p.r(6, H - 16, 20, 3, '#6a6270');
    if (v === 'leer') return;
    p.r(6, 4, 20, H - 20, '#8a8496'); p.r(6, 4, 20, 2, '#aaa4b6'); p.r(24, 4, 2, H - 20, '#5a5466');
    const g = f ? '#ffd36a' : '#e8b04a';
    p.line(16, 9, 16, 20, g); p.line(16, 12, 10, 9, g); p.line(16, 12, 22, 9, g); p.circ(16, 8, 1, g);
    for (let y = 24; y < H - 20; y += 4) p.r(9, y, 14, 1, '#4a4458');
  },
  // Glutschale auf Dreifuß; Nummer v = 1..5 als Kerben, leuchtet golden
  glutschale(p, f, R, W, H, v) {
    const n = +v || 1;
    p.ell(16, H - 3, 11, 3, 'rgba(0,0,0,0.35)');
    p.line(9, H - 3, 13, H - 16, '#4a3a2a'); p.line(23, H - 3, 19, H - 16, '#4a3a2a'); p.line(16, H - 3, 16, H - 16, '#4a3a2a');
    p.ell(16, H - 17, 10, 4, '#7a5a2a'); p.ell(16, H - 18, 8, 2, '#2a1a0a');
    const fl = f ? 1 : 0;
    p.ell(16, H - 21 - fl, 5, 4 + fl, '#ff8a2a'); p.ell(16, H - 22 - fl, 3, 3, '#ffd36a'); p.px(16, H - 25 - fl, '#fff2c0');
    for (let i = 0; i < n; i++) p.r(10 + i * 3, H - 14, 2, 2, '#e8c050');
  },
  // Siegel der Gründer: runde Steintür mit sechs Zahlenringen; v = 'offen': zur Seite gerollt
  gruendersiegel(p, f, R, W, H, v) {
    if (v === 'offen') { p.r(0, 0, 32, H, '#0c0a10'); p.ell(4, H - 14, 6, 14, '#5e5662'); p.ell(4, H - 14, 4, 11, '#746a78'); return; }
    p.r(0, 0, 32, H, '#2a2430');
    p.ell(16, H / 2, 15, H / 2 - 1, '#6e6472'); p.ell(16, H / 2, 13, H / 2 - 3, '#5e5662');
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 - Math.PI / 2, x = 16 + Math.cos(a) * 9, y = H / 2 + Math.sin(a) * (H / 2 - 9); p.circ(x, y, 2, (i + f) % 3 ? '#b08a3a' : '#e8c050'); }
    p.circ(16, H / 2, 3, '#e8c050'); p.px(16, H / 2, '#fff2c0');
  },
  // Das Tor zum Phönixheiligtum (Leinwand 96×64): Flügel aus dunklem Gold, mit Reif überzogen, ganz still
  heiligtumstor(p, f, R, W, H) {
    p.r(0, 0, W, H, '#1a1620');
    p.r(4, 4, W - 8, H - 4, '#3a2a1a'); p.ell(W / 2, 14, W / 2 - 6, 12, '#3a2a1a');
    p.r(8, 10, W / 2 - 9, H - 10, '#7a5a2a'); p.r(W / 2 + 1, 10, W / 2 - 9, H - 10, '#7a5a2a');
    p.r(W / 2 - 1, 8, 2, H - 8, '#2a1a0a');
    for (let y = 16; y < H; y += 12) { p.r(10, y, W / 2 - 13, 1, '#5a4020'); p.r(W / 2 + 3, y, W / 2 - 13, 1, '#5a4020'); }
    // Phönix über beide Flügel
    const g = '#e8c050';
    p.line(W / 2, 18, W / 2, 44, g); p.line(W / 2, 24, W / 2 - 18, 16, g); p.line(W / 2, 24, W / 2 + 18, 16, g);
    p.line(W / 2 - 18, 16, W / 2 - 12, 30, g); p.line(W / 2 + 18, 16, W / 2 + 12, 30, g); p.circ(W / 2, 17, 2, g);
    // Reif
    for (let i = 0; i < 26; i++) p.px(8 + ((R() * (W - 16)) | 0), 10 + ((R() * (H - 12)) | 0), i % 2 ? '#e8f6ff' : '#9cc8ec');
    p.r(4, 2, W - 8, 3, '#cfeaff');
  },
  // Fackel der Gründer an der Wand; v = 'aus': kalt und dunkel
  gruenderfackel(p, f, R, W, H, v) {
    p.r(13, 14, 6, 14, '#4a3a2a'); p.r(11, 26, 10, 3, '#3a2a1a');
    if (v === 'aus') { p.ell(16, 13, 4, 2, '#2a2430'); return; }
    p.ell(16, 10 - (f % 2), 5, 6, '#ff8a2a'); p.ell(16, 9 - (f % 2), 3, 4, '#ffd36a'); p.px(16, 5 - (f % 2), '#fff2c0');
  },
});
