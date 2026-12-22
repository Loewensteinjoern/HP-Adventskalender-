// ===== Start =====
function updateSoundButton() {
  const b = document.getElementById('snd');
  b.textContent = AU.on ? '♪ Ton an' : '♪ Ton aus';
  b.classList.toggle('off', !AU.on);
}
let hintTimer = null;
function showSoundHint() {
  const h = document.getElementById('hint');
  h.textContent = 'Kein Ton? Lautstärke hochdrehen und die Stummschaltung (Kontrollzentrum) ausschalten.';
  h.classList.add('show');
  clearTimeout(hintTimer); hintTimer = setTimeout(() => h.classList.remove('show'), 6000);
}
// Prüft, ob es zu jeder Kachel und jedem Objekt einen Maler gibt
function selfCheck() {
  Object.keys(DATA.tiles).forEach(k => { if (!PAINT_TILE[DATA.tiles[k].paint]) console.error('Kachel-Maler fehlt: ' + DATA.tiles[k].paint); });
  Object.keys(DATA.objects).forEach(k => { if (!PAINT_OBJ[DATA.objects[k].paint]) console.error('Objekt-Maler fehlt: ' + DATA.objects[k].paint); });
  Object.keys(DATA.characters).forEach(k => { const s = DATA.characters[k].sprite; if (s && !ANIMALS[s] && !LOOKS[s]) console.error('Figur fehlt: ' + s); });
}
// Tutorial: Die erklärte Taste leuchtet, solange der Satz zu sehen ist
const TASTEN = { a: 'bA', b: 'bB', menu: 'bMenu', ton: 'snd', dpad: 'dpad' };
let tasteAn = null;
function tasteLeuchten() {
  const k = DLG.taste();
  if (k === tasteAn) return;
  if (tasteAn && TASTEN[tasteAn]) document.getElementById(TASTEN[tasteAn]).classList.remove('glow');
  if (k && TASTEN[k]) document.getElementById(TASTEN[k]).classList.add('glow');
  tasteAn = k;
}
function boot() {
  selfCheck();
  R.init(); IN.init(); AU.init(); UI.init(); G.init();
  updateSoundButton();
  setInterval(() => AU.watch(), 1500);
  // Nur im Testmodus: Einblick für den automatischen Rauchtest
  if (G.testDay !== null) {
    window.__wp = () => ({
      mode: G.mode, map: G.mapId, waerme: G.save ? G.save.waerme : null, kakao: G.save ? G.save.kakao : null, stufe: G.save ? G.save.stufe : 0, ep: G.save ? G.save.ep : 0, wahl: G.save ? G.save.wahl : 0, kraft: G.save ? G.save.kraft : 0, hasSave: !!G.save, flags: G.save ? Object.assign({}, G.save.flags) : {},
      pos: G.player ? { x: G.player.x, y: G.player.y, dir: G.player.dir } : null, trail: !!G.trail,
      followers: G.followers.map(f => ({ char: f.char, x: f.x, y: f.y, pose: f.pose || null })), dialog: DLG.open, done: G.save ? G.save.done.slice() : [], fragments: G.save ? G.save.fragments.length : 0,
    });
    window.__face = d => { G.player.dir = d; };
    window.__tag = () => ({ tag: G.save.tag, tagEnde: G.save.tagEnde, day: G.day, kalender: G.kalender, mode: G.mode, szene: SZ.a ? SZ.a.id : null, balken: SZ.balken, frage: G.frage ? G.frage.titel : null, start: Object.keys(G.save.flags).filter(k => /^start_/.test(k)) });
    window.__tour = () => ({ station: G.save.flags.tour, map: G.mapId, guide: G.guide ? { x: G.guide.x, y: G.guide.y, weg: G.guide.weg, rest: G.guide.path ? G.guide.path.length : null, moving: G.guide.moving, tuer: G.guide.tuer } : null });
    window.__tourDoor = () => { const st = G.tourStation(), d = DATA.maps[G.mapId].doors.find(x => x.to === st.nach); G.player.x = G.player.fx = d.x; G.player.y = G.player.fy = d.y; G.onArrive(); };
    window.__pos = (x, y, d) => { const p = G.player; p.x = p.fx = x; p.y = p.fy = y; p.dir = d; p.moving = false; };
    window.__guideFrage = () => G.guideFrage();
    window.__guide = () => (G.guide ? { char: G.guide.char, x: G.guide.x, y: G.guide.y } : null);
    window.__szene = id => SZ.start(id);
    window.__objIds = () => visibleObjs(DATA.maps[G.mapId], G.ctx()).map(o => o.id).filter(Boolean);
    window.__figurBild = () => { const cv = mkCanvas(6 * 36, 44), g = cv.getContext('2d'); ['down', 'left', 'right', 'up'].forEach((d, i) => g.drawImage(SPR.get('raureif', d, 0), i * 36, 2)); g.drawImage(SZ.schattenBild('right', 1), 4 * 36, 2); g.drawImage(SPR.get('charly', 'down', 0), 5 * 36, 2); return cv.toDataURL(); };
    window.__fx = () => SZ.fxList.some(f => f.art === 'schatten');
    window.__laeuferBild = farbe => { const cv = mkCanvas(8 * 48, 52), g = cv.getContext('2d'); [['lauf', 0], ['lauf', 1], ['lauf', 2], ['lauf', 3], ['sprung', 0], ['duck', 0], ['duck', 1]].forEach(([po, f], i) => g.drawImage(SPR.laeufer(po, f, farbe), i * 48, 2)); return cv.toDataURL(); };
    window.__stationen = () => DATA.fuehrung.stationen;
    window.__tuerOk = to => G.tourTuerOk(DATA.maps[G.mapId].doors.find(d => d.to === to));
    window.__npcs = () => visibleNpcs(DATA.maps[G.mapId], G.ctx()).map(n => n.char);
    window.__npcInfo = () => visibleNpcs(DATA.maps[G.mapId], G.ctx()).map(n => ({ char: n.char, x: n.x, y: n.y, pose: n.pose || null }));
    // Wie ein echter Türdurchgang: enterMap() ruft bei echten Übergängen (Abblende) stets anschließend next() auf,
    // damit eine eben erst eingereihte Warnung (z. B. Verfolger) sofort gezeigt wird statt unbemerkt in der Warteschlange zu bleiben.
    window.__go = (mid, x, y, d) => { G.trail = null; G.enterMap(mid, x, y, d); if (!DLG.open && G.mode === 'play') G.next(); };
    window.__next = () => G.next();
    window.__talkNpc = ch => { const n = G.npcByChar(ch); if (!n) return false; G.runTalk(pickTalk(n.talk, G.ctx())); return true; };
    window.__secret = id => { const sec = (DATA.maps[G.mapId].secrets || []).find(x => x.id === id && condsOk(x.if, G.ctx())); if (!sec) return false; G.revealed[id] = true; G.findSecret(sec); return true; };
    window.__walk = (x, y, d) => G.walkPlayer([x, y], d);
    window.__kampfEnde = e => { const F = KB.F; F.ende = e; KB.F = null; G.endFight(e, F, G.kampfTalk || null); };
    window.__dlgText = () => (DLG.open ? DLG.pages[DLG.idx].lines.join(' ') + ' | fade=' + !!G.fade + ' mode=' + G.mode + ' sniff=' + G.sniffT : null);
    window.__demo = () => (G.demo ? { id: G.demo.id, folge: G.seqFolge(G.demo.id) } : null);
    window.__startMini = cfg => { G.startMini(cfg, () => {}); return G.mode; };
    window.__lied = d => G.liedZeigen(d, () => { window.__liedFertig = true; G.next(); });
    window.__extra = () => ({ schmuck: G.schmuckZahl(), rueck: G.rueckblicke().map(r => r.id), lied: G.liedNeu ? G.liedNeu.tag : null, secrets: G.save.secrets.length, glut: G.save.glut.length, objs: visibleObjs(DATA.maps[G.mapId], G.ctx()).map(o => o.type + '@' + o.x + ',' + o.y), nacht: !!G.nacht, hide: !!G.hidePlayer, spuren: G.trail && G.trail.spuren ? G.trail.spuren.length : (G.trail ? 1 : 0), ziele: G.trail && G.trail.spuren ? G.trail.spuren.map(x => x.s.id) : [], marken: (() => { const o = G.offeneSchritte(); return visibleNpcs(DATA.maps[G.mapId], G.ctx()).filter(n => n.talk && G.hatAufgabe(n, o)).map(n => n.char); })() });
    window.__flags = o => { Object.assign(G.save.flags, o); if (o.diego_dabei && G.save.followers.indexOf('diego') < 0) G.save.followers.push('diego'); G.enterMap(G.mapId, G.player.x, G.player.y, G.player.dir); };
    // Ton-Prüfung: Musikstück offline berechnen, Spitzenpegel und Sprünge (Knackser) messen
    window.__audioCheck = async name => {
      delete AU.songs[name];
      const buf = await AU.renderSong(name, 44100), d = buf.getChannelData(0);
      let peak = 0, jump = 0, sum = 0;
      for (let i = 1; i < d.length; i++) { peak = Math.max(peak, Math.abs(d[i])); jump = Math.max(jump, Math.abs(d[i] - d[i - 1])); sum += d[i] * d[i]; }
      // Schleifennaht: Ende → Anfang darf nicht springen
      jump = Math.max(jump, Math.abs(d[0] - d[d.length - 1]));
      return { peak, jump, rms: Math.sqrt(sum / d.length), sec: d.length / 44100 };
    };
    window.__breakAudio = () => { AU.__alt = AU.ctx; AU.ctx.suspend(); AU.lastCt = AU.ctx.currentTime; AU.stall = 5; AU.ctx.__kaputt = true; AU.watch(); };
    window.__audio = () => ({ state: AU.ctx ? AU.ctx.state : 'keiner', rate: AU.ctx ? AU.ctx.sampleRate : 0, song: AU.cur ? AU.cur.name : null, neu: !!(AU.__alt && AU.ctx && AU.ctx !== AU.__alt), fertig: Object.keys(AU.songs) });
    window.__audioRender = async name => { const b = await AU.renderSong(name, 44100), d = b.getChannelData(0), out = new Float32Array(d.length * 2); out.set(d, 0); out.set(d, d.length); return out; };
    window.__probeInstall = () => { const an = AU.ctx.createAnalyser(); an.fftSize = 2048; AU.master.connect(an); AU.__an = an; };
    window.__probe = () => { const d = new Float32Array(2048); AU.__an.getFloatTimeDomainData(d); let nan = 0, pk = 0; d.forEach(v => { if (!isFinite(v)) nan++; else pk = Math.max(pk, Math.abs(v)); });
      return { state: AU.ctx.state, master: AU.master.gain.value, nan, pk: +pk.toFixed(3), on: AU.on, song: AU.cur && AU.cur.name }; };
    window.__frage = () => (G.frage ? { titel: G.frage.titel, opts: G.frage.opts.slice() } : null);
    window.__ordnenRest = () => (G.ordnenRest ? G.ordnenRest.map(t => t.id) : null);
    window.__mini = () => (G.mini ?{ type: G.mini.type || 'takt', pakete: G.mini.type === 'pakete' ? { wahl: G.mini.wahl.slice(), sel: G.mini.sel, phase: G.mini.phase, fehl: G.mini.fehl, ziel: G.mini.raetsel.pakete.map(x => G.mini.raetsel.personen.findIndex(q => q.id === x.fuer)) } : null, glutball: G.mini.type === 'glutball' ? { drittel: G.mini.abschnitt, phase: G.mini.phase, tafel: G.mini.tafel, tore: G.mini.S.tore.slice(), t: G.mini.S.t, versuch: G.mini.versuch, hilfe: G.mini.hilfe, ball: !!glutTraegt(G.mini.S, 0), x: G.mini.S.spieler[0].x, y: G.mini.S.spieler[0].y } : null, finallied: G.mini.type === 'finallied' ? { round: G.mini.round, k: G.mini.S.k, phase: G.mini.phase, sel: G.mini.sel, fehl: G.mini.fehl, zeile: G.mini.zeile, wahl: finalWahl(G.mini.raetsel, G.mini.S).slice(), soll: G.mini.S.eigen[G.mini.S.k] } : null, phoenixruf: G.mini.type === 'phoenixruf' ? { round: G.mini.round, phase: G.mini.phase, fehl: G.mini.fehl, hell: G.mini.phase === 'atem' ? rufHelle(G.mini.raetsel.runden[G.mini.round], G.mini.t) : 0 } : null, drache: G.mini.type === 'drachenflug' && G.mini.S ? { d: G.mini.S.d, laenge: G.mini.S.laenge, x: G.mini.S.x, y: G.mini.S.y, vorsprung: G.mini.S.vorsprung, ringe: G.mini.S.ringe, turbo: G.mini.S.turbo } : null, herz: G.mini.type === 'herz' ? { round: G.mini.round, z: G.mini.z.slice(), sel: G.mini.sel, fehl: G.mini.fehl, phase: G.mini.phase, loesung: herzLoesung(G.mini.raetsel.aufgaben[G.mini.round].ziel) } : null, sturm: G.mini.type === 'sturm' ? { abschnitt: G.mini.abschnitt, phase: G.mini.phase, herzen: G.mini.S.herzen, kraft: G.mini.S.kraft, dir: G.mini.S.dir, halt: G.mini.S.halt, fehl: G.mini.fehl, soll: sturmBot(0)(G.mini.S) } : null, liedtau: G.mini.type === 'liedtau' ? { i: G.mini.S.i, sel: G.mini.sel, phase: G.mini.phase, fehl: G.mini.S.fehl, wort: (G.mini.raetsel.luecken[G.mini.S.i] || {}).wort, opts: (G.mini.raetsel.luecken[G.mini.S.i] || {}).opts } : null, erinnerung: G.mini.type === 'erinnerung' ? { gelegt: G.mini.S.gelegt.slice(), fehl: G.mini.S.fehl, sel: G.mini.sel, phase: G.mini.phase } : null, platten: G.mini.type === 'platten' ? { x: G.mini.S.x, y: G.mini.S.y, fehl: G.mini.S.fehl, round: G.mini.round } : null, phase: G.mini.phase, seq: G.mini.seq ? G.mini.seq.slice() : [], round: G.mini.round, abschnitt: G.mini.abschnitt, gew: G.mini.gew && G.mini.gew.length, cur: G.mini.cur, fehl: G.mini.fehl, kehre: G.mini.S && G.mini.S.kehre, punkte: G.mini.S && G.mini.S.punkte, herzen: G.mini.S && G.mini.S.herzen, hour: G.mini.hour, ziel: G.mini.fragen ? (G.mini.fragen[G.mini.round] || {}).stunde : null, muster: G.mini.muster, idx: G.mini.idx,
      fernrohr: G.mini.type === 'fernrohr' ? { az: G.mini.v.az, alt: G.mini.v.alt, aktiv: G.mini.aktiv, ziel: G.fernrohrZiel(), tipp: G.mini.tipp, msg: G.mini.msgT > 0 ? G.mini.msg : null, phase: G.mini.phase } : null,
      schneeball: G.mini.type === 'schneeball' ? { x: G.mini.S.x, treffer: G.mini.S.treffer, ziel: G.mini.S.ziel, autsch: G.mini.S.autsch, baelle: G.mini.S.baelle.length, geworfen: G.mini.S.geworfen || 0, phase: G.mini.phase, fehl: G.mini.fehl, hilfe: G.mini.hilfe, versuch: G.mini.versuch } : null,
      lauf: G.mini.type === 'lauf' ? { S: Object.assign({}, G.mini.S), strecke: G.mini.strecke, fehl: G.mini.fehl, hilfe: G.mini.hilfe } : null,
      schollen: G.mini.type === 'schollen' ? { row: G.mini.row, x: G.mini.x, lanes: G.mini.lanes, raetsel: G.mini.cfg.raetsel, fehl: G.mini.fehl, tWasser: G.mini.tWasser, tempoFaktor: G.mini.tempoFaktor,
        istScholle: schollenIstScholle(G.mini.row),
        frei: schollenIstScholle(G.mini.row) ? Array.from({ length: SCHOLLEN.COLS }, (_, c) => schollenDeckt(G.mini.raetsel, G.mini.row, c, G.mini.tWasser, G.mini.tempoFaktor)) : null } : null,
      zahlenschloss: G.mini.type === 'zahlenschloss' ? { round: G.mini.round, von: G.mini.raetsel.schloesser.length, digits: G.mini.digits.slice(), active: G.mini.active, phase: G.mini.phase, code: G.mini.raetsel.schloesser[G.mini.round] ? G.mini.raetsel.schloesser[G.mini.round].code : null } : null,
      schlange: G.mini.type === 'schlange' ? { phase: G.mini.phase, koerper: G.mini.S.koerper.map(c => Object.assign({}, c)), dir: G.mini.S.dir, queue: G.mini.S.queue.slice(), schloss: G.mini.S.schloss && Object.assign({}, G.mini.S.schloss), n: G.mini.S.n, ziel: G.mini.S.ziel, w: G.mini.S.w, h: G.mini.S.h, prog: G.mini.prog, versuch: G.mini.versuch } : null,
      lichtfalle: G.mini.type === 'lichtfalle' ? { phase: G.mini.phase, step: G.mini.step, an: G.mini.an.slice(), sel: G.mini.sel, klirr: G.mini.klirr, zuege: G.mini.zuege, tipp: G.mini.tipp, loesung: G.mini.step === 'spiel' ? lfLoesung(G.mini.ph, G.mini.an) : null, form: G.mini.ph.form, w: G.mini.ph.w || 0, n: lfAnzahl(G.mini.ph) } : null,
      labyrinth: G.mini.type === 'labyrinth' ? { level: G.mini.level, von: G.mini.raetsel.ebenen.length, pos: Object.assign({}, G.mini.pos), cell: Object.assign({}, G.mini.cell), next: G.mini.next && Object.assign({}, G.mini.next), dir: G.mini.dir, queue: G.mini.queue.slice(), prog: G.mini.prog, rolling: G.mini.rolling, phase: G.mini.phase, result: G.mini.result, ebene: G.mini.raetsel.ebenen[G.mini.level] } : null } : null);
    window.__voll = ende => (SZ.vollbild ? (ende ? !!SZ.vollbild.schluss : SZ.vollbild.art) : null);
    window.__miniTempo = n => { G.miniTempo = n; };
    window.__miniBot = an => { G.miniBot = !!an; };
    window.__probeMini = cfg => { window.__heimOk = false; G.startMini(cfg, () => { window.__heimOk = true; G.next(); }); };
    window.__fernrohrBlick = (az, alt) => { if (G.mini && G.mini.type === 'fernrohr') G.mini.v = { az, alt }; };
    window.__pickSpell = z => { UI.sel = G.spells().indexOf(z); return G.mode; };
    window.__teleport = (x, y, d) => { G.enterMap(G.mapId, x, y, d); };
    window.__kampf = () => (G.mode === 'kampf' && KB.F ? { phase: KB.phase, ende: KB.F.ende, waerme: KB.F.waerme, max: KB.F.max, gegner: KB.F.gegner.map(e => ({ id: e.id, kraft: e.kraft })), aktionen: KB.akts().map(a => a.art), ok: KB.akts().map(a => a.ok), energie: KB.F.energie, kakao: KB.F.kakao, eingefroren: KB.F.eingefroren, kochen: KB.F.kochen, schwaeche: KB.F.gegner.map(e => DATA.kampf.gegner[e.id].schwaeche), weit: KB.F.gegner.map(e => !!e.weit), kuppel: KB.F.kuppel, funke: KB.F.funke, funkeMax: KB.F.funkeMax, lauer: KB.F.lauer, gedeckt: KB.F.gedeckt, custodia: KB.F.gegner.some(e => e.kraft > 0 && DATA.kampf.gegner[e.id].custodia), drache: KB.F.drache, frost: KB.F.frost, erkannt: KB.F.gegner.map(e => !!e.erkannt), sel: KB.sel, zsel: KB.zsel, zauber: KB.F.zauber.slice(), ziel: KB.pend ? KB.pend.ziel : null } : null);
    window.__setWaerme = n => { G.save.waerme = n; };
    window.__giveEp = n => { epGeben(G.save, n); if (G.save.wahl > 0) G.stufeFrage(); };
    window.__startFight = g => G.startFight(g, null);
    window.__kampfChance = x => { if (x === null) delete G.kampfTest; else G.kampfTest = x; };
    window.__warm = () => ({ waerme: G.save.waerme, warm: G.save.warm, besucht: G.save.besucht.slice(), glut: G.save.glut.slice(), alarm: !!G.alarm });
  }
  let hinted = false;
  ['pointerdown', 'touchend', 'keydown', 'mousedown'].forEach(n => addEventListener(n, () => {
    AU.unlock();
    if (!hinted && AU.on) { hinted = true; showSoundHint(); }
  }, { capture: true, passive: true }));
  const snd = document.getElementById('snd');
  snd.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); AU.unlock(); AU.setOn(!AU.on); updateSoundButton(); if (AU.on) showSoundHint(); });
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
    try { G.update(dt); G.draw(G.time, dt); tasteLeuchten(); } catch (e) { console.error(e); }
    IN.clear();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
