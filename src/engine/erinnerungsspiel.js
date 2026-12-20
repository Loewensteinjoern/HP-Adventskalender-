// ===== Raureifs Erinnerungswand (Q21): Darstellung und Steuerung. Regeln: src/core/erinnerung.js =====
// Oben die Eiswand mit acht Lücken, darunter die acht Splitter mit Bild und Inschrift „vor … Wintern“.
// ◀▲▼▶ wählt einen Splitter, A setzt ihn in die nächste Lücke. Passt er nicht, zerfällt die Reihe; danach steht
// unten, was die Inschrift ergibt (Tipp erst nach einem Fehler). Ab dem zweiten Fehler zeigt Diegos Pfote
// den Splitter, der als Nächstes passt.
const EV = { SX: 8, SY: 54, SW: 58, SG: 62, KX: 14, KY: 112, KW: 118, KG: 122, KH: 98, KRG: 104 };

Object.assign(G, {
  erinnerungStart(cfg, onWin) {
    const P = DATA.puzzles[cfg.raetsel];
    this.mini = { cfg, onWin, type: 'erinnerung', raetsel: P, S: erinnerungNeu(), sel: 0, phase: 'wahl', t: 0, msg: null, msgT: 0, msgArt: null, bruchT: -9 };
    this.mode = 'mini'; AU.sfx('zauber');
  },
  erinnerungMeldung(text, art, dauer) { const M = this.mini; M.msg = text; M.msgArt = art || null; M.msgT = dauer || 4.5; },
  updateErinnerung(dt) {
    const M = this.mini, P = M.raetsel, L = erinnerungAnzeige(P), n = L.length;
    if (IN.take('menu')) { this.mini = null; this.mode = 'play'; this.say(P.abbruch || 'quiz_abbruch'); return; }
    M.t += dt; M.msgT = Math.max(0, M.msgT - dt);
    if (M.phase === 'ok') { IN.clear(); if (M.t > 3.2) { const cb = M.onWin; this.mini = null; this.mode = 'play'; cb(); } return; }
    if (M.phase === 'bruch') { IN.clear(); if (M.t > 0.9) { M.phase = 'wahl'; M.t = 0; } return; }
    let wahl = null;
    if (this.miniBot) { IN.clear(); if (M.t > 0.3) { M.t = 0; wahl = erinnerungSpur(P, M.S); M.sel = L.findIndex(t => t.id === wahl); } }
    else {
      const sp = 4;
      if (IN.take('left')) M.sel = (M.sel + n - 1) % n;
      else if (IN.take('right')) M.sel = (M.sel + 1) % n;
      else if (IN.take('up') || IN.take('down')) M.sel = (M.sel + sp) % n;
      else if (IN.take('a')) wahl = L[M.sel].id;
      IN.clear();
    }
    if (!wahl) return;
    const T = P.teile.find(t => t.id === wahl), r = erinnerungLege(P, M.S, wahl);
    if (r === 'schon') { AU.sfx('stoss'); this.erinnerungMeldung('Dieser Splitter sitzt schon in der Wand.', null, 2); return; }
    if (r === 'falsch') {
      M.phase = 'bruch'; M.t = 0; M.bruchT = this.time; AU.sfx('stein');
      const w = erinnerungWert(T.inschrift);
      this.erinnerungMeldung('Klirr – die Reihe zerfällt. ' + erinnerungRechnung(T.inschrift) + ' = ' + w + ' passt hier noch nicht.' + (M.S.fehl >= 2 ? ' Diego schnuppert mit – folge seiner Pfote!' : ''), 'fehl', 5.5);
      return;
    }
    AU.sfx(r === 'fertig' ? 'fund' : 'spur');
    this.erinnerungMeldung(T.text, 'bild', 6);
    if (r === 'fertig') { M.phase = 'ok'; M.t = 0; }
    else { const frei = L.findIndex((t, i) => M.S.gelegt.indexOf(t.id) < 0 && i >= M.sel); M.sel = frei >= 0 ? frei : L.findIndex(t => M.S.gelegt.indexOf(t.id) < 0); }
  },
});

