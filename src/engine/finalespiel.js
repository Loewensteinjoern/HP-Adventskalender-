// ===== Q24: Das ganze Lied und Phoenix Hiemis – Darstellung und Steuerung. Regeln: src/core/finale.js =====
// Wer in welcher Strophe dazukommt: Skarn in der fünften, dort steht sein Name im Lied
const LIED_CHOR = [['charly'], ['joern'], ['raureif_frei'], ['diego', 'mailo'], ['skarn'], ['pit', 'lotte']];
Object.assign(G, {
  // --- Das ganze Phönixlied ---
  finalliedStart(cfg, onWin) {
    const P = DATA.puzzles[cfg.raetsel];
    this.mini = { cfg, onWin, type: 'finallied', raetsel: P, round: clamp(this.save.flags.q24_strophe || 0, 0, 5), sel: 0, fehl: 0, phase: 'wahl', t: 0 };
    this.mini.S = finalNeu(DATA.lied, P, this.mini.round, Math.random); this.mode = 'mini'; AU.melodie(DATA.lied.melodie[0], DATA.lied.takt);
    if (cfg.singen) { this.mini.phase = 'singen'; this.mini.zeile = -1; }
  },
  updateFinallied(dt) {
    const M = this.mini, P = M.raetsel, L = DATA.lied, S = M.S; M.t += dt;
    if (IN.take('menu')) return this.miniAbbruch();
    if (M.phase === 'bruch') { IN.clear(); if (M.t > 1.5) { M.phase = 'wahl'; M.t = 0; M.sel = 0; } return; }
    if (M.phase === 'strophe') {
      IN.clear(); if (M.t < 2.4) return;
      M.round++; this.save.flags.q24_strophe = M.round; this.persist(); M.fehl = 0; M.sel = 0; M.t = 0;
      if (M.round * 4 >= L.zeilen.length) { M.phase = 'singen'; M.zeile = -1; return; }
      M.S = finalNeu(L, P, M.round, Math.random); M.phase = 'wahl'; return;
    }
    if (M.phase === 'singen') {
      // Alle singen das ganze Lied; A springt eine Strophe weiter
      const dauer = L.melodie[0].length * L.takt + 0.25;
      if (IN.take('a') && M.zeile >= 0) { M.zeile = Math.min(L.zeilen.length, (Math.floor(M.zeile / 4) + 1) * 4) - 1; M.t = dauer; }
      IN.clear();
      if (M.zeile < 0 ? M.t > 1.2 : M.t >= dauer) { M.zeile++; M.t = 0; if (M.zeile >= L.zeilen.length) { M.phase = 'fertig'; AU.sfx('akkord'); return; } AU.melodie(L.melodie[M.zeile % 4], L.takt); }
      return;
    }
    if (M.phase === 'fertig') { IN.clear(); if (M.t > 1.8) { delete this.save.flags.q24_strophe; this.miniSieg(); } return; }
    const W = finalWahl(P, S); let wahl = null;
    if (this.miniBot) { IN.clear(); if (M.t > 0.2) wahl = S.eigen[S.k]; }
    else {
      if (IN.take('up')) { M.sel = (M.sel + W.length - 1) % W.length; AU.sfx('blip'); }
      if (IN.take('down')) { M.sel = (M.sel + 1) % W.length; AU.sfx('blip'); }
      if (IN.take('a')) wahl = W[M.sel];
      IN.clear();
    }
    if (wahl === null) return;
    const zeile = S.k, r = finalSinge(P, S, wahl); M.t = 0;
    if (r === 'falsch') { M.fehl++; M.phase = 'bruch'; M.bis = zeile; AU.sfx('jaul'); return; }
    AU.melodie(L.melodie[zeile], L.takt); M.sel = 0; if (r === 'strophe') M.phase = 'strophe';
  },
  // Nur im Testmodus an Tag 24 (Wunsch Jörn): fünfmal A am Kamin springt direkt zum gesungenen Lied
  liedAbkuerzung() {
    const s = this.save; if (this.testDay !== 24 || s.tag !== 24 || (this.tagesAufgabeFertig() && !s.tagEnde)) return false;
    this.kaminTipp = (this.kaminTipp || 0) + 1; const rest = 5 - this.kaminTipp;
    if (rest > 0) { this.banner('Test-Abkürzung zum Lied: noch ' + rest + '-mal A'); AU.sfx('blip'); this.next(); return true; }
    this.kaminTipp = 0;
    Object.keys(s.flags).forEach(f => { if (/^q24_/.test(f)) delete s.flags[f]; }); delete s.flags.schnee24_da;
    ['q24_auftakt', 'q24_mailo', 'q24_innenhof', 'q24_glutball', 'q24_vorhof', 'q24_innentor', 'q24_funke_nest', 'q24_nest'].forEach(f => { s.flags[f] = true; });
    s.done = s.done.filter(q => q !== 'Q24'); s.tagEnde = false; s.followers = ['joern', 'diego', 'mailo'];
    this.enterMap('heiligtum', 8, 6, 'up'); this.persist();
    const t = DATA.maps.heiligtum.objects.find(o => o.type === 'heiligtumsnest' && o.v === 'funke').talk[0];
    this.startMini(Object.assign({ singen: true }, t.minigame), () => this.runTalk(t.win)); return true;
  },
  // --- Phoenix Hiemis ---
  phoenixrufStart(cfg, onWin) {
    this.mini = { cfg, onWin, type: 'phoenixruf', raetsel: DATA.puzzles[cfg.raetsel], round: 0, phase: 'atem', t: -0.8, fehl: 0, msg: null };
    this.mode = 'mini'; AU.sfx('zauber');
  },
  updatePhoenixruf(dt) {
    const M = this.mini, P = M.raetsel; M.t += dt;
    if (IN.take('menu')) return this.miniAbbruch();
    if (M.phase === 'ok') {
      IN.clear(); if (M.t < 1.5) return; M.round++; M.msg = null;
      if (M.round >= P.runden.length) return this.miniSieg();
      M.phase = 'atem'; M.t = -0.5; return;
    }
    if (M.phase === 'daneben') { IN.clear(); if (M.t > 1.1) { M.phase = 'atem'; M.t = -0.3; } return; }
    const A = P.runden[M.round], druck = this.miniBot ? rufHelle(A, M.t) > 0.96 : IN.take('a'); IN.clear();
    if (!druck || M.t < 0) return;
    if (rufTrifft(A, M.t)) { M.phase = 'ok'; M.t = 0; M.msg = P.worte[M.round]; AU.sfx(M.round + 1 >= P.runden.length ? 'sieg' : 'akkord'); }
    else { M.fehl++; M.phase = 'daneben'; M.halb = rufHelle(A, M.t) > 0.35; M.t = 0; AU.sfx('puff'); }
  },
});

