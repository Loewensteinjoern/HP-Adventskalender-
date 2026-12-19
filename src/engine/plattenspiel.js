// ===== Die Bodenplatten im Säulengang (Q20): Darstellung und Steuerung. Regeln: src/core/platten.js =====
// Draufsicht auf den Boden: Steinplatten mit Zahlen. ◀▲▼▶ hüpft auf die Nachbarplatte. Bricht sie, rutscht Charly
// zurück an den Anfang des Abschnitts. Nach zwei Fehlern in einem Abschnitt schnüffelt Diego die nächste Platte.
const PV = { X0: 176, Y0: 52, PW: 52, PH: 40 };

Object.assign(G, {
  plattenStart(cfg, onWin) {
    const P = DATA.puzzles[cfg.raetsel];
    this.mini = { cfg, onWin, type: 'platten', raetsel: P, round: 0, S: plattenNeu(P.abschnitte[0]), phase: 'lauf', t: 0, hop: 9, dir: 'up', msg: null, msgT: 0, bruchT: -9 };
    this.mode = 'mini'; AU.sfx('zahnrad');
  },
  plattenMeldung(text) { const M = this.mini; M.msg = text; M.msgT = 3.4; },
  updatePlatten(dt) {
    const M = this.mini, P = M.raetsel, A = P.abschnitte[M.round];
    if (IN.take('menu')) { this.mini = null; this.mode = 'play'; this.say('platten_abbruch'); return; }
    M.t += dt; M.hop += dt; M.msgT = Math.max(0, M.msgT - dt);
    if (M.phase === 'ok') {
      IN.clear();
      if (M.t > 2) {
        M.round++; M.phase = 'lauf'; M.t = 0; M.msg = null;
        if (M.round >= P.abschnitte.length) { const cb = M.onWin; this.mini = null; this.mode = 'play'; cb(); return; }
        M.S = plattenNeu(P.abschnitte[M.round]); M.dir = 'up';
      }
      return;
    }
    if (M.phase === 'bruch') { IN.clear(); if (M.t > 1.1) { M.phase = 'lauf'; M.t = 0; } return; }
    if (M.hop < 0.16) { IN.clear(); return; }
    let d = null;
    if (this.miniBot) { IN.clear(); if (M.t > 0.22) { const n = plattenSpur(A, M.S); d = n ? [n[0] - M.S.x, n[1] - M.S.y] : [0, -1]; M.t = 0; } }
    else {
      if (IN.take('up')) d = [0, -1]; else if (IN.take('down')) d = [0, 1]; else if (IN.take('left')) d = [-1, 0]; else if (IN.take('right')) d = [1, 0];
      IN.clear();
    }
    if (!d) return;
    M.dir = d[1] < 0 ? 'up' : d[1] > 0 ? 'down' : d[0] < 0 ? 'left' : 'right';
    const vorher = { x: M.S.x, y: M.S.y }, r = plattenSchritt(A, M.S, d[0], d[1]);
    if (r === 'rand') { AU.sfx('stoss'); return; }
    M.von = vorher; M.hop = 0;
    if (r === 'ok') AU.sfx('hupf');
    if (r === 'fertig') { M.phase = 'ok'; M.t = 0; AU.sfx('fund'); }
    if (r === 'bricht') {
      M.phase = 'bruch'; M.t = 0; M.bruchT = this.time; AU.sfx('stein');
      const w = plattenWert(A.felder[M.S.bruch[1]][M.S.bruch[0]]);
      this.plattenMeldung(M.S.fehl >= 2 ? 'Krach! Die Platte (' + w + ') bricht. Diego schnuppert jetzt mit – folge seiner Pfote!' : 'Krach! Die Platte bricht – ' + A.felder[M.S.bruch[1]][M.S.bruch[0]] + ' = ' + w + ' trägt nicht. Zurück an den Anfang.');
    }
  },
});

