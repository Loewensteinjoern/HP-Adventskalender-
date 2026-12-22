// ===== Glutball (Q24): Darstellung und Steuerung. Regeln: src/core/glutball.js =====
const GBX = 16, GBY = 44;
const GLUT_NAMEN = ['Charly', 'Jörn', 'Finn', 'Lotte', 'Mats', 'Juna'], GLUT_LOOK = ['charly', 'joern', 'finn', 'lotte', 'mats', 'juna'];

// Fliegerbild einer Figur (nach rechts oder gespiegelt nach links)
SPR.flieger = function (look, links, fr) {
  const k = 'flieger_' + look + (links ? 'L' : 'R') + fr; if (this.cache[k]) return this.cache[k];
  // Die Schulauswahl trägt blaue Trikots, damit man die Mannschaften auf einen Blick unterscheidet
  const blau = GLUT_LOOK.indexOf(look) > 2, b = drawBesenflug(fr, blau ? Object.assign({}, LOOKS[look], { robe: '#2f62b4', robeD: '#1e4486', robeL: '#5a8ad8', trim: '#eef4ff' }) : LOOKS[look]); if (!links) return (this.cache[k] = b);
  const c = mkCanvas(b.width, b.height), g = c.getContext('2d'); g.translate(b.width, 0); g.scale(-1, 1); g.drawImage(b, 0, 0); return (this.cache[k] = c);
};