// Die acht Bilder (56×36), gemalt mit dem Pinsel; t = Zeit für leichtes Flackern
function erinnerungBild(p, id, x, y, t) {
  const r = (a, b, w, h, c) => p.r(x + a, y + b, w, h, c), e = (a, b, rx, ry, c) => p.ell(x + a, y + b, rx, ry, c);
  const geist = (a, b, krone) => { e(a, b, 4, 5, '#e8f6ff'); r(a - 4, b + 3, 8, 3, '#e8f6ff'); p.px(x + a - 2, y + b - 1, '#2a4a7a'); p.px(x + a + 1, y + b - 1, '#2a4a7a');
    if (krone) { r(a - 3, b - 7, 7, 2, '#bfe6ff'); for (let k = -3; k <= 3; k += 3) r(a + k, b - 9, 1, 3, '#dff4ff'); } };
  const himmel = (c1, c2) => p.vgrad(x, y, 56, 36, c1, c2, 4);
  if (id === 'erwachen') {
    himmel('#1a2a5a', '#3a5a8a'); r(0, 28, 56, 8, '#dfeaff');
    r(30, 6, 20, 20, '#6a4a2a'); r(32, 8, 7, 7, '#ffd890'); r(41, 8, 7, 7, '#ffd890'); r(32, 17, 7, 7, '#ffd890'); r(41, 17, 7, 7, '#ffd890');
    p.px(x + 34, y + 10, '#ffffff'); p.px(x + 36, y + 12, '#ffffff'); p.px(x + 43, y + 19, '#ffffff'); p.px(x + 45, y + 21, '#ffffff');
    geist(16, 20, false);
    for (let k = 0; k < 7; k++) p.px(x + ((k * 17 + Math.floor(t * 3) * 5) % 56), y + ((k * 11 + Math.floor(t * 6)) % 26), '#ffffff');
  } else if (id === 'tanz') {
    himmel('#14204a', '#2a4a7a'); e(28, 30, 30, 6, '#7ab0dc'); e(28, 30, 26, 4, '#9ccbea');
    geist(28, 14 + Math.round(Math.sin(t * 3) * 2), false);
    for (let k = 0; k < 6; k++) { const a = t * 2 + k; p.px(x + 28 + Math.round(Math.cos(a) * 14), y + 14 + Math.round(Math.sin(a) * 7), '#ffffff'); }
    for (const kx of [8, 46]) { e(kx, 26, 3, 3, '#e0a070'); r(kx - 3, 28, 6, 5, kx < 20 ? '#a83a3a' : '#3a6aa8'); }
  } else if (id === 'fruehling') {
    himmel('#5a9ad0', '#a8d4f0'); e(46, 8, 6, 6, '#ffe070'); e(46, 8, 4, 4, '#fff4b0'); r(0, 28, 56, 8, '#6a9a4a');
    e(24, 30, 10, 3, '#8ac0e8'); e(24, 26, 4, 3, 'rgba(232,246,255,0.6)'); for (let k = 0; k < 3; k++) r(10 + k * 16, 26, 2, 3, '#f0d040');
    p.px(x + 22, y + 25, '#2a4a7a'); p.px(x + 25, y + 25, '#2a4a7a');
  } else if (id === 'vergessen') {
    himmel('#1a2448', '#34466e'); r(0, 28, 56, 8, '#dfeaff');
    geist(28, 20, false); for (const kx of [6, 14, 42, 50]) { e(kx, 22, 3, 3, '#e0a070'); r(kx - 3, 24, 6, 6, '#5a5a8a'); r(kx - 1, 22, 2, 1, '#3a2a1a'); }
    R.text('?', x + 28, y + 11, { size: 9, align: 'center', color: '#cfe0ff', shadow: false });
  } else if (id === 'kind') {
    himmel('#1a2a5a', '#40608e'); r(0, 28, 56, 8, '#dfeaff');
    e(34, 26, 6, 5, '#f4f8ff'); e(34, 18, 4, 4, '#f4f8ff'); p.px(x + 33, y + 17, '#222'); p.px(x + 35, y + 17, '#222'); p.px(x + 34, y + 19, '#e07a2a');
    r(30, 12, 9, 2, '#bfe6ff'); for (let k = 0; k < 9; k += 2) r(30 + k, 10, 1, 3, '#dff4ff');
    e(18, 18, 3, 3, '#f0c090'); r(15, 21, 7, 8, '#c83a3a'); r(15, 29, 2, 3, '#3a2a2a'); r(20, 29, 2, 3, '#3a2a2a'); r(15, 15, 7, 2, '#6a3a1a');
    geist(48, 12 + Math.round(Math.sin(t * 2) * 1), false);
  } else if (id === 'abschied') {
    himmel('#6aa0d0', '#b0d8f0'); r(0, 28, 56, 8, '#7aa25a'); e(10, 8, 5, 5, '#ffe070');
    e(20, 29, 9, 3, '#a8d0ea'); r(16, 26, 9, 1, '#bfe6ff'); p.px(x + 18, y + 28, '#e07a2a');
    e(46, 16, 3, 3, '#f0c090'); r(43, 19, 7, 9, '#c83a3a'); r(43, 28, 2, 4, '#3a2a2a'); r(48, 28, 2, 4, '#3a2a2a');
    for (let k = 0; k < 4; k++) p.px(x + 30 + k * 3, y + 30, '#5a7a3a');
  } else if (id === 'tuer') {
    himmel('#1a1a30', '#2a2a48'); r(0, 0, 56, 36, '#3a3a52'); for (let k = 0; k < 4; k++) r(0, 8 + k * 8, 56, 1, '#2a2a40');
    r(18, 6, 18, 26, '#6a4a2a'); r(20, 8, 14, 24, '#8a5a32'); r(22, 10, 10, 20, '#2a5aa8'); p.px(x + 31, y + 21, '#ffd36a');
    e(44, 14, 3, 3, '#e8c8a0'); r(41, 17, 7, 11, '#5a4a6a'); r(47, 20, 4, 1, '#8a8aa0'); r(41, 14, 2, 1, '#cccccc');
    geist(10, 20, false);
  } else if (id === 'thron') {
    himmel('#0c1430', '#1a2a50'); r(0, 28, 56, 8, '#6a9ac8');
    r(20, 8, 16, 22, '#8ab8dc'); r(22, 4, 12, 6, '#a8d0ee'); r(20, 22, 16, 3, '#cfe8fa');
    geist(28, 16, true);
    for (let k = 0; k < 5; k++) p.px(x + 4 + k * 11, y + ((k * 7 + Math.floor(t * 4)) % 24), '#9ab8ff');
  }
}

