// ===== Eisstock am Spiegelsee (N12): Charly gegen Diego. Physik und Diegos Würfe: src/core/eisstock.js =====
// Erst pendelt die Richtung (A hält sie fest), dann pendelt die Kraft (A wirft). Diego schiebt seine Stöcke mit der Nase.
const EIS_X0 = 256, EIS_Y0 = 346;

Object.assign(G, {
  eisNeuePartie() {
    const M = this.mini;
    M.S = eisNeu(); M.rnd = eisZufall(Math.floor(Math.random() * 1e9) + 1);
    M.phase = 'start'; M.t = 0; M.acc = 0; M.anzeige = null; M.ende = null;
  },
  eisDiegoStreu() {
    const M = this.mini, s = M.raetsel.diego, k = M.verloren >= 2 ? 1.5 : 1;   // nach zwei verlorenen Partien wird Diego übermütig
    return { winkel: s.winkel * k, kraft: s.kraft * k };
  },
  eisNaechster() {
    const M = this.mini;
    M.t = 0;
    if (eisWer(M.S) === 0) { M.phase = 'zielen'; M.t0 = this.time; }
    else { M.phase = 'diego'; M.plan = eisPlan(M.S, 1, M.rnd, this.eisDiegoStreu()); }
  },
  updateEisstock(dt) {
    const M = this.mini, S = M.S;
    if (IN.take('menu')) { this.mini = null; this.mode = 'play'; this.say('eisstock_abbruch'); return; }
    M.t += dt;
    const a = IN.take('a');
    IN.clear();
    if (M.phase === 'start') { if (M.t > 2.4 || a) this.eisNaechster(); return; }
    if (M.phase === 'zielen') {
      M.winkel = EIS.WINKEL * Math.sin(M.t * Math.PI * 2 / 2.4);
      if (this.miniBot) { const w = eisPlan(S, 0, M.rnd, { winkel: 0.01, kraft: 0.02 }); M.winkel = w.winkel; M.kraft = w.kraft; this.eisWerfen(0); return; }
      if (a) { M.phase = 'kraft'; M.t = 0; AU.sfx('blip'); }
      return;
    }
    if (M.phase === 'kraft') {
      const k = (M.t / 0.75) % 2; M.kraft = k < 1 ? k : 2 - k;
      if (a) this.eisWerfen(0);
      return;
    }
    if (M.phase === 'diego') {
      // Diego peilt mit der Nase, wackelt kurz hin und her – dann schiebt er
      M.winkel = M.plan.winkel + Math.sin(M.t * 9) * 0.05 * Math.max(0, 1 - M.t / 1.2);
      if (M.t > (this.miniBot ? 0.3 : 1.5)) { M.winkel = M.plan.winkel; M.kraft = M.plan.kraft; this.eisWerfen(1); }
      return;
    }
    if (M.phase === 'rollen') {
      M.acc += Math.min(dt, 0.1);
      let klack = 0;
      while (M.acc >= EIS.DT) { M.acc -= EIS.DT; klack += eisSchritt(S, EIS.DT); }
      if (klack) AU.sfx('stoss');
      S.steine.forEach(s => { if (s.aus && !s.platsch) { s.platsch = true; AU.sfx('puff'); } });
      if (eisRuht(S)) {
        if (eisKehreFertig(S)) {
          M.anzeige = { steine: S.steine.map(x => Object.assign({}, x)), daube: Object.assign({}, S.daube) };
          M.ende = eisAbrechnen(S); M.erg = S.ergebnisse[S.ergebnisse.length - 1];
          M.phase = 'wertung'; M.t = 0; AU.sfx(M.erg.wer === 0 ? 'spur' : M.erg.wer === 1 ? 'wuff' : 'zurueck');
        } else this.eisNaechster();
      }
      return;
    }
    if (M.phase === 'wertung') {
      if (M.t > 3 || (a && M.t > 0.8)) {
        M.anzeige = null;
        if (M.ende === 'sieg') { M.phase = 'sieg'; M.t = 0; AU.sfx('fund'); }
        else if (M.ende === 'niederlage') { M.phase = 'verloren'; M.t = 0; M.verloren++; AU.sfx('wuff'); }
        else this.eisNaechster();
      }
      return;
    }
    if (M.phase === 'sieg' && M.t > 2.6) { const cb = M.onWin; this.mini = null; this.mode = 'play'; cb(); return; }
    if (M.phase === 'verloren' && M.t > 1 && (a || this.miniBot)) this.eisNeuePartie();
  },
  eisWerfen(wer) {
    const M = this.mini;
    eisWurf(M.S, wer, M.winkel, M.kraft);
    M.phase = 'rollen'; M.t = 0; M.acc = 0; AU.sfx(wer ? 'schnueffeln' : 'wusch');
  },
});