Object.assign(G, {
  // Fragt erst, ob Charly selbst mitfliegt. „Nur zuschauen“ zählt als gewonnen, damit niemand hängen bleibt.
  glutballStart(cfg, onWin) {
    const P = DATA.puzzles[cfg.raetsel], F = P.lenkFrage;
    this.frageStellen(F.titel, F.opts, r => {
      if (r === 0) {
        this.mini = { cfg, onWin, type: 'glutball', raetsel: P, abschnitt: 0, fehl: 0, versuch: 0, tafel: true };
        this.glutballDrittel(); this.mode = 'mini'; AU.playMusic('glutball'); AU.sfx('wusch'); return;
      }
      if (r === 1) { AU.sfx('wusch'); return DLG.show(this.lines(F.allein), () => onWin()); }
      this.say(P.abbruch);
    });
  },
  glutballDrittel() {
    const M = this.mini, h = glutHilfe(M.fehl);
    M.S = glutNeu(M.raetsel.drittel[M.abschnitt], 1 + Math.floor(Math.random() * 1e6), h);
    M.phase = 'bereit'; M.t = 0; M.acc = 0; M.hilfe = h < 1; M.meldung = null; M.meldT = 0; M.wackeln = 0; M.funken = []; M.jubel = 0; M.bot = glutBot(0.15); M.ruftT = -9;
  },
  glutballMeldung(text, col, dauer) { const M = this.mini; M.meldung = text; M.meldCol = col || '#ffffff'; M.meldT = dauer || 1.2; },
  glutballMusikAus() { AU.playMusic(DATA.maps[this.mapId].music); },
  updateGlutball(dt) {
    const M = this.mini, P = M.raetsel; M.t += dt; M.meldT = Math.max(0, M.meldT - dt); M.wackeln = Math.max(0, M.wackeln - dt); M.jubel = Math.max(0, M.jubel - dt);
    M.funken = M.funken.filter(f => (f.t += dt) < f.life); M.funken.forEach(f => { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 60 * dt; });
    if (IN.take('menu')) { this.glutballMusikAus(); return this.miniAbbruch(); }
    if (M.phase === 'bereit') {
      const a = IN.take('a') || this.miniBot; IN.clear();
      if (M.tafel) { if (a && M.t > 0.6) { M.tafel = false; M.t = 0; AU.sfx('blip'); } return; }
      const n = Math.floor(M.t / 0.7); if (n !== M.zahl) { M.zahl = n; if (n < 3) AU.sfx('blip'); }
      if (M.t > 2.1) { M.phase = 'spiel'; M.t = 0; M.zahl = -1; AU.sfx('akkord'); this.glutballMeldung('Los!', '#ffd36a', 0.8); } return;
    }
    if (M.phase !== 'spiel') {
      IN.clear(); if (M.t < 2.6) return;
      if (M.phase === 'aus') { M.versuch++; M.fehl++; return this.glutballDrittel(); }
      M.abschnitt++; M.fehl = 0; M.versuch = 0;
      if (M.abschnitt >= P.drittel.length) { this.glutballMusikAus(); return this.miniSieg(); }
      return this.glutballDrittel();
    }
    const S = M.S;
    let ein = { x: (IN.isDown('right') ? 1 : 0) - (IN.isDown('left') ? 1 : 0), y: (IN.isDown('down') ? 1 : 0) - (IN.isDown('up') ? 1 : 0), a: IN.take('a'), b: IN.take('b') };
    IN.clear(); M.acc += Math.min(dt, 0.1) * (this.miniTempo || 1); // miniTempo: Zeitraffer nur im Rauchtest
    while (M.acc >= GLUT.DT) {
      M.acc -= GLUT.DT; if (this.miniBot) ein = M.bot(S);
      const zuvor = S.baelle.map(b => ({ x: b.x, y: b.y, wert: b.wert }));
      for (const e of glutSchritt(S, GLUT.DT, ein)) this.glutballEreignis(e, zuvor);
      ein.a = false; ein.b = false;
      if (S.fertig) { M.phase = S.fertig === 'sieg' ? 'ok' : 'aus'; M.t = 0; AU.sfx(S.fertig === 'sieg' ? 'sieg' : 'kalt'); return; }
    }
  },
  glutballEreignis(e, zuvor) {
    const M = this.mini;
    if (e === 'tor0' || e === 'tor1') {
      const uns = e === 'tor0', x = uns ? GLUT.W : 0, b = zuvor.slice().sort((p, q) => Math.abs(p.x - x) - Math.abs(q.x - x))[0];
      AU.sfx(uns ? 'fund' : 'autsch'); M.jubel = uns ? 2 : M.jubel; M.wackeln = 0.25;
      this.glutballMeldung(uns ? (b.wert > 1 ? 'GOLDENES TOR! +2' : 'TOR!') : 'Tor für die Schulauswahl', uns ? '#ffd36a' : '#9ad0ff', 1.4);
      for (let i = 0; i < 40; i++) { const a = Math.random() * 6.283, v = 40 + Math.random() * 120; M.funken.push({ x: x + (uns ? -4 : 4), y: b.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, t: 0, life: 0.6 + Math.random() * 0.7, col: ['#ffd36a', '#ff8a2a', '#fff2b0'][i % 3] }); }
    } else if (e === 'wurf') AU.sfx('schneeball');
    else if (e === 'pass') AU.sfx('hupf');
    else if (e === 'fang') AU.sfx('spur');
    else if (e === 'klau0') { AU.sfx('duck'); this.glutballMeldung('Stibitzt!', '#b8f08a', 0.8); }
    else if (e === 'klau1') { AU.sfx('platsch'); this.glutballMeldung('Ball weg!', '#ffb49a', 0.8); }
    else if (e === 'ruf') { AU.sfx('blip'); M.ruftT = this.time; }
    else if (e === 'parade1' || e === 'parade0') { AU.sfx('stoss'); this.glutballMeldung(e === 'parade1' ? 'Juna hält!' : 'Finn hält!', e === 'parade1' ? '#9ad0ff' : '#b8f08a', 0.9); }
    else if (e === 'verlaengerung') { AU.sfx('turmschlag'); this.glutballMeldung('Gleichstand – das nächste Tor entscheidet!', '#ffd36a', 2.4); }
  },
});