Object.assign(UI, {
  finallied(G, M, time) {
    const c = R.ctx, p = Pen(c), P = M.raetsel, L = DATA.lied, S = M.S, W = VIEW_W, H = VIEW_H;
    this.goldgrund(p, c, time);
    const text = (t, y, col, dick, size) => R.text(t, W / 2, y, { size: size || 16, serif: true, align: 'center', weight: dick ? 700 : 600, color: col });
    if (M.phase === 'singen' || M.phase === 'fertig') {
      R.text(L.titel, W / 2, 42, { size: 24, weight: 700, align: 'center', serif: true, color: '#ffd36a' });
      const z = Math.max(0, Math.min(L.zeilen.length - 1, M.zeile)), s = Math.floor(z / 4);
      for (let i = 0; i < 4; i++) { const k = s * 4 + i, an = M.phase === 'fertig' ? true : k < z || (k === z && M.zeile >= 0), jetzt = M.phase === 'singen' && k === z && M.zeile >= 0; text(liedZeile(k + 1), 140 + i * 38, jetzt ? '#ffd36a' : an ? '#fff2d8' : '#8a7aa0', jetzt, 20); }
      for (let i = 0; i < 6; i++) p.circ(W / 2 - 50 + i * 20, 296, 4, i < s || M.phase === 'fertig' ? '#ffd36a' : i === s ? '#ff9a3a' : '#4a3a60');
      // Wer singt mit? Je Strophe eine Stimme mehr
// Skarn ist größer als alle anderen: sein Kopf ragt rechts neben dem Chor herein
      const chor = LIED_CHOR.slice(0, s + 1).reduce((a, g) => a.concat(g), []), klein = chor.filter(ch => ch !== 'skarn'), mitS = klein.length < chor.length, x0 = Math.round(W / 2 - (klein.length * 40 + (mitS ? 72 : 0)) / 2);
      klein.forEach((ch, i) => c.drawImage(SPR.get(ch, 'down', 0), x0 + i * 40 + 4, 314 + (ch === 'diego' || ch === 'mailo' ? 8 : 0) + Math.round(Math.sin(time * 5 + i) * 1.5)));
      if (mitS) { if (!this.skarnChor) this.skarnChor = [0, 1].map(f => { const b = mkCanvas(64, 64); PAINT_OBJ.skarn_fenster(Pen(b.getContext('2d')), f, srand(1), 64, 64, 'chor'); return b; }); c.drawImage(this.skarnChor[Math.floor(time * 1.6) % 2], x0 + klein.length * 40 + 6, 298); }
      return this.schmalleiste(M.phase === 'fertig' ? 'Das ganze Lied. Zum ersten Mal seit dreihundert Wintern.' : (P.stimmen[s] || '') + '  ·  A: Strophe weiter', '#ffe6b0');
    }
    R.text(P.titel, 24, 32, { size: 17, weight: 700, serif: true, color: '#ffd36a' }); R.text('Strophe ' + (M.round + 1) + ' von 6', W - 24, 32, { size: 13, weight: 700, align: 'right', color: '#f4ead8' });
    const voll = M.phase === 'strophe' ? 4 : S.k;
    for (let i = 0; i < 4; i++) {
      const y = 72 + i * 28;
      if (i < voll) text(S.eigen[i], y, i === voll - 1 && M.t < 0.8 ? '#ffd36a' : '#fff2d8', i === voll - 1);
      else { p.r(W / 2 - 150, y - 4, 300, 1, 'rgba(255,220,150,0.35)'); if (i === voll) R.text('♪', W / 2, y, { size: 14, align: 'center', color: '#ff9a3a' }); }
    }
    if (M.phase === 'strophe') { text('Der Funke im Nest wird heller.', 216, '#ffd36a', true, 18); for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, r = 30 + M.t * 60; p.r(W / 2 + Math.cos(a) * r, 270 + Math.sin(a) * r * 0.5, 3, 3, i % 2 ? '#ffd36a' : '#ff9a3a'); } return this.schmalleiste('', '#ffe6b0'); }
    if (M.phase === 'bruch') { text('Der Funke zuckt zusammen.', 224, '#9ad0ff', true, 18); text('Diese Strophe noch einmal von vorn.', 250, '#cfe0ff', false, 14); return this.schmalleiste(P.tipps[M.round] ? 'Tipp: ' + P.tipps[M.round] : '', '#ffc09a'); }
    const O = finalWahl(P, S), h = Math.min(27, Math.floor(172 / O.length));
    O.forEach((o, i) => { const y = 184 + i * h, sel = i === M.sel; p.r(76, y, 360, h - 3, sel ? '#ffd36a' : '#5a4470'); p.r(78, y + 2, 356, h - 7, sel ? '#4a2e40' : '#241a3c'); R.text(o, W / 2, y + h / 2 + 3, { size: 13, align: 'center', serif: true, weight: 700, color: sel ? '#fff2c0' : '#dcd0ec' }); });
    this.schmalleiste(M.fehl ? 'Tipp: ' + P.tipps[M.round] : S.letzte && S.k === 3 ? P.hinweisEnde : P.hinweis, M.fehl ? '#ffc09a' : '#ffe6b0');
  },
  schmalleiste(text, col) { const c = R.ctx; c.fillStyle = 'rgba(10,14,30,0.8)'; c.fillRect(0, VIEW_H - 26, VIEW_W, 26); if (text) R.text(text, VIEW_W / 2, VIEW_H - 9, { size: 11, weight: 700, align: 'center', color: col }); },
  // Warmer Hintergrund des Heiligtums: Dunkel, unten Glut, aufsteigende Funken
  goldgrund(p, c, time) {
    const W = VIEW_W, H = VIEW_H; p.vgrad(0, 0, W, H, '#140e2a', '#4a2238', 10);
    const g = c.createRadialGradient(W / 2, H + 20, 10, W / 2, H + 20, 300); g.addColorStop(0, 'rgba(255,150,60,0.5)'); g.addColorStop(1, 'rgba(255,120,40,0)'); c.fillStyle = g; c.fillRect(0, 60, W, H - 60);
    for (let i = 0; i < 46; i++) { const y = H - ((time * (14 + (i % 6) * 7) + i * 61) % (H + 20)), x = (i * 97 + Math.sin(time + i) * 12) % W; c.globalAlpha = clamp(y / H, 0.1, 0.8); p.r(x, y, i % 5 ? 1 : 2, i % 5 ? 1 : 2, i % 3 ? '#ffb04a' : '#fff2b0'); } c.globalAlpha = 1;
  },
  phoenixruf(G, M, time) {
    const c = R.ctx, p = Pen(c), P = M.raetsel, W = VIEW_W, H = VIEW_H, A = P.runden[Math.min(M.round, P.runden.length - 1)], x = W / 2, y = 196;
    this.goldgrund(p, c, time);
    const hell = M.phase === 'atem' ? rufHelle(A, M.t) : M.phase === 'ok' ? 1 : 0.1, stufe = M.round + (M.phase === 'ok' ? 1 : 0);
    const r = 46 + hell * 110 + stufe * 8, g = c.createRadialGradient(x, y, 4, x, y, r);
    g.addColorStop(0, 'rgba(255,244,200,' + (0.35 + hell * 0.65).toFixed(2) + ')'); g.addColorStop(0.4, 'rgba(255,170,70,' + (0.2 + hell * 0.5).toFixed(2) + ')'); g.addColorStop(1, 'rgba(255,110,30,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
    // Außenring: wird golden, sobald der helle Moment da ist
    const da = M.phase === 'atem' && hell >= RUF.HELL; for (let i = 0; i < 60; i++) { const a = i / 60 * 6.283; p.r(x + Math.cos(a) * 118 - 1, y + Math.sin(a) * 118 - 1, da ? 4 : 2, da ? 4 : 2, da ? '#fff2b0' : '#8a5a50'); }
    // Der Phönix nimmt mit jeder Runde mehr Gestalt an
    const s = 4, bx = x - PHOENIX[0].length * s / 2, by = y - 30, PC = { o: '#ff8a2a', y: '#ffd36a', Y: '#fff2b0', W: '#ffffff' }, n = P.runden.length;
    PHOENIX.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const ch = row[i]; if (ch === '.') continue; const da2 = ((i * 7 + j * 13) % n) < stufe; c.globalAlpha = da2 ? 1 : 0.12 + hell * 0.12; c.fillStyle = PC[ch]; c.fillRect(bx + i * s, by + j * s, s, s); } }); c.globalAlpha = 1;
    R.text('Phoenix Hiemis', x, 40, { size: 24, weight: 700, serif: true, align: 'center', color: '#ffd36a' });
    for (let i = 0; i < n; i++) p.circ(x - (n - 1) * 12 + i * 24, 58, 5, i < stufe ? '#ffd36a' : '#4a3a60');
    if (M.phase === 'ok') R.text(M.msg, x, 346, { size: 18, weight: 700, serif: true, align: 'center', color: '#fff2c0' });
    if (M.phase === 'daneben') R.text(M.halb ? 'Fast. Die Glut war noch nicht am hellsten.' : 'Die Glut schläft gerade. Warte auf ihren Atemzug.', x, 346, { size: 14, weight: 700, align: 'center', color: '#9ad0ff' });
    this.schmalleiste(M.fehl > 1 && M.round >= 2 ? P.tipp : P.hinweis, '#ffe6b0');
  },
});