Object.assign(UI, {
  eisstock(G, M, time) {
    const c = R.ctx, p = Pen(c), S = M.S, W = VIEW_W, H = VIEW_H, X0 = EIS_X0, Y0 = EIS_Y0, BR = EIS.BREIT;
    const sx = x => Math.round(X0 + x), sy = y => Math.round(Y0 - y);
    // Schnee rundherum, Tannen am Rand
    p.vgrad(0, 0, W, H, '#c8d8f0', '#eef4fc', 6);
    for (let i = 0; i < 7; i++) { const tx = i % 2 ? 22 + (i * 13) % 30 : W - 40 - (i * 17) % 30, ty = 60 + i * 44;
      for (let k = 0; k < 4; k++) { const w = 26 - k * 6; p.r(tx - w / 2, ty - k * 9, w, 9, k % 2 ? '#1c3528' : '#22402f'); p.r(tx - w / 2 + 2, ty - k * 9, w - 4, 2, '#f4f8ff'); } }
    // Eisbahn mit Schneewällen
    p.r(X0 - BR - 8, sy(EIS.LAENGE) - 6, 2 * BR + 16, EIS.LAENGE + 20, '#f8fbff');
    p.vgrad(X0 - BR, sy(EIS.LAENGE), 2 * BR, EIS.LAENGE + 8, '#a8d0f4', '#d6ebff', 6);
    for (let i = 0; i < 26; i++) { const x = X0 - BR + 6 + (i * 53) % (2 * BR - 30), y = sy(EIS.LAENGE) + 10 + (i * 97) % (EIS.LAENGE - 10); p.r(x, y, 10 + (i % 4) * 5, 1, 'rgba(255,255,255,0.6)'); }
    p.r(X0 - BR - 2, sy(EIS.LAENGE), 2, EIS.LAENGE + 8, '#ffffff'); p.r(X0 + BR, sy(EIS.LAENGE), 2, EIS.LAENGE + 8, '#ffffff');
    p.r(X0 - BR, sy(EIS.R) + 12, 2 * BR, 2, '#e05a4a');                                       // Abwurflinie
    // Zielringe um den Platz der Daube (zur Orientierung)
    [44, 28, 14].forEach((r, i) => { c.strokeStyle = ['rgba(60,110,190,0.35)', 'rgba(200,70,60,0.35)', 'rgba(60,110,190,0.45)'][i]; c.lineWidth = 2; c.beginPath(); c.arc(sx(0), sy(EIS.DAUBE_Y), r, 0, 6.283); c.stroke(); });
    // Moosbrunn und Mailo schauen zu
    c.drawImage(SPR.get('moosbrunn', 'right', 0), 62, 170); c.drawImage(SPR.get('mailo', 'right', Math.floor(time * 2) % 2), 70, 214);
    // Daube und Stöcke
    const zeige = M.anzeige || S;
    const D = zeige.daube;
    p.circ(sx(D.x), sy(D.y) + 1, EIS.RD, '#3a2412'); p.circ(sx(D.x), sy(D.y), EIS.RD, '#a8743a'); p.circ(sx(D.x) - 1, sy(D.y) - 1, 3, '#c8945a');
    zeige.steine.forEach(s => {
      if (s.aus) return;
      const x = sx(s.x), y = sy(s.y), haupt = s.wer ? '#4a7ad0' : '#e09a2c', rand = s.wer ? '#24407a' : '#8a5a1a';
      p.circ(x + 1, y + 2, EIS.R, 'rgba(30,50,90,0.25)'); p.circ(x, y, EIS.R, rand); p.circ(x, y, EIS.R - 2, haupt); p.circ(x - 2, y - 2, 4, shade(haupt, 0.3));
      p.r(x - 1, y - 6, 3, 9, rand);
      if (s.wer) { p.px(x - 4, y + 3, '#ffffff'); p.px(x + 4, y + 3, '#ffffff'); }   // Pfotenabdruck auf Diegos Stöcken
    });
    // Beste Stöcke markieren, während gewertet wird
    if (M.phase === 'wertung' && M.erg && M.erg.wer >= 0) {
      const im = M.anzeige.steine.filter(s => !s.aus).map(s => ({ s, d: Math.hypot(s.x - D.x, s.y - D.y) })).sort((a, b) => a.d - b.d).slice(0, M.erg.punkte);
      im.forEach(({ s }) => { if (Math.floor(time * 4) % 2) { c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.beginPath(); c.arc(sx(s.x), sy(s.y), EIS.R + 3, 0, 6.283); c.stroke(); } });
    }
    // Werfer: Charly links an der Linie, Diego rechts (beim Schieben vorn)
    const dWirft = M.phase === 'diego', cWirft = M.phase === 'zielen' || M.phase === 'kraft';
    c.drawImage(SPR.get('charly', 'up', cWirft ? Math.floor(time * 3) % 2 : 0), X0 - 64, Y0 - 20);
    c.drawImage(SPR.get('diego', dWirft ? 'up' : 'left', Math.floor(time * 4) % 2), dWirft ? X0 - 16 : X0 + 34, Y0 - 8);
    // Zielhilfe: gepunktete Linie in Wurfrichtung, Kraftbalken
    if (cWirft || dWirft) {
      const wk = M.winkel || 0, len = M.phase === 'kraft' ? 70 + 150 * M.kraft : 120;
      for (let i = 14; i < len; i += 8) p.r(sx(Math.sin(wk) * i) - 1, sy(EIS.R + Math.cos(wk) * i) - 1, 3, 3, dWirft ? 'rgba(40,70,150,0.7)' : 'rgba(200,110,20,0.85)');
      if (!dWirft) { p.circ(sx(0), sy(EIS.R), EIS.R, '#8a5a1a'); p.circ(sx(0), sy(EIS.R), EIS.R - 2, '#e09a2c'); }
      else { p.circ(sx(0), sy(EIS.R), EIS.R, '#24407a'); p.circ(sx(0), sy(EIS.R), EIS.R - 2, '#4a7ad0'); }
    }
    if (M.phase === 'kraft') {
      const bx = X0 + BR + 22, by = 140, bh = 160;
      p.r(bx - 2, by - 2, 16, bh + 4, '#24160f'); p.vgrad(bx, by, 12, bh, '#e0384a', '#6ac06a', 5);
      p.r(bx - 6, by + bh - Math.round(bh * M.kraft) - 1, 24, 3, '#ffffff');
      R.text('Kraft', bx + 6, by + bh + 16, { size: 11, align: 'center', color: '#24324a', weight: 700 });
    }
    // Anzeige oben: Kehre, Punkte, übrige Stöcke
    c.fillStyle = 'rgba(10,14,30,0.76)'; c.fillRect(0, 0, W, 34);
    R.text('Eisstock · Kehre ' + Math.min(S.kehre + 1, Math.max(EIS.KEHREN, S.kehre + 1)) + (S.kehre >= EIS.KEHREN ? ' (Zusatzkehre)' : ' von ' + EIS.KEHREN), 12, 23, { size: 14, weight: 700, color: '#ffd36a', serif: true });
    R.text('Charly ' + S.punkte[0] + ' : ' + S.punkte[1] + ' Diego', W - 12, 23, { size: 14, weight: 700, align: 'right', color: '#ffffff' });
    const rest = n => Math.max(0, EIS.STOECKE - Math.ceil((S.wurf - n) / 2));
    for (let i = 0; i < rest(0); i++) p.circ(X0 - BR - 30, Y0 - 16 - i * 22, 7, '#e09a2c');
    for (let i = 0; i < rest(1); i++) p.circ(X0 + BR + 30, Y0 - 16 - i * 22, 7, '#4a7ad0');
    c.fillStyle = 'rgba(10,14,30,0.62)'; c.fillRect(0, H - 22, W, 22);
    const hilfe = M.phase === 'zielen' ? 'A: Richtung festhalten' : M.phase === 'kraft' ? 'A: werfen – je höher der Balken, desto weiter' : M.phase === 'verloren' ? 'A: Revanche' : '';
    R.text((hilfe ? hilfe + '  ·  ' : '') + 'Menü: aufhören', W / 2, H - 7, { size: 11, align: 'center', color: '#e8ecf8' });
    const gross = (t, y, col) => R.text(t, W / 2, y, { size: 22, weight: 700, align: 'center', color: col || '#ffffff', serif: true });
    const klein = (t, y, col) => R.text(t, W / 2, y, { size: 13, weight: 700, align: 'center', color: col || '#ffffff' });
    const kasten = (y, h) => { c.fillStyle = 'rgba(10,14,30,0.7)'; c.fillRect(W / 2 - 200, y, 400, h); };
    if (M.phase === 'start') { kasten(120, 78); gross('Charly gegen Diego', 150); klein('Wessen Stock näher an der Daube liegt, gewinnt die Kehre.', 176); }
    if (M.phase === 'wertung') {
      kasten(236, 64);
      const e = M.erg;
      gross(e.wer === 0 ? 'Kehre für Charly! +' + e.punkte : e.wer === 1 ? 'Kehre für Diego! +' + e.punkte : 'Kein Stock im Spiel', 266, e.wer === 0 ? '#ffd36a' : e.wer === 1 ? '#9cc4ff' : '#ffffff');
      klein('Stand: ' + S.punkte[0] + ' : ' + S.punkte[1], 288);
    }
    if (M.phase === 'sieg') { kasten(236, 64); gross('Charly gewinnt ' + S.punkte[0] + ' : ' + S.punkte[1] + '!', 266, '#b8f08a'); klein('Diego wedelt trotzdem begeistert mit dem Schwanz.', 288); }
    if (M.phase === 'verloren') { kasten(236, 64); gross('Diego gewinnt ' + S.punkte[1] + ' : ' + S.punkte[0] + '!', 266, '#9cc4ff'); klein('Er will sofort noch mal. Drück A für die Revanche.', 288); }
  },
});
