// ===== Zwischenszenen mit Kinobalken (Daten: data/szenen.json) =====
// Eine Szene ist eine Liste von Schritten. Jeder Schritt hat genau eine Art:
//   balken: true/false        Kinobalken ein-/ausfahren
//   kamera: [x,y] | null      Kamera schwenkt zu einer Kachel (null = zurück zu Charly)
//   ort: {map, kamera, nacht} | null   andere Karte zeigen, Charly bleibt unsichtbar (Haken)
//   sag: dialogId             Dialog zeigen und warten
//   warte: Sekunden
//   ton: sfx | note: 'C5' | musik: name
//   aktion: {set, unset, join, leave}  wie eine Gesprächs-Aktion (ohne Quest-Fanfare)
//   figur: {char, nach:[x,y], dir, warten}   Figur läuft auf der aktuellen Karte (auch ein Begleiter, wenn keine Figur so heißt)
//   pose: {char, pose}        Haltung eines Begleiters/einer Figur ändern (z. B. 'schlaf', null = normal)
//   spieler: [x,y], dir       Charly läuft (Begleiter folgen)
//   blick: {char|'spieler', dir}
//   blase: {char, text}
//   einblenden / ausblenden: Objekt-id, zeit   (einblenden setzt vorher das Flag "sichtbar", ausblenden nachher "weg")
//   fx: {art, x, y, w, zeit}  Effekte: funken, tropfen, schnee, morgenlicht, frost, flackern, eiswind, schatten (x2,y2,
//                             optional gesicht:true – dann blitzt unter der [Eis-]Krone des vorbeihuschenden Schattens
//                             für einen Moment das Gesicht auf), hauch (Raureif zieht von x,y nach x2,y2),
//                             schrift (text im Raureif), auge (blinzelndes Frostauge an x,y, öffnet und schließt sich einmal),
//                             gesicht (Raureifs Gesicht/Augen blitzen kurz an fester Stelle x,y auf und verblassen
//                             wieder – z. B. unter einer gemalten Krone, die selbst nicht huscht wie bei schatten)
//   fx funkenflug: der Phönixfunke fliegt wie klirr von x,y nach x2,y2 (Q19-Haken)
//   fx klirr: Klirr fliegt von x,y nach x2,y2 (Bogen hoch:Kacheln), funkelnde Reifspur; kuppel: Custodia-Schutzkuppel
//             wächst über x,y (w Kacheln breit); licht: greller Lichtblitz an x,y (Lichtfalle)
//   gehe: {map, x, y, dir, nurWennWoanders}   Charly wechselt die Karte (mit Abblende)
//   schwarz: {set, unset}     kurz abblenden, dabei Flags ändern
//   tour: 'start'             Führung beginnt
//   gravur: true              Jörns Spieluhr groß, mit der Gravur aus welt.json (weiter mit A)
//   abspann: true             Abspann (welt.json "abspann"), A gehalten = schneller, am Ende weiter mit A
//   lotse: [x,y] | true       ein Lotse aus welt.json "lotsen" (Bedingungen müssen schon erfüllt sein) übernimmt ab x,y die Führung
const SZ = {
  a: null, balken: 0, balkenZiel: 0, kamera: null, fxList: [], schnell: false,
  get laeuft() { return !!this.a; },

  start(id, cb) {
    this.a = { id, steps: DATA.szenen[id], i: 0, wait: null, cb };
    if (/^haken_/.test(id) || (DATA.welt.rueckblicke || {})[id]) G.save.flags['gesehen_' + id] = true;
    this.schnell = false;
    G.mode = 'szene'; G.bubble = null; G.trail = null; G.autoPath = null;
    this.weiter();
  },
  // Führt Schritte aus, bis einer warten muss
  weiter() {
    while (this.a && !this.a.wait) {
      const st = this.a.steps[this.a.i++];
      if (!st) return this.ende();
      this.schnell = false;
      this.schritt(st);
    }
  },
  ende() {
    const a = this.a; this.a = null;
    this.fxList = this.fxList.filter(f => f.art !== 'lichter_aus');
    this.balkenZiel = 0; this.kamera = null; G.autoPath = null; this.fern = null; this.bau = null; this.vollbild = null;
    if (G.ortAlt) this.ortZurueck();
    G.mode = 'play';
    if (a && a.cb) a.cb(); else G.next();
    G.autoSzenen();
  },
  warten(art, extra) { this.a.wait = Object.assign({ art, t: 0 }, extra || {}); },

  schritt(st) {
    const s = G.save;
    if ('balken' in st) { this.balkenZiel = st.balken ? 1 : 0; this.warten('zeit', { dauer: 0.5 }); }
    else if ('kamera' in st) { this.kamera = st.kamera; this.warten('zeit', { dauer: st.zeit || 1.2 }); }
    else if ('ort' in st) { if (st.ort) this.ortZeigen(st.ort); else this.ortZurueck(); this.warten('zeit', { dauer: 0.3 }); }
    else if (st.sag) { this.warten('dialog'); DLG.show(G.lines(st.sag), () => { if (this.a) { this.a.wait = null; this.weiter(); } }); }
    else if ('warte' in st) this.warten('zeit', { dauer: st.warte });
    else if (st.ton) AU.sfx(st.ton);
    else if (st.note) AU.note(st.note);
    else if (st.musik) AU.playMusic(st.musik);
    else if (st.aktion) G.applyAction(st.aktion, true);
    else if (st.figur) {
      const n = G.npcByChar(st.figur.char), f = n ? null : G.followers.find(e => e.char === st.figur.char);
      if (n) {
        if (st.figur.nach) G.npcWalk(n, st.figur.nach, st.figur.dir);
        else if (st.figur.dir) n.dir = st.figur.dir;
        if (st.figur.warten !== false && st.figur.nach) this.warten('figur', { n, max: 12 });
      } else if (f) {
        // Begleiter (Diego, Mailo …) laufen ohne Charly los
        if (st.figur.nach) G.followerWalk(f, st.figur.nach, st.figur.dir);
        else if (st.figur.dir) f.dir = st.figur.dir;
        if (st.figur.warten !== false && st.figur.nach) this.warten('figur', { n: f, max: 12 });
      }
    }
    else if (st.pose) { const e = G.followers.find(f => f.char === st.pose.char) || G.npcByChar(st.pose.char); if (e) e.pose = st.pose.pose || null; }
    else if (st.spieler) { G.walkPlayer(st.spieler, st.dir); this.warten('spieler', { max: 12 }); }
    else if (st.blick) {
      const e = st.blick.char === 'spieler' ? G.player : (G.followers.find(f => f.char === st.blick.char) || G.npcByChar(st.blick.char));
      if (e) e.dir = st.blick.dir;
    }
    else if (st.blase) {
      const e = (G.hidePlayer ? G.npcByChar(st.blase.char) : null) || G.followers.find(f => f.char === st.blase.char) || G.npcByChar(st.blase.char) || (G.guide && G.guide.char === st.blase.char ? G.guide : null);
      if (e) G.bubble = { e, text: st.blase.text, t0: G.time };
    }
    else if (st.einblenden || st.ausblenden) {
      const id = st.einblenden || st.ausblenden, rein = !!st.einblenden, dauer = st.zeit || 1.5;
      if (rein) s.flags[id + '_da'] = true;
      G.objAlpha[id] = { von: rein ? 0 : 1, nach: rein ? 1 : 0, t0: G.time, dauer };
      this.warten('zeit', { dauer, fertig: () => { delete G.objAlpha[id]; if (!rein) s.flags[id + '_weg'] = true; } });
    }
    else if (st.fx) { this.fxList.push(Object.assign({ t0: G.time, bis: G.time + (st.fx.zeit || 1.5), mid: G.mapId }, st.fx)); if (st.fx.warten) this.warten('zeit', { dauer: st.fx.zeit || 1.5 }); }
    else if (st.gehe) {
      const g = st.gehe;
      if (g.nurWennWoanders && G.mapId === g.map) return;
      G.fade = { t: 0, door: { to: g.map, tx: g.x, ty: g.y, dir: g.dir || 'down' }, done: false };
      this.warten('fade');
    }
    else if (st.schwarz) { G.fade = { t: 0, door: null, done: false, aktion: st.schwarz }; this.warten('fade'); }
    else if (st.fernrohr) {
      // Blick durchs Fernrohr (Haken): an (Linse wächst aus dem Fernrohr), schwenken (az/alt), licht (blaues Licht in der Ruine), an:false
      const o = st.fernrohr, dauer = o.zeit || 1.5, F = this.fern;
      if (o.an === true) this.fern = { v0: { az: o.az || 0, alt: o.alt || 20 }, v1: { az: o.az || 0, alt: o.alt || 20 }, vt0: G.time, vd: 0.01, auf0: 0, auf1: 1, at0: G.time, ad: dauer, von: o.von || null, licht: null };
      else if (o.an === false && F) { F.auf0 = this.fernAuf(); F.auf1 = 0; F.at0 = G.time; F.ad = dauer; }
      else if (F) {
        if ('az' in o || 'alt' in o) { F.v0 = this.fernBlick(); F.v1 = { az: 'az' in o ? o.az : F.v0.az, alt: 'alt' in o ? o.alt : F.v0.alt }; F.vt0 = G.time; F.vd = dauer; }
        if (o.licht === true) { F.licht = G.time; F.lichtAus = null; }
        if (o.licht === false) F.lichtAus = G.time;
      }
      this.warten('zeit', { dauer, fertig: o.an === false ? () => { this.fern = null; } : null });
    }
    else if (st.bauplan) {
      // Bogensteins Karte groß (Q17): an (wächst vom Tisch auf), blick (Ausschnitt wechseln), blau (vierte Linie zeichnet sich), an:false
      const o = st.bauplan, dauer = o.zeit || 1.5, B = this.bau;
      if (o.an === true) this.bau = { auf0: 0, auf1: 1, at0: G.time, ad: dauer, von: o.von || null, v0: UI.BAUBLICK[o.blick || 'gold'], v1: UI.BAUBLICK[o.blick || 'gold'], vt0: G.time, vd: 0.01, blau: null, bd: 1 };
      else if (o.an === false && B) { B.auf0 = this.bauAuf(); B.auf1 = 0; B.at0 = G.time; B.ad = dauer; }
      else if (B) {
        if (o.blick) { B.v0 = this.bauBlick(); B.v1 = UI.BAUBLICK[o.blick]; B.vt0 = G.time; B.vd = dauer; }
        if (o.blau) { B.blau = G.time; B.bd = dauer; }
      }
      this.warten('zeit', { dauer, fertig: o.an === false ? () => { this.bau = null; } : null });
    }
    else if (st.gravur) { this.vollbild = { art: 'gravur', t: 0 }; this.warten('voll'); }
    else if (st.abspann) { this.vollbild = { art: 'abspann', t: 0, y: 0 }; AU.playMusic('finale'); this.warten('voll'); }
    else if (st.tour) G.tourStart();
    else if (st.lotse) G.guideSpawn(Array.isArray(st.lotse) ? { x: st.lotse[0], y: st.lotse[1] } : null);
  },

  update(dt) {
    const a = this.a; if (!a) return;
    if (!DLG.open && !(a.wait && a.wait.art === 'voll') && (IN.take('a') || IN.take('b'))) this.schnell = true;
    const w = a.wait; if (!w) return;
    if (w.art === 'voll') { if (this.vollbildSchritt(dt)) { this.vollbild = null; a.wait = null; this.weiter(); } return; }
    const k = this.schnell ? 4 : 1;
    w.t += dt * k;
    let fertig = false;
    if (w.art === 'zeit') fertig = w.t >= w.dauer;
    else if (w.art === 'figur') fertig = (!w.n.path || !w.n.path.length) && !w.n.moving || w.t > w.max;
    else if (w.art === 'spieler') fertig = (!G.autoPath || !G.autoPath.length) && !G.player.moving || w.t > w.max;
    else if (w.art === 'fade') fertig = !G.fade;
    if (fertig) { if (w.fertig) w.fertig(); a.wait = null; this.weiter(); }
  },
  // Wird jedes Bild aufgerufen (auch außerhalb von Szenen): Balken, Effekte
  tick(dt) {
    const sp = this.schnell ? 8 : 2.2;
    this.balken += clamp(this.balkenZiel - this.balken, -dt * sp, dt * sp);
    this.fxList = this.fxList.filter(f => G.time < f.bis);
    this.fxList.forEach(f => {
      if (f.mid !== G.mapId) return;
      const X = f.x * TILE + 16, Y = f.y * TILE + 16, W = (f.w || 1) * TILE;
      if (f.art === 'funken') for (let i = 0; i < 3; i++) R.parts.push({ x: X + (Math.random() - 0.5) * W, y: Y + (Math.random() - 0.5) * 24, vx: (Math.random() - 0.5) * 50, vy: -20 - Math.random() * 40, life: 0.9, t: 0, col: pickOne(['#ffd36a', '#ff8a2a', '#fff2b0']), mid: G.mapId, big: true });
      if (f.art === 'tropfen' && Math.random() < 0.7) R.parts.push({ x: X - W / 2 + Math.random() * W, y: Y - 20 + Math.random() * 30, vx: 0, vy: 40 + Math.random() * 30, life: 0.8, t: 0, col: '#9ad0ff', mid: G.mapId });
      if (f.art === 'schnee') for (let i = 0; i < 3; i++) R.parts.push({ x: X - W / 2 + Math.random() * W, y: Y + (f.h ? (Math.random() - 0.5) * f.h * TILE : 0), vx: (f.vx || 0) + (Math.random() - 0.5) * 30, vy: (f.vx ? 10 : 30) + Math.random() * 50, life: 2.2, t: 0, col: '#eef4ff', mid: G.mapId, big: Math.random() < 0.4 });
      if (f.art === 'eiswind') for (let i = 0; i < 4; i++) R.parts.push({ x: R.cam.x - 10, y: R.cam.y + Math.random() * VIEW_H, vx: 200 + Math.random() * 160, vy: (Math.random() - 0.3) * 30, life: 3, t: 0, col: pickOne(['#cfe8ff', '#eef8ff', '#9ad0ff']), mid: G.mapId, streak: true });
      if (f.art === 'hauch') { const k = clamp((G.time - f.t0) / (f.bis - f.t0), 0, 1), hx = (f.x + (f.x2 - f.x) * k) * TILE + 16, hy = (f.y + (f.y2 - f.y) * k) * TILE + 16;
        for (let i = 0; i < 3; i++) R.parts.push({ x: hx + (Math.random() - 0.5) * 18, y: hy + (Math.random() - 0.5) * 18, vx: (Math.random() - 0.5) * 12, vy: -6 - Math.random() * 8, life: 1.4, t: 0, col: pickOne(['#cfe8ff', '#eef8ff', '#9ad0ff']), mid: G.mapId, soft: 1 }); }
      if (f.art === 'funkenflug') { const q = this.klirrPos(f, G.time); for (let i = 0; i < 2; i++) R.parts.push({ x: q.x + (Math.random() - 0.5) * 8, y: q.y + (Math.random() - 0.5) * 8, vx: (Math.random() - 0.5) * 20, vy: 10 + Math.random() * 20, life: 0.8, t: 0, col: pickOne(['#ffd36a', '#ff8a2a', '#fff2b0']), mid: G.mapId, big: true }); }
      if (f.art === 'klirr') { const q = this.klirrPos(f, G.time); if (Math.random() < 0.8) R.parts.push({ x: q.x + (Math.random() - 0.5) * 10, y: q.y + 8 + Math.random() * 8, vx: (Math.random() - 0.5) * 14, vy: 6 + Math.random() * 10, life: 0.9, t: 0, col: pickOne(['#eaf8ff', '#9ad0ff', '#ffffff']), mid: G.mapId }); }
      if (f.art === 'kuppel' && Math.random() < 0.6) R.parts.push({ x: X + (Math.random() - 0.5) * W, y: Y + 10 - Math.random() * 40, vx: (Math.random() - 0.5) * 8, vy: -10 - Math.random() * 14, life: 1.1, t: 0, col: pickOne(['#ffe38a', '#fff6c8', '#ffd36a']), mid: G.mapId, big: true });
      if (f.art === 'frost' && Math.random() < 0.5) R.parts.push({ x: X + (Math.random() - 0.5) * W, y: Y + (Math.random() - 0.5) * 30, vx: (Math.random() - 0.5) * 6, vy: -4, life: 1.6, t: 0, col: '#cfe8ff', mid: G.mapId, soft: 1 });
    });
  },
  // Overlays über der Welt (unter der Dialogbox)
  fernAuf() { const F = this.fern; if (!F) return 0; const k = clamp((G.time - F.at0) / F.ad, 0, 1), e = k * k * (3 - 2 * k); return F.auf0 + (F.auf1 - F.auf0) * e; },
  fernBlick() { const F = this.fern, k = clamp((G.time - F.vt0) / F.vd, 0, 1), e = k * k * (3 - 2 * k); return { az: F.v0.az + (F.v1.az - F.v0.az) * e, alt: F.v0.alt + (F.v1.alt - F.v0.alt) * e }; },
  bauAuf() { const B = this.bau; if (!B) return 0; const k = clamp((G.time - B.at0) / B.ad, 0, 1), e = k * k * (3 - 2 * k); return B.auf0 + (B.auf1 - B.auf0) * e; },
  bauBlick() { const B = this.bau, k = clamp((G.time - B.vt0) / B.vd, 0, 1), e = k * k * (3 - 2 * k); return B.v0.map((v, i) => v + (B.v1[i] - v) * e); },
  bauZeichnen(c, time) {
    const B = this.bau, k = this.bauAuf(); if (!B || k <= 0.001) return;
    const blau = B.blau === null ? 0 : clamp((time - B.blau) / B.bd, 0, 1);
    UI.bauplanKarte(c, time, { k, blick: this.bauBlick(), blau, von: B.von ? [B.von[0] * TILE + 32 - R.cam.x, B.von[1] * TILE + 8 - R.cam.y] : null });
  },
  // Linse wächst aus dem Fernrohr heraus bis fast über das ganze Bild, außen wird es schwarz
  fernZeichnen(c, time) {
    const F = this.fern, k = this.fernAuf(); if (!F || k <= 0.001) return;
    const P = DATA.puzzles.sternbilder;
    const sx = F.von ? F.von[0] * TILE + 16 - R.cam.x : VIEW_W / 2, sy = F.von ? F.von[1] * TILE - 14 - R.cam.y : VIEW_H / 2;
    const cx = sx + (VIEW_W / 2 - sx) * k, cy = sy + (VIEW_H / 2 - sy) * k, r = 6 + 142 * k;
    c.fillStyle = 'rgba(0,0,0,' + Math.min(1, k * 1.4).toFixed(3) + ')'; c.fillRect(0, 0, VIEW_W, VIEW_H);
    const L = F.licht === null ? 0 : clamp((time - F.licht) / 0.9, 0, 1) * (0.8 + 0.2 * Math.sin(time * 5.3)) * Math.min(1, k * 1.2) * (F.lichtAus ? clamp(1 - (time - F.lichtAus) / 0.9, 0, 1) : 1);
    himmelBild(c, P, this.fernBlick(), time, { cx, cy, r, k: 6 * (0.55 + 0.45 * k), licht: L });
  },
  draw(time) {
    const c = R.ctx;
    this.fxList.forEach(f => {
      if (f.art !== 'morgenlicht' || f.mid !== G.mapId) return;
      const k = Math.min(1, (time - f.t0) / 1, (f.bis - time) / 1);
      const g = c.createLinearGradient(0, 0, VIEW_W * 0.7, VIEW_H);
      g.addColorStop(0, 'rgba(255,214,140,' + (0.32 * k).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,214,140,0)');
      c.fillStyle = g; c.fillRect(0, 0, VIEW_W, VIEW_H);
    });
    // Schatten mit Eiskrone huscht vorbei (mit Nachzieh-Spur)
    this.fxList.forEach(f => {
      if (f.art !== 'schatten' || f.mid !== G.mapId) return;
      const k = clamp((time - f.t0) / (f.bis - f.t0), 0, 1);
      for (let j = 3; j >= 0; j--) {
        const x2 = f.x2 !== undefined ? f.x2 : f.x, y2 = f.y2 !== undefined ? f.y2 : f.y;
        const kk = clamp(k - j * 0.06, 0, 1), x = (f.x + (x2 - f.x) * kk) * TILE + 16 - R.cam.x, y = (f.y + (y2 - f.y) * kk) * TILE - R.cam.y;
        const dir = Math.abs(x2 - f.x) >= Math.abs(y2 - f.y) ? (x2 > f.x ? 'right' : 'left') : (y2 > f.y ? 'down' : 'up');
        this.schatten(c, x, y, j ? 0.18 / j : 0.85, dir, time);
        // Gesicht unter der Krone: als klar sichtbare glühende Augen gezeichnet (wie beim Frostauge-Effekt),
        // kein Gesicht bei "up" (Rücken zur Kamera).
        if (j === 0 && f.gesicht && dir !== 'up') { this.gesichtAugen(c, x, y, dir); }
      }
    });
    // Schrift im Raureif (Raureifs Stimme): erscheint langsam, eisblau, gesperrt und glimmend
    this.fxList.forEach(f => {
      if (f.art !== 'schrift' || f.mid !== G.mapId) return;
      const a = clamp(Math.min((time - f.t0) / 1.4, (f.bis - time) / 0.8), 0, 1);
      c.globalAlpha = a;
      // Lange Sätze brechen in Zeilen um und werden ganz ins Bild geschoben (Wunsch Jörn, Q18)
      const size = f.size || 20, maxW = VIEW_W - 40;
      if (!f.zeilen) {
        f.zeilen = []; let cur = '';
        f.text.split(' ').forEach(w => { const t = cur ? cur + ' ' + w : w; if (cur && R.mystischBreite(t, size, f.sp) > maxW) { f.zeilen.push(cur); cur = w; } else cur = t; });
        f.zeilen.push(cur);
      }
      const bw = Math.max(...f.zeilen.map(z => R.mystischBreite(z, size, f.sp))), lh = Math.round(size * 1.6);
      const cx = clamp(f.x * TILE + 16 - R.cam.x, bw / 2 + 14, VIEW_W - bw / 2 - 14);
      const y0 = clamp(f.y * TILE + 20 - R.cam.y - (f.zeilen.length - 1) * lh / 2, size + 10, VIEW_H - 20 - (f.zeilen.length - 1) * lh);
      if (f.grund) {
        // dunkler Frosthauch hinter der Schrift, damit sie auf hellem Boden lesbar bleibt
        const gy = y0 - size * 0.35 + (f.zeilen.length - 1) * lh / 2, rx = bw * 0.62 + 20, ry = size * 1.1 + (f.zeilen.length - 1) * lh / 2 + 10;
        c.save(); c.translate(cx, gy); c.scale(1, ry / rx);
        const g = c.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, 'rgba(6,12,30,0.78)'); g.addColorStop(0.7, 'rgba(6,12,30,0.55)'); g.addColorStop(1, 'rgba(6,12,30,0)');
        c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, 6.283); c.fill(); c.restore();
      }
      f.zeilen.forEach((z, i) => R.mystisch(z, cx, y0 + i * lh, { size, sp: f.sp, align: 'center', time }));
      c.globalAlpha = 1;
    });
    // Frostauge unter dem Eis: öffnet sich für einen Lidschlag und schließt sich wieder
    this.fxList.forEach(f => {
      if (f.art !== 'auge' || f.mid !== G.mapId) return;
      const k = clamp((time - f.t0) / (f.bis - f.t0), 0, 1), a = Math.sin(k * Math.PI);
      if (a <= 0.02) return;
      const x = f.x * TILE + 16 - R.cam.x, y = f.y * TILE + 16 - R.cam.y, w = 26, h = Math.max(1, 12 * a);
      c.save(); c.translate(x, y); c.globalAlpha = Math.min(1, a * 1.3);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, w / 2);
      g.addColorStop(0, '#eafcff'); g.addColorStop(0.5, '#8fd8ff'); g.addColorStop(1, 'rgba(40,90,140,0)');
      c.beginPath(); c.ellipse(0, 0, w / 2, h / 2, 0, 0, 6.283);
      c.shadowColor = '#bdeeff'; c.shadowBlur = 10; c.fillStyle = g; c.fill(); c.shadowBlur = 0;
      if (h > 4) { c.fillStyle = '#0a2030'; c.beginPath(); c.ellipse(0, 0, 2.2, h / 2 - 1, 0, 0, 6.283); c.fill(); }
      c.restore();
    });
    // Raureifs Gesicht erscheint kurz an einer festen Stelle (z. B. unter einer gemalten/gezauberten Krone,
    // die selbst nicht huscht wie der Schatten in schatten): zwei glühende Augen blitzen auf und verblassen wieder.
    this.fxList.forEach(f => {
      if (f.art !== 'gesicht' || f.mid !== G.mapId) return;
      const k = clamp((time - f.t0) / (f.bis - f.t0), 0, 1), a = Math.sin(k * Math.PI);
      if (a <= 0.02) return;
      const x = f.x * TILE + 16 - R.cam.x, y = f.y * TILE + 16 - R.cam.y;
      c.globalAlpha = a; this.gesichtAugen(c, x, y - 3, 'down'); c.globalAlpha = 1;
    });
    // Klirr fliegt (wippend, mit Bogen) – wird über der Dunkelheit gezeichnet, damit man ihn immer sieht
    this.fxList.forEach(f => {
      if (f.art !== 'klirr' || f.mid !== G.mapId) return;
      const q = this.klirrPos(f, time), dir = f.x2 === undefined || f.x2 === f.x ? 'down' : f.x2 > f.x ? 'right' : 'left';
      c.globalAlpha = 0.95; c.drawImage(SPR.get('klirr', dir, Math.floor(time * 6) % 2), Math.round(q.x - 16 - R.cam.x), Math.round(q.y - 24 - R.cam.y)); c.globalAlpha = 1;
    });
    // Phönixfunke fliegt davon (Haken 19): goldenes Glutlicht auf derselben Bogenbahn wie Klirr, mit Funkenschweif
    this.fxList.forEach(f => {
      if (f.art !== 'funkenflug' || f.mid !== G.mapId) return;
      const q = this.klirrPos(f, time), x = Math.round(q.x - R.cam.x), y = Math.round(q.y - R.cam.y);
      const g = c.createRadialGradient(x, y, 0, x, y, 26); g.addColorStop(0, 'rgba(255,240,180,0.95)'); g.addColorStop(0.4, 'rgba(255,170,60,0.5)'); g.addColorStop(1, 'rgba(255,120,40,0)');
      c.fillStyle = g; c.fillRect(x - 26, y - 26, 52, 52); c.fillStyle = '#fff6c8'; c.fillRect(x - 2, y - 2, 4, 4);
    });
    // Custodia-Kuppel: wächst aus dem Boden, schimmert golden, Runen wandern über den Rand
    this.fxList.forEach(f => {
      if (f.art !== 'kuppel' || f.mid !== G.mapId) return;
      const k = clamp((time - f.t0) / Math.min(1.2, (f.bis - f.t0) * 0.5), 0, 1), aus = clamp((f.bis - time) / 0.6, 0, 1);
      const x = f.x * TILE + 16 - R.cam.x, y = f.y * TILE + 28 - R.cam.y, rx = (f.w || 3) * TILE * 0.55, ry = rx * 1.05 * (k * (2 - k));
      c.save(); c.globalAlpha = 0.9 * aus;
      const g = c.createRadialGradient(x, y, 0, x, y, rx); g.addColorStop(0, 'rgba(255,230,140,0.05)'); g.addColorStop(0.8, 'rgba(255,220,120,0.22)'); g.addColorStop(1, 'rgba(255,240,180,0.55)');
      c.fillStyle = g; c.beginPath(); c.ellipse(x, y, rx, Math.max(1, ry), 0, Math.PI, 0); c.fill();
      c.strokeStyle = 'rgba(255,240,170,0.95)'; c.lineWidth = 2; c.shadowColor = '#ffe38a'; c.shadowBlur = 10; c.stroke(); c.shadowBlur = 0;
      for (let i = 0; i < 6; i++) { const w = Math.PI + ((time * 0.8 + i / 6) % 1) * Math.PI; c.fillStyle = '#fff6c8'; c.fillRect(Math.round(x + Math.cos(w) * rx) - 1, Math.round(y + Math.sin(w) * Math.max(1, ry)) - 1, 3, 3); }
      c.restore();
    });
    // Lichtfalle: greller, goldweißer Blitz, der den ganzen Raum überstrahlt
    this.fxList.forEach(f => {
      if (f.art !== 'licht' || f.mid !== G.mapId) return;
      const k = clamp((time - f.t0) / (f.bis - f.t0), 0, 1), a = k < 0.2 ? k / 0.2 : 1 - (k - 0.2) / 0.8;
      const x = f.x * TILE + 16 - R.cam.x, y = f.y * TILE + 16 - R.cam.y, r = 40 + 420 * Math.min(1, k * 2.5);
      const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,255,240,' + (0.95 * a).toFixed(3) + ')'); g.addColorStop(0.4, 'rgba(255,236,170,' + (0.6 * a).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,220,140,0)');
      c.fillStyle = g; c.fillRect(0, 0, VIEW_W, VIEW_H);
    });
    this.fernZeichnen(c, time);
    const h = Math.round(this.balken * 34);
    if (h > 0) { c.fillStyle = '#000'; c.fillRect(0, 0, VIEW_W, h); c.fillRect(0, VIEW_H - h, VIEW_W, h); }
    this.bauZeichnen(c, time); // Karte liegt über den Kinobalken
    this.vollbildZeichnen(c, time);
  },

  // Schatten des Winterkönigs: dieselbe Pixelfigur wie Raureif, dunkel eingefärbt, nur die Eiskrone glänzt.
  // Das helle Gesicht unter der Krone (gesicht:true) wird NICHT durch mehr aufgehelltes Sprite erzeugt – die
  // blasse Haut unterscheidet sich bei dieser winzigen, unscharfen Größe kaum vom dunklen Umhang und wirkt nur
  // wie ein größerer Fleck. Stattdessen bleibt die Silhouette immer gleich dunkel, und gesichtAugen() zeichnet
  // zwei klar sichtbare glühende Augen obendrüber – das liest sich auf Anhieb als Gesicht im Dunkeln.
  schattenCache: {},
  schattenBild(dir, fr) {
    const k = dir + fr; if (this.schattenCache[k]) return this.schattenCache[k];
    const src = SPR.get('raureif', dir, fr), cv = mkCanvas(32, 40), g = cv.getContext('2d');
    g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(6,8,20,0.9)'; g.fillRect(0, 0, 32, 40);
    g.globalCompositeOperation = 'source-over';
    g.drawImage(src, 0, 0, 32, 6, 0, 0, 32, 6);   // nur die Eiskrone bleibt hell
    return (this.schattenCache[k] = cv);
  },
  schatten(c, x, y, a, dir, time) {
    const img = this.schattenBild(dir, Math.floor(time * 8) % 2 ? 1 : 2);
    c.globalAlpha = a; c.shadowColor = 'rgba(150,200,255,0.9)'; c.shadowBlur = 4;
    c.drawImage(img, Math.round(x - 16), Math.round(y - 10));
    c.shadowBlur = 0; c.globalAlpha = 1;
  },
  // Zwei (bzw. von der Seite: ein) glühende Augen knapp unter der Krone, in Bildschirm-Pixeln statt
  // Sprite-Pixeln gezeichnet – sonst geht das Gesicht im kleinen, unscharfen Schatten-Sprite optisch unter.
  gesichtAugen(c, x, y, dir) {
    const ey = y + 3, pts = dir === 'down' ? [x - 3.5, x + 2.5] : dir === 'right' ? [x + 4.5] : [x - 5.5];
    c.save(); c.shadowColor = '#eafcff'; c.shadowBlur = 5; c.fillStyle = '#eafcff';
    pts.forEach(ex => { c.beginPath(); c.ellipse(ex, ey, 1.3, 1.3, 0, 0, 6.283); c.fill(); });
    c.restore();
  },
  // Klirrs Flugbahn: gerade von x,y nach x2,y2, dazu ein Bogen nach oben (hoch) und ein Wippen
  klirrPos(f, time) {
    const k = clamp((time - f.t0) / (f.bis - f.t0), 0, 1), e = k * k * (3 - 2 * k), x2 = f.x2 !== undefined ? f.x2 : f.x, y2 = f.y2 !== undefined ? f.y2 : f.y;
    return { x: (f.x + (x2 - f.x) * e) * TILE + 16, y: (f.y + (y2 - f.y) * e) * TILE + 10 - Math.sin(e * Math.PI) * (f.hoch || 0) * TILE + Math.sin(time * 7) * 3 };
  },
  // Lichter flackern und gehen eins nach dem anderen aus (Haken 18): Faktor 0..1 für ein Licht
  lichtAus(o, time) {
    const f = this.fxList.find(f => f.art === 'lichter_aus' && f.mid === G.mapId && (!f.typ || f.typ === o.type));
    if (!f) return 1;
    const t = time - f.t0, aus = (f.flackern || 2.4) + ((o.x * 7 + o.y * 13) % 5) * 0.35;
    if (t >= aus + 0.3) return 0;
    const n = Math.sin(time * 19 + o.x * 5) * Math.sin(time * 7.7 + o.y * 3);
    const zuck = n > 0.55 ? 0.1 : 0.55 + 0.45 * Math.abs(Math.sin(time * 23 + o.x));
    return t > aus ? zuck * (1 - (t - aus) / 0.3) * 0.5 : t > 0.5 ? zuck : 1;
  },
  flackern() { return this.fxList.some(f => f.art === 'flackern' && f.mid === G.mapId); },
  // Haken: andere Karte zeigen, ohne dass Charly dorthin geht
  ortZeigen(o) {
    if (!G.ortAlt) G.ortAlt = { mapId: G.mapId };
    G.mapId = o.map; G.hidePlayer = true; G.nacht = !!o.nacht;
    // Figuren, die in einer früheren Szene hier gelaufen sind, stehen wieder an ihrem Platz (für Rückblicke)
    (DATA.maps[o.map].npcs || []).forEach(n => { if (n.dir0 === undefined) n.dir0 = n.dir; else n.dir = n.dir0; if (n.skript && n.hx !== undefined) { n.x = n.fx = n.hx; n.y = n.fy = n.hy; n.path = []; n.moving = false; n.skript = false; } });
    this.kamera = o.kamera || null; R.camMap = null;
    if (o.musik) AU.playMusic(o.musik);
  },
  ortZurueck() {
    const alt = G.ortAlt; if (!alt) return;
    G.ortAlt = null; G.mapId = alt.mapId; G.hidePlayer = false; G.nacht = false; this.kamera = null; R.camMap = null;
    AU.playMusic(DATA.maps[G.mapId].music);
  },
};