Object.assign(UI, {
  erinnerung(G, M, time) {
    const c = R.ctx, p = Pen(c), P = M.raetsel, S = M.S, W = VIEW_W, H = VIEW_H;
    const { SX, SY, SW, SG, KX, KY, KW, KG, KH, KRG } = EV;
    // Eiswand des Thronsaals
    p.vgrad(0, 0, W, H, '#0c1630', '#16264a', 6);
    for (let i = 0; i < 60; i++) p.px((i * 89) % W, (i * 53) % H, '#2c4a78');
    R.text(P.titel, W / 2, 20, { size: 14, align: 'center', weight: 700, color: '#cfe8ff', serif: true });
    R.text(P.vers, W / 2, 38, { size: 11, align: 'center', color: '#9ec4f0', serif: true });
    // Die acht Lücken in der Wand
    const bruch = G.time - M.bruchT < 0.9;
    for (let i = 0; i < P.teile.length; i++) {
      const x = SX + i * SG, y = SY, id = S.gelegt[i];
      p.r(x - 1, y - 1, SW + 2, 40, '#5a86b4'); p.r(x, y, SW, 38, '#0a1224');
      if (id) { erinnerungBild(p, id, x + 1, y + 1, time); if (M.phase === 'ok') { c.globalAlpha = 0.2 + 0.15 * Math.sin(time * 3 + i); p.r(x, y, SW, 38, '#ffd36a'); c.globalAlpha = 1; } }
      else if (bruch) for (let k = 0; k < 5; k++) p.r(x + 6 + ((k * 13) % 44), y + 6 + ((k * 9) % 24), 5, 3, '#6a8ab4');
      R.text(String(i + 1), x + SW / 2, y + 50, { size: 9, align: 'center', color: '#7a9ac4' });
    }
    // Die Splitter
    const spur = S.fehl >= 2 && M.phase === 'wahl' ? erinnerungSpur(P, S) : null;
    erinnerungAnzeige(P).forEach((T, i) => {
      const x = KX + (i % 4) * KG, y = KY + Math.floor(i / 4) * KRG, drin = S.gelegt.indexOf(T.id) >= 0, sel = i === M.sel && M.phase === 'wahl';
      p.r(x, y, KW, KH, sel ? '#ffd36a' : '#3a5a8a'); p.r(x + 2, y + 2, KW - 4, KH - 4, drin ? '#101a30' : '#1c3058');
      if (drin) { R.text('✓', x + KW / 2, y + KH / 2 + 6, { size: 18, align: 'center', color: '#5a7aa4' }); return; }
      c.save(); c.translate(x + 3, y + 4); c.scale(2, 2); erinnerungBild(Pen(c), T.id, 0, 0, time); c.restore();
      R.text(T.inschrift, x + KW / 2, y + KH - 10, { size: T.inschrift.length > 16 ? 9 : 11, align: 'center', weight: 700, color: '#eef6ff' });
      if (spur === T.id) R.text('🐾', x + KW - 12, y + 14 + Math.round(Math.sin(time * 6) * 2), { size: 13, align: 'center' });
    });
    // Unten: Meldung, Bildtext oder Steuerung
    const msg = M.phase === 'ok' ? P.fertigText : M.msgT > 0 ? M.msg : null;
    const box = (text, col) => { const lines = R.wrap(text, 470, 11, 600), y0 = 326 + Math.max(0, 2 - lines.length) * 7;
      c.fillStyle = 'rgba(6,8,20,0.88)'; c.fillRect(10, 318, W - 20, 60); lines.slice(0, 4).forEach((l, i) => R.text(l, W / 2, y0 + 4 + i * 14, { size: 11, align: 'center', color: col, weight: 600 })); };
    if (msg) box(msg, M.phase === 'ok' ? '#b8f08a' : M.msgArt === 'fehl' ? '#ffb08a' : '#ffe6a8');
    else box(P.hinweis + '  ◀▲▼▶ Splitter wählen · A einsetzen · Menü: abbrechen', '#cfe0ff');
  },
});
