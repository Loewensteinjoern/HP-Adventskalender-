// ===== N14: Finns Päckchen ohne Schildchen – Darstellung und Steuerung. Regeln: src/core/pakete.js =====
Object.assign(G, {
  paketeStart(cfg, onWin) {
    // Die Zuordnung bleibt nach einem Abbruch liegen (bis das Spiel neu startet)
    const P = DATA.puzzles[cfg.raetsel], alt = this.paketStand;
    this.mini = { cfg, onWin, type: 'pakete', raetsel: P, sel: 0, wahl: alt ? alt.wahl : paketNeu(P), fehl: alt ? alt.fehl : 0, phase: 'wahl', t: 0 };
    this.mode = 'mini'; AU.sfx('tuer');
  },
  updatePakete(dt) {
    const M = this.mini, P = M.raetsel, n = P.pakete.length; M.t += dt;
    if (M.phase === 'richtig') { IN.clear(); if (M.t > 1.6) { this.paketStand = null; this.miniSieg(); } return; }
    if (M.phase !== 'wahl') { if (M.t < 0.5) { IN.clear(); return; } if (M.t > 2.6 || ['a', 'left', 'right', 'up', 'down'].some(k => IN.isDown(k))) { M.phase = 'wahl'; M.t = 0; } }
    if (IN.take('b') || IN.take('menu')) { this.paketStand = { wahl: M.wahl, fehl: M.fehl }; return this.miniAbbruch(); }
    if (IN.take('left')) { M.sel = (M.sel + n - 1) % n; AU.sfx('blip'); }
    if (IN.take('right')) { M.sel = (M.sel + 1) % n; AU.sfx('blip'); }
    if (IN.take('up')) { paketDreh(P, M.wahl, M.sel, -1); AU.sfx('blip'); }
    if (IN.take('down')) { paketDreh(P, M.wahl, M.sel, 1); AU.sfx('blip'); }
    if (IN.take('a')) { M.phase = paketPruefen(P, M.wahl); M.t = 0; if (M.phase === 'falsch') M.fehl++; AU.sfx(M.phase === 'richtig' ? 'fund' : M.phase === 'falsch' ? 'jaul' : 'puff'); }
    IN.clear();
  },
});

Object.assign(UI, {
  // Ein verschnürtes Päckchen, unten mittig bei (x, y)
  paeckchen(p, x, y, w, h, col, band) {
    const l = Math.round(x - w / 2), o = Math.round(y - h);
    p.r(l - 1, o - 1, w + 2, h + 2, '#1a1016'); p.r(l, o, w, h, col); p.r(l, o, w, 3, shade(col, 0.25)); p.r(l + w - 3, o, 3, h, shade(col, -0.25)); p.r(l, y - 3, w, 3, shade(col, -0.25));
    p.r(x - 2, o, 5, h, band); p.r(l, o + Math.round(h / 2) - 2, w, 5, band); p.r(x - 9, o - 6, 8, 5, band); p.r(x + 2, o - 6, 8, 5, band); p.r(x - 2, o - 4, 5, 4, shade(band, -0.2));
  },
  pakete(G, M, time) {
    const c = R.ctx, p = Pen(c), P = M.raetsel, W = VIEW_W, H = VIEW_H, F = P.pakete;
    p.vgrad(0, 0, W, H, '#2a1a20', '#4a2c1c', 9);
    R.text(P.titel, W / 2, 28, { size: 18, weight: 700, align: 'center', serif: true, color: '#ffd36a' });
    // Finns bekleckerter Notizzettel
    p.r(38, 40, 436, 142, '#1a1016'); p.r(40, 42, 432, 138, '#f0e4c4'); p.r(40, 42, 432, 3, '#fff6dc'); p.circ(444, 160, 9, '#d8bc88'); p.circ(444, 160, 6, '#e6d2a6'); p.circ(428, 170, 3, '#d8bc88');
    let y = 62; P.hinweise.forEach(z => { R.wrap(z, 384, 13, 600).forEach((l, i) => { R.text((i ? '' : '•'), 54, y, { size: 13, weight: 700, color: '#8a3a1c', shadow: false }); R.text(l, 66, y, { size: 13, weight: 600, color: '#3a2414', shadow: false }); y += 17; }); y += 4; });
    // Sechs Päckchen auf dem Tisch
    p.r(0, 286, W, 98, '#5a3820'); p.r(0, 286, W, 3, '#8a5a34'); for (let i = 0; i < 6; i++) p.r(0, 300 + i * 15, W, 1, '#4a2c18');
    F.forEach((f, i) => {
      const x = 48 + i * 83, an = i === M.sel, w = M.wahl[i], doppelt = w >= 0 && M.wahl.filter(k => k === w).length > 1;
      if (an) { p.r(x - 40, 188, 80, 142, 'rgba(255,211,106,0.16)'); c.strokeStyle = '#ffd36a'; c.lineWidth = 2; c.strokeRect(x - 40, 188, 80, 142); c.lineWidth = 1; }
      this.paeckchen(p, x, 282 - (M.phase === 'richtig' ? Math.round(Math.abs(Math.sin(M.t * 7 + i)) * 6) : 0), f.b, f.h, f.farbe, f.band);
      p.r(x - 20, 262, 40, 15, 'rgba(26,16,22,0.8)'); R.text(f.lot + ' Lot', x, 273, { size: 11, weight: 700, align: 'center', color: '#fff2d8', shadow: false });
      p.r(x - 37, 296, 74, 20, '#1a1016'); p.r(x - 36, 297, 72, 18, w < 0 ? '#8a7a60' : '#f0e4c4');
      R.text(w < 0 ? '?' : P.personen[w].name, x, 310, { size: 12, weight: 700, align: 'center', color: doppelt ? '#c0301c' : '#3a2414', shadow: false });
      if (an && M.phase === 'wahl') { R.text('▲', x, 204, { size: 12, align: 'center', color: '#ffd36a' }); R.text('▼', x, 326, { size: 12, align: 'center', color: '#ffd36a' }); }
    });
    const text = M.phase === 'richtig' ? 'Finn strahlt: „Genau so war’s!“' : M.phase === 'falsch' ? 'Finn schüttelt den Kopf: „Da stimmt noch was nicht.“' : M.phase === 'offen' ? 'Jedes Päckchen braucht seinen eigenen Namen.' : M.fehl ? 'Tipp: ' + P.tipp : '';
    if (text) { c.fillStyle = 'rgba(10,8,20,0.82)'; c.fillRect(0, 343, W, 17); R.text(text, W / 2, 355, { size: 11, weight: 700, align: 'center', color: M.phase === 'richtig' ? '#b8f08a' : M.phase === 'wahl' ? '#9ad0ff' : '#ffb08a' }); }
    this.schmalleiste('◀ ▶ Päckchen  ·  ▲ ▼ Name  ·  A: fertig  ·  B: später', '#e8dcc4');
  },
});
