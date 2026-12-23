// ===== Spielablauf =====
const STEP_TIME = 0.17;

// Nikolaus-Minispiel: Päckchen fallen und werden wie beim Stapelspiel in Reihen geordnet
const TETRIS_COLS = 6, TETRIS_ROWS = 12;
const TETRIS_SHAPES = {
  o: { color: '#d94a4a', rots: [[[0, 0], [1, 0], [0, 1], [1, 1]]] },
  i: { color: '#3f8a52', rots: [[[0, 0], [0, 1], [0, 2], [0, 3]], [[0, 0], [1, 0], [2, 0], [3, 0]]] },
  l: {
    color: '#d9a23a', rots: [
      [[0, 0], [0, 1], [0, 2], [1, 2]],
      [[0, 0], [0, 1], [1, 1], [2, 1]],
      [[0, 0], [1, 0], [1, 1], [1, 2]],
      [[0, 0], [1, 0], [2, 0], [2, 1]],
    ]
  },
  s: { color: '#3a7ad9', rots: [[[1, 0], [2, 0], [0, 1], [1, 1]], [[0, 0], [0, 1], [1, 1], [1, 2]]] },
};

const G = {
  mode: 'title', save: null, key: SAVE_KEY, testDay: null, day: 0, kalender: 0, storeOk: true,
  guide: null, autoPath: null, objAlpha: {}, hidePlayer: false, nacht: false, ortAlt: null, frage: null, tuerHinweis: 0,
  mapId: null, player: null, followers: [], trail: null, revealed: {}, bannerMsg: null, fade: null,
  queue: [], lastTalk: {}, saveTimer: 0, dayTimer: 0, time: 0, sniffT: 0,

  init() {
    this.testDay = parseTestDay(location.search);
    this.key = this.testDay === null ? SAVE_KEY : TEST_KEY;
    this.refreshDay();
    try { localStorage.setItem('winterphoenix_probe', '1'); localStorage.removeItem('winterphoenix_probe'); } catch (e) { this.storeOk = false; }
    const r = this.storeOk ? storeLoad(localStorage, this.key) : { save: null };
    this.save = r.save;
    if (!this.storeOk) UI.toast('Speichern ist in diesem Browser nicht möglich (privater Modus?).');
    else if (r.broken && r.save) UI.toast('Spielstand wurde aus der Sicherung wiederhergestellt.');
    else if (r.broken) UI.toast('Der Spielstand war beschädigt. Er wurde aufgehoben, nicht gelöscht.');
    addEventListener('visibilitychange', () => { if (document.hidden) { this.persist(); AU.suspend(); } else { AU.resume(); this.refreshDay(true); } });
    addEventListener('pagehide', () => this.persist());
    AU.playMusic('titel');
  },
  // kalender = freigeschaltetes Türchen; day = Erzähltag (erst nach „Tag beenden“ und dem nächsten Morgen höher)
  refreshDay(announce) {
    this.kalender = this.testDay !== null ? this.testDay : unlockedDay(new Date());
    this.day = this.save ? Math.min(this.kalender, this.save.tag) : this.kalender;
    if (announce && this.save && this.mode === 'play' && !DLG.open && !this.fade) this.neuerTagPruefen();
  },
  neuerTagPruefen() {
    const s = this.save;
    if (!s.flags.prolog_fertig || this.kalender <= s.tag) return;
    if (s.tagEnde) return this.morgen();
    if (this.tuerHinweis !== this.kalender) { this.tuerHinweis = this.kalender; this.banner('Türchen ' + this.kalender + ' ist offen – beende den Tag am Kamin'); AU.sfx('tuerchen'); }
  },
  daysLeft() { if (this.testDay === null) return daysUntilStart(new Date()); return this.testDay > 0 ? 0 : Math.max(1, daysUntilStart(new Date())); },
  ctx() { return { flags: this.save.flags, day: this.day, done: this.save.done, followers: this.save.followers, glut: this.save.glut.length, map: this.mapId }; },
  persist() {
    if (!this.save || !this.storeOk || this.mode === 'title') return;
    const s = this.save, p = this.player;
    s.map = this.mapId; s.x = p.x; s.y = p.y; s.dir = p.dir; s.updated = Date.now();
    storeWrite(localStorage, this.key, s);
  },

  // --- Start eines Spiels ---
  startGame(save, isNew) {
    this.save = save; this.refreshDay();
    this.mode = 'play'; this.revealed = {}; this.trail = null; this.guide = null; this.tuerHinweis = 0;
    this.enterMap(save.map, save.x, save.y, save.dir);
    this.enterPlayEvents();
    this.persist();
  },
  // Neuer Morgen (falls fällig), Start-Dialoge freigeschalteter Quests, Prolog-Szenen
  enterPlayEvents() {
    const s = this.save;
    if (s.flags.prolog_fertig && s.tagEnde && this.kalender > s.tag) this.queue.push(() => this.morgen());
    else this.questStarts();
    if (s.wahl > 0) this.queue.push(() => this.stufeFrage());
    if (this.autoSzenen()) return;
    if (!DLG.open && this.mode === 'play') this.next();
  },
  questStarts() {
    const s = this.save;
    questIds().forEach(id => {
      const q = DATA.quests[id];
      if (q.start && q.day <= this.day && s.done.indexOf(id) < 0 && !s.flags['start_' + id])
        this.queue.push(() => { s.flags['start_' + id] = true; this.say(q.start); });
    });
  },
  next() { if (SZ.laeuft) return; const f = this.queue.shift(); if (f) f(); else this.autoSzenen(); },
  // Szenen, die von selbst starten, sobald ihre Bedingung stimmt (Prolog)
  autoSzenen() {
    if (!this.save || this.mode !== 'play' || DLG.open || SZ.laeuft || this.fade) return false;
    const a = (DATA.welt.auto || []).find(x => condsOk(x.if, this.ctx()));
    if (!a) return false;
    SZ.start(a.szene); return true;
  },
  szene(id, cb) { SZ.start(id, cb); },

  // --- Tagesablauf am Kamin ---
  questFuerTag(d) { const id = questIds().find(k => DATA.quests[k].day === d && !DATA.quests[k].neben); return id ? Object.assign({ id }, DATA.quests[id]) : null; },
  tagesAufgabeFertig() {
    const s = this.save;
    if (s.tag === 0) return !!s.flags.prolog_tor;
    const q = this.questFuerTag(s.tag);
    return !q || s.done.indexOf(q.id) >= 0;
  },
  tagEndeFrage() {
    if (this.liedAbkuerzung()) return;
    const s = this.save;
    if (s.tagEnde) return DLG.show([[this.helfer() || '', 'Für heute ist Schluss. ' + this.naechstesTuerchen()]], () => this.next());
    if (!this.tagesAufgabeFertig()) return this.say(s.tag === 0 ? 'kamin_prolog_noch' : this.helferDialog('kamin_noch'));
    this.frageStellen(s.tag === 0 ? 'Den ersten Tag beenden?' : 'Türchen ' + s.tag + ' beenden?', ['Ja, gute Nacht', 'Noch nicht'], r => { if (r === 0) this.tagBeenden(); else this.next(); });
  },
  tagBeenden() {
    const s = this.save, d = s.tag, q = this.questFuerTag(d);
    const nv = d === 0 ? null : (DATA.welt.naechte || []).find(n => condsOk(n.if, this.ctx()));
    SZ.start(d === 0 ? 'nacht_prolog' : nv ? nv.szene : 'nacht', () => {
      if (this.followers.some(f => f.pose || f.skript)) this.placeFollowers();
      s.tagEnde = true; if (d === 0) s.flags.prolog_fertig = true;
      this.persist();
      const haken = d === 0 ? DATA.welt.haken0 : q && q.haken;
      const danach = () => this.morgenOderWarten();
      const zeigeHaken = () => (haken && DATA.szenen[haken] ? SZ.start(haken, danach) : danach());
      if (q && s.fragments.indexOf(q.id) >= 0) this.liedZeigen(q.day, zeigeHaken);
      else zeigeHaken();
    });
  },
  morgenOderWarten() {
    if (this.kalender > this.save.tag) return this.morgen();
    DLG.show([['', this.naechstesTuerchen()]], () => this.next());
  },
  naechstesTuerchen() {
    const s = this.save;
    if (s.tag >= 24) return 'Alle Türchen sind offen. Frohe Weihnachten!';
    if (this.testDay !== null) return 'Testmodus: Das nächste Türchen öffnet sich mit ?testtag=' + (s.tag + 1) + '.';
    if (this.kalender === 0) { const n = daysUntilStart(new Date()); return 'Das erste Türchen öffnet sich in ' + n + (n === 1 ? ' Tag' : ' Tagen') + '. Bis dahin kannst du das Schloss weiter erkunden.'; }
    const h = hoursUntilNextDay(new Date());
    return 'Nächstes Türchen in ' + h + (h === 1 ? ' Stunde' : ' Stunden') + '. Du kannst noch weiter erkunden oder das Spiel schließen – alles ist gespeichert.';
  },
  morgen() {
    const s = this.save;
    s.tag = Math.min(24, s.tag + 1); s.tagEnde = false; s.seenDay = Math.max(s.seenDay, s.tag);
    this.refreshDay(); this.tuerHinweis = 0; this.persist();
    // Tag 1 beginnt mit der Szene am Tor (Raureifs Schrift, Legende der Splitter).
    // Beim ersten Morgen erklärt Jörn danach den Baumschmuck, später nur ein kurzer Hinweis.
    const erklaeren = !s.flags.erklaert_schmuck; s.flags.erklaert_schmuck = true;
    SZ.start(s.tag === 1 ? 'tor_1' : DATA.szenen['morgen_' + s.tag] ? 'morgen_' + s.tag : 'morgen', () => {
      const q = this.questFuerTag(s.tag);
      const los = () => { this.banner('Türchen ' + s.tag + ' ist offen' + (q ? ': ' + q.title : '!')); AU.sfx('tuerchen'); this.questStarts(); this.next(); };
      if (erklaeren) DLG.show(this.lines('schmuck_erklaerung'), los); else los();
    });
  },
  // Phönixlied-Seite mit neu auftauender Zeile (am Abend)
  liedZeigen(tag, cb) {
    this.liedNeu = { tag, t0: this.time, cb, reim: false, strophe: false };
    this.mode = 'lied'; UI.scroll = Math.max(0, Math.floor((tag - 1) / 4) * 5 - 2);
    AU.melodie(DATA.lied.melodie[(tag - 1) % 4], DATA.lied.takt);
  },
  frageStellen(titel, opts, cb) { this.frage = { titel, opts, cb }; this.mode = 'frage'; UI.sel = 0; },

  // --- Führung: Prof. Wurzelgrün im Prolog (feste Stationen) oder ein Lotse wie Mailo (welt.json "lotsen": läuft auf dem kürzesten Weg zum Ziel voraus) ---
  tourAktiv() { const f = this.save.flags; return !!f.prolog_fest && !f.prolog_tour && isNum(f.tour); },
  tourStation() { return this.tourAktiv() ? DATA.fuehrung.stationen[this.save.flags.tour] || null : null; },
  lotseAktiv() { return (DATA.welt.lotsen || []).find(l => condsOk(l.if, this.ctx())) || null; },
  // Was die Führung auf dieser Karte vorhat: zu welcher Tür (nach) oder Stelle (ziel), wer führt und was er ruft
  guideStation() {
    if (this.tourAktiv()) {
      const st = this.tourStation();
      return st && st.map === this.mapId ? Object.assign({ char: 'wurzelgruen', blasen: DATA.characters.wurzelgruen.blasen, cd: 6 }, st) : null;
    }
    const L = this.lotseAktiv(), nach = L ? naechsterRaum(this.mapId, L.ziel) : null;
    return nach ? { map: this.mapId, nach, char: L.char, blasen: L.blasen || DATA.characters[L.char].blasen || ['…'], tuerBlase: L.tuerBlase, cd: L.cd || 8, lotse: L } : null;
  },
  // Wurzelgrün übernimmt die Führung dort, wo sie als Figur gerade steht
  tourStart() {
    const n = this.npcByChar('wurzelgruen'), pos = n ? { x: n.x, y: n.y } : null;
    this.save.flags.prolog_fest = true; this.save.flags.tour = 0;
    this.guideSpawn(pos);
  },
  guideSpawn(start) {
    this.guide = null;
    const st = this.guideStation(); if (!st) return;
    const m = DATA.maps[this.mapId], p = this.player, ctx = this.ctx();
    let pos = start || null;
    if (!pos) {
      const order = [p.dir].concat(Object.keys(DIRS).filter(d => d !== p.dir));
      for (const d of order) { const x = p.x + DIRS[d][0], y = p.y + DIRS[d][1]; if (!blockedAt(m, x, y, ctx) && !doorAt(m, x, y) && !this.occupied(x, y)) { pos = { x, y }; break; } }
    }
    if (!pos) pos = { x: p.x, y: p.y };
    const g = this.guide = { char: st.char, x: pos.x, y: pos.y, fx: pos.x, fy: pos.y, t: 1, moving: false, par: 0, dir: 'down', path: null, weg: false, cd: 3 };
    g.dir = p.x > g.x ? 'right' : p.x < g.x ? 'left' : p.y < g.y ? 'up' : 'down';
    if (st.dialog) this.queue.push(() => this.say(st.dialog, () => this.guideLos()));
    else this.guideLos();
  },
  guideLos() {
    const g = this.guide, st = this.guideStation(); if (!g || !st) return;
    const m = DATA.maps[this.mapId], ctx = this.ctx();
    let best = null;
    const ziele = st.nach ? (m.doors || []).filter(d => d.to === st.nach) : [{ x: st.ziel[0], y: st.ziel[1] }];
    ziele.forEach(z => { const path = findPath(m, { x: g.x, y: g.y }, z, ctx, 120); if (path && (!best || path.length < best.length)) best = path; });
    if (!best) { g.path = []; return; }
    g.tuer = st.nach && best.length > 1 ? best.pop() : null;
    g.path = best.slice(1); g.dirEnde = st.dir || null;
  },
  guideUpdate(dt) {
    const g = this.guide; if (!g || g.weg) return;
    if (g.moving) { g.t += dt / (STEP_TIME * 1.4); if (g.t >= 1) { g.t = 1; g.moving = false; g.fx = g.x; g.fy = g.y; if (g.gehtRaus) g.weg = true; } return; }
    const p = this.player;
    if (g.path && g.path.length) {
      const n = g.path[0];
      if ((p.x === n.x && p.y === n.y) || this.followers.some(f => f.x === n.x && f.y === n.y)) { g.warte = (g.warte || 0) + dt; if (g.warte < 0.6) return; }
      g.warte = 0; g.path.shift();
      g.dir = n.x > g.x ? 'right' : n.x < g.x ? 'left' : n.y > g.y ? 'down' : 'up';
      g.fx = g.x; g.fy = g.y; g.x = n.x; g.y = n.y; g.t = 0; g.moving = true; g.par ^= 1;
      return;
    }
    if (!g.path) return;
    const dist = Math.abs(p.x - g.x) + Math.abs(p.y - g.y);
    if (g.tuer && dist <= 1 && this.mode === 'play' && !DLG.open) {
      // Sie geht schon mal vor
      g.dir = g.tuer.x > g.x ? 'right' : g.tuer.x < g.x ? 'left' : g.tuer.y > g.y ? 'down' : 'up';
      g.fx = g.x; g.fy = g.y; g.x = g.tuer.x; g.y = g.tuer.y; g.t = 0; g.moving = true; g.gehtRaus = true;
      return;
    }
    g.dir = g.dirEnde && dist > 3 ? g.dirEnde : (p.x > g.x ? 'right' : p.x < g.x ? 'left' : p.y < g.y ? 'up' : 'down');
    g.cd -= dt;
    if (g.cd <= 0 && dist > 3 && !this.bubble) {
      const st = this.guideStation(); if (!st) return;
      g.cd = st.cd; this.bubble = { e: g, text: g.tuer ? (st.tuerBlase || 'Hier entlang!') : pickOne(st.blasen), t0: this.time };
    }
  },
  // Während der Führung führt nur die richtige Tür weiter
  tourTuerOk(d) {
    const st = this.tourStation();
    if (!st || st.map !== this.mapId || !this.guide || d.to === st.nach) return true;
    const ziel = (DATA.maps[this.mapId].doors || []).find(x => x.to === st.nach);
    if (this.guide.weg && ziel) { const path = findPath(DATA.maps[this.mapId], this.player, ziel, this.ctx(), 60); if (path) this.trail = { pts: path, target: { x: ziel.x, y: ziel.y }, t0: this.time }; }
    else this.bubble = { e: this.guide, text: 'Hier entlang, bitte!', t0: this.time };
    return false;
  },
  guideFrage() {
    if (!this.tourAktiv()) { const L = this.lotseAktiv(); if (L && L.dialog) this.say(L.dialog); return; }
    const st = this.tourStation(), letzte = this.save.flags.tour >= DATA.fuehrung.stationen.length - 1;
    if (letzte) return this.say(st.hinweis || 'tour_hinweis');
    this.frageStellen('Prof. Wurzelgrün', ['Weiter, ich folge Ihnen', 'Führung abkürzen'], r => {
      if (r !== 1) return this.say('tour_weiter');
      const A = DATA.fuehrung.abkuerzen;
      this.save.flags.tour = DATA.fuehrung.stationen.length - 1; this.guide = null;
      DLG.show(this.lines('tour_abkuerzen'), () => { this.fade = { t: 0, door: { to: A.map, tx: A.x, ty: A.y, dir: A.dir }, done: false }; });
    });
  },
  // Figuren für Szenen
  npcByChar(ch) { return visibleNpcs(DATA.maps[this.mapId], this.ctx()).find(n => n.char === ch) || null; },
  npcWalk(n, to, dir) {
    const m = DATA.maps[this.mapId];
    if (n.hx === undefined) { n.hx = n.x; n.hy = n.y; n.fx = n.x; n.fy = n.y; n.t = 1; n.par = 0; n.cd = 1; }
    const path = findPath(m, { x: n.x, y: n.y }, { x: to[0], y: to[1] }, this.ctx(), 80);
    n.skript = true; n.endDir = dir || null;
    if (path) n.path = path.slice(1);
    else { n.x = n.fx = to[0]; n.y = n.fy = to[1]; n.path = []; }
  },
  walkPlayer(to, dir) {
    const path = findPath(DATA.maps[this.mapId], this.player, { x: to[0], y: to[1] }, this.ctx(), 80);
    this.autoPath = path ? path.slice(1) : []; this.autoDir = dir || null;
  },
  stepTo(nx, ny) {
    const p = this.player;
    p.dir = nx > p.x ? 'right' : nx < p.x ? 'left' : ny > p.y ? 'down' : 'up';
    let px = p.x, py = p.y;
    this.followers.forEach(f => {
      const ox = f.x, oy = f.y;
      if (ox !== px || oy !== py) { f.fx = ox; f.fy = oy; f.x = px; f.y = py; f.moving = true; f.t = 0; f.par ^= 1; f.dir = px > ox ? 'right' : px < ox ? 'left' : py > oy ? 'down' : 'up'; }
      px = ox; py = oy;
    });
    p.fx = p.x; p.fy = p.y; p.x = nx; p.y = ny; p.moving = true; p.t = 0; p.par ^= 1;
  },
  banner(text) { this.bannerMsg = { text, t0: this.time }; },
  // Begleiter stellen sich hinter Charly auf (beim Betreten eines Raums und nach Szenen, in denen sie woanders lagen)
  placeFollowers() {
    const p = this.player, back = DIRS[p.dir] ? [-DIRS[p.dir][0], -DIRS[p.dir][1]] : [0, 1], m = DATA.maps[this.mapId];
    let bx = p.x, by = p.y;
    this.followers = this.save.followers.map(ch => {
      const nx = bx + back[0], ny = by + back[1];
      if (!blockedAt(m, nx, ny, this.ctx()) && !doorAt(m, nx, ny)) { bx = nx; by = ny; }
      return { char: ch, x: bx, y: by, fx: bx, fy: by, dir: p.dir, t: 1, moving: false, par: 0, pose: null };
    });
  },
  // Ein Begleiter läuft in einer Szene allein irgendwohin (z. B. ins Körbchen)
  followerWalk(f, to, dir) {
    const path = findPath(DATA.maps[this.mapId], { x: f.x, y: f.y }, { x: to[0], y: to[1] }, this.ctx(), 80);
    f.endDir = dir || null; f.skript = true;
    if (path) f.path = path.slice(1);
    else { f.x = f.fx = to[0]; f.y = f.fy = to[1]; f.path = []; }
  },

  enterMap(mid, x, y, dir) {
    if (mid !== this.mapId) { this.seqPos = {}; this.ortT = this.time; }   // Kerzen-Fortschritt gilt nur, solange man im Raum bleibt
    this.mapId = mid; this.bubble = null; this.autoPath = null;   // ein angefangener Weg gilt nur im alten Raum
    this.player = { x, y, fx: x, fy: y, dir, t: 1, moving: false, par: 0 };
    const m = DATA.maps[mid];
    this.placeFollowers();
    const s = this.save;
    if (s.besucht.indexOf(mid) < 0) s.besucht.push(mid);
    // Drinnen (ohne Kämpfe) ist es warm: Wärme voll, Ort merken für das Aufwachen nach einer Niederlage
    if (!m.kampf) { s.waerme = waermeMax(s); s.energie = ENERGIE_MAX; s.warm = { map: mid, x, y, dir }; }
    this.kampfSchritte = 0; this.alarm = null;
    AU.playMusic(m.music);
    this.guideSpawn();   // Führung (Prolog oder Lotse) geht im neuen Raum weiter, sonst keine
    // Verfolger (z. B. vereiste Rüstungen) stehen bei jedem Betreten wieder auf ihrem Ausgangsplatz
    (m.npcs || []).forEach(n => { if (n.verfolgt && n.hx !== undefined) { n.x = n.fx = n.hx; n.y = n.fy = n.hy; n.moving = false; } });
    // Jede Verfolger-Gruppe warnt beim ersten Mal (eigener Dialog/Flag in n.kampf, siehe verfolgerFaengtEin)
    visibleNpcs(m, this.ctx()).forEach(n => {
      if (n.verfolgt && n.kampf && n.kampf.warnung && n.kampf.warnFlag && !s.flags[n.kampf.warnFlag]) {
        s.flags[n.kampf.warnFlag] = true; this.queue.push(() => this.say(n.kampf.warnung));
      }
    });
  },

  // --- Hilfen für die Darstellung ---
  renderPos(e) { const t = e.moving ? e.t : 1; return { x: Math.round((e.fx + (e.x - e.fx) * t) * TILE), y: Math.round((e.fy + (e.y - e.fy) * t) * TILE) }; },
  walkFrame(e) { if (!e.moving) return 0; return e.t < 0.5 ? (e.par ? 1 : 2) : 0; },

  // --- Hauptschleife ---
  update(dt) {
    this.time += dt;
    if (UI.panelOpen()) { IN.clear(); return; }
    if (this.mode === 'title') return this.updateTitle();
    this.saveTimer += dt; if (this.saveTimer > 30) { this.saveTimer = 0; this.persist(); }
    this.dayTimer += dt; if (this.dayTimer > 60) { this.dayTimer = 0; this.refreshDay(true); }
    this.save.playMs += dt * 1000;
    SZ.tick(dt);
    if (this.fade) return this.updateFade(dt);
    if (this.mode === 'szene') {
      this.updateNpcs(dt); this.guideUpdate(dt); this.moveTick(dt, false);
      if (DLG.open) DLG.update(dt); else SZ.update(dt);
      return;
    }
    if (DLG.open) { DLG.update(dt); this.moveTick(dt, false); return; }
    if (this.mode === 'frage') {
      const r = UI.navigate(this.frage.opts.length);
      if (r === null) return;
      const f = this.frage; this.frage = null; this.mode = 'play'; f.cb(r); return;
    }
    if (this.mode === 'menu') return this.updateMenu();
    if (this.mode === 'rueck') return this.updateRueck();
    if (this.mode === 'mini') return this.updateMini(dt);
    if (this.mode === 'zauber') return this.updateSpell();
    if (this.mode === 'kampf') return KB.update(dt);
    if (this.mode === 'stufe') return this.updateStufe();
    if (this.alarm) { this.alarm.t -= dt; this.moveTick(dt, false); if (this.alarm.t <= 0) { const g = this.alarm.g; this.alarm = null; this.startFight(g, null); } return; }
    if (this.demo) this.updateDemo();
    this.updateNpcs(dt); this.guideUpdate(dt);
    if (this.mode === 'questlog' || this.mode === 'lied' || this.mode === 'karte' || this.mode === 'hilfe') {
      if (IN.take('up')) UI.scroll--; if (IN.take('down')) UI.scroll++;
      const L = this.liedNeu;
      if (this.mode === 'lied' && L) {
        if (IN.take('a') || IN.take('b') || IN.take('menu')) { if (this.time - L.t0 < 3.4) { L.t0 = this.time - 3.4; return; } this.liedNeu = null; this.mode = 'play'; AU.sfx('menue'); L.cb(); }
        return;
      }
      if (IN.take('a') || IN.take('b') || IN.take('menu')) { AU.sfx('zurueck'); this.mode = 'menu'; }
      return;
    }
    if (this.sniffT > 0) { this.sniffT -= dt; if (this.sniffT <= 0) this.sniffDone(); this.moveTick(dt, false); return; }
    if (IN.take('menu')) { AU.sfx('menue'); this.mode = 'menu'; UI.sel = 0; return; }
    if (IN.take('a')) { if (!this.player.moving) this.interact(); }
    else if (IN.take('b')) { if (!this.player.moving) this.sniff(); }
    this.moveTick(dt, true);
  },
  moveTick(dt, allowInput) {
    const all = [this.player].concat(this.followers);
    let arrived = false;
    all.forEach(e => { if (e.moving) { e.t += dt / STEP_TIME; if (e.t >= 1) { e.t = 1; e.moving = false; e.fx = e.x; e.fy = e.y; if (e === this.player) arrived = true; } } });
    this.followers.forEach(f => {
      if (f.moving || !f.path) return;
      if (!f.path.length) { if (f.endDir) f.dir = f.endDir; f.path = null; return; }
      const n = f.path.shift();
      f.dir = n.x > f.x ? 'right' : n.x < f.x ? 'left' : n.y > f.y ? 'down' : 'up';
      f.fx = f.x; f.fy = f.y; f.x = n.x; f.y = n.y; f.t = 0; f.moving = true; f.par ^= 1;
    });
    if (arrived && this.mode !== 'szene' && this.onArrive()) return;
    if (this.autoPath && !this.player.moving) {
      if (this.autoPath.length) { const n = this.autoPath.shift(); this.stepTo(n.x, n.y); }
      else { if (this.autoDir) this.player.dir = this.autoDir; this.autoPath = null; }
      return;
    }
    if (this.turnHold > 0) { this.turnHold -= dt; if (!IN.dir()) this.turnHold = 0; }
    if (allowInput && !this.player.moving) { const d = IN.dir(); if (d) this.tryMove(d); }
  },
  tryMove(d) {
    const p = this.player, m = DATA.maps[this.mapId], ctx = this.ctx();
    const nx = p.x + DIRS[d][0], ny = p.y + DIRS[d][1];
    // Steht Jörn oder Diego direkt dort: erst nur umdrehen (dann kann man sie mit A ansprechen), beim nächsten Druck Platz tauschen
    if (p.dir !== d && this.followers.some(f => f.x === nx && f.y === ny)) { p.dir = d; this.turnHold = 0.25; return; }
    if (this.turnHold > 0) return;
    p.dir = d;
    if (blockedAt(m, nx, ny, ctx)) {
      const o = objAt(m, nx, ny, ctx), sp = spotAt(m, nx, ny, ctx);
      if (o && o.bump && o.talk) this.runTalk(pickTalk(o.talk, ctx));
      else if (sp && sp.bump) this.runTalk(pickTalk(sp.talk, ctx));
      return;
    }
    const tuer = doorAt(m, nx, ny);
    if (tuer && this.tourAktiv() && !this.tourTuerOk(tuer)) return;
    this.stepTo(nx, ny);
  },
  onArrive() {
    const m = DATA.maps[this.mapId], d = doorAt(m, this.player.x, this.player.y);
    if (d) {
      const st = this.tourStation();
      if (st && st.map === this.mapId && d.to === st.nach) this.save.flags.tour++;
      AU.sfx('tuer'); this.fade = { t: 0, door: d, done: false }; return true;
    }
    const nah = this.revealedNear(); if (nah) { this.findSecret(nah); return true; }
    return this.checkEncounter(m);
  },
  // --- Kämpfe: plötzliche Überfälle im tiefen Schnee ---
  checkEncounter(m) {
    const K = m.kampf, p = this.player;
    if (!K || !condsOk(K.if, this.ctx()) || !(DATA.tiles[tileChar(m, p.x, p.y)] || {}).kampf) return false;
    this.kampfSchritte = (this.kampfSchritte || 0) + 1;
    const chance = this.kampfTest !== undefined ? this.kampfTest : K.chance;
    if (this.kampfSchritte <= (K.schonung || 0) && this.kampfTest === undefined) return false;
    if (Math.random() >= chance) return false;
    const g = kampfGruppeWaehlen(K, this.day, null, this.save.stufe);
    if (!g) return false;
    // Diego spürt die Gefahr zuerst
    const d = this.followers.find(f => f.char === 'diego');
    AU.sfx('knurren');
    if (d) { d.dir = p.dir; this.bubble = { e: d, text: 'Grrr …!', t0: this.time }; }
    this.alarm = { t: d ? 0.9 : 0.4, g };
    return true;
  },
  // Neue Stufe: Charly wählt mehr Kraft oder mehr Lebenspunkte
  stufeFrage() { if (!(this.save.wahl > 0)) return this.next(); this.mode = 'stufe'; UI.sel = 0; },
  updateStufe() {
    const r = UI.navigate(2);
    if (r === null || r < 0) return;
    stufeWaehlen(this.save, r === 0 ? 'kraft' : 'lp'); AU.sfx('fund');
    this.banner(r === 0 ? 'Kraft ' + this.save.kraft + ': Charlys Zauber treffen stärker' : 'Lebenspunkte: Wärme jetzt ' + waermeMax(this.save));
    this.persist();
    if (this.save.wahl > 0) return;
    this.mode = 'play'; this.next();
  },
  startFight(gruppe, talk) {
    const s = this.save; this.kampfTalk = talk;
    this.mode = 'kampf'; this.bubble = null; this.trail = null;
    AU.sfx('kampf'); AU.playMusic('kampf');
    const helfer = this.helfer();
    KB.start(gruppe, { kulisse: (DATA.kampf.gruppen[gruppe] || {}).kulisse || DATA.maps[this.mapId].kulisse || null, max: waermeMax(s), waerme: s.waerme, energie: s.energie, kakao: s.kakao, kraft: s.kraft, zauber: this.spells(), diego: s.followers.indexOf('diego') >= 0, joern: !!helfer, helfer: helfer || 'joern' },
      (ende, F) => this.endFight(ende, F, talk));
  },
  // Wer Charly begleitet und im Kampf hilft: Jörn, in der Frostnacht Lotte (Kräutertee statt Kakao)
  helfer() { const f = this.save.followers; return f.indexOf('joern') >= 0 ? 'joern' : f.indexOf('lotte') >= 0 ? 'lotte' : null; },
  // Dialog-Variante, wenn Lotte statt Jörn dabei ist (z. B. kamin_noch_lotte)
  helferDialog(id) { const h = this.helfer(); return h && h !== 'joern' && DATA.dialogs[id + '_' + h] ? id + '_' + h : id; },
  // Frostnacht: in diesen Räumen ist es dunkel und kalt (welt.json "frostnacht")
  // Klirrs Finsternis (welt.json "finsternis"): stockdunkel, nur ein kleiner Lichtkegel um Charly
  finsternis() { const F = DATA.welt.finsternis; return F && this.save && F.maps.indexOf(this.mapId) >= 0 && condsOk(F.if, this.ctx()) ? F : null; },
  frostnacht() { const F = DATA.welt.frostnacht; return !!F && !!this.save && F.maps.indexOf(this.mapId) >= 0 && condsOk(F.if, this.ctx()); },
  endFight(ende, F, talk) {
    const s = this.save, m = DATA.maps[this.mapId];
    this.mode = 'play'; this.kampfSchritte = 0;
    s.waerme = Math.max(1, F.waerme); s.energie = F.energie; s.kakao = F.kakao;
    if (ende === 'kalt' || ende === 'funke') {
      // Kein Game Over: Charly wacht am letzten warmen Ort auf (oder einem eigenen Rettungsort)
      const resc = talk && talk.niederlage;
      const w = (resc && resc.ort) || s.warm || DATA.welt.start;
      s.waerme = waermeMax(s); s.energie = ENERGIE_MAX;
      this.fade = { t: 0, door: { to: w.map, tx: w.x, ty: w.y, dir: w.dir || 'down' }, done: false };
      if (resc) {
        if (resc.kakao) s.kakao = Math.min(KAKAO_MAX, s.kakao + resc.kakao);
        const schon = resc.flag && !!s.flags[resc.flag];
        if (resc.flag) s.flags[resc.flag] = true;
        const sid = schon ? (resc.szeneKurz || resc.szene) : resc.szene;
        this.queue.push(() => this.szene(sid));
      } else {
        this.queue.push(() => this.say(this.helferDialog('kampf_aufwachen')));
      }
      setTimeout(() => { if (!DLG.open) this.next(); }, 700);
      this.persist(); return;
    }
    AU.playMusic(m.music);
    if (ende === 'sieg') {
      s.flags.siege = (s.flags.siege || 0) + 1;
      const ep = F.gegner.reduce((n, e) => n + (DATA.kampf.gegner[e.id].ep || 0), 0);
      const neu = epGeben(s, ep);
      this.banner(neu ? 'Charly erreicht Stufe ' + s.stufe + '!' : '+' + ep + ' Erfahrung');
      if (neu) AU.sfx('tuerchen');
      if (talk && talk.win) this.runTalk(talk.win);
      if (s.wahl > 0) this.queue.push(() => this.stufeFrage());
    }
    this.persist();
    if (!DLG.open) this.next();
  },
  updateFade(dt) {
    const f = this.fade; f.t += dt / 0.5;
    if (f.t >= 0.5 && !f.done) {
      f.done = true; this.trail = null;
      if (f.door) { this.enterMap(f.door.to, f.door.tx, f.door.ty, f.door.dir); this.persist(); }
      if (f.aktion) this.applyAction(f.aktion);
    }
    if (f.t >= 1) { this.fade = null; if (!DLG.open && this.mode === 'play') this.next(); }
    IN.clear();
  },

  // --- Sprechen und Untersuchen ---
  interact() {
    const p = this.player, m = DATA.maps[this.mapId], ctx = this.ctx();
    const tx = p.x + DIRS[p.dir][0], ty = p.y + DIRS[p.dir][1];
    const g = this.guide;
    if (g && !g.weg && g.x === tx && g.y === ty) { g.dir = { up: 'down', down: 'up', left: 'right', right: 'left' }[p.dir]; return this.guideFrage(); }
    const f = this.followers.find(e => e.x === tx && e.y === ty);
    if (f) { f.dir = { up: 'down', down: 'up', left: 'right', right: 'left' }[p.dir]; return this.runTalk(pickTalk(DATA.characters[f.char].talk, ctx)); }
    const n = npcAt(m, tx, ty, ctx);
    if (n) { if (n.pose !== 'schlaf') n.dir = { up: 'down', down: 'up', left: 'right', right: 'left' }[p.dir]; return this.runTalk(pickTalk(n.talk, ctx)); }
    const sec = this.secretHere(tx, ty);
    if (sec && (DATA.maps[this.mapId].secrets || []).some(s => (this.revealed[s.id] || s.offen) && s.x === sec.x && s.y === sec.y)) return this.findSecret(sec);
    const nah = this.revealedNear(); if (nah) return this.findSecret(nah);
    // Liegen mehrere Dinge übereinander (z. B. schwebende Kerzen über dem Buffet), zählt das, was etwas zu sagen hat
    const o = visibleObjs(m, ctx).find(x => x.talk && objCovers(x, tx, ty)) || objAt(m, tx, ty, ctx);
    if (o && o.talk) return this.runTalk(pickTalk(o.talk, ctx));
    const sp = spotAt(m, tx, ty, ctx);
    if (sp && sp.talk) return this.runTalk(pickTalk(sp.talk, ctx));
  },
  // Dialogtext mit Platzhaltern
  lines(id) {
    return DATA.dialogs[id].map(([sp, tx, taste]) => [sp, tx.replace(/\{tage\}/g, String(this.daysLeft())).replace(/\{tag\}/g, String(this.day)).replace(/\{schmuck\}/g, String(this.schmuckZahl())).replace(/\{kerzenrunde\}/g, String(Math.min(4, (this.save.flags.kerzen_runde || 0) + 1))).replace(/\{orgelrunde\}/g, String(Math.min(4, (this.save.flags.q18_orgel_runde || 0) + 1))), taste]);
  },
  // Schritt-Flags aller offenen Aufgaben, die noch fehlen: { flag: 'tag' | 'neben' }
  offeneSchritte() {
    const s = this.save, out = {};
    questIds().forEach(id => {
      const q = DATA.quests[id];
      if (q.day > this.day || s.done.indexOf(id) >= 0) return;
      q.steps.forEach(st => stepFlags(st).forEach(f => { if (!s.flags[f]) out[f] = q.neben ? 'neben' : 'tag'; }));
    });
    return out;
  },
  // Hat diese Figur gerade etwas für eine Aufgabe? (goldenes „!“ über dem Kopf)
  hatAufgabe(n, offen) {
    const t = pickTalk(n.talk, this.ctx()); if (!t || t.zauber && !this.spells().length) return false;
    const P = t.ordnen && DATA.puzzles[t.ordnen];
    const Z = (t.szene && DATA.szenen[t.szene] || []).concat(t.win && t.win.szene && DATA.szenen[t.win.szene] || []);
    const sets = (t.set || []).concat(t.win && t.win.set || [], P && P.win && P.win.set || [], ...Z.map(st => st.aktion && st.aktion.set || []));
    return sets.some(f => offen[f]);
  },
  schmuckZahl() { return Object.keys(this.save.flags).filter(k => k.indexOf('schmuck_') === 0).length; },
  // Rückblicke: gesehene Haken noch einmal ansehen
  rueckblicke() {
    const s = this.save, R0 = DATA.welt.rueckblicke || {};
    return Object.keys(R0).filter(id => {
      const d = +((/(\d+)/.exec(id) || [0, 0])[1]);
      return s.flags['gesehen_' + id] || s.tag > d || (s.tag === d && s.tagEnde) || (d === 0 && s.flags.prolog_fertig);
    }).map(id => ({ id, label: R0[id] }));
  },
  updateRueck() {
    const L = this.rueckblicke(), r = UI.navigate(L.length + 1);
    if (r === null) return;
    if (r < 0 || r === L.length) { this.mode = 'menu'; UI.sel = 3; return; }
    this.mode = 'play'; SZ.start(L[r].id);
  },
  say(id, cb) { DLG.show(this.lines(id), () => { if (cb) cb(); this.next(); }); },
  runTalk(t, cast) {
    if (!t) return;
    // Zauber nötig: erst das Zaubermenü, nur der richtige Spruch wirkt
    if (t.zauber && !cast) {
      const known = this.spells();
      if (!known.length) return this.say('zauber_keine');
      const menue = () => { this.spellAsk = t; this.mode = 'zauber'; UI.sel = Math.max(0, known.indexOf(this.lastSpell)); AU.sfx('menue'); };
      // Erst erzählen, wo etwas steckt (ohne den Spruch zu verraten), dann selbst den richtigen Zauber wählen
      if (t.hinweis) { DLG.show(this.lines(t.hinweis), menue); return; }
      menue();
      return;
    }
    let id = t.dialog;
    if (Array.isArray(id)) { const opts = id.filter(x => x !== this.lastTalk[id.join()]); id = pickOne(opts.length ? opts : id); this.lastTalk[t.dialog.join()] = id; }
    if (t.sound) AU.sfx(t.sound);
    if (t.seq) return this.seqPress(t.seq, t.val);
    const apply = () => {
      this.applyAction(t);
      if (t.demo) { this.demo = { id: t.demo, t0: this.time + 0.4, played: -1 }; this.seqPos = Object.assign({}, this.seqPos, { [t.demo]: 0 }); }
      if (t.minigame) this.startMini(t.minigame, () => this.runTalk(t.win));
      if (t.ordnen) this.ordnenStart(t.ordnen);
      if (t.kampf) this.startFight(t.kampf, t);
      if (t.szene) SZ.start(t.szene);
      if (t.tagende) { this.tagEndeFrage(); return true; }
    };
    if (id) this.say(id, apply);
    else if (!apply() && !t.szene && !t.kampf && !t.minigame && !t.ordnen) this.next();
  },
  // --- Reihenfolge durch Auswahl (z. B. Porträts): Jörn verrät nie, nur Fragen zum Einordnen ---
  ordnenStart(id) {
    this.ordnenPicks = []; this.ordnenRest = DATA.puzzles[id].teile.slice();
    this.ordnenFrage(id);
  },
  ordnenFrage(id) {
    const rest = this.ordnenRest;
    if (!rest.length) return this.ordnenEnde(id);
    this.frageStellen(this.ordnenPicks.length ? 'Und dann?' : DATA.puzzles[id].frage || 'In welcher Reihenfolge erklang es?', rest.map(t => t.label), r => {
      if (r < 0) return this.say('ordnen_abbruch');
      this.ordnenPicks.push(rest[r].id); rest.splice(r, 1); this.ordnenFrage(id);
    });
  },
  ordnenEnde(id) {
    const P = DATA.puzzles[id], f = this.save.flags;
    if (f[P.fertig]) return;
    if (this.ordnenPicks.join() === P.order.join()) this.runTalk(P.win);
    else { AU.sfx(P.failSound || 'jaul'); this.runTalk(P.fail); }
  },
  // --- Reihenfolge-Rätsel (z. B. singende Kerzen) ---
  // Aktuelle Folge eines Rätsels (bei mehreren Durchgängen die des laufenden Durchgangs)
  seqFolge(id) {
    const P = DATA.puzzles[id];
    if (!P.runden) return P.order;
    return P.runden[Math.min(P.runden.length - 1, this.save.flags[id + '_runde'] || 0)];
  },
  seqPress(id, val) {
    const P = DATA.puzzles[id];
    if (P.runden) return this.seqRunde(id, val);
    const f = this.save.flags, n = P.order.filter(v => f[id + '_' + v]).length;
    const note = P.notes[val - 1];
    if (f[id + '_' + val]) { AU.note(note); return; }
    if (P.order[n] === val) {
      f[id + '_' + val] = true; AU.note(note);
      if (n + 1 === P.order.length) this.runTalk(P.win); else this.persist();
    } else {
      P.order.forEach(v => { delete f[id + '_' + v]; });
      AU.sfx(P.failSound || 'jaul');
      this.runTalk(P.fail);
    }
  },
  // Rätsel mit Durchgängen: jede Kerze darf mehrfach vorkommen, Fehler = Durchgang von vorn
  seqRunde(id, val) {
    const P = DATA.puzzles[id], f = this.save.flags;
    AU.note(P.notes[val - 1]); this.flash = { id, val, t0: this.time };
    if (f[P.fertig]) return;
    const r = f[id + '_runde'] || 0, folge = P.runden[r], pos = (this.seqPos || {})[id] || 0;
    this.seqPos = Object.assign({}, this.seqPos, { [id]: 0 });
    if (folge[pos] !== val) { AU.sfx(P.failSound || 'jaul'); return this.runTalk(P.fail); }
    if (pos + 1 < folge.length) { this.seqPos[id] = pos + 1; return; }
    f[id + '_runde'] = r + 1; this.persist();
    if (r + 1 >= P.runden.length) return this.runTalk(P.win);
    AU.sfx('spur'); this.banner('Durchgang ' + (r + 1) + ' von ' + P.runden.length + ' geschafft!');
    // nach einer kurzen Pause spielt die Spieluhr die nächste, längere Melodie vor
    this.runTalk(Object.assign({}, P.weiter, { demo: id }));
  },
  flashVal(o) { const F = this.flash; return !!F && o.seq === F.id && o.seqVal === F.val && this.time - F.t0 < 0.45; },
  // --- Takt-Minispiel (Uhrmeister): Schläge merken und nachmachen ---
  spells() { return Object.keys(DATA.zauber).filter(z => this.save.flags['zauber_' + z]); },
  updateSpell() {
    const known = this.spells(), opts = known.length + 1, r = UI.navigate(opts);
    if (r === null) return;
    const t = this.spellAsk; this.spellAsk = null; this.mode = 'play';
    // Zauberstelle eines Verstecks bleibt aufgedeckt, bis der richtige Spruch gewirkt hat
    const nochmal = () => { if (t.secretId) this.revealed[t.secretId] = true; };
    if (r < 0 || r === known.length) return nochmal();
    const z = known[r]; this.lastSpell = z;
    if (z === t.zauber) { AU.sfx('zauber'); this.castFx = { t0: this.time, z }; this.runTalk(t, true); }
    else { nochmal(); AU.sfx('zauber'); DLG.show([['charly', DATA.zauber[z].name + '!'], ['', DATA.zauber[z].falsch]], () => this.next()); }
  },
  // Auswahlfragen (Skarn, Q20): Frage als Dialog, Antwort aus einer Liste; falsch = Tipp und dieselbe Frage noch einmal
  quizFrage(P, i, onWin) {
    if (i >= P.fragen.length) return onWin();
    const F = P.fragen[i], wer = P.wer || '';
    DLG.show([[wer, F.text]], () => this.frageStellen((P.titel || 'Frage') + ' ' + (i + 1) + ' von ' + P.fragen.length, F.opts, r => {
      if (r < 0 || r >= F.opts.length) return this.say(P.abbruch || 'quiz_abbruch');
      if (r === F.richtig) { AU.sfx('spur'); DLG.show([[wer, F.ok || 'Richtig.']], () => this.quizFrage(P, i + 1, onWin)); }
      else { AU.sfx('jaul'); DLG.show([[wer, P.falsch || 'Falsch.'], ['', 'Tipp: ' + F.tipp]], () => this.quizFrage(P, i, onWin)); }
    }));
  },
  startMini(cfg, onWin) {
    if (cfg.type === 'uhr') {
      this.mini = { cfg, onWin, type: 'uhr', round: 0, hour: 12, phase: 'frage', t: 0, fragen: DATA.puzzles[cfg.raetsel].fragen };
      this.mode = 'mini'; return;
    }
    if (cfg.type === 'tetris') {
      this.mini = { cfg, onWin, type: 'tetris', board: this.tetrisEmptyBoard(), cur: null, next: null, fallT: 0, fallBase: 0.8, score: 0, msg: null, msgT: 0 };
      this.mode = 'mini'; return;
    }
    if (cfg.type === 'lauf') {
      this.mini = { cfg, onWin, type: 'lauf', raetsel: DATA.puzzles[cfg.raetsel], round: 0, fehl: 0, versuch: 0 };
      this.laufNeu(); this.mode = 'mini'; return;
    }
    if (cfg.type === 'flug') {
      this.mini = { cfg, onWin, type: 'flug', raetsel: DATA.puzzles[cfg.raetsel], abschnitt: 0, fehl: 0, versuch: 0 };
      this.flugNeu(); this.mode = 'mini'; AU.sfx('wusch'); return;
    }
    if (cfg.type === 'kurven') return this.kurvenStart(cfg, onWin);
    if (cfg.type === 'platten') return this.plattenStart(cfg, onWin);
    if (cfg.type === 'erinnerung') return this.erinnerungStart(cfg, onWin);
    if (cfg.type === 'herz') return this.herzStart(cfg, onWin);
    if (cfg.type === 'sturm') return this.sturmStart(cfg, onWin);
    if (cfg.type === 'liedtau') return this.liedtauStart(cfg, onWin);
    if (cfg.type === 'glutball') return this.glutballStart(cfg, onWin);
    if (cfg.type === 'finallied') return this.finalliedStart(cfg, onWin);
    if (cfg.type === 'pakete') return this.paketeStart(cfg, onWin);
    if (cfg.type === 'phoenixruf') return this.phoenixrufStart(cfg, onWin);
    if (cfg.type === 'drachenflug') return this.dracheStart(cfg, onWin);
    if (cfg.type === 'quiz') return this.quizFrage(DATA.puzzles[cfg.raetsel], 0, onWin);
    if (cfg.type === 'eisstock') {
      this.mini = { cfg, onWin, type: 'eisstock', raetsel: DATA.puzzles[cfg.raetsel], verloren: 0 };
      this.eisNeuePartie(); this.mode = 'mini'; return;
    }
    if (cfg.type === 'schollen') {
      this.mini = { cfg, onWin, type: 'schollen', raetsel: DATA.puzzles[cfg.raetsel], fehl: 0, versuch: 0 };
      this.schollenNeu(); this.mode = 'mini'; return;
    }
    if (cfg.type === 'schneeball') {
      this.mini = { cfg, onWin, type: 'schneeball', raetsel: DATA.puzzles[cfg.raetsel], round: 0, fehl: 0, versuch: 0 };
      this.schneeballStart(); this.mode = 'mini'; return;
    }
    if (cfg.type === 'fernrohr') {
      const P = DATA.puzzles[cfg.raetsel];
      this.mini = { cfg, onWin, type: 'fernrohr', raetsel: P, frei: !!cfg.frei, v: { az: P.start.az, alt: P.start.alt }, phase: 'such', t: 0, such: 0, fehl: 0, tipp: false, msg: null, msgT: 0, aktiv: null };
      this.mode = 'mini'; AU.sfx('zahnrad'); return;
    }
    if (cfg.type === 'zahlenschloss') {
      // Anzahl der Zahlenräder: "stellen" im Rätsel (Standard 2, Q19: 3)
      const P = DATA.puzzles[cfg.raetsel];
      this.mini = { cfg, onWin, type: 'zahlenschloss', raetsel: P, round: 0, digits: new Array(P.stellen || 2).fill(0), active: 0, phase: 'frage', t: 0, fehler: {} };
      this.mode = 'mini'; AU.sfx('zahnrad'); return;
    }
    if (cfg.type === 'lichtfalle') {
      this.mini = { cfg, onWin, type: 'lichtfalle', raetsel: DATA.puzzles[cfg.raetsel] };
      this.lichtfalleNeu(); this.mode = 'mini'; AU.sfx('wusch'); return;
    }
    if (cfg.type === 'schlange') {
      this.mini = { cfg, onWin, type: 'schlange', raetsel: DATA.puzzles[cfg.raetsel], versuch: 0 };
      this.schlangeNeu(); this.mode = 'mini'; AU.sfx('zauber'); return;
    }
    if (cfg.type === 'labyrinth') {
      this.mini = { cfg, onWin, type: 'labyrinth', raetsel: DATA.puzzles[cfg.raetsel], level: 0 };
      this.labyrinthNeu(); this.mode = 'mini'; AU.sfx('zahnrad'); return;
    }
    const dirs = ['up', 'right', 'down', 'left'], seq = [];
    for (let i = 0; i < cfg.rounds[0]; i++) seq.push(pickOne(dirs));
    this.mini = { cfg, onWin, round: 0, seq, phase: 'show', t: -0.6, idx: -1, pos: 0, lit: null, litT: 0 };
    this.mode = 'mini';
  },
  updateMini(dt) {
    if (this.mini.type === 'uhr') return this.updateUhr(dt);
    if (this.mini.type === 'tetris') return this.updateTetris(dt);
    if (this.mini.type === 'lauf') return this.updateLauf(dt);
    if (this.mini.type === 'flug') return this.updateFlug(dt);
    if (this.mini.type === 'eisstock') return this.updateEisstock(dt);
    if (this.mini.type === 'kurven') return this.updateKurven(dt);
    if (this.mini.type === 'platten') return this.updatePlatten(dt);
    if (this.mini.type === 'erinnerung') return this.updateErinnerung(dt);
    if (this.mini.type === 'herz') return this.updateHerz(dt);
    if (this.mini.type === 'sturm') return this.updateSturm(dt);
    if (this.mini.type === 'liedtau') return this.updateLiedtau(dt);
    if (this.mini.type === 'glutball') return this.updateGlutball(dt);
    if (this.mini.type === 'finallied') return this.updateFinallied(dt);
    if (this.mini.type === 'pakete') return this.updatePakete(dt);
    if (this.mini.type === 'phoenixruf') return this.updatePhoenixruf(dt);
    if (this.mini.type === 'drachenflug') return this.updateDrache(dt);
    if (this.mini.type === 'schollen') return this.updateSchollen(dt);
    if (this.mini.type === 'schneeball') return this.updateSchneeball(dt);
    if (this.mini.type === 'fernrohr') return this.updateFernrohr(dt);
    if (this.mini.type === 'zahlenschloss') return this.updateZahlenschloss(dt);
    if (this.mini.type === 'labyrinth') return this.updateLabyrinth(dt);
    if (this.mini.type === 'lichtfalle') return this.updateLichtfalle(dt);
    if (this.mini.type === 'schlange') return this.updateSchlange(dt);
    const M = this.mini, dirs = ['up', 'right', 'down', 'left'];
    M.t += dt; M.litT -= dt; if (M.litT <= 0) M.lit = null;
    if (IN.take('b') || IN.take('menu')) { this.mini = null; this.mode = 'play'; this.say('takt_abbruch'); return; }
    if (M.phase === 'show') {
      const i = Math.floor(M.t / 0.62);
      if (i > M.idx && i < M.seq.length && M.t >= 0) { M.idx = i; M.lit = M.seq[i]; M.litT = 0.42; AU.tick(M.seq[i]); }
      if (M.t > M.seq.length * 0.62 + 0.2) { M.phase = 'input'; M.pos = 0; }
      IN.clear();
    } else if (M.phase === 'input') {
      const d = dirs.find(k => IN.take(k));
      if (!d) return;
      M.lit = d; M.litT = 0.25; AU.tick(d);
      if (d !== M.seq[M.pos]) { M.phase = 'fail'; M.t = 0; AU.sfx('jaul'); return; }
      M.pos++;
      if (M.pos >= M.seq.length) { M.phase = 'ok'; M.t = 0; AU.sfx('spur'); }
    } else if (M.phase === 'fail' && M.t > 1.4) { M.phase = 'show'; M.t = -0.3; M.idx = -1; }
    else if (M.phase === 'ok' && M.t > 1.1) {
      M.round++;
      if (M.round >= M.cfg.rounds.length) { const cb = M.onWin; this.mini = null; this.mode = 'play'; cb(); return; }
      while (M.seq.length < M.cfg.rounds[M.round]) M.seq.push(pickOne(dirs));
      M.phase = 'show'; M.t = -0.3; M.idx = -1;
    }
  },
  applyAction(t) {
    const s = this.save;
    (t.set || []).forEach(f => { s.flags[f] = true; });
    (t.unset || []).forEach(f => { delete s.flags[f]; });
    if (t.join && s.followers.indexOf(t.join) < 0) {
      // dort loslaufen, wo die Figur gerade wirklich steht (nicht an einem Platz von einem anderen Tag)
      const alle = (DATA.maps[this.mapId].npcs || []).filter(n => n.char === t.join), n = alle.find(n => condsOk(n.if, this.ctx())) || alle[0];
      s.followers.push(t.join);
      const last = this.followers[this.followers.length - 1] || this.player;
      const at = n || last;
      this.followers.push({ char: t.join, x: at.x, y: at.y, fx: at.x, fy: at.y, dir: 'down', t: 1, moving: false, par: 0, pose: null });
    }
    if (t.glut && s.glut.indexOf(t.glut) < 0) {
      const vor = waermeMax(s); s.glut.push(t.glut); const nach = waermeMax(s);
      s.waerme = Math.min(nach, s.waerme + (nach - vor));
      this.banner(nach > vor ? 'Charly ist wärmer geworden! Wärme ' + nach : 'Glutsplitter ' + s.glut.length + ' – noch ' + (3 - s.glut.length % 3) + ' bis zu mehr Wärme');
    }
    // Verschnaufpause vor einem schweren Kampf (z. B. Gretes Tee vor dem Eisgolem): Wärme und Energie voll
    if (t.aufwaermen) { s.waerme = waermeMax(s); s.energie = ENERGIE_MAX; this.banner('Wärme und Energie wieder voll'); }
    if (t.schmuck && !s.flags['schmuck_' + t.schmuck]) { s.flags['schmuck_' + t.schmuck] = true; this.banner('Neuer Schmuck für den Baum in der Großen Halle!'); }
    if (t.geheimnis && s.secrets.indexOf(t.geheimnis) < 0) s.secrets.push(t.geheimnis);
    if (t.leave) { s.followers = s.followers.filter(c => c !== t.leave); this.followers = this.followers.filter(f => f.char !== t.leave); }
    const neu = updateQuests(s, this.day);
    neu.forEach(id => this.queue.push(() => {
      if (DATA.quests[id].neben) { AU.sfx('fund'); this.banner('Nebenaufgabe erledigt: ' + DATA.quests[id].title); this.next(); return; }
      setTimeout(() => AU.sfx('tuerchen'), 900); this.banner('Winterfragment ' + DATA.quests[id].day + ' gefunden!');
      DLG.show([['', 'Ein eisblauer Splitter leuchtet auf. Darin klingt eine Zeile des Phönixlieds:'], ['', '„' + liedZeile(DATA.quests[id].day) + '“']], () => this.next()); }));
    this.persist();
  },

  // Uhr-Rätsel: Denkaufgabe lesen, Zeiger stellen, mit A bestätigen
  updateUhr(dt) {
    const M = this.mini; M.t += dt;
    if (IN.take('b') || IN.take('menu')) { this.mini = null; this.mode = 'play'; this.say('takt_abbruch'); return; }
    if (M.phase === 'ok') { if (M.t > 1.6) { M.round++; M.phase = 'frage'; M.t = 0; M.hour = 12; if (M.round >= M.fragen.length) { const cb = M.onWin; this.mini = null; this.mode = 'play'; cb(); } } return; }
    if (M.phase === 'falsch' && M.t > 1.6) { M.phase = 'frage'; M.t = 0; }
    if (IN.take('right') || IN.take('up')) { M.hour = M.hour % 12 + 1; AU.sfx('zahnrad'); }
    if (IN.take('left') || IN.take('down')) { M.hour = (M.hour + 10) % 12 + 1; AU.sfx('zahnrad'); }
    if (IN.take('a') && M.phase === 'frage') {
      if (M.hour === M.fragen[M.round].stunde) { M.phase = 'ok'; M.t = 0; AU.sfx('fund'); }
      else { M.phase = 'falsch'; M.t = 0; AU.sfx('stoss'); M.fehler = Object.assign({}, M.fehler, { [M.round]: true }); }
    }
  },
  // Zahlenschloss-Rätsel (Regal-Bücher): zwei Zahlenräder drehen, bis der berechnete Code passt
  updateZahlenschloss(dt) {
    const M = this.mini, P = M.raetsel; M.t += dt;
    if (IN.take('b') || IN.take('menu')) { this.mini = null; this.mode = 'play'; this.say('zahlenschloss_abbruch'); return; }
    if (M.phase === 'ok') {
      if (M.t > 1.6) {
        M.round++;
        if (M.round >= P.schloesser.length) { const cb = M.onWin; this.mini = null; this.mode = 'play'; cb(); return; }
        M.phase = 'frage'; M.t = 0; M.digits = M.digits.map(() => 0); M.active = 0;
      }
      return;
    }
    if (M.phase === 'falsch' && M.t > 1.6) { M.phase = 'frage'; M.t = 0; }
    const nr = M.digits.length;
    if (IN.take('left')) { M.active = (M.active + nr - 1) % nr; AU.sfx('zahnrad'); }
    if (IN.take('right')) { M.active = (M.active + 1) % nr; AU.sfx('zahnrad'); }
    if (IN.take('up')) { M.digits[M.active] = (M.digits[M.active] + 1) % 10; AU.sfx('zahnrad'); }
    if (IN.take('down')) { M.digits[M.active] = (M.digits[M.active] + 9) % 10; AU.sfx('zahnrad'); }
    if (IN.take('a') && M.phase === 'frage') {
      const code = M.digits.reduce((z, d) => z * 10 + d, 0);
      if (code === P.schloesser[M.round].code) { M.phase = 'ok'; M.t = 0; AU.sfx('fund'); }
      else { M.phase = 'falsch'; M.t = 0; AU.sfx('stoss'); M.fehler = Object.assign({}, M.fehler, { [M.round]: true }); }
    }
  },
  // Lichtfalle (Boss Klirr): Klirr pustet die Kerzen aus, Luxa kippt eine Kerze und ihre Nachbarn um.
  // Sind alle hell, schnappt die Falle zu (ein Treffer). Erreichte Phasen bleiben gespeichert; wer abbricht,
  // beginnt die laufende Phase beim nächsten Mal wieder mit Klirrs Ausgangsmuster. Regeln: src/core/lichtfalle.js
  lichtfalleNeu() {
    const M = this.mini, P = M.raetsel, f = this.save.flags;
    M.phase = Math.min(P.phasen.length - 1, f[P.fortschritt] || 0); M.ph = P.phasen[M.phase];
    M.an = new Array(lfAnzahl(M.ph)).fill(true); M.ziel = lfStart(M.ph); M.puste = M.ph.aus.slice();
    M.sel = 0; M.zuege = 0; M.min = lfMinZuege(M.ph, M.ziel); M.tipp = false; M.step = 'pusten'; M.t = -0.6; M.blitz = null;
    M.klirr = M.puste[0];
  },
  updateLichtfalle(dt) {
    const M = this.mini, P = M.raetsel; M.t += dt;
    if (IN.take('b') || IN.take('menu')) { this.mini = null; this.mode = 'play'; this.say('lichtfalle_abbruch'); return; }
    if (M.step === 'pusten') {
      // Klirr fliegt reihum und pustet die Kerzen seines Musters aus
      IN.clear();
      if (M.t >= 0.45 && M.puste.length) { const i = M.puste.shift(); M.klirr = i; M.an[i] = false; M.t = 0; AU.sfx('puff'); M.blitz = { i: [i], t0: this.time, aus: true }; }
      else if (!M.puste.length && M.t > 0.7) { M.step = 'spiel'; M.t = 0; M.klirr = lfKlirrPlatz(M.ph, M.an, M.sel); }
      return;
    }
    if (M.step === 'treffer') {
      IN.clear();
      if (M.t > 2.6) {
        const f = this.save.flags; f[P.fortschritt] = M.phase + 1; this.persist();
        if (M.phase + 1 >= P.phasen.length) { const cb = M.onWin; this.mini = null; this.mode = 'play'; cb(); return; }
        this.lichtfalleNeu();
      }
      return;
    }
    for (const d of ['up', 'down', 'left', 'right']) if (IN.take(d)) { M.sel = lfBewege(M.ph, M.sel, d); AU.sfx('zahnrad'); }
    if (IN.take('a')) {
      M.an = lfDruecke(M.ph, M.an, M.sel); M.zuege++;
      AU.sfx('zauber'); M.blitz = { i: lfNachbarn(M.ph, M.sel), t0: this.time };
      if (lfFertig(M.an)) { M.step = 'treffer'; M.t = 0; M.klirr = M.sel; AU.sfx('fund'); setTimeout(() => AU.sfx('wusch'), 500); return; }
      // Klirr hält das Licht nicht aus: Wird seine Kerze hell, huscht er zur dunklen Kerze, die am weitesten weg ist
      if (M.an[M.klirr]) M.klirr = lfKlirrPlatz(M.ph, M.an, M.sel);
      if (M.zuege > 2 * M.min + 1) M.tipp = true;
    }
  },
  // Kugelbahn (Astrolabium): Nach dem ersten Tastendruck rollt die Kugel ständig weiter. Das Steuerkreuz
  // lenkt ab dem nächsten Feld (vorgemerkt), die Gegenrichtung kehrt sofort um. Neben der Bahn fällt sie
  // hinunter, in ein Loch fällt sie hinein: Ebene von vorn. Regeln/Lösbarkeit: src/core/labyrinth.js
  labyrinthNeu() {
    const M = this.mini, lvl = labParse(M.raetsel.ebenen[M.level]);
    M.lvl = lvl; M.cell = { x: lvl.start.x, y: lvl.start.y }; M.next = null; M.dir = null; M.queue = [];
    M.prog = 0; M.pos = { x: lvl.start.x, y: lvl.start.y }; M.result = null; M.rolling = false; M.phase = 'spiel'; M.t = 0;
    M.speed = (M.raetsel.tempo || [])[M.level] || 1.8;
  },
  // Schlüsselschlange: der Zauberschlüssel wächst mit jedem Schloss; Biss in sich selbst = Runde von vorn
  schlangeNeu() {
    const M = this.mini;
    M.S = schlNeu(M.raetsel, (Date.now() + M.versuch * 7919) >>> 0);
    M.phase = 'warten'; M.t = 0; M.prog = 0; M.blitz = null; IN.clear();
  },
  updateSchlange(dt) {
    const M = this.mini, S = M.S, P = M.raetsel; M.t += dt;
    if (IN.take('b') || IN.take('menu')) { this.mini = null; this.mode = 'play'; this.say('schlange_abbruch'); return; }
    if (M.phase === 'biss') { IN.clear(); if (M.t > 1.8) { M.versuch++; this.schlangeNeu(); } return; }
    if (M.phase === 'fertig') { IN.clear(); if (M.t > 2) { const cb = M.onWin; this.mini = null; this.mode = 'play'; cb(); } return; }
    for (const d of ['up', 'right', 'down', 'left']) {
      if (!IN.take(d)) continue;
      if (M.phase === 'warten') { if (d !== SCHL.GEGEN[S.dir]) { S.dir = d; M.phase = 'lauf'; M.t = 0; AU.sfx('blip'); } }
      else if (schlLenke(S, d)) AU.sfx('menue');
    }
    if (M.phase === 'warten' && this.miniBot) M.phase = 'lauf';
    if (M.phase !== 'lauf') return;
    const tempo = P.tempo || [4, 6.5];
    M.prog += dt * (tempo[0] + (tempo[1] - tempo[0]) * S.n / S.ziel);
    while (M.prog >= 1) {
      M.prog -= 1;
      if (this.miniBot) { const d = schlBotRichtung(S); S.queue = d !== S.dir ? [d] : []; }
      const vorher = S.schloss, r = schlSchritt(S);
      if (r === 'schloss') { AU.note(['C5', 'D5', 'E5', 'G5', 'A5', 'C6'][S.n % 6]); M.blitz = { x: vorher.x, y: vorher.y, t0: this.time }; }
      if (r === 'biss') { M.phase = 'biss'; M.t = 0; M.prog = 0; AU.sfx('jaul'); return; }
      if (r === 'fertig') { M.phase = 'fertig'; M.t = 0; M.prog = 0; M.blitz = { x: vorher.x, y: vorher.y, t0: this.time }; AU.sfx('fund'); return; }
    }
  },
  updateLabyrinth(dt) {
    const M = this.mini; M.t += dt;
    if (IN.take('b') || IN.take('menu')) { this.mini = null; this.mode = 'play'; this.say('labyrinth_abbruch'); return; }
    if (M.phase === 'fail') { IN.clear(); if (M.t > 1.6) this.labyrinthNeu(); return; }
    if (M.phase === 'ok') {
      IN.clear();
      if (M.t > 1.1) {
        M.level++;
        if (M.level >= M.raetsel.ebenen.length) { const cb = M.onWin; this.mini = null; this.mode = 'play'; cb(); return; }
        this.labyrinthNeu();
      }
      return;
    }
    const schritt = d => { const r = labSchritt(M.lvl, M.cell, d); M.next = { x: r.x, y: r.y }; };
    for (const d of ['up', 'right', 'down', 'left']) {
      if (!IN.take(d)) continue;
      if (!M.dir) { M.dir = d; schritt(d); M.prog = 0; M.rolling = true; AU.sfx('hupf'); }
      else if (d === LAB.GEGEN[M.dir] && !M.queue.length) {
        // sofort umkehren: zurück zum Feld, von dem die Kugel kam
        const c = M.cell; M.cell = M.next; M.next = c; M.prog = 1 - M.prog; M.dir = d;
      } else {
        const last = M.queue.length ? M.queue[M.queue.length - 1] : M.dir;
        if (d !== last && M.queue.length < 2) M.queue.push(d);
      }
    }
    if (!M.rolling) return;
    M.prog += dt * M.speed;
    while (M.prog >= 1 && M.rolling) {
      M.prog -= 1; M.cell = M.next;
      const f = labFeld(M.lvl, M.cell.x, M.cell.y);
      if (f !== 'bahn') {
        M.rolling = false; M.prog = 0; M.result = f; M.t = 0;
        if (f === 'ziel') { M.phase = 'ok'; AU.sfx('fund'); } else { M.phase = 'fail'; AU.sfx(f === 'loch' ? 'puff' : 'wusch'); }
        break;
      }
      if (M.queue.length) { M.dir = M.queue.shift(); AU.sfx('blip'); }
      schritt(M.dir);
    }
    M.pos = M.rolling ? { x: M.cell.x + (M.next.x - M.cell.x) * M.prog, y: M.cell.y + (M.next.y - M.cell.y) * M.prog } : { x: M.cell.x, y: M.cell.y };
  },
  // Blüten-Lauf (wie der Dino-Lauf): Charly trägt die Blüten durch den Schnee, springt (A) über Eishügel
  // und duckt sich (B halten) unter dem Windhauch. Jede Berührung: der Durchgang beginnt von vorn. Physik: src/core/lauf.js
  laufNeu() {
    const M = this.mini, P = M.raetsel, tempo = laufTempo(P, M.round, M.fehl);
    M.strecke = laufStrecke(P, M.round, tempo); M.S = laufNeuStand(tempo);
    M.phase = 'bereit'; M.t = 0; M.acc = 0; M.treffer = null; M.hilfe = tempo < P.tempo[M.round];
  },
  updateLauf(dt) {
    const M = this.mini, P = M.raetsel;
    if (IN.take('menu')) { this.mini = null; this.mode = 'play'; this.say('lauf_abbruch'); return; }
    M.t += dt;
    if (M.phase !== 'lauf') {
      IN.clear();
      if (M.phase === 'bereit' && M.t > (M.versuch ? 1.1 : 2.4)) { M.phase = 'lauf'; M.t = 0; }
      else if (M.phase === 'fail' && M.t > 1.6) { M.versuch++; this.laufNeu(); }
      else if (M.phase === 'ok' && M.t > 1.8) {
        M.round++; M.fehl = 0; M.versuch = 0;
        if (M.round >= P.runden.length) { const cb = M.onWin; this.mini = null; this.mode = 'play'; cb(); return; }
        this.laufNeu();
      }
      return;
    }
    // Drücke zählen nur im ersten Rechenschritt, Halten in allen
    const ein = { sprung: IN.take('a') || IN.take('up'), duckDruck: IN.take('b') || IN.take('down'), duckHalten: IN.isDown('b') || IN.isDown('down') }, S = M.S;
    IN.clear();
    M.acc += Math.min(dt, 0.1);
    while (M.acc >= LAUF.DT) {
      M.acc -= LAUF.DT;
      const warDuck = S.duck;
      laufSchritt(S, LAUF.DT, ein);
      ein.sprung = false; ein.duckDruck = false;
      if (S.sprang) { S.sprang = false; AU.sfx('hupf'); }
      if (S.duck && !warDuck) AU.sfx('duck');
      const hit = laufTreffer(S, M.strecke);
      if (hit) { M.phase = 'fail'; M.t = 0; M.fehl++; M.treffer = hit; AU.sfx(P.failSound || 'autsch'); return; }
      if (S.x >= M.strecke.ziel) { M.phase = 'ok'; M.t = 0; AU.sfx('fund'); return; }
    }
  },
  // Wasserbecken-Schollen (wie Crossy Road): Charly hüpft mit dem Steuerkreuz über treibende Eisschollen.
  // Reihen ohne Scholle unter den Füßen: kurze Gnadenzeit, dann Sturz ins Wasser und von vorn. Physik: src/core/schollen.js
  schollenNeu() {
    const M = this.mini, P = M.raetsel;
    M.tempoFaktor = schollenTempo(P, M.fehl); M.lanes = schollenLanes(P);
    M.row = 0; M.x = (SCHOLLEN.COLS - 1) / 2; M.camRow = 0; M.faceDir = 'up'; M.batWarn = 0;
    M.phase = 'bereit'; M.t = 0; M.tWasser = 0; M.grace = SCHOLLEN.GRACE; M.hilfe = M.tempoFaktor < 1;
  },
  updateSchollen(dt) {
    const M = this.mini, P = M.raetsel;
    if (IN.take('b') || IN.take('menu')) { this.mini = null; this.mode = 'play'; this.say('schollen_abbruch'); return; }
    M.t += dt; M.camRow += (M.row - M.camRow) * Math.min(1, dt * 5);
    if (M.batWarn > 0) M.batWarn = Math.max(0, M.batWarn - dt);
    if (M.phase === 'bereit') {
      IN.clear();
      if (M.t > (M.versuch ? 1.1 : 2.2)) { M.phase = 'spiel'; M.t = 0; M.tWasser = 0; M.grace = SCHOLLEN.GRACE; }
      return;
    }
    if (M.phase === 'fail') { IN.clear(); if (M.t > 1.6) { M.versuch++; this.schollenNeu(); } return; }
    if (M.phase === 'ok') { IN.clear(); if (M.t > 1.8) { const cb = M.onWin; this.mini = null; this.mode = 'play'; cb(); } return; }
    M.tWasser += dt;
    const vor = IN.take('up'), zurueck = IN.take('down'), links = IN.take('left'), rechts = IN.take('right');
    IN.clear();
    if (vor && M.row < M.lanes - 1) {
      if (schollenHopBlockiert(M.row + 1, M.x, M.tWasser, M.lanes)) { AU.sfx('fledermaus'); M.batWarn = 0.9; }
      else { M.row++; M.faceDir = 'up'; AU.sfx('hupf'); M.grace = SCHOLLEN.GRACE; }
    } else if (zurueck && M.row > 0) {
      if (schollenHopBlockiert(M.row - 1, M.x, M.tWasser, M.lanes)) { AU.sfx('fledermaus'); M.batWarn = 0.9; }
      else { M.row--; M.faceDir = 'down'; AU.sfx('hupf'); M.grace = SCHOLLEN.GRACE; }
    }
    if (links) { M.x = Math.max(0, M.x - SCHOLLEN.SCHRITT); M.faceDir = 'left'; }
    if (rechts) { M.x = Math.min(SCHOLLEN.COLS - 1, M.x + SCHOLLEN.SCHRITT); M.faceDir = 'right'; }
    if (schollenIstScholle(M.row)) {
      if (schollenDeckt(P, M.row, M.x, M.tWasser, M.tempoFaktor)) {
        M.grace = SCHOLLEN.GRACE;
        const { dir } = schollenReihe(P, M.row, M.tempoFaktor);
        M.x += dir * schollenSpeedAt(P, M.row, M.tempoFaktor, M.tWasser) * dt;
      } else M.grace -= dt;
      if (M.grace <= 0 || M.x < 0 || M.x > SCHOLLEN.COLS - 1) { M.phase = 'fail'; M.t = 0; M.fehl++; AU.sfx(P.failSound || 'platsch'); return; }
    } else M.grace = SCHOLLEN.GRACE;
    if (M.row >= M.lanes - 1) { M.phase = 'ok'; M.t = 0; AU.sfx('fund'); }
  },
  // Schneeballschlacht (N07): ◀ ▶ ausweichen, A werfen. Zu oft erwischt: der Durchgang beginnt von vorn. Regeln: src/core/schneeball.js
  schneeballStart() {
    const M = this.mini;
    M.S = schneeballNeu(M.raetsel, M.round, (Date.now() + M.versuch * 7919 + M.round * 104729) >>> 0, schneeballHilfe(M.fehl));
    M.phase = 'bereit'; M.t = 0; M.acc = 0; M.hilfe = M.S.hilfe > 1;
  },
  updateSchneeball(dt) {
    const M = this.mini, P = M.raetsel, S = M.S;
    if (IN.take('b') || IN.take('menu')) { this.mini = null; this.mode = 'play'; this.say('n07_abbruch'); return; }
    M.t += dt;
    if (M.phase !== 'spiel') {
      IN.clear();
      if (M.phase === 'bereit' && M.t > (M.versuch ? 1.1 : 2.4)) { M.phase = 'spiel'; M.t = 0; }
      else if (M.phase === 'fail' && M.t > 1.8) { M.versuch++; this.schneeballStart(); }
      else if (M.phase === 'ok' && M.t > 1.8) {
        M.round++; M.fehl = 0; M.versuch = 0;
        if (M.round >= P.runden.length) { const cb = M.onWin; this.mini = null; this.mode = 'play'; cb(); return; }
        this.schneeballStart();
      }
      return;
    }
    let ein = this.miniBot ? null : { links: IN.take('left'), rechts: IN.take('right'), wurf: IN.take('a') || IN.take('up') };
    IN.clear();
    if (this.miniBot && !M.bot) M.bot = schneeballBot(0.15);
    M.acc += Math.min(dt, 0.1);
    while (M.acc >= SCHNEEBALL.DT) {
      M.acc -= SCHNEEBALL.DT;
      schneeballSchritt(S, SCHNEEBALL.DT, ein || M.bot(S)); if (ein) ein = {};
      S.ev.splice(0).forEach(e => { const ton = { wurf: 'schneeball', gegnerwurf: 'duck', treffer: 'treffer', autsch: 'autsch' }[e]; if (ton) AU.sfx(ton); });
      if (S.ende === 'sieg') { M.phase = 'ok'; M.t = 0; AU.sfx('fund'); return; }
      if (S.ende === 'verloren') { M.phase = 'fail'; M.t = 0; M.fehl++; return; }
    }
  },
  // Fernrohr der Sternwarte: den Nachthimmel absuchen und die Sternbilder der Sternkarte finden (Fortschritt bleibt gespeichert)
  fernrohrZiel() {
    const M = this.mini, f = this.save.flags;
    return M.frei ? null : M.raetsel.ziele.find(id => !f['stern_' + id]) || null;
  },
  // Manche Sternkarten (z. B. Junas) zeigen ein Sternbild erst ab einem bestimmten Tag – die Suche zieht sich über mehrere Nächte.
  fernrohrVerfuegbar(ziel) {
    const tage = this.mini.raetsel.tage;
    return !ziel || !tage || this.day >= (tage[ziel] || 0);
  },
  updateFernrohr(dt) {
    const M = this.mini, P = M.raetsel, f = this.save.flags;
    if (IN.take('b') || IN.take('menu')) { this.mini = null; this.mode = 'play'; this.say(M.frei ? 'fernrohr_zu' : 'fernrohr_abbruch'); return; }
    M.t += dt; if (M.msgT > 0) M.msgT -= dt;
    if (M.phase === 'fertig') { IN.clear(); if (M.t > 2.2) { const cb = M.onWin; this.mini = null; this.mode = 'play'; cb(); } return; }
    const dx = (IN.isDown('right') ? 1 : 0) - (IN.isDown('left') ? 1 : 0), dy = (IN.isDown('up') ? 1 : 0) - (IN.isDown('down') ? 1 : 0);
    if (dx || dy) M.v = himmelSchwenk(M.v, dx, dy, Math.min(dt, 0.1));
    M.aktiv = himmelImKreuz(P, M.v);
    if (M.aktiv === 'ruine' && !f.ruine_gesehen) { f.ruine_gesehen = true; this.persist(); }
    const ziel = this.fernrohrZiel();
    if (ziel && this.fernrohrVerfuegbar(ziel)) { M.such += dt; if (M.such > 45) M.tipp = true; }
    const a = IN.take('a'); IN.clear();
    if (!a) return;
    if (!M.aktiv || M.aktiv === 'ruine') { M.msg = M.aktiv === 'ruine' ? 'Die Mauern im Norden – kein Sternbild.' : 'Da ist nur Himmel. Schwenk das Fernrohr weiter!'; M.msgT = 1.8; AU.sfx('blip'); return; }
    const name = P.sternbilder[M.aktiv].name;
    if (M.frei || !ziel) { M.msg = name; M.msgT = 2; AU.note('E5'); return; }
    if (M.aktiv === ziel) {
      if (!this.fernrohrVerfuegbar(ziel)) { M.msg = name + ' schimmert heute nur blass. Komm in einer späteren Nacht wieder.'; M.msgT = 2.6; AU.sfx('blip'); return; }
      f['stern_' + ziel] = true; this.persist(); AU.sfx('fund');
      M.such = 0; M.tipp = false; M.fehl = 0;
      if (!this.fernrohrZiel()) { M.phase = 'fertig'; M.t = 0; M.msg = 'Alle gesuchten Sternbilder gefunden!'; M.msgT = 3; return; }
      M.msg = name + ' – gefunden!'; M.msgT = 2.2; return;
    }
    if (f['stern_' + M.aktiv]) { M.msg = name + ' hast du schon gefunden.'; M.msgT = 1.8; return; }
    M.fehl++; if (M.fehl >= 2) M.tipp = true;
    M.msg = 'Das ist ' + name.replace(/^Der /, 'der ').replace(/^Die /, 'die ') + ' – nicht das gesuchte Sternbild.'; M.msgT = 2.2; AU.sfx('puff');
  },
  // Nikolaus-Minispiel: Päckchen fallen lassen, verschieben, drehen, Reihen voll machen
  tetrisEmptyBoard() { return Array.from({ length: TETRIS_ROWS }, () => Array(TETRIS_COLS).fill(null)); },
  tetrisFits(piece) {
    const M = this.mini;
    return TETRIS_SHAPES[piece.shape].rots[piece.rot].every(([dx, dy]) => {
      const cx = piece.x + dx, cy = piece.y + dy;
      return cx >= 0 && cx < TETRIS_COLS && cy >= 0 && cy < TETRIS_ROWS && !M.board[cy][cx];
    });
  },
  tetrisSpawn() {
    const M = this.mini, ids = Object.keys(TETRIS_SHAPES), id = M.next || pickOne(ids);
    const def = TETRIS_SHAPES[id], cells0 = def.rots[0], maxX = Math.max(...cells0.map(c => c[0]));
    const piece = { shape: id, rot: 0, x: Math.floor((TETRIS_COLS - (maxX + 1)) / 2), y: 0, color: def.color };
    M.next = pickOne(ids);
    if (!this.tetrisFits(piece)) { M.board = this.tetrisEmptyBoard(); M.msg = 'Das Fach war voll – Jörn räumt auf!'; M.msgT = 1.6; AU.sfx('puff'); return; }
    M.cur = piece;
  },
  tetrisShift(dx) {
    const M = this.mini, p = Object.assign({}, M.cur, { x: M.cur.x + dx });
    if (this.tetrisFits(p)) M.cur.x = p.x;
  },
  tetrisRotate() {
    const M = this.mini, def = TETRIS_SHAPES[M.cur.shape], n = def.rots.length;
    if (n <= 1) return;
    const rot = (M.cur.rot + 1) % n, p = Object.assign({}, M.cur, { rot });
    if (this.tetrisFits(p)) { M.cur.rot = rot; AU.sfx('zahnrad'); }
  },
  tetrisDrop() {
    const M = this.mini, p = Object.assign({}, M.cur, { y: M.cur.y + 1 });
    if (this.tetrisFits(p)) { M.cur.y = p.y; return; }
    this.tetrisLock();
  },
  tetrisLock() {
    const M = this.mini, cur = M.cur;
    TETRIS_SHAPES[cur.shape].rots[cur.rot].forEach(([dx, dy]) => { M.board[cur.y + dy][cur.x + dx] = cur.color; });
    AU.sfx('blip'); M.cur = null;
    const full = [];
    for (let r = 0; r < TETRIS_ROWS; r++) if (M.board[r].every(c => c)) full.push(r);
    if (full.length) {
      const pts = [0, 100, 250, 450, 800][full.length] || 800;
      M.score += pts; M.msg = '+' + pts; M.msgT = 0.9;
      full.forEach(r => { M.board.splice(r, 1); M.board.unshift(Array(TETRIS_COLS).fill(null)); });
      AU.sfx('spur');
      if (M.score >= (M.cfg.target || 300)) { const cb = M.onWin; this.mini = null; this.mode = 'play'; AU.sfx('sieg'); cb(); return; }
    }
    this.tetrisSpawn();
  },
  updateTetris(dt) {
    const M = this.mini;
    if (IN.take('b') || IN.take('menu')) { this.mini = null; this.mode = 'play'; this.say('nikolaus_abbruch'); return; }
    if (M.msgT > 0) M.msgT -= dt;
    if (!M.cur) { this.tetrisSpawn(); return; }
    if (IN.take('left')) this.tetrisShift(-1);
    if (IN.take('right')) this.tetrisShift(1);
    if (IN.take('a')) this.tetrisRotate();
    M.fallT += dt;
    const speed = IN.dir() === 'down' ? 0.07 : M.fallBase;
    if (M.fallT >= speed) { M.fallT = 0; this.tetrisDrop(); }
  },
  // --- Belebung: Figuren schauen sich um, laufen ein Stück, sagen etwas ---
  occupied(x, y) {
    const p = this.player;
    return (p.x === x && p.y === y) || (p.fx === x && p.fy === y) || this.followers.some(f => (f.x === x && f.y === y) || (f.fx === x && f.fy === y));
  },
  updateNpcs(dt) {
    const m = DATA.maps[this.mapId], ctx = this.ctx(), list = visibleNpcs(m, ctx);
    list.forEach(n => {
      if (n.hx === undefined) { n.hx = n.x; n.hy = n.y; n.fx = n.x; n.fy = n.y; n.t = 1; n.par = 0; n.cd = 1 + Math.random() * 3; }
      if (n.moving) { n.t += dt / (STEP_TIME * (n.skript ? 1.3 : 2)); if (n.t >= 1) { n.t = 1; n.moving = false; n.fx = n.x; n.fy = n.y; } return; }
      // Verfolger (z. B. vereiste Rüstungen): laufen langsam, aber stur auf Charly zu
      if (n.verfolgt) { this.verfolgerSchritt(n, m, ctx, dt); return; }
      // Szenen: Figur läuft einen vorgegebenen Weg
      if (n.skript) {
        if (n.path && n.path.length) {
          const q = n.path[0];
          if (this.occupied(q.x, q.y) && n.path.length > 1) return;
          n.path.shift(); if (this.occupied(q.x, q.y)) { n.path = []; return; }
          n.dir = q.x > n.x ? 'right' : q.x < n.x ? 'left' : q.y > n.y ? 'down' : 'up';
          n.fx = n.x; n.fy = n.y; n.x = q.x; n.y = q.y; n.t = 0; n.moving = true; n.par ^= 1;
        } else if (n.endDir) { n.dir = n.endDir; n.endDir = null; }
        return;
      }
      if (n.pose === 'schlaf') return;
      n.cd -= dt; if (n.cd > 0) return;
      n.cd = 1.4 + Math.random() * 2.8;
      if (n.wander) {
        const d = pickOne(Object.keys(DIRS)), nx = n.x + DIRS[d][0], ny = n.y + DIRS[d][1];
        n.dir = d;
        if (Math.random() < 0.3 || Math.abs(nx - n.hx) + Math.abs(ny - n.hy) > n.wander) return;
        if (blockedAt(m, nx, ny, ctx) || doorAt(m, nx, ny) || this.occupied(nx, ny) || (m.secrets || []).some(q => q.x === nx && q.y === ny)) return;
        n.fx = n.x; n.fy = n.y; n.x = nx; n.y = ny; n.t = 0; n.moving = true; n.par ^= 1;
      } else if (n.turn) n.dir = pickOne(Array.isArray(n.turn) ? n.turn : Object.keys(DIRS));
    });
    // Sprechblasen
    this.bubbleCd = (this.bubbleCd || 3) - dt;
    if (this.bubble && this.time - this.bubble.t0 > 3.2) this.bubble = null;
    if (this.bubbleCd <= 0 && !this.bubble && this.mode !== 'szene') {
      this.bubbleCd = 3.5 + Math.random() * 5;
      const pool = list.filter(n => (DATA.characters[n.char].blasen || []).length).map(n => ({ e: n, ch: n.char }))
        .concat(this.followers.filter(f => (DATA.characters[f.char].blasen || []).length).map(f => ({ e: f, ch: f.char })));
      if (pool.length) { const w = pickOne(pool); this.bubble = { e: w.e, text: pickOne(DATA.characters[w.ch].blasen), t0: this.time }; }
    }
  },
  // Verfolger: ein Schritt pro kurzer Pause, stur Richtung Charly, nie durch Wände oder Türen.
  // Erreicht er sie (Abstand ≤ 1), beginnt der Kampf. Während einer geführten Tour (Prolog: Wurzelgrün,
  // oder ein Lotse wie Mailo führt voraus, this.guide) bleiben sie stehen – kein Kampf mitten in der Führung.
  verfolgerSchritt(n, m, ctx, dt) {
    if (this.mode !== 'play' || this.alarm || this.fade || this.guide) return;
    n.cd = (n.cd || 0) - dt; if (n.cd > 0) return;
    n.cd = 0.55;
    const p = this.player;
    if (Math.abs(p.x - n.x) + Math.abs(p.y - n.y) <= 1) { this.verfolgerFaengtEin(n); return; }
    const dx = p.x - n.x, dy = p.y - n.y;
    const tries = Math.abs(dx) >= Math.abs(dy) ? [[Math.sign(dx), 0], [0, Math.sign(dy)]] : [[0, Math.sign(dy)], [Math.sign(dx), 0]];
    for (const [ddx, ddy] of tries) {
      if (!ddx && !ddy) continue;
      const nx = n.x + ddx, ny = n.y + ddy;
      if (blockedAt(m, nx, ny, ctx) || doorAt(m, nx, ny) || this.occupied(nx, ny)) continue;
      n.dir = ddx > 0 ? 'right' : ddx < 0 ? 'left' : ddy > 0 ? 'down' : 'up';
      n.fx = n.x; n.fy = n.y; n.x = nx; n.y = ny; n.t = 0; n.moving = true; n.par ^= 1;
      return;
    }
  },
  // Jeder Verfolger trägt seinen eigenen Kampf (Gruppe + Sieg-Dialog/Flag) in n.kampf; ohne Angabe
  // gilt der alte Ahnengang-Kampf als Voreinstellung.
  verfolgerFaengtEin(n) {
    AU.sfx('knurren'); this.bubble = null; this.trail = null;
    const k = (n && n.kampf) || { gruppe: 'ruestungen_ahnengang', win: { dialog: 'q06_ruestung_sieg', set: ['q06_ruestung_sieg'] } };
    this.startFight(k.gruppe, { win: k.win, niederlage: k.niederlage });
  },
  // Vorführung eines Rätsels: Töne nacheinander, passende Objekte leuchten
  updateDemo() {
    const D = this.demo, P = DATA.puzzles[D.id], folge = this.seqFolge(D.id), i = Math.floor((this.time - D.t0) / 0.75);
    if (i !== D.played && i >= 0 && i < folge.length) {
      D.played = i; AU.note(P.notes[folge[i] - 1]);
      // Vorführung als Klirrs Streich: er huscht zur Kerze und pustet sie aus (Reifwölkchen)
      if (P.demoPuff) {
        const o = (DATA.maps[this.mapId].objects || []).find(x => x.seq === D.id && x.seqVal === folge[i]);
        if (o) { AU.sfx('puff'); SZ.fxList.push({ art: 'frost', x: o.x, y: o.y - 1, w: 1, t0: this.time, bis: this.time + 0.7, mid: this.mapId }); SZ.fxList.push({ art: 'klirr', x: o.x, y: o.y - 2, x2: o.x, y2: o.y - 2, t0: this.time, bis: this.time + 0.6, mid: this.mapId }); }
      }
    }
    if (i >= folge.length + 1) this.demo = null;
  },
  demoVal(o) {
    const D = this.demo; if (!D || o.seq !== D.id) return false;
    const i = Math.floor((this.time - D.t0) / 0.75), folge = this.seqFolge(D.id);
    return i >= 0 && i < folge.length && folge[i] === o.seqVal;
  },

  // --- Diegos Schnüffeln ---
  sniff() {
    const d = this.followers.find(f => f.char === 'diego');
    if (!d) return this.say('diego_nicht_da');
    d.pose = 'schnueffeln'; this.sniffT = 0.9; AU.sfx('schnueffeln');
  },
  sniffDone() {
    const d = this.followers.find(f => f.char === 'diego'); if (d) d.pose = null;
    const m = DATA.maps[this.mapId], ctx = this.ctx();
    // Vorrang: 1) Verstecke der Türchen-Quest (alle auf einmal), 2) die nächste Spur einer laufenden Nebenaufgabe,
    // 3) sonst die Spur zum nächstgelegenen Versteck.
    const offen = this.offeneSchritte();
    let spuren = [];
    (m.secrets || []).filter(s => condsOk(s.if, ctx) && !(s.count !== false && this.save.secrets.indexOf(s.id) >= 0)).forEach(s => {
      if (spuren.some(x => x.s.x === s.x && x.s.y === s.y)) return;
      const path = findPath(m, { x: d.x, y: d.y }, s, ctx, 80);
      if (!path) return;
      const setzt = (s.found.set || []).filter(f => offen[f]);
      const tag = (s.if || []).some(c => { const q = /^quest:(\w+)$/.exec(c); return q && DATA.quests[q[1]] && !DATA.quests[q[1]].neben; }) || setzt.some(f => offen[f] === 'tag');
      spuren.push({ s, pts: path, target: { x: s.x, y: s.y }, rang: tag ? 0 : setzt.length ? 1 : 2 });
    });
    if (!spuren.length) return this.say('diego_kein_geruch');
    const best = Math.min(...spuren.map(x => x.rang));
    spuren = spuren.filter(x => x.rang === best);
    if (best > 0) spuren = [spuren.reduce((a, b) => (b.pts.length < a.pts.length ? b : a))];
    spuren.forEach(x => { this.revealed[x.s.id] = true; });
    this.trail = { spuren, t0: this.time };
    AU.sfx('spur');
    if (spuren.length > 1) this.banner('Diego wittert ' + spuren.length + ' Spuren!');
  },
  // Aufgedecktes Geheimnis direkt neben Charly (oder unter ihr)
  revealedNear() {
    const m = DATA.maps[this.mapId], p = this.player, ctx = this.ctx();
    // Liegt das Versteck in einem Möbelstück (z. B. Brunnen 2×2), zählt jede Seite davon
    const nah = s => { const o = objAt(m, s.x, s.y, ctx), t = o ? objType(o) : null;
      const x0 = o ? o.x : s.x, y0 = o ? o.y : s.y, x1 = o ? o.x + t.w - 1 : s.x, y1 = o ? o.y + t.h - 1 : s.y;
      return Math.max(x0 - p.x, 0, p.x - x1) + Math.max(y0 - p.y, 0, p.y - y1) <= 1; };
    const r = (m.secrets || []).find(s => (this.revealed[s.id] || s.offen) && condsOk(s.if, ctx) && !(s.count !== false && this.save.secrets.indexOf(s.id) >= 0) && nah(s));
    // an derselben Stelle gilt die erste Variante, deren Bedingung jetzt stimmt (z. B. das letzte von drei Wörtern)
    return r ? this.secretHere(r.x, r.y) || r : null;
  },
  // Geheimnis an einer Stelle: die erste Variante, deren Bedingung stimmt und die nicht schon gefunden ist
  // (sonst verdeckt ein altes Geheimnis eine neue Fundstelle am selben Ort, z. B. Pits Seite im Lesesessel der Bibliothek)
  secretHere(x, y) {
    const m = DATA.maps[this.mapId], ctx = this.ctx();
    return (m.secrets || []).find(s => s.x === x && s.y === y && condsOk(s.if, ctx) && !(s.count !== false && this.save.secrets.indexOf(s.id) >= 0)) || null;
  },
  findSecret(sec) {
    (DATA.maps[this.mapId].secrets || []).forEach(s => { if (s.x === sec.x && s.y === sec.y) delete this.revealed[s.id]; });
    if (this.trail && this.trail.spuren) { this.trail.spuren = this.trail.spuren.filter(x => x.s.x !== sec.x || x.s.y !== sec.y); if (!this.trail.spuren.length) this.trail = null; } else this.trail = null;
    AU.sfx('wuff');
    const zaehlt = sec.count !== false;
    if (sec.found.zauber) return this.runTalk(Object.assign({}, sec.found, { secretId: sec.id }, zaehlt ? { geheimnis: sec.id } : {}));
    if (zaehlt && this.save.secrets.indexOf(sec.id) < 0) this.save.secrets.push(sec.id);
    this.runTalk(sec.found);
  },

  // --- Titel und Menü ---
  titleOptions() {
    const o = [];
    if (this.save) o.push({ id: 'weiter', label: 'Weiterspielen' });
    o.push({ id: 'neu', label: this.save ? 'Neues Spiel' : 'Spiel beginnen' });
    if (this.testDay > 0) o.push({ id: 'sprung', label: 'Test: Tag ' + this.testDay });
    o.push({ id: 'laden', label: 'Code eingeben' });
    return o;
  },
  updateTitle() {
    if (this.confirm) {
      const r = UI.navigate(2);
      if (r === 0) { this.confirm = false; this.startGame(newSave(Date.now()), true); }
      else if (r === 1 || r === -1) { this.confirm = false; UI.sel = 0; }
      return;
    }
    const opts = this.titleOptions(), r = UI.navigate(opts.length);
    if (r === null || r < 0) return;
    const id = opts[r].id;
    if (id === 'weiter') this.startGame(this.save, false);
    else if (id === 'neu') { if (this.save) { this.confirm = true; UI.sel = 1; } else this.startGame(newSave(Date.now()), true); }
    else if (id === 'laden') this.openImport();
    else if (id === 'sprung') this.startGame(this.testSprung(), false);
  },
  // Nur im Testmodus: Prolog überspringen, Morgen von Tag N beginnt sofort
  testSprung() {
    const s = newSave(Date.now());
    PROLOG_FLAGS.forEach(k => { s.flags[k] = true; });
    s.flags.diego_dabei = true; s.followers = ['joern', 'diego'];
    s.tag = this.testDay - 1; s.tagEnde = true; s.seenDay = s.tag;
    // Die Türchen davor gelten als gespielt, damit man nur sieht, was an diesem Tag neu ist
    // (für die Rauchtests: ?testtag=N&vorher=offen lässt sie offen)
    if (!/vorher=offen/.test(location.search)) {
      questIds().forEach(id => {
        const q = DATA.quests[id];
        if (q.neben || q.day >= this.testDay) return;
        q.steps.forEach(st => stepFlags(st).forEach(f => { s.flags[f] = true; }));
        s.done.push(id); s.fragments.push(id);
      });
      // Zauber früherer Tage (Clavis, Restauro werden nicht als Quest-Schritt gemerkt)
      Object.keys(DATA.zauber).forEach(z => { if (DATA.zauber[z].tag < this.testDay) s.flags['zauber_' + z] = true; });
      if (this.testDay > 1) s.flags.erklaert_schmuck = true;
      // Was unterwegs ohne Quest-Schritt gemerkt wird (sonst stünden Figuren doppelt herum oder alte Szenen kämen wieder)
      if (this.testDay > 4) s.flags.geheimgang_uhr = true; // loser Stein im Uhrenturm (Q04), sonst ist der rechte Teil zu
      if (this.testDay > 7) ['q07_tau_sternwald', 'q07_tau_wurzelgruen', 'q07_mailo_ankunft', 'q07_such_offen'].forEach(f => { s.flags[f] = true; });
      if (this.testDay > 8) s.flags.q08_auftakt = s.flags.q08_mailo_bleibt = true;
      // Haken 15: Jörn erstarrt zu Eis, Diego bleibt bei ihm, Lotte bleibt Begleiterin statt Jörn/Diego
      if (this.testDay > 15) { s.followers = ['lotte']; s.flags.joern_eis = true; s.flags.diego_bei_joern = true; }
      // Q16-Heilung: Diego ist zurück, Lotte geht; Jörn schläft noch im Krankenflügel (kommt erst im Morgenfilm von Tag 17 zurück)
      if (this.testDay > 16) { s.followers = ['diego']; delete s.flags.diego_bei_joern; }
      // Morgenfilm Tag 17: Jörn ist zurück und läuft wieder mit
      if (this.testDay > 17) { s.followers = ['joern', 'diego']; delete s.flags.joern_eis; s.flags.bauplan17_da = true; s.flags.blaugang17_da = true; }
      // Q18: Raureifs Gang ist geöffnet und versiegelt, Gretes Tee gefroren, seitdem fällt blauer Schnee (Haken 18)
      if (this.testDay > 18) ['nordgang_da', 'schlossgang_da', 'q18_tee_eis', 'blauschnee'].forEach(f => { s.flags[f] = true; });
      // Q19: Der Funke ist in der Haken-Nacht nach Norden geflogen, das Nest ist leer
      if (this.testDay > 19) ['q19_feder_gelegt', 'q19_funke_weg', 'q19_flug', 'q19_funke_da', 'q19_funke_fort', 'q19_see', 'q19_kampf_gesehen'].forEach(f => { s.flags[f] = true; });
      // Q20: Ruinen erkundet, Tor offen, Platten gelöst, Skarn frei
      if (this.testDay > 20) ['q20_auftakt', 'q20_halle', 'q20_skarn_wach', 'q20_gang', 'q20_schatten_sieg', 'q20_saeule_1', 'q20_saeule_2', 'q20_saeule_3', 'q20_saeule_4'].forEach(f => { s.flags[f] = true; });
      // Q21: Skarn hat schon im Innenhof gewartet, die Schatten um den Splitter sind vertrieben
      if (this.testDay > 21) ['q21_auftakt', 'q21_skarn_da', 'q21_schatten_sieg', 'q21_alle_da', 'q21_eiskrone'].forEach(f => { s.flags[f] = true; });
      // Q22: Statuen gelesen, Gang betreten, Schatten vertrieben, Sternwalds Lehre begonnen
      if (this.testDay > 22) ['q22_auftakt', 'q22_vers', 'q22_gang_gesehen', 'q22_schatten_gesehen', 'q22_schatten_sieg', 'q22_lehre_bereit'].forEach(f => { s.flags[f] = true; });
      // Q23: Tor zum Vorhof offen, Raureif erlöst, seitdem fällt goldener Schnee
      if (this.testDay > 23) ['q23_auftakt', 'q23_tor', 'q23_mailo', 'q23_lied_eis', 'q23_spieluhr', 'q23_frei', 'goldschnee', 'funke23_da'].forEach(f => { s.flags[f] = true; });
    }
    return s;
  },
  menuOptions() {
    return [
      { id: 'log', label: 'Questlog' }, { id: 'karte', label: 'Schlosskarte' }, { id: 'lied', label: 'Phönixlied' }, { id: 'rueck', label: 'Rückblicke' }, { id: 'hilfe', label: 'Hilfe' },
      { id: 'export', label: 'Spielstand sichern (Code)' }, { id: 'import', label: 'Spielstand-Code eingeben' },
      { id: 'ton', label: 'Ton: ' + (AU.on ? 'an' : 'aus') }, { id: 'titel', label: 'Zum Titelbild' }, { id: 'zurueck', label: 'Weiterspielen' },
    ];
  },
  updateMenu() {
    const opts = this.menuOptions(), r = UI.navigate(opts.length);
    if (r === null) return;
    if (r < 0) { this.mode = 'play'; return; }
    const id = opts[r].id;
    if (id === 'zurueck') this.mode = 'play';
    else if (id === 'log' || id === 'lied' || id === 'karte' || id === 'hilfe') { this.mode = { log: 'questlog', lied: 'lied', karte: 'karte', hilfe: 'hilfe' }[id]; UI.scroll = 0; }
    else if (id === 'rueck') { this.mode = 'rueck'; UI.sel = 0; }
    else if (id === 'export') { this.persist(); UI.codePanel('export', exportCode(this.save)); }
    else if (id === 'import') this.openImport();
    else if (id === 'ton') { AU.unlock(); AU.setOn(!AU.on); updateSoundButton(); }
    else if (id === 'titel') { this.persist(); this.mode = 'title'; UI.sel = 0; this.guide = null; AU.playMusic('titel'); }
  },
  openImport() {
    UI.codePanel('import', '', txt => {
      const r = importCode(txt);
      if (r.error) return r.error;
      if (this.save && this.storeOk) { this.persist(); }
      if (this.storeOk) storeWrite(localStorage, this.key, r.save);
      UI.closePanel(); this.queue = []; this.startGame(r.save, false); UI.toast('Spielstand geladen ✓');
      return null;
    });
  },

  // --- Zeichnen ---
  draw(time, dt) {
    R.begin();
    if (this.mode === 'title') {
      UI.title(this, time, this.titleOptions());
      if (this.confirm) UI.list('Wirklich neu beginnen?', [{ label: 'Ja, neu beginnen' }, { label: 'Nein' }], time);
      if (this.confirm) R.text('Der alte Spielstand bleibt als Sicherung erhalten.', VIEW_W / 2, 262, { size: 11, align: 'center', color: '#c8b898' });
      UI.toastDraw(dt);
      return;
    }
    if (this.mode === 'kampf') KB.draw(time);
    else { R.world(this, time); UI.ortName(this, time); }   // Wärme, Energie und Kakao stehen nur im Kampf (Jörn 29.11.)
    SZ.draw(time);
    UI.testBadge(this);
    UI.banner(this, time);
    DLG.draw(time);
    if (this.mode === 'frage') UI.list(this.frage.titel, this.frage.opts.map(label => ({ label })), time);
    if (this.mode === 'hilfe') UI.hilfe(this);
    if (this.mode === 'menu') UI.list('Menü', this.menuOptions(), time);
    if (this.mode === 'rueck') { const L = this.rueckblicke(); UI.list(L.length ? 'Rückblicke' : 'Noch keine Rückblicke', L.concat([{ label: 'Zurück' }]), time); }
    if (this.mode === 'questlog') UI.questlog(this);
    if (this.mode === 'lied') UI.lied(this, this.time);
    if (this.mode === 'karte') UI.karte(this, time);
    if (this.mode === 'stufe') {
      UI.list('Charly erreicht Stufe ' + this.save.stufe + '!', [{ label: 'Mehr Kraft (Zauber stärker)' }, { label: 'Mehr Lebenspunkte (+2 Wärme)' }], time);
      R.text('Jetzt: Kraft ' + this.save.kraft + ' · Wärme ' + waermeMax(this.save) + (this.save.wahl > 1 ? ' · noch ' + this.save.wahl + ' Wahlen' : ''), VIEW_W / 2, VIEW_H / 2 + 62, { size: 11, align: 'center', color: '#c8b898' });
    }
    if (this.mode === 'mini') UI.mini(this, time);
    if (this.mode === 'zauber') UI.list('Welchen Zauber wirkst du?', this.spells().map(z => ({ label: DATA.zauber[z].name + ' – ' + DATA.zauber[z].wirkung })).concat([{ label: 'Abbrechen' }]), time);
    if (this.fade) { R.ctx.fillStyle = 'rgba(8,4,10,' + (1 - Math.abs(this.fade.t - 0.5) * 2).toFixed(3) + ')'; R.ctx.fillRect(0, 0, VIEW_W, VIEW_H); }
    UI.toastDraw(dt);
  },
};
