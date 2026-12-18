// ===== Sternwalds Bahnen (Q19): Darstellung und Steuerung. Regeln: src/core/kurven.js =====
// Der Nachthimmel im Fernrohr bleibt, darüber liegt ein Koordinatensystem mit Sternen auf den Gitterpunkten.
// ◀▲▼▶ bewegen das Fadenkreuz von Gitterpunkt zu Gitterpunkt, A verbindet den Stern, B nimmt den letzten zurück.
const KV = { LX: 326, LY: 178, LR: 166, S: 28 };

Object.assign(G, {
  kurvenStart(cfg, onWin) {
    this.mini = { cfg, onWin, type: 'kurven', raetsel: DATA.puzzles[cfg.raetsel], round: 0, fehl: 0, tipp: false, phase: 'wahl', t: 0, cur: { x: 0, y: 0 }, gew: [], msg: null, msgT: 0 };
    this.mode = 'mini'; AU.sfx('zahnrad');
  },
  kurvenMeldung(text) { const M = this.mini; M.msg = text; M.msgT = 3.2; },
  updateKurven(dt) {
    const M = this.mini, P = M.raetsel, A = P.aufgaben[M.round], B = KURVEN.BEREICH;
    if (IN.take('menu')) { this.mini = null; this.mode = 'play'; this.say('kurven_abbruch'); return; }
    M.t += dt; M.msgT = Math.max(0, M.msgT - dt);
    if (M.phase === 'ok') {
      IN.clear();
      if (M.t > 2.4) {
        M.round++; M.gew = []; M.fehl = 0; M.tipp = false; M.msg = null; M.phase = 'wahl'; M.t = 0;
        if (M.round >= P.aufgaben.length) { const cb = M.onWin; this.mini = null; this.mode = 'play'; cb(); }
      }
      return;
    }
    let wahl = null;
    if (this.miniBot) { IN.clear(); if (M.t > 0.25) { wahl = kurvenReihe(A)[M.gew.length]; M.cur = { x: wahl[0], y: wahl[1] }; M.t = 0; } }
    else {
      if (IN.take('left')) M.cur.x = Math.max(-B, M.cur.x - 1);
      if (IN.take('right')) M.cur.x = Math.min(B, M.cur.x + 1);
      if (IN.take('up')) M.cur.y = Math.min(B, M.cur.y + 1);
      if (IN.take('down')) M.cur.y = Math.max(-B, M.cur.y - 1);
      if (IN.take('b') && M.gew.length) { M.gew.pop(); AU.sfx('zurueck'); }
      if (IN.take('a')) {
        const p = [M.cur.x, M.cur.y];
        if (kurvenSterne(A).some(s => s[0] === p[0] && s[1] === p[1])) wahl = p;
        else this.kurvenMeldung('Hier ist kein Stern. Das Fadenkreuz muss genau auf einem Stern liegen.');
      }
      IN.clear();
    }
    if (!wahl) return;
    const r = kurvenWahl(A, M.gew, wahl);
    if (r === 'ok' || r === 'fertig') { M.gew.push(wahl); AU.note(['C5', 'D5', 'E5', 'G5', 'A5', 'C6', 'D6', 'E6', 'G6'][Math.min(8, M.gew.length - 1)]); }
    if (r === 'fertig') { M.phase = 'ok'; M.t = 0; M.msg = null; AU.sfx('fund'); }
    else if (r === 'doppelt') this.kurvenMeldung('Diesen Stern hast du schon verbunden.');
    else if (r === 'reihe') this.kurvenMeldung(M.gew.length ? 'Der liegt auf der Bahn – aber es fehlt noch ein Stern dazwischen. Immer der Reihe nach, von links nach rechts.' : 'Der liegt auf der Bahn! Fang aber mit dem Stern ganz links an.');
    else if (r === 'falsch') {
      M.fehl++; M.tipp = true; AU.sfx('jaul');
      this.kurvenMeldung('Dieser Stern liegt nicht auf der Bahn. Rechne f(' + wahl[0] + ') noch einmal nach.');
    }
  },
});