Object.assign(UI, {
  platten(G, M, time) {
    const c = R.ctx, p = Pen(c), P = M.raetsel, A = P.abschnitte[Math.min(M.round, P.abschnitte.length - 1)], W = VIEW_W, H = VIEW_H, S = M.S;
    const { X0, Y0, PW, PH } = PV, rows = A.felder.length, cols = A.felder[0].length;
    const X = x => X0 + x * PW, Y = y => Y0 + y * PH;
    // Säulengang von oben: dunkler Stein, Eis an den Rändern, oben der Durchgang zum Thronsaal
    p.r(0, 0, W, H, '#0e1424');
    p.r(X0 - 16, 0, cols * PW + 32, H, '#1c2438');
    for (let i = 0; i < 40; i++) p.px(X0 - 16 + ((i * 53) % (cols * PW + 32)), (i * 97) % H, '#3a4a6a');
    p.r(X0 + cols * PW / 2 - 34, 0, 68, Y0 - 6, '#2a3450'); p.r(X0 + cols * PW / 2 - 26, 0, 52, Y0 - 10, '#0a0e1a');
    R.text('Thronsaal', X0 + cols * PW / 2, 22, { size: 10, align: 'center', color: '#9ab8e8' });
    for (const sx of [X0 - 30, X0 + cols * PW + 14]) for (let y = 30; y < H; y += 74) { p.circ(sx + 8, y, 12, '#6a7a9a'); p.circ(sx + 8, y, 9, '#8a9aba'); p.px(sx + 5, y - 4, '#dfeaff'); }
    // Startfeld
    p.r(X(A.start) + 2, Y(rows) + 4, PW - 4, PH - 8, '#4a5a7a'); R.text('Start', X(A.start) + PW / 2, Y(rows) + PH / 2 + 4, { size: 9, align: 'center', color: '#cfe0ff' });
    // Platten
    const spur = S.fehl >= 2 && M.phase === 'lauf' ? plattenSpur(A, S) : null;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const px = X(x) + 2, py = Y(y) + 2, w = PW - 4, h = PH - 4;
      const gebrochen = S.bruch && S.bruch[0] === x && S.bruch[1] === y && G.time - M.bruchT < 1.4;
      const betreten = S.weg.some(q => q[0] === x && q[1] === y) || (M.phase === 'ok' && plattenTraegt(A, x, y));
      if (gebrochen) {
        p.r(px, py, w, h, '#05070e');
        for (let k = 0; k < 6; k++) p.r(px + 4 + ((k * 13) % (w - 10)), py + 4 + ((k * 7) % (h - 10)), 6, 4, '#4a5670');
        continue;
      }
      p.r(px, py, w, h, betreten ? '#7a6a4a' : '#5a6684'); p.r(px, py, w, 2, betreten ? '#b89a5a' : '#8a96b4'); p.r(px, py + h - 2, w, 2, '#3a4460');
      if (betreten) { c.globalAlpha = 0.25 + 0.1 * Math.sin(time * 4 + x + y); p.r(px, py, w, h, '#ffd36a'); c.globalAlpha = 1; }
      R.text(A.felder[y][x], px + w / 2, py + h / 2 + 4, { size: A.felder[y][x].length > 5 ? 10 : 12, align: 'center', weight: 700, color: betreten ? '#fff2c0' : '#e6eeff' });
      if (spur && spur[0] === x && spur[1] === y) R.text('🐾', px + w - 9, py + 11 + Math.round(Math.sin(time * 6) * 2), { size: 10, align: 'center' });
    }
    if (spur === null && S.fehl >= 2 && M.phase === 'lauf' && S.y === 0) R.text('🐾 ▲', X(S.x) + PW / 2, Y0 - 12, { size: 10, align: 'center', color: '#ffd36a' });
    // Charly (hüpft von Platte zu Platte)
    if (M.phase !== 'ok' || M.t < 0.6) {
      const k = Math.min(1, M.hop / 0.16), von = M.von || S, cx = X(von.x + (S.x - von.x) * k) + PW / 2, cy = Y(von.y + (S.y - von.y) * k) + PH / 2;
      const fall = M.phase === 'bruch' ? Math.min(1, M.t / 0.5) : 0;
      c.globalAlpha = 1 - fall;
      c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(cx, cy + 12, 10, 3, 0, 0, 6.283); c.fill();
      c.drawImage(SPR.get('charly', M.dir, Math.floor(time * 4) % 2, null), cx - 16, cy - 30 - Math.round(Math.sin(k * Math.PI) * 6), 32, 40);
      c.globalAlpha = 1;
    }
    // Tafel mit dem Vers
    p.r(8, 10, 150, 336, '#c8ccd8'); p.r(8, 10, 150, 2, '#eef0f6'); p.r(8, 344, 150, 2, '#7a8098'); p.r(8, 10, 2, 336, '#9aa0b8'); p.r(156, 10, 2, 336, '#7a8098');
    const t = (s, y, o) => R.text(s, 83, y, Object.assign({ size: 10, align: 'center', color: '#1e2638', shadow: false }, o || {}));
    t(P.titel, 30, { size: 12, serif: true, weight: 700 });
    t('Abschnitt ' + Math.min(M.round + 1, P.abschnitte.length) + ' von ' + P.abschnitte.length, 48, { color: '#4a5270' });
    t(A.name, 66, { size: 11, weight: 700 });
    P.vers.forEach((l, i) => t(l, 92 + i * 14, { color: '#2a3450', serif: true }));
    R.wrap(P.hinweis, 128, 10, 600).forEach((l, i) => t(l, 164 + i * 13, { color: '#3a4260' }));
    if (S.fehl >= 1 && A.tipp) R.wrap('Tipp: ' + A.tipp, 128, 10, 600).forEach((l, i) => t(l, 218 + i * 13, { color: '#8a2a1e', weight: 600 }));
    t('◀▲▼▶ auf die nächste Platte', 322, { size: 9, color: '#3a4260' });
    t('Menü: abbrechen', 335, { size: 9, color: '#3a4260' });
    const msg = M.phase === 'ok' ? (M.round + 1 >= P.abschnitte.length ? 'Geschafft! Der Weg zum Thronsaal ist frei.' : 'Abschnitt geschafft! Weiter geht’s.') : M.msgT > 0 ? M.msg : null;
    if (msg) {
      const lines = R.wrap(msg, 330, 12, 600), y0 = H - 18 - (lines.length - 1) * 16;
      c.fillStyle = 'rgba(8,6,16,0.85)'; c.fillRect(X0 + cols * PW / 2 - 172, y0 - 14, 344, lines.length * 16 + 8);
      lines.forEach((l, i) => R.text(l, X0 + cols * PW / 2, y0 + 2 + i * 16, { size: 12, align: 'center', color: M.phase === 'ok' ? '#b8f08a' : '#ffd36a', weight: 600 }));
    }
  },
});