Object.assign(UI, {
  glutball(G, M, time) {
    const c = R.ctx, p = Pen(c), P = M.raetsel, S = M.S, W = VIEW_W, H = VIEW_H, A = P.drittel[M.abschnitt], FW = GLUT.W, FH = GLUT.H;
    const X = x => Math.round(GBX + x), Y = y => Math.round(GBY + y);
    c.save(); if (M.wackeln > 0) c.translate(Math.round(Math.sin(time * 80) * 2), 0);
    // Abendhimmel, Sterne, Schlossmauern
    p.vgrad(-4, 0, W + 8, 300, '#141a44', '#5a4a7e', 9);
    for (let i = 0; i < 46; i++) if (Math.floor(time * 1.4 + i * 0.7) % 11) p.px((i * 137 + 31) % W, 40 + (i * 71) % 130, i % 3 ? '#cfd8f0' : '#ffffff');
    const mauer = '#2c2a50', mauerL = '#3a3866';
    for (let i = 0; i < 5; i++) { const x = [18, 96, 214, 342, 448][i], h = [96, 70, 124, 78, 104][i], b = [42, 34, 56, 36, 46][i]; p.r(x, 276 - h, b, h, mauer); p.r(x, 276 - h, 3, h, mauerL); for (let k = 0; k < b; k += 10) p.r(x + k, 272 - h, 6, 5, mauer);
      for (let k = 0; k < b / 2; k++) p.r(x + k, 272 - h - k, b - k * 2, 1, i % 2 ? '#3e2f5a' : '#46325e');
      for (let k = 0; k < 3; k++) p.r(x + 8 + (k * 13) % (b - 12), 290 - h + k * 16, 4, 7, Math.floor(time * 2 + i * 3 + k) % 9 ? '#ffcf6a' : '#c8923a'); }
    p.r(-4, 240, W + 8, 40, '#34325c'); for (let x = 0; x < W; x += 14) p.r(x, 235, 8, 6, '#34325c'); p.r(-4, 240, W + 8, 2, '#4c4a7c');
    for (let x = 10; x < W; x += 58) { p.r(x, 252, 6, 10, '#ffcf6a'); p.r(x - 1, 250, 8, 2, '#5a5890'); }
    // Lichterkette über dem Feld
    for (let x = 0; x < W; x += 16) { const y = 42 + Math.round(Math.abs(Math.sin(x / 64 * Math.PI)) * 6); p.px(x, y, '#6a4a2a'); p.r(x - 1, y + 1, 3, 3, ['#ffd36a', '#ff8a5a', '#8ad0ff', '#a8f08a'][(x / 16) % 4]); }
    // Boden und Zuschauer
    p.r(-4, 276, W + 8, H - 276, '#c8d8ee'); p.r(-4, 276, W + 8, 3, '#eef6ff');
    const haus = ['bernfuchs', 'eisvogel', 'tannenhirsch', 'sternbaer'], haut = ['#f2cdb0', '#d8a882', '#a87454', '#f6d6c0'], haar = ['#3a2418', '#c0542a', '#e8cc78', '#1e1a22', '#8a7a68'];
    for (let r = 0; r < 3; r++) for (let i = 0; i < 26; i++) {
      const h = HAUS[haus[(i + r * 2) % 4]], x = 8 + i * 20 + r * 9, hop = M.jubel > 0 ? Math.round(Math.abs(Math.sin(time * 9 + i * 1.7)) * 5) : (Math.floor(time * 2 + i * 5 + r) % 13 ? 0 : 1), y = 298 + r * 22 - hop;
      p.r(x - 6, y + 6, 13, 18, h.a || h.b); p.r(x - 6, y + 6, 13, 3, h.b); p.circ(x, y, 5, haut[(i * 3 + r) % 4]); p.ell(x, y - 3, 6, 3, haar[(i * 2 + r) % 5]);
      p.px(x - 2, y, '#2a1a14'); p.px(x + 2, y, '#2a1a14');
      if (M.jubel > 0 && i % 2) { p.r(x - 9, y - 6, 3, 9, h.a || h.b); p.r(x + 7, y - 6, 3, 9, h.a || h.b); }
    }
    // Mittellinie und Torräume aus schwebenden Funken
    c.globalAlpha = 0.4; for (let y = 4; y < FH; y += 12) { p.r(X(FW / 2), Y(y), 2, 4, '#ffe6a0'); p.r(X(GLUT.RAUM - 14), Y(y), 1, 3, '#b8f08a'); p.r(X(FW - GLUT.RAUM + 14), Y(y), 1, 3, '#9ad0ff'); } c.globalAlpha = 1;
    // Tore: Feuerringe am Bildrand
    [0, 1].forEach(s => {
      const x = s ? X(FW) : X(0), y = Y(FH / 2), h = GLUT.TOR, col = s ? '#6ac0ff' : '#a8e06a', g = c.createRadialGradient(x, y, 4, x, y, h + 14);
      g.addColorStop(0, s ? 'rgba(120,200,255,0.42)' : 'rgba(170,230,110,0.42)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - 40, y - h - 20, 80, h * 2 + 40);
      for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283, rx = 11; p.r(x + Math.cos(a) * rx - 2, y + Math.sin(a) * h - 2, 4, 4, i % 2 ? '#e8b84a' : '#b8842a'); if ((i + Math.floor(time * 10)) % 5 === 0) p.r(x + Math.cos(a) * rx - 1, y + Math.sin(a) * h - 4, 2, 3, col); }
      p.r(x - 2, y + h, 4, 278 - y - h, '#8a6a3a');
    });
    // Zielhilfe: gestrichelte Linie zur gewählten Ecke, wenn Charly den Ball hat
    const C = S.spieler[0], cb = glutTraegt(S, 0), da = M.phase === 'spiel';
    if (cb && da) { const e = IN.isDown('up') ? -1 : IN.isDown('down') ? 1 : 0, z = glutZiel(C, e); for (let k = 0.12; k < 1; k += 0.07) p.r(X(C.x + (z.x - C.x) * k), Y(C.y + (z.y - C.y) * k), 2, 2, 'rgba(255,230,150,' + (0.7 - k * 0.4).toFixed(2) + ')'); p.circ(X(z.x) - 4, Y(z.y), 3, '#fff2b0'); }
    // Flieger
    S.spieler.map((q, i) => [q, i]).sort((a, b) => a[0].y - b[0].y).forEach(([q, i]) => {
      const bob = Math.round(Math.sin(time * 5 + i * 1.3) * 1.5), x = X(q.x), y = Y(q.y) + bob, team = q.team ? '#6ac0ff' : '#a8e06a';
      p.ell(x, 279, 14, 3, 'rgba(40,60,100,0.25)');
      if (i === 0) { p.ell(x, y + 17, 17, 4, 'rgba(255,211,106,0.55)'); }
      if (q.starr > 0 && i !== 0) c.globalAlpha = 0.65;
      c.drawImage(SPR.flieger(GLUT_LOOK[i], q.dir < 0, Math.floor(time * 8 + i) % 2), x - 26, y - 22); c.globalAlpha = 1;
      if (i === 0) { const m = y - 31 + Math.round(Math.sin(time * 6) * 1.5); for (let k = 0; k < 5; k++) p.r(x - 5 + k, m + k, 11 - k * 2, 1, '#ffd36a'); }
      else R.text(GLUT_NAMEN[i], x, y - 24, { size: 9, align: 'center', weight: 700, color: team });
      if (q.starr > 0) for (let k = 0; k < 3; k++) { const a = time * 7 + k * 2.1; p.r(x + Math.cos(a) * 12, y - 20 + Math.sin(a) * 4, 2, 2, '#fff2b0'); }
      if (i > 2 && !cb && glutTraegt(S, i) && glutAbstand(q, C) < GLUT.GRIFF && da) R.text('A!', x, y - 34, { size: 13, align: 'center', weight: 700, color: '#ffd36a' });
    });
    if (time - M.ruftT < 0.8) R.text('Hier!', X(C.x), Y(C.y) - 38, { size: 12, align: 'center', weight: 700, color: '#ffffff' });
    // Glutbälle
    S.baelle.forEach(b => {
      const x = X(b.x), y = Y(b.y), gold = b.wert > 1, k = b.warte > 0 ? clamp(1 - b.warte / 0.6, 0, 1) : 1; if (k <= 0) return;
      const r = (gold ? 24 : 20) * k, g = c.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, gold ? 'rgba(255,240,150,0.95)' : 'rgba(255,170,80,0.9)'); g.addColorStop(1, 'rgba(255,120,30,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
      if (b.wer < 0 && b.warte <= 0) for (let j = 1; j < 5; j++) p.circ(x - b.vx * j * 0.014, y - b.vy * j * 0.014, Math.max(1, 4 - j), gold ? 'rgba(255,230,120,0.4)' : 'rgba(255,140,50,0.4)');
      p.circ(x, y, Math.max(1, Math.round(6 * k)), gold ? '#ffd036' : '#ff7a24'); p.circ(x - 1, y - 1, Math.max(1, Math.round(4 * k)), gold ? '#fff0a0' : '#ffc05a'); p.r(x - 3, y - 3, 2, 2, '#ffffff');
      if (gold) { const a = time * 4; p.r(x + Math.cos(a) * 10, y + Math.sin(a) * 10, 2, 2, '#fff6c8'); p.r(x - Math.cos(a) * 10, y - Math.sin(a) * 10, 2, 2, '#fff6c8'); }
    });
    M.funken.forEach(f => { c.globalAlpha = 1 - f.t / f.life; p.r(X(f.x), Y(f.y), 3, 3, f.col); }); c.globalAlpha = 1;
    for (let i = 0; i < 34; i++) { const fx = (((i * 89 + Math.sin(time * 0.6 + i) * 14) % W) + W) % W, fy = (i * 53 + time * (16 + (i % 5) * 6)) % 290; p.r(fx, fy, i % 4 ? 1 : 2, i % 4 ? 1 : 2, i % 2 ? '#ffe6a0' : '#ffd36a'); }
    c.restore();
    // Anzeigetafel
    c.fillStyle = 'rgba(10,14,30,0.82)'; c.fillRect(0, 0, W, 38);
    R.text('Drittel ' + (M.abschnitt + 1) + ' von ' + P.drittel.length + ' · ' + A.name, 12, 25, { size: 13, weight: 700, color: '#ffd36a', serif: true });
    R.text('Bernfuchs', W / 2 - 30 + 24, 25, { size: 12, weight: 700, align: 'right', color: '#a8e06a' }); R.text(S.tore[0] + ' : ' + S.tore[1], W / 2 + 24, 27, { size: 19, weight: 700, align: 'center', color: '#ffffff' });
    R.text('Schulauswahl', W / 2 + 54, 25, { size: 12, weight: 700, color: '#6ac0ff' });
    const rest = Math.max(0, Math.ceil(S.dauer - S.t)); R.text(S.verl ? 'nächstes Tor!' : rest + ' s', W - 12, 25, { size: 13, weight: 700, align: 'right', color: rest <= 10 ? '#ffb04a' : '#e8ecf8' });
    this.schmalleiste(cb ? 'A: Wurf aufs Tor (▲▼ gehalten: Ecke)  ·  B: Pass' : 'Ball berühren = fangen  ·  A: Gegner den Ball abluchsen  ·  B: „Hier!“ rufen', cb ? '#ffd36a' : '#e8ecf8');
    if (M.meldT > 0) { c.globalAlpha = Math.min(1, M.meldT * 3); R.text(M.meldung, W / 2, 72, { size: M.meldung.length > 24 ? 17 : 25, weight: 700, align: 'center', color: M.meldCol, serif: true, shadowCol: '#1a1024' }); c.globalAlpha = 1; }
    if (M.phase === 'spiel') return;
    if (M.phase === 'bereit' && !M.tafel) {
      c.fillStyle = 'rgba(10,14,30,0.6)'; c.fillRect(0, 84, W, 104);
      R.text(M.versuch ? 'Drittel ' + (M.abschnitt + 1) + ' – noch einmal!' : A.ansage, W / 2, 108, { size: 16, weight: 700, align: 'center', color: '#ffffff', serif: true });
      if (M.hilfe) R.text('Die Schulauswahl wird langsam müde.', W / 2, 128, { size: 12, weight: 700, align: 'center', color: '#b8f08a' });
      return R.text(String(3 - Math.min(2, Math.floor(M.t / 0.7))), W / 2, 176, { size: 44, weight: 700, align: 'center', color: '#ffd36a', serif: true });
    }
    if (M.phase === 'bereit') R.panel(30, 86, 452, 196); else R.panel(70, 86, 372, 92);
    if (M.phase === 'bereit') {
      R.text(P.titel, W / 2, 114, { size: 19, weight: 700, align: 'center', color: '#ffd36a', serif: true });
      P.regeln.forEach((z, i) => R.text(z, 48, 140 + i * 19, { size: 12, color: '#f4ead8' }));
      return R.text('A: Anpfiff', W / 2, 268, { size: 14, weight: 700, align: 'center', color: Math.floor(time * 2) % 2 ? '#ffd36a' : '#fff2c0' });
    }
    const ok = M.phase === 'ok', ende = ok && M.abschnitt + 1 >= P.drittel.length;
    R.text(ende ? 'Bernfuchs gewinnt!' : ok ? 'Drittel gewonnen!' : 'Knapp daneben!', W / 2, 122, { size: 22, weight: 700, align: 'center', color: ok ? '#ffd36a' : '#9ad0ff', serif: true });
    R.text(ok ? S.tore[0] + ' zu ' + S.tore[1] + (ende ? ' im letzten Drittel. Der Hof tobt!' : ' – weiter geht’s!') : S.tore[0] + ' zu ' + S.tore[1] + '. Nur dieses Drittel wird wiederholt.', W / 2, 150, { size: 13, align: 'center', color: '#f4ead8' });
  },
});