Object.assign(UI, {
  kurven(G, M, time) {
    const c = R.ctx, p = Pen(c), P = M.raetsel, A = P.aufgaben[Math.min(M.round, P.aufgaben.length - 1)], W = VIEW_W, H = VIEW_H, B = KURVEN.BEREICH;
    const { LX, LY, LR, S } = KV, X = x => LX + x * S, Y = y => LY - y * S;
    p.r(0, 0, W, H, '#05060c');
    // Der Nachthimmel bleibt, wie er ist
    himmelBild(c, DATA.puzzles.sternbilder, { az: 0, alt: 40 }, time, { cx: LX, cy: LY, r: LR, k: 6, gefunden: {}, kreuz: false });
    c.save(); c.beginPath(); c.arc(LX, LY, LR - 2, 0, 6.2832); c.clip();
    // Koordinatensystem aus feinem Licht
    c.globalAlpha = 0.22;
    for (let i = -B; i <= B; i++) { p.r(X(i), Y(B) - 8, 1, 2 * B * S + 16, '#9ab8e8'); p.r(X(-B) - 8, Y(i), 2 * B * S + 16, 1, '#9ab8e8'); }
    c.globalAlpha = 0.75;
    p.r(X(-B) - 14, LY, 2 * B * S + 28, 1, '#cfe0ff'); p.r(LX, Y(B) - 14, 1, 2 * B * S + 28, '#cfe0ff');
    p.r(X(B) + 10, LY - 2, 4, 5, '#cfe0ff'); p.r(LX - 2, Y(B) - 14, 5, 4, '#cfe0ff');
    c.globalAlpha = 1;
    R.text('x', X(B) + 18, LY + 12, { size: 10, color: '#cfe0ff', align: 'center' }); R.text('y', LX + 10, Y(B) - 12, { size: 10, color: '#cfe0ff', align: 'center' });
    [-4, -2, 2, 4].forEach(i => { R.text(String(i), X(i), LY + 13, { size: 9, color: '#9ab8e8', align: 'center' }); R.text(String(i), LX - 9, Y(i) + 3, { size: 9, color: '#9ab8e8', align: 'right' }); });
    // Fertige Bahn: der ganze Graph leuchtet auf
    if (M.phase === 'ok' && P.aufgaben[M.round]) {
      const k = clamp(M.t / 1.2, 0, 1), F = KURVEN_GRAPH[A.graph];
      c.strokeStyle = 'rgba(255,214,110,0.9)'; c.lineWidth = 2; c.shadowColor = '#ffd36a'; c.shadowBlur = 8; c.beginPath();
      let auf = false;
      for (let x = -B; x <= -B + 2 * B * k; x += 0.02) { const y = F ? F(x) : NaN; if (!isFinite(y) || Math.abs(y) > B + 1) { auf = false; continue; } if (auf) c.lineTo(X(x), Y(y)); else { c.moveTo(X(x), Y(y)); auf = true; } }
      c.stroke(); c.shadowBlur = 0;
    }
    // Verbindungen
    c.strokeStyle = '#ffd36a'; c.lineWidth = 2; c.beginPath();
    M.gew.forEach((g, i) => { if (i) c.lineTo(X(g[0]), Y(g[1])); else c.moveTo(X(g[0]), Y(g[1])); }); c.stroke();
    // Sterne
    kurvenSterne(A).forEach(([x, y], i) => {
      const gew = M.gew.some(g => g[0] === x && g[1] === y), fl = 0.75 + 0.25 * Math.sin(time * 3 + i * 1.7);
      const g = c.createRadialGradient(X(x), Y(y), 0, X(x), Y(y), 9); g.addColorStop(0, gew ? 'rgba(255,220,120,0.9)' : 'rgba(220,235,255,' + (0.7 * fl).toFixed(2) + ')'); g.addColorStop(1, 'rgba(200,220,255,0)');
      c.fillStyle = g; c.fillRect(X(x) - 9, Y(y) - 9, 18, 18);
      p.r(X(x) - 1, Y(y) - 1, 3, 3, gew ? '#fff2b0' : '#ffffff'); p.px(X(x), Y(y) - 3, '#dfe8ff'); p.px(X(x), Y(y) + 3, '#dfe8ff'); p.px(X(x) - 3, Y(y), '#dfe8ff'); p.px(X(x) + 3, Y(y), '#dfe8ff');
    });
    // Fadenkreuz
    if (M.phase === 'wahl') {
      const cx = X(M.cur.x), cy = Y(M.cur.y), a = Math.floor(time * 3) % 2 ? 1 : 0.6;
      c.globalAlpha = a; c.strokeStyle = '#ffb04a'; c.lineWidth = 1.5; c.beginPath(); c.arc(cx, cy, 8, 0, 6.2832); c.stroke();
      p.r(cx - 13, cy, 5, 1, '#ffb04a'); p.r(cx + 9, cy, 5, 1, '#ffb04a'); p.r(cx, cy - 13, 1, 5, '#ffb04a'); p.r(cx, cy + 9, 1, 5, '#ffb04a'); c.globalAlpha = 1;
    }
    c.restore();
    c.strokeStyle = '#2a2230'; c.lineWidth = 6; c.beginPath(); c.arc(LX, LY, LR, 0, 6.2832); c.stroke();
    // Pergament mit der Aufgabe
    p.r(8, 10, 150, 336, '#d9c49a'); p.r(8, 10, 150, 2, '#f0e0b8'); p.r(8, 344, 150, 2, '#9a7a4a'); p.r(8, 10, 2, 336, '#b8a070'); p.r(156, 10, 2, 336, '#9a7a4a');
    const t = (s, y, o) => R.text(s, 83, y, Object.assign({ size: 10, align: 'center', color: '#3a2a1e', shadow: false }, o || {}));
    t('Sternwalds Bahnen', 30, { size: 12, serif: true, weight: 700 });
    t('Bahn ' + Math.min(M.round + 1, P.aufgaben.length) + ' von ' + P.aufgaben.length, 48, { color: '#6a5030' });
    t(A.name, 66, { size: 11, weight: 700 });
    p.r(20, 76, 126, 30, '#cdb688');
    t(A.f, 96, { size: 14, weight: 700, serif: true });
    R.wrap('Verbinde von links nach rechts alle Sterne, durch die der Graph geht.', 126, 10, 600).forEach((l, i) => t(l, 124 + i * 13, { color: '#5a4228' }));
    if (M.tipp) R.wrap('Tipp: ' + A.tipp, 126, 10, 600).forEach((l, i) => t(l, 176 + i * 13, { color: '#8a3a1e', weight: 600 }));
    for (let i = 0; i < P.aufgaben.length; i++) { const ok = i < M.round || (i === M.round && M.phase === 'ok'); p.r(26 + i * 20, 294, 12, 12, ok ? '#4f6b2a' : '#b8a070'); if (ok) R.text('✓', 32 + i * 20, 304, { size: 10, align: 'center', color: '#fff2b0', shadow: false, weight: 700 }); }
    t('Fadenkreuz bei (' + M.cur.x + ' | ' + M.cur.y + ')', 278, { color: '#5a4228', weight: 600 });
    t('◀▲▼▶ Fadenkreuz', 322, { size: 9, color: '#5a4228' });
    t('A: verbinden · B: zurück', 335, { size: 9, color: '#5a4228' });
    // Meldungen
    const msg = M.phase === 'ok' ? (M.round + 1 >= P.aufgaben.length ? 'Alle sechs Bahnen leuchten!' : 'Die Bahn leuchtet auf!') : M.msgT > 0 ? M.msg : null;
    if (msg) {
      const lines = R.wrap(msg, 330, 12, 600), y0 = lines.length > 1 ? 352 : 362;
      c.fillStyle = 'rgba(8,6,16,0.8)'; c.fillRect(LX - 172, y0 - 14, 344, lines.length * 16 + 8);
      lines.forEach((l, i) => R.text(l, LX, y0 + 2 + i * 16, { size: 12, align: 'center', color: M.phase === 'ok' ? '#b8f08a' : '#ffd36a', weight: 600 }));
    }
  },
});

