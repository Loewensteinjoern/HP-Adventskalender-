// ===== Der Ruf des Phönix (Q19) =====
// Objekte: goldene Feder am Kamin, das alte Phönixnest am Spiegelsee (vereist, warm, mit Feder, mit Funke, leer),
// der Flugbesen am Ufer. Dazu die Dinge für den Eisstock (N12): Eisstöcke, Daube, Kehrbesen.

Object.assign(PAINT_OBJ, {
  // Goldene Feder, schwebt und leuchtet von innen (Leinwand 32×48)
  goldfeder(p, f) {
    const b = f % 2, y0 = 10 + b;
    p.ell(16, 45, 7, 2, 'rgba(0,0,0,0.25)');
    for (let i = 0; i < 22; i++) {
      const x = 9 + Math.round(i * 0.55), y = y0 + 22 - i, w = Math.round(Math.sin(i / 22 * Math.PI) * 5) + 1;
      p.r(x - w, y, w, 1, '#e8a63a'); p.r(x, y, w, 1, '#ffd36a'); p.px(x, y, '#fff2b0');
    }
    p.r(8, y0 + 22, 2, 5, '#c8862a');
    [[13, y0 + 10], [18, y0 + 4], [10, y0 + 16]].forEach(([x, y]) => p.px(x, y, '#ffffff'));
    p.px(4 + b * 20, 6 + b * 4, '#fff2b0'); p.px(24 - b * 18, 30 - b * 6, '#ffd36a');
  },
  // Das alte Phönixnest aus Zweigen (Leinwand 64×44). v: eis | warm | feder | funke | leer
  phoenixnest(p, f, R, W, H, v) {
    const b = f % 2, cy = H - 14;
    p.ell(32, cy + 8, 28, 5, 'rgba(0,0,0,0.3)');
    // Zweigring
    p.ell(32, cy + 2, 26, 9, '#4a2e18'); p.ell(32, cy, 24, 8, '#6a4426');
    for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, x = 32 + Math.round(Math.cos(a) * 22), y = cy + Math.round(Math.sin(a) * 7); p.r(x - 3, y, 7, 1, i % 2 ? '#8a5a32' : '#3a2412'); }
    p.ell(32, cy - 1, 16, 4, '#2a1a0e');
    if (v === 'eis') {
      // dick vereist, Raureif-Zacken
      p.ell(32, cy - 1, 25, 9, 'rgba(180,220,255,0.75)'); p.ell(30, cy - 3, 16, 4, 'rgba(232,248,255,0.85)');
      for (let i = 0; i < 7; i++) { const x = 12 + i * 7; p.r(x, cy - 9 + (i % 3), 2, 6, '#e8f8ff'); p.px(x, cy - 10 + (i % 3), '#ffffff'); }
      return;
    }
    if (v === 'leer') { p.px(26, cy - 2, '#ffd36a'); p.px(37, cy - 1, '#c8862a'); return; }
    // warm: glimmende Glut im Nest
    const glut = v === 'funke' ? '#ffb040' : '#ff8a2a';
    p.ell(32, cy - 1, 14, 3, '#5a1e0a'); for (let i = 0; i < 6; i++) p.px(22 + i * 4, cy - 2 + ((i + b) % 2), glut);
    if (v === 'feder' || v === 'funke') {
      for (let i = 0; i < 14; i++) { const x = 24 + i, y = cy - 3 - Math.round(Math.sin(i / 14 * Math.PI) * 3); p.r(x, y - 1, 1, 2, i % 3 ? '#ffd36a' : '#fff2b0'); }
    }
    if (v === 'funke') {
      // der Funke: klein, flackernd, schwebt über dem Nest
      const y = cy - 20 - b * 2;
      p.r(30, y, 4, 4, '#ffd36a'); p.r(31, y + 1, 2, 2, '#ffffff'); p.px(32, y - 2 - b, '#ffb040'); p.px(29 + b * 6, y - 5, '#fff2b0');
    }
  },
  // Moosbrunns alter Besen liegt im Schnee am Ufer (Leinwand 64×44)
  besen(p, f, R, W, H) {
    const y = H - 12;
    p.ell(32, y + 6, 28, 4, 'rgba(0,0,0,0.28)');
    // Stiel schräg im Schnee
    for (let i = 0; i < 40; i++) { const x = 20 + i, yy = Math.round(y - i * 0.18); p.r(x, yy, 1, 3, '#7a4a26'); p.px(x, yy, '#a06a3a'); }
    p.r(59, y - 8, 3, 4, '#5a3418');
    // Reisigbündel mit Schnur
    for (let i = 0; i < 6; i++) p.r(3 + (i % 2) * 2, y - 4 + i * 2, 19 - (i % 3), 2, i % 2 ? '#c89a4a' : '#e0b860');
    p.r(18, y - 4, 3, 12, '#8a5a2a'); p.r(18, y - 2, 3, 1, '#c03a2a');
    // ein wenig Schnee darauf
    p.r(6, y - 5, 8, 2, '#f4f8ff'); p.r(34, y - 7, 6, 1, '#f4f8ff'); p.px(48, y - 10, '#ffffff');
  },
  // Sechs Eisstöcke, an Oskars Schneemann gelehnt (Leinwand 32×44): drei goldene, drei blaue
  eisstoecke(p, f, R, W, H) {
    p.ell(16, H - 4, 14, 3, 'rgba(0,0,0,0.25)');
    [[6, 0, '#e09a2c', '#8a5a1a'], [16, 0, '#4a7ad0', '#24407a'], [26, 0, '#e09a2c', '#8a5a1a'], [11, -8, '#4a7ad0', '#24407a'], [21, -8, '#e09a2c', '#8a5a1a'], [16, -16, '#4a7ad0', '#24407a']].forEach(([x, dy, c1, c2]) => {
      const y = H - 9 + dy;
      p.ell(x, y, 6, 4, c2); p.ell(x, y - 1, 5, 3, c1); p.r(x - 1, y - 9, 2, 7, '#7a4a26'); p.r(x - 1, y - 10, 4, 2, '#5a3418');
    });
  },
  // Die Daube: kleine Holzscheibe, an der der Kater gespielt hat (Leinwand 32×44)
  daube(p, f, R, W, H) {
    p.ell(16, H - 6, 7, 3, 'rgba(0,0,0,0.25)'); p.ell(16, H - 9, 7, 4, '#6a4420'); p.ell(16, H - 10, 6, 3, '#a8743a'); p.ell(15, H - 11, 3, 1, '#c8945a');
    p.r(22, H - 14, 3, 1, '#ffffff'); p.px(9, H - 16, '#ffffff');
  },
  // Moosbrunns Kehrbesen, im Schnee steckend (Leinwand 32×44)
  kehrbesen(p, f, R, W, H) {
    p.ell(16, H - 4, 9, 2, 'rgba(0,0,0,0.25)');
    p.r(15, H - 40, 3, 30, '#7a4a26'); p.r(15, H - 40, 1, 30, '#a06a3a');
    for (let i = 0; i < 7; i++) p.r(9 + i * 2, H - 12, 2, 9, i % 2 ? '#c89a4a' : '#e0b860');
    p.r(9, H - 13, 15, 2, '#8a5a2a'); p.r(8, H - 5, 17, 2, '#f4f8ff');
  },
});
