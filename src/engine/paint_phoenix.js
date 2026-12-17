// ===== Der Ruf des Phönix (Q19) =====
// Objekte: goldene Feder am Kamin, das alte Phönixnest am Spiegelsee (vereist, warm, mit Feder, mit Funke, leer),
// fünf Klangsteine aus Eis rund um das Nest.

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
  // Klangstein aus Eis mit eingeritzter Rune (Leinwand 32×44), v = 1…5 (heller je höher der Ton)
  klangstein(p, f, R, W, H, v) {
    const n = +v || 1, hell = ['#6aa0d4', '#7ab0e0', '#8ac0ea', '#9ccff2', '#b0dcf8'][n - 1];
    p.ell(16, H - 4, 12, 3, 'rgba(0,0,0,0.3)');
    p.ell(16, H - 14, 12, 11, '#3a6a9a'); p.ell(16, H - 15, 11, 10, hell); p.ell(13, H - 19, 5, 4, '#e0f4ff');
    for (let i = 0; i < n; i++) p.r(10 + i * 3, H - 12, 1, 4, '#ffe9a8');
    p.r(10, H - 8, 3 * n - 2, 1, '#ffe9a8');
    p.px(22, H - 20, '#ffffff');
  },
});
