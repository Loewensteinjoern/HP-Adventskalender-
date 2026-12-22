// ===== Datenprüfung (läuft beim Bauen und in den Tests) =====
function validateData() {
  const errors = [], warnings = [];
  const E = m => errors.push(m), Wn = m => warnings.push(m);
  const maps = DATA.maps, dlg = DATA.dialogs, chars = DATA.characters;
  const setFlags = new Set();

  function checkDialogRef(id, where) {
    const ids = Array.isArray(id) ? id : [id];
    ids.forEach(d => { if (!dlg[d]) E(where + ': Dialog „' + d + '“ fehlt'); });
  }
  function checkConds(list, where) {
    (list || []).forEach(c => { if (!COND_RE.test(c)) E(where + ': unbekannte Bedingung „' + c + '“'); });
  }
  function checkAction(a, where) {
    if (!a) return;
    checkConds(a.if, where);
    if (a.dialog) checkDialogRef(a.dialog, where);
    if (a.hinweis) { checkDialogRef(a.hinweis, where + ' Hinweis'); if (!a.zauber) E(where + ': Hinweis ohne Zauber'); }
    (a.set || []).forEach(f => setFlags.add(f));
    if (a.join && !chars[a.join]) E(where + ': Begleiter „' + a.join + '“ unbekannt');
    if (a.leave && !chars[a.leave]) E(where + ': Begleiter „' + a.leave + '“ unbekannt');
    if (a.zauber && !DATA.zauber[a.zauber]) E(where + ': Zauber „' + a.zauber + '“ fehlt');
    if (a.seq && !DATA.puzzles[a.seq]) E(where + ': Rätsel „' + a.seq + '“ fehlt');
    if (a.demo && !DATA.puzzles[a.demo]) E(where + ': Rätsel „' + a.demo + '“ fehlt');
    if (a.ordnen && !(DATA.puzzles[a.ordnen] || {}).teile) E(where + ': Ordnen-Rätsel „' + a.ordnen + '“ fehlt');
    if (a.kampf) {
      if (!DATA.kampf.gruppen[a.kampf]) E(where + ': Kampf-Gruppe „' + a.kampf + '“ fehlt');
      else kampfRegel(a.kampf, a.if, null, where);
      checkAction(a.win, where + ' Sieg'); if (!a.win) E(where + ': Kampf ohne Sieg-Aktion');
    }
    if (a.glut) setFlags.add('glut_' + a.glut);
    if (a.schmuck) setFlags.add('schmuck_' + a.schmuck);
    if (a.szene && !(DATA.szenen || {})[a.szene]) E(where + ': Szene „' + a.szene + '“ fehlt');
    if (a.minigame) { if (!['takt', 'uhr', 'tetris', 'lauf', 'schollen', 'schneeball', 'fernrohr', 'zahlenschloss', 'labyrinth', 'lichtfalle', 'schlange', 'flug', 'eisstock', 'kurven', 'platten', 'quiz', 'drachenflug', 'erinnerung', 'herz', 'sturm', 'liedtau', 'glutball', 'finallied', 'phoenixruf', 'pakete'].includes(a.minigame.type)) E(where + ': unbekanntes Minispiel'); if (['flug', 'eisstock', 'kurven', 'platten', 'quiz', 'drachenflug', 'erinnerung', 'herz', 'sturm', 'liedtau', 'glutball', 'finallied', 'phoenixruf', 'pakete'].includes(a.minigame.type) && (DATA.puzzles[a.minigame.raetsel] || {}).type !== a.minigame.type) E(where + ': Rätsel „' + a.minigame.raetsel + '“ fehlt oder passt nicht'); if (a.minigame.type === 'uhr' && !(DATA.puzzles[a.minigame.raetsel] || {}).fragen) E(where + ': Uhr-Rätsel fehlt'); if (a.minigame.type === 'zahlenschloss' && !(DATA.puzzles[a.minigame.raetsel] || {}).schloesser) E(where + ': Zahlenschloss-Rätsel fehlt'); if (a.minigame.type === 'labyrinth' && !(DATA.puzzles[a.minigame.raetsel] || {}).ebenen) E(where + ': Labyrinth-Rätsel fehlt'); if (a.minigame.type === 'lichtfalle' && !(DATA.puzzles[a.minigame.raetsel] || {}).phasen) E(where + ': Lichtfallen-Rätsel fehlt'); if (a.minigame.type === 'schlange' && (DATA.puzzles[a.minigame.raetsel] || {}).type !== 'schlange') E(where + ': Schlangen-Rätsel fehlt'); checkAction(a.win, where + ' Sieg'); if (!a.win) E(where + ': Minispiel ohne Sieg-Aktion'); }
  }
  // Regel aus dem Fahrplan: Ein Gegner darf erst auftauchen, wenn seine Schwäche als Zauber gelernt werden kann.
  // Belegt durch "day>=N" (N ≥ Lerntag) oder "flag:zauber_x" in den Bedingungen bzw. "ab" bei Zufallskämpfen.
  function kampfRegel(gid, conds, ab, where) {
    const g = DATA.kampf.gruppen[gid];
    let tag = ab || 0; const flags = [];
    (conds || []).forEach(c => { let m; if ((m = /^day>=(\d+)$/.exec(c))) tag = Math.max(tag, +m[1]); if ((m = /^flag:zauber_(\w+)$/.exec(c))) flags.push(m[1]);
      if ((m = /^(?:quest|done):(\w+)$/.exec(c)) && DATA.quests[m[1]]) tag = Math.max(tag, DATA.quests[m[1]].day); });
    g.gegner.forEach(id => {
      const T = DATA.kampf.gegner[id];
      if (!T) return E(where + ': Gegner „' + id + '“ fehlt');
      const Z = DATA.zauber[T.schwaeche];
      if (!Z) return E('Gegner ' + id + ': Schwäche-Zauber „' + T.schwaeche + '“ fehlt');
      if (flags.indexOf(T.schwaeche) < 0 && tag < Z.tag) E(where + ': ' + T.name + ' taucht ab Tag ' + tag + ' auf, ' + Z.name + ' gibt es aber erst ab Tag ' + Z.tag);
    });
  }
  const checkTalk = (list, where) => (list || []).forEach((t, i) => checkAction(t, where + '[' + i + ']'));

  // Dialoge: Sprecher müssen existieren, Zeilen nicht zu lang
  Object.keys(dlg).forEach(id => {
    if (!Array.isArray(dlg[id]) || !dlg[id].length) return E('Dialog ' + id + ' ist leer');
    dlg[id].forEach(([sp, tx, taste], i) => {
      if (sp && sp !== 'stimme' && !chars[sp]) E('Dialog ' + id + '[' + i + ']: Sprecher „' + sp + '“ unbekannt');
      if (taste !== undefined && ['a', 'b', 'menu', 'ton', 'dpad'].indexOf(taste) < 0) E('Dialog ' + id + '[' + i + ']: unbekannte Taste „' + taste + '“');
      if (typeof tx !== 'string' || !tx) E('Dialog ' + id + '[' + i + ']: Text fehlt');
      else if (tx.length > 190) Wn('Dialog ' + id + '[' + i + '] ist sehr lang (' + tx.length + ' Zeichen)');
    });
  });
  Object.keys(chars).forEach(c => checkTalk(chars[c].talk, 'Figur ' + c));

  // Musik: jede Note muss lesbar sein (z. B. A#4:2, Pause -:6)
  Object.keys(DATA.musik).forEach(id => (DATA.musik[id].voices || []).forEach((vc, i) => vc.notes.trim().split(/\s+/).forEach(tok => {
    if (!/^([A-G][#b]?[0-8]|-):\d+(\.\d+)?$/.test(tok)) E('Musik ' + id + ' Stimme ' + i + ': unlesbare Note „' + tok + '“');
  })));

  // Karten
  if (!maps[DATA.welt.start.map]) E('Startkarte fehlt');
  Object.keys(maps).forEach(mid => {
    const m = maps[mid], w = m.tiles[0].length, where = 'Karte ' + mid;
    m.tiles.forEach((row, y) => {
      if (row.length !== w) E(where + ': Zeile ' + y + ' hat falsche Länge');
      for (const ch of row) if (!DATA.tiles[ch]) E(where + ': unbekannte Kachel „' + ch + '“ in Zeile ' + y);
    });
    const inB = (x, y) => x >= 0 && y >= 0 && x < w && y < m.tiles.length;
    if (m.music && !DATA.musik[m.music]) E(where + ': Musik „' + m.music + '“ fehlt');
    (m.objects || []).forEach((o, i) => {
      const t = DATA.objects[o.type];
      if (!t) return E(where + ': Objekt-Typ „' + o.type + '“ fehlt');
      if (!inB(o.x, o.y) || !inB(o.x + t.w - 1, o.y + t.h - 1)) E(where + ': Objekt ' + o.type + ' liegt außerhalb');
      checkConds(o.if, where + ' Objekt ' + i); checkTalk(o.talk, where + ' Objekt ' + o.type);
    });
    (m.npcs || []).forEach(n => {
      if (!chars[n.char]) E(where + ': NPC-Figur „' + n.char + '“ fehlt');
      if (!inB(n.x, n.y)) E(where + ': NPC ' + n.char + ' außerhalb');
      checkConds(n.if, where + ' NPC ' + n.char); checkTalk(n.talk, where + ' NPC ' + n.char);
      if (n.kampf) {
        const w = where + ' Verfolger ' + n.char;
        if (!DATA.kampf.gruppen[n.kampf.gruppe]) E(w + ': Kampf-Gruppe „' + n.kampf.gruppe + '“ fehlt'); else kampfRegel(n.kampf.gruppe, n.if, null, w);
        if (!n.kampf.win) E(w + ': Kampf ohne Sieg-Aktion'); else checkAction(n.kampf.win, w + ' Sieg');
        if (n.kampf.warnung) checkDialogRef(n.kampf.warnung, w);
      }
    });
    (m.spots || []).forEach((s, i) => { if (!inB(s.x, s.y)) E(where + ': Stelle ' + i + ' außerhalb'); checkConds(s.if, where); checkTalk(s.talk, where + ' Stelle ' + i); });
    (m.secrets || []).forEach(s => {
      if (!s.id) E(where + ': Geheimnis ohne id');
      if (!inB(s.x, s.y)) E(where + ': Geheimnis ' + s.id + ' außerhalb');
      checkConds(s.if, where + ' Geheimnis ' + s.id); checkAction(s.found, where + ' Geheimnis ' + s.id);
    });
    if (!DATA.karte.orte[mid]) E(where + ': fehlt auf der Schlosskarte (data/karte.json)');
    if (m.kampf) {
      checkConds(m.kampf.if, where + ' Kampf');
      if (!(m.kampf.chance > 0 && m.kampf.chance < 0.5)) E(where + ': Kampf-Chance ungültig');
      if (!m.tiles.some(r => [...r].some(ch => DATA.tiles[ch] && DATA.tiles[ch].kampf))) E(where + ': Kämpfe eingestellt, aber kein Tiefschnee');
      (m.kampf.gruppen || []).forEach(g => { if (!DATA.kampf.gruppen[g.g]) E(where + ': Kampf-Gruppe „' + g.g + '“ fehlt'); else kampfRegel(g.g, m.kampf.if, g.ab, where + ' Kampf ' + g.g); });
    }
    (m.doors || []).forEach((d, i) => {
      const t = maps[d.to];
      if (!t) return E(where + ': Tür ' + i + ' führt zu fehlender Karte „' + d.to + '“');
      if (!inB(d.x, d.y)) E(where + ': Tür ' + i + ' außerhalb');
      if (tileSolid(t, d.tx, d.ty)) E(where + ': Tür ' + i + ' endet in einer Wand von ' + d.to);
      if (doorAt(t, d.tx, d.ty)) E(where + ': Tür ' + i + ' endet direkt auf einer Tür');
    });
  });

  // Szenen (data/szenen.json)
  const objIds = new Set(); Object.keys(maps).forEach(mid => (maps[mid].objects || []).forEach(o => { if (o.id) objIds.add(o.id); }));
  const ARTEN = ['balken', 'kamera', 'ort', 'sag', 'warte', 'ton', 'note', 'musik', 'aktion', 'figur', 'spieler', 'blick', 'blase', 'einblenden', 'ausblenden', 'fx', 'gehe', 'schwarz', 'tour', 'lotse', 'pose', 'fernrohr', 'bauplan', 'gravur', 'abspann'];
  const posOk = (mid, x, y) => maps[mid] && !tileSolid(maps[mid], x, y);
  Object.keys(DATA.szenen || {}).forEach(id => {
    const where = 'Szene ' + id;
    if (!Array.isArray(DATA.szenen[id]) || !DATA.szenen[id].length) return E(where + ' ist leer');
    DATA.szenen[id].forEach((st, i) => {
      const w = where + ' Schritt ' + (i + 1), art = Object.keys(st).find(k => ARTEN.indexOf(k) >= 0);
      if (!art) return E(w + ': unbekannte Art');
      if (st.sag) checkDialogRef(st.sag, w);
      if (st.aktion) checkAction(st.aktion, w);
      if (st.schwarz) checkAction(st.schwarz, w);
      if (st.figur && !chars[st.figur.char]) E(w + ': Figur „' + st.figur.char + '“ fehlt');
      if (st.blase && !chars[st.blase.char]) E(w + ': Figur „' + st.blase.char + '“ fehlt');
      if (st.pose && !chars[st.pose.char]) E(w + ': Figur „' + st.pose.char + '“ fehlt');
      if (Array.isArray(st.lotse) && !(DATA.welt.lotsen || []).length) E(w + ': Lotse ohne Eintrag in welt.json');
      if (st.gehe && !posOk(st.gehe.map, st.gehe.x, st.gehe.y)) E(w + ': Ziel ' + st.gehe.map + ' ungültig');
      if (st.ort && !maps[st.ort.map]) E(w + ': Ort ' + st.ort.map + ' fehlt');
      if (st.musik && !DATA.musik[st.musik]) E(w + ': Musik „' + st.musik + '“ fehlt');
      const oid = st.einblenden || st.ausblenden;
      if (oid) { if (!objIds.has(oid)) E(w + ': Objekt-id „' + oid + '“ gibt es auf keiner Karte'); setFlags.add(oid + (st.einblenden ? '_da' : '_weg')); }
    });
  });
  (DATA.welt.auto || []).forEach(a => { if (!DATA.szenen[a.szene]) E('welt.auto: Szene „' + a.szene + '“ fehlt'); checkConds(a.if, 'welt.auto ' + a.szene); });
  if (DATA.welt.haken0 && !DATA.szenen[DATA.welt.haken0]) E('Haken Tag 0 fehlt');
  // Lotsen (eine Figur führt auf dem kürzesten Weg zu einer Karte) und besondere Nächte
  (DATA.welt.lotsen || []).forEach(L => {
    const w = 'Lotse ' + L.id;
    if (!chars[L.char]) E(w + ': Figur „' + L.char + '“ fehlt');
    if (!maps[L.ziel]) E(w + ': Ziel „' + L.ziel + '“ fehlt');
    if (L.dialog) checkDialogRef(L.dialog, w);
    if (!Array.isArray(L.if) || !L.if.length) E(w + ': braucht Bedingungen'); else checkConds(L.if, w);
  });
  (DATA.welt.naechte || []).forEach(n => { if (!DATA.szenen[n.szene]) E('welt.naechte: Szene „' + n.szene + '“ fehlt'); checkConds(n.if, 'welt.naechte ' + n.szene); });
  ['nacht', 'nacht_prolog', 'morgen'].forEach(k => { if (!DATA.szenen[k]) E('Szene „' + k + '“ fehlt (Tagesablauf)'); });
  const ps = DATA.welt.prologStart;
  if (ps && !posOk(ps.map, ps.x, ps.y)) E('Prolog-Start ungültig');
  // Führung: jede Station führt durch eine echte Tür zur nächsten
  const F = DATA.fuehrung;
  if (F) {
    F.stationen.forEach((st, i) => {
      const w = 'Führung Station ' + i;
      if (!maps[st.map]) return E(w + ': Karte ' + st.map + ' fehlt');
      if (st.dialog) checkDialogRef(st.dialog, w);
      if (st.hinweis) checkDialogRef(st.hinweis, w);
      const nx = F.stationen[i + 1];
      if (nx) {
        if (!(maps[st.map].doors || []).some(d => d.to === st.nach)) E(w + ': keine Tür von ' + st.map + ' nach ' + st.nach);
        if (nx.map !== st.nach) E(w + ': nächste Station liegt nicht in ' + st.nach);
      } else if (!st.ziel || !posOk(st.map, st.ziel[0], st.ziel[1])) E(w + ': letzte Station braucht ein freies Ziel');
    });
    if (!posOk(F.abkuerzen.map, F.abkuerzen.x, F.abkuerzen.y)) E('Führung: Abkürzung endet in einer Wand');
    if (F.stationen.length && F.stationen[F.stationen.length - 1].map !== F.abkuerzen.map) E('Führung: Abkürzung führt nicht zur letzten Station');
  }
  (DATA.welt.prolog ? DATA.welt.prolog.steps : []).forEach(st => { if (!/^prolog_/.test(st.flag)) E('Prolog-Schritt ' + st.flag + ': Flag muss mit prolog_ beginnen'); });
  { const g = DATA.welt.gravur || {}; if (typeof g.text !== 'string' || !g.leer || g.text.length > 180) E('Gravur: Text (höchstens 180 Zeichen) oder Ersatztext fehlt'); }
  (DATA.welt.abspann || []).forEach((z, i) => { if (z[0] === '@' && !(chars[z.slice(1).split(' ')[0]] || {}).sprite) E('Abspann Zeile ' + (i + 1) + ': Figur unbekannt'); if (z[0] === '=' && ['glut', 'geheim', 'schmuck', 'stufe'].indexOf(z.slice(1)) < 0) E('Abspann Zeile ' + (i + 1) + ': Zahl unbekannt'); });
  (DATA.hilfe || []).forEach((h, i) => { if (!h.titel || !h.text) E('Hilfe ' + i + ': Titel oder Text fehlt'); });

  // Rätsel (Reihenfolge)
  Object.keys(DATA.puzzles).forEach(id => {
    const P = DATA.puzzles[id];
    if (P.fragen && P.type !== 'quiz') { P.fragen.forEach((f, i) => { if (!f.text || !(f.stunde >= 1 && f.stunde <= 12)) E('Uhr-Rätsel ' + id + ' Frage ' + (i + 1) + ' ungültig'); }); return; }
    if (P.type === 'lauf') {
      // Blüten-Lauf: je Durchgang "h1.8 W1.6 …" (Hindernis + Sekunden bis zum nächsten), Tempo in px/s
      if (!Array.isArray(P.runden) || !P.runden.length || !Array.isArray(P.tempo) || P.tempo.length !== P.runden.length || P.tempo.some(t => !(t > 0))) return E('Rätsel ' + id + ': Durchgänge oder Tempo ungültig');
      if (!Array.isArray(P.blumen) || P.blumen.length < P.runden.length || !Array.isArray(P.farben) || P.farben.length < P.runden.length) E('Rätsel ' + id + ': Blumen oder Farben fehlen');
      let vorher = null;
      P.runden.forEach((r, i) => {
        const toks = String(r).trim().split(/\s+/);
        if (toks.some(t => { const m = /^([A-Za-z]+)([\d.]+)$/.exec(t); return !m || !LAUF.ARTEN[m[1]] || !(parseFloat(m[2]) >= 0.8); })) return E('Rätsel ' + id + ': Durchgang ' + (i + 1) + ' ungültig (Hindernis unbekannt oder Abstand unter 0,8 s)');
        const st = laufStrecke(P, i, P.tempo[i]), dauer = st.ziel / P.tempo[i];
        if (vorher && (st.hind.length <= vorher.n || dauer <= vorher.d)) E('Rätsel ' + id + ': Durchgang ' + (i + 1) + ' muss länger sein');
        vorher = { n: st.hind.length, d: dauer };
      });
      return;
    }
    if (P.type === 'glutball') {
      if (!Array.isArray(P.drittel) || P.drittel.length < 3 || P.drittel.some(d => !(d.dauer > 0) || !(d.baelle >= 1) || !(d.gegner > 0) || !d.name || !d.ansage)) E('Rätsel ' + id + ': Drittel ungültig');
      if (!P.lenkFrage || !dlg[P.lenkFrage.allein] || !dlg[P.abbruch] || !Array.isArray(P.regeln)) E('Rätsel ' + id + ': Startfrage, Regeln oder Dialoge fehlen');
      return;
    }
    if (P.type === 'finallied') {
      const Z = DATA.lied.zeilen, S = Z.length / 4;
      if (!dlg[P.abbruch] || (P.tipps || []).length !== S || (P.stimmen || []).length !== S || (P.fremde || []).length !== S) E('Rätsel ' + id + ': Tipps, Stimmen oder Abbruch fehlen');
      if (!Array.isArray(P.schluesse) || P.schluesse.filter(z => z === Z[Z.length - 1]).length !== 1 || new Set(P.schluesse).size !== P.schluesse.length) E('Rätsel ' + id + ': Schlüsse müssen die letzte Liedzeile genau einmal enthalten');
      return;
    }
    if (P.type === 'pakete') {
      const ids = (P.personen || []).map(x => x.id), n = (P.pakete || []).length;
      if (!dlg[P.abbruch] || !P.titel || !P.tipp || !(P.hinweise || []).length || n < 4 || ids.length !== n || new Set(ids).size !== n) E('Rätsel ' + id + ': Titel, Tipp, Hinweise, Personen oder Abbruch fehlen');
      else if (P.pakete.map(x => x.fuer).sort().join() !== ids.slice().sort().join() || new Set(P.pakete.map(x => x.lot)).size !== n) E('Rätsel ' + id + ': Jede Person braucht genau ein Päckchen, jedes Gewicht nur einmal');
      return;
    }
    if (P.type === 'phoenixruf') {
      if (!dlg[P.abbruch] || !Array.isArray(P.runden) || P.runden.length < 4 || (P.worte || []).length !== P.runden.length || P.runden.some(r => !(rufFenster(r) >= 0.4) || r.muster.filter(h => h === 1).length !== 1 || r.muster.some(h => h !== 1 && h >= RUF.HELL))) E('Rätsel ' + id + ': Runden ungültig (helles Fenster mindestens 0,4 s, genau ein heller Atemzug)');
      return;
    }
    if (P.type === 'schollen') {
      if (!(P.stufen >= 3) || !(P.speedStart > 0) || !(P.speedStep >= 0)) E('Rätsel ' + id + ': Schollenweg-Daten ungültig');
      if (!schollenSimuliere(P, schollenBot, 1).ziel) E('Rätsel ' + id + ': Schollenweg ist mit dem Test-Mitspieler nicht schaffbar');
      return;
    }
    if (P.type === 'fernrohr') {
      // Fernrohr: fünf verschiedene Ziel-Sternbilder; alle Sternbilder erreichbar, weit genug auseinander, im Fadenkreuz eindeutig
      const B = P.sternbilder || {}, ids = Object.keys(B);
      if (!Array.isArray(P.ziele) || P.ziele.length < 3 || new Set(P.ziele).size !== P.ziele.length || P.ziele.some(z => !B[z])) E('Rätsel ' + id + ': braucht mindestens drei verschiedene Ziel-Sternbilder');
      if (!P.start || P.start.alt < HIMMEL.ALT_MIN || P.start.alt > HIMMEL.ALT_MAX) E('Rätsel ' + id + ': Startblick ungültig');
      ids.forEach(b => {
        const S = B[b];
        if (!S.name || !Array.isArray(S.sterne) || S.sterne.length < 5) E('Rätsel ' + id + ': Sternbild ' + b + ' unvollständig');
        if (S.az < HIMMEL.AZ_MIN || S.az > HIMMEL.AZ_MAX || S.alt < HIMMEL.ALT_MIN || S.alt > HIMMEL.ALT_MAX) E('Rätsel ' + id + ': Sternbild ' + b + ' liegt außerhalb des Schwenkbereichs');
        (S.linien || []).forEach(l => { if (!S.sterne[l[0]] || !S.sterne[l[1]]) E('Rätsel ' + id + ': Sternbild ' + b + ' hat eine Linie ohne Stern'); });
        if (himmelImKreuz(P, { az: S.az, alt: S.alt }) !== b) E('Rätsel ' + id + ': Sternbild ' + b + ' im Fadenkreuz nicht eindeutig');
        ids.forEach(b2 => { if (b2 > b && Math.hypot(S.az - B[b2].az, S.alt - B[b2].alt) < 3 * HIMMEL.FANG) E('Rätsel ' + id + ': Sternbilder ' + b + ' und ' + b2 + ' liegen zu dicht'); });
      });
      (P.ziele || []).forEach(z => setFlags.add('stern_' + z));
      return;
    }
    if (P.type === 'zahlenschloss') {
      // Zahlenschloss: vier (oder mehr) Bücher mit je einer Rechenaufgabe und einem zweistelligen Code
      if (!Array.isArray(P.schloesser) || P.schloesser.length < 2) return E('Rätsel ' + id + ': zu wenige Zahlenschlösser');
      const codes = P.schloesser.map(s => s.code);
      if (new Set(codes).size !== codes.length) E('Rätsel ' + id + ': Codes doppelt');
      const hoch = Math.pow(10, P.stellen || 2) - 1;
      P.schloesser.forEach((s, i) => { if (!s.text || !s.tipp || !(s.code >= 0 && s.code <= hoch) || s.code !== Math.round(s.code)) E('Rätsel ' + id + ' Schloss ' + (i + 1) + ': Aufgabe, Tipp oder Code ungültig (0–' + hoch + ')'); });
      return;
    }
    if (P.type === 'flug') {
      // Besenflug: Abschnitte mit Dauer, Tempo [Anfang, Ende], Abstand der Wellen und Zahl gesperrter Ebenen (höchstens 4 von 5)
      if (!Array.isArray(P.abschnitte) || !P.abschnitte.length) return E('Rätsel ' + id + ': Abschnitte fehlen');
      P.abschnitte.forEach((A, i) => { const paar = (x, lo, hi) => Array.isArray(x) && x.length === 2 && x.every(v => v >= lo && v <= hi);
        if (!A.name || !(A.dauer >= 10 && A.dauer <= 90) || !paar(A.tempo, 60, 500) || !paar(A.abstand, 0.45, 3) || !paar(A.sperre, 1, 4)) E('Rätsel ' + id + ' Abschnitt ' + (i + 1) + ': Werte ungültig'); });
      return;
    }
    if (P.type === 'eisstock') return;
    if (P.type === 'drachenflug') {
      // Heimflug auf Skarn (Q20): Abschnitte mit Länge, Abstand [Anfang, Ende], Schwund, Lichtern, Ringanteil und Formen
      if (!Array.isArray(P.abschnitte) || !P.abschnitte.length) E('Rätsel ' + id + ': keine Abschnitte');
      else P.abschnitte.forEach((A, i) => {
        const w = 'Rätsel ' + id + ' Abschnitt ' + (i + 1);
        if (!A.name || !(A.laenge >= 10) || !Array.isArray(A.abstand) || !(Math.min(A.abstand[0], A.abstand[1]) >= 0.7) || !(A.schwund > 0) || !(A.lichter >= 0) || !(A.ringe >= 0 && A.ringe <= 1)) E(w + ': Werte ungültig (Abstand mindestens 0,7)');
        if (!Array.isArray(A.formen) || !A.formen.length || A.formen.some(f => !['wand', 'spitzen', 'balken', 'fels'].includes(f))) E(w + ': unbekannte Hindernisform');
        else drachePlan(P, i, 0, 1).forEach(e => { if (e.teile && dracheTrifft(e, e.fx, e.fy)) E(w + ': Hindernis ohne freie Lücke'); });
      });
      return;
    }
    if (P.type === 'platten') {
      // Bodenplatten (Q20): jede Aufschrift lesbar, Primzahl-Platten bilden genau einen Weg von unten nach oben
      if (!Array.isArray(P.abschnitte) || P.abschnitte.length < 3 || !Array.isArray(P.vers) || !P.hinweis) return E('Rätsel ' + id + ': Abschnitte, Vers oder Hinweis fehlen');
      P.abschnitte.forEach((A, i) => {
        const w = (A.felder || [])[0] ? A.felder[0].length : 0;
        if (!A.name || !A.tipp || !w || A.felder.some(r => r.length !== w) || !(A.start >= 0 && A.start < w)) return E('Rätsel ' + id + ' Abschnitt ' + (i + 1) + ': Angaben fehlen');
        A.felder.forEach(r => r.forEach(t => { if (!isFinite(plattenWert(t))) E('Rätsel ' + id + ': Aufschrift „' + t + '“ unlesbar'); }));
        const weg = plattenWeg(A, A.start, A.felder.length);
        if (!weg) return E('Rätsel ' + id + ' Abschnitt ' + (i + 1) + ': kein Weg');
        const prim = A.felder.reduce((n, r, y) => n + r.filter((t, x) => plattenTraegt(A, x, y)).length, 0);
        if (prim !== weg.length) E('Rätsel ' + id + ' Abschnitt ' + (i + 1) + ': tragende Platten abseits des Wegs');
      });
      return;
    }
    if (P.type === 'erinnerung') {
      // Raureifs Erinnerungswand (Q21): mindestens sechs Splitter, jede Inschrift lesbar, alle Werte verschieden,
      // nach den Zahlen geordnet ergibt sich genau die erzählte Reihenfolge der Daten (die Geschichte passt zur Rechnung)
      if (!Array.isArray(P.teile) || P.teile.length < 6 || !P.titel || !P.vers || !P.hinweis || !P.fertigText) return E('Rätsel ' + id + ': Splitter, Titel, Vers oder Hinweis fehlen');
      P.teile.forEach((T, i) => { if (!T.id || !T.text || !isFinite(erinnerungWert(T.inschrift))) E('Rätsel ' + id + ' Splitter ' + (i + 1) + ': Angaben ungültig'); });
      const werte = P.teile.map(T => erinnerungWert(T.inschrift));
      if (new Set(werte).size !== werte.length) E('Rätsel ' + id + ': zwei Splitter haben denselben Wert');
      if (erinnerungOrdnung(P).join() !== P.teile.map(T => T.id).join()) E('Rätsel ' + id + ': Reihenfolge der Zahlen passt nicht zur Geschichte');
      if (P.anzeige && (P.anzeige.length !== P.teile.length || P.anzeige.slice().sort().join() !== P.teile.map(T => T.id).sort().join())) E('Rätsel ' + id + ': Anzeige-Reihenfolge passt nicht zu den Splittern');
      return;
    }
    if (P.type === 'herz') {
      // Herz des Winters (Q23): mindestens sechs Aufgaben, jedes Ziel 1..40 und verschieden, Tipp vorhanden
      if (!Array.isArray(P.aufgaben) || P.aufgaben.length < 6 || !P.titel || !P.hinweis) return E('Rätsel ' + id + ': mindestens sechs Aufgaben, Titel, Hinweis');
      P.aufgaben.forEach((A, i) => { if (!A.text || !A.tipp || !(A.ziel >= 1 && A.ziel <= 40) || !herzLoesung(A.ziel) || herzSumme(herzLoesung(A.ziel)) !== A.ziel) E('Rätsel ' + id + ' Aufgabe ' + (i + 1) + ': Angaben ungültig'); });
      if (new Set(P.aufgaben.map(A => A.ziel)).size !== P.aufgaben.length) E('Rätsel ' + id + ': zwei Aufgaben haben dasselbe Ziel');
      return;
    }
    if (P.type === 'sturm') {
      // Raureifs Eiswind (Q23): drei wachsende Abschnitte, mit dem Test-Mitspieler schaffbar
      if (!Array.isArray(P.abschnitte) || P.abschnitte.length < 3 || !P.hinweis || !P.tipp) return E('Rätsel ' + id + ': mindestens drei Abschnitte, Hinweis, Tipp');
      P.abschnitte.forEach((A, i) => {
        if (!A.name || !A.text || !A.ok || !(A.n >= 4) || !(A.warn >= 0.6) || !(A.pause[1] >= A.pause[0] && A.pause[0] > 0) || !(A.dauer[1] >= A.dauer[0] && A.dauer[0] > STURM.GNADE)) return E('Rätsel ' + id + ' Abschnitt ' + (i + 1) + ': Werte ungültig');
        if (i && A.n <= P.abschnitte[i - 1].n) E('Rätsel ' + id + ' Abschnitt ' + (i + 1) + ' muss länger sein');
        if (sturmSimuliere(A, sturmBot(0.1), 1).fertig !== 'sieg') E('Rätsel ' + id + ' Abschnitt ' + (i + 1) + ': mit dem Test-Mitspieler nicht schaffbar');
      });
      return;
    }
    if (P.type === 'liedtau') {
      // Eingefrorenes Lied (Q23): jedes Wort steht genau einmal in seiner Zeile, Zeilen aufsteigend, keine Lücke in noch unbekannten Zeilen
      if (!Array.isArray(P.luecken) || P.luecken.length < 6 || !(P.bis > 0)) return E('Rätsel ' + id + ': zu wenige Lücken');
      P.luecken.forEach((L, i) => {
        const z = DATA.lied.zeilen[L.zeile - 1] || '';
        if (z.split(L.wort).length !== 2 || !L.tipp || !Array.isArray(L.opts) || L.opts.filter(o => o === L.wort).length !== 1 || new Set(L.opts).size !== L.opts.length || L.opts.length < 3) E('Rätsel ' + id + ' Lücke ' + (i + 1) + ': Angaben ungültig');
        if (L.zeile >= P.bis || (i && L.zeile <= P.luecken[i - 1].zeile)) E('Rätsel ' + id + ' Lücke ' + (i + 1) + ': Zeile in falscher Reihenfolge');
      });
      return;
    }
    if (P.type === 'quiz') {
      // Skarns Fragen (Q20): Auswahlfragen mit genau einer richtigen Antwort und Tipp
      if (!Array.isArray(P.fragen) || P.fragen.length < 3) return E('Rätsel ' + id + ': mindestens drei Fragen');
      P.fragen.forEach((F, i) => { if (!F.text || !F.tipp || !Array.isArray(F.opts) || F.opts.length < 2 || !(F.richtig >= 0 && F.richtig < F.opts.length)) E('Rätsel ' + id + ' Frage ' + (i + 1) + ': Angaben ungültig'); });
      return;
    }
    if (P.type === 'kurven') {
      // Sternwalds Bahnen: jede Aufgabe mit Funktion, Graph, Tipp, mindestens drei Punkten; alle Sterne im Gitter, keiner doppelt
      if (!Array.isArray(P.aufgaben) || P.aufgaben.length < 6) return E('Rätsel ' + id + ': mindestens sechs Aufgaben');
      P.aufgaben.forEach((A, i) => {
        const alle = (A.punkte || []).concat(A.koeder || []), keys = alle.map(q => q.join());
        if (!A.f || !A.name || !A.tipp || !KURVEN_GRAPH[A.graph] || (A.punkte || []).length < 3) E('Rätsel ' + id + ' Aufgabe ' + (i + 1) + ': Angaben fehlen');
        if (alle.some(q => Math.abs(q[0]) > KURVEN.BEREICH || Math.abs(q[1]) > KURVEN.BEREICH) || new Set(keys).size !== keys.length) E('Rätsel ' + id + ' Aufgabe ' + (i + 1) + ': Sterne außerhalb oder doppelt');
      });
      return;
    }
    if (P.type === 'schlange') {
      // Schlüsselschlange: Feld groß genug, Ziel mindestens 20, Tempo gemächlich (Felder je Sekunde)
      if (!(P.w >= 8 && P.h >= 6 && P.w <= 24 && P.h <= 16)) E('Rätsel ' + id + ': Feldgröße ungültig');
      if (!(P.ziel >= 1 && P.ziel + 3 < P.w * P.h / 2)) E('Rätsel ' + id + ': Ziel ungültig');
      if (P.tempo && (!Array.isArray(P.tempo) || P.tempo.length !== 2 || P.tempo.some(t => !(t >= 1 && t <= 9)))) E('Rätsel ' + id + ': Tempo ungültig');
      return;
    }
    if (P.type === 'lichtfalle') {
      // Lichtfalle (Klirr): je Phase ein Ring oder Gitter aus Kerzen; ausgepustete Kerzen müssen mit Luxa lösbar sein
      if (!Array.isArray(P.phasen) || !P.phasen.length) return E('Rätsel ' + id + ': keine Phasen');
      if (!P.fortschritt) E('Rätsel ' + id + ': Fortschritts-Flag fehlt');
      P.phasen.forEach((ph, i) => {
        const where = 'Rätsel ' + id + ' Phase ' + (i + 1);
        if (!(ph.form === 'ring' && ph.n >= 3) && !(ph.form === 'gitter' && ph.w >= 2 && ph.h >= 2)) return E(where + ': Form ungültig (ring mit n oder gitter mit w, h)');
        const n = lfAnzahl(ph);
        if (!Array.isArray(ph.aus) || !ph.aus.length || ph.aus.some(k => !(k >= 0 && k < n))) return E(where + ': ausgepustete Kerzen ungültig');
        if (!ph.tipp || !ph.name) E(where + ': Name oder Tipp fehlt');
        const z = lfMinZuege(ph, lfStart(ph));
        if (z < 0) E(where + ': nicht lösbar'); else if (z === 0) E(where + ': schon gelöst');
      });
      return;
    }
    if (P.type === 'labyrinth') {
      // Kugelbahn: mehrere Ebenen, je ein rechteckiges Gitter mit genau einem Start (S) und Ziel (Z),
      // nur Zeichen # . S Z O, über Bahnfelder lösbar; jedes Loch liegt an der Bahn (sonst ist es nur Deko).
      if (!Array.isArray(P.ebenen) || P.ebenen.length < 2) return E('Rätsel ' + id + ': zu wenige Labyrinth-Ebenen');
      if (P.tempo && (!Array.isArray(P.tempo) || P.tempo.some(t => !(t > 0.5 && t < 6)))) E('Rätsel ' + id + ': Tempo ungültig (Felder je Sekunde, 0,5–6)');
      P.ebenen.forEach((rows, i) => {
        const where = 'Rätsel ' + id + ' Ebene ' + (i + 1);
        if (!Array.isArray(rows) || !rows.length || rows.some(r => typeof r !== 'string' || r.length !== rows[0].length)) return E(where + ': Gitter ungültig (Zeilen fehlen oder unterschiedlich breit)');
        if (rows.some(r => /[^#.SZO]/.test(r))) E(where + ': unbekanntes Zeichen im Gitter (erlaubt: # . S Z O)');
        const lvl = labParse(rows);
        if (!lvl.start) return E(where + ': kein Start (S)');
        if (!lvl.goal) return E(where + ': kein Ziel (Z)');
        if (rows.join('').split('S').length - 1 !== 1) E(where + ': mehr als ein Start (S)');
        if (rows.join('').split('Z').length - 1 !== 1) E(where + ': mehr als ein Ziel (Z)');
        if (!labLoesbar(lvl)) E(where + ': nicht lösbar');
        const tote = labLoecherOhneWirkung(lvl);
        if (tote.length) E(where + ': Loch bei (' + tote.map(t => t.x + ',' + t.y).join('), (') + ') liegt nicht an der Bahn');
      });
      return;
    }
    if (P.type === 'schneeball') {
      // Schneeballschlacht: je Durchgang Werfer (Figuren), Ziel-Treffer und Zeiten in Sekunden; das Ziel muss wachsen
      if (!Array.isArray(P.runden) || !P.runden.length) return E('Rätsel ' + id + ': Durchgänge fehlen');
      P.runden.forEach((r, i) => {
        if (!Array.isArray(r.werfer) || !r.werfer.length || r.werfer.length > 3 || r.werfer.some(w => !DATA.characters[w])) E('Rätsel ' + id + ' Durchgang ' + (i + 1) + ': Werfer unbekannt');
        if (!(r.ziel > 0) || !(r.oben > r.zielen) || !(r.zielen > 0) || !(r.flug >= 0.8) || !Array.isArray(r.pause) || !(r.pause[1] >= r.pause[0])) E('Rätsel ' + id + ' Durchgang ' + (i + 1) + ': Werte ungültig (Flugzeit mindestens 0,8 s)');
        if (i && !(r.ziel > P.runden[i - 1].ziel)) E('Rätsel ' + id + ' Durchgang ' + (i + 1) + ': muss mehr Treffer verlangen');
        if (schneeballSimuliere(P, i, schneeballBot(0.15), 1).ende !== 'sieg') E('Rätsel ' + id + ' Durchgang ' + (i + 1) + ': mit dem Test-Mitspieler nicht schaffbar');
      });
      return;
    }
    if (Array.isArray(P.runden)) {
      if (!P.runden.length || P.runden.some(r => !Array.isArray(r) || !r.length)) return E('Rätsel ' + id + ': Durchgänge leer');
      P.runden.forEach((r, i) => { if (i && r.length <= P.runden[i - 1].length) E('Rätsel ' + id + ': Durchgang ' + (i + 1) + ' muss länger sein'); });
      if (!Array.isArray(P.notes) || P.notes.length < Math.max.apply(null, [].concat.apply([], P.runden))) E('Rätsel ' + id + ': zu wenige Töne');
      if (!P.fertig) E('Rätsel ' + id + ': Fertig-Flag fehlt');
      checkAction(P.weiter, 'Rätsel ' + id + ' weiter'); checkAction(P.win, 'Rätsel ' + id + ' Sieg'); checkAction(P.fail, 'Rätsel ' + id + ' Fehler');
      if (P.win && (P.win.set || []).indexOf(P.fertig) < 0) E('Rätsel ' + id + ': Sieg muss das Fertig-Flag setzen');
      return;
    }
    if (P.teile) {
      const ids = P.teile.map(t => t.id);
      if (!Array.isArray(P.teile) || P.teile.length < 2) E('Rätsel ' + id + ': zu wenige Teile');
      if (new Set(ids).size !== ids.length) E('Rätsel ' + id + ': Teile-ids doppelt');
      P.teile.forEach((t, i) => { if (!t.id || !t.label) E('Rätsel ' + id + ' Teil ' + (i + 1) + ': id oder label fehlt'); });
      if (!Array.isArray(P.order) || P.order.length !== ids.length || P.order.some(o => ids.indexOf(o) < 0) || new Set(P.order).size !== P.order.length) E('Rätsel ' + id + ': Reihenfolge passt nicht zu den Teilen');
      if (!P.fertig) E('Rätsel ' + id + ': Fertig-Flag fehlt');
      checkAction(P.win, 'Rätsel ' + id + ' Sieg'); checkAction(P.fail, 'Rätsel ' + id + ' Fehler');
      if (P.win && (P.win.set || []).indexOf(P.fertig) < 0) E('Rätsel ' + id + ': Sieg muss das Fertig-Flag setzen');
      return;
    }
    if (!Array.isArray(P.order) || !P.order.length) return E('Rätsel ' + id + ': Reihenfolge fehlt');
    if (!Array.isArray(P.notes) || P.notes.length < Math.max.apply(null, P.order)) E('Rätsel ' + id + ': zu wenige Töne');
    P.order.forEach(v => setFlags.add(id + '_' + v));
    checkAction(P.win, 'Rätsel ' + id + ' Sieg'); checkAction(P.fail, 'Rätsel ' + id + ' Fehler');
  });

  // Erreichbarkeit: vom Start über Türen alle Karten, Figuren und Objekte.
  // Bedingte Objekte/Figuren (z. B. Geheimgang-Steine) gelten als wegräumbar.
  const ctx = { flags: {}, day: 24, done: [], followers: Object.keys(chars) };
  const blockedAt = (m, x, y) => tileSolid(m, x, y) ||
    (m.objects || []).some(o => !o.if && objSolid(o) && objCovers(o, x, y)) ||
    (m.npcs || []).some(n => !n.if && n.x === x && n.y === y);
  const seen = {}; Object.keys(maps).forEach(k => { seen[k] = new Set(); });
  const queue = [[DATA.welt.start.map, DATA.welt.start.x, DATA.welt.start.y]];
  while (queue.length) {
    const [mid, x, y] = queue.pop(), m = maps[mid];
    if (!m || seen[mid].has(x + ',' + y)) continue;
    seen[mid].add(x + ',' + y);
    const d = doorAt(m, x, y);
    if (d && maps[d.to]) { queue.push([d.to, d.tx, d.ty]); continue; }
    Object.values(DIRS).forEach(([dx, dy]) => {
      const nx = x + dx, ny = y + dy;
      if (!blockedAt(m, nx, ny) && !seen[mid].has(nx + ',' + ny)) queue.push([mid, nx, ny]);
    });
  }
  const nearReach = (mid, cells) => cells.some(([x, y]) => Object.values(DIRS).some(([dx, dy]) => seen[mid].has((x + dx) + ',' + (y + dy))) || seen[mid].has(x + ',' + y));
  Object.keys(maps).forEach(mid => {
    const m = maps[mid];
    if (!seen[mid].size) return E('Karte ' + mid + ' ist nicht erreichbar');
    (m.doors || []).forEach((d, i) => { if (!seen[mid].has(d.x + ',' + d.y)) E('Karte ' + mid + ': Tür ' + i + ' ist nicht erreichbar'); });
    (m.npcs || []).forEach(n => { if (!nearReach(mid, [[n.x, n.y]])) E('Karte ' + mid + ': ' + n.char + ' ist nicht erreichbar'); });
    (m.secrets || []).forEach(s => { if (!nearReach(mid, [[s.x, s.y]])) E('Karte ' + mid + ': Geheimnis ' + s.id + ' ist nicht erreichbar'); });
    (m.objects || []).forEach(o => {
      if (!o.talk) return;
      const t = DATA.objects[o.type], cells = [];
      for (let yy = 0; yy < t.h; yy++) for (let xx = 0; xx < t.w; xx++) cells.push([o.x + xx, o.y + yy]);
      if (!nearReach(mid, cells)) E('Karte ' + mid + ': Objekt ' + o.type + ' ist nicht erreichbar');
    });
  });

  Object.keys(DATA.karte.orte).forEach(k => { if (!maps[k]) E('Schlosskarte: Ort „' + k + '“ gibt es nicht'); });
  // Grundriss: Räume liegen überschneidungsfrei
  const kb = k => { const o = DATA.karte.orte[k], m = maps[k]; return [o.x, o.y, o.x + mapW(m), o.y + mapH(m)]; };
  const ko = Object.keys(DATA.karte.orte).filter(k => maps[k]);
  ko.forEach((a, i) => ko.slice(i + 1).forEach(b => { const A = kb(a), B = kb(b); if (A[0] < B[2] && B[0] < A[2] && A[1] < B[3] && B[1] < A[3]) E('Schlosskarte: ' + a + ' und ' + b + ' überlappen'); }));
  Object.keys(DATA.kampf.gegner).forEach(id => { const T = DATA.kampf.gegner[id]; ['name', 'angriffe', 'treffer', 'besiegt', 'hinweis', 'aussetzen', 'ausgewichen'].forEach(f => { if (!T[f]) E('Gegner ' + id + ': ' + f + ' fehlt'); }); });
  Object.keys(DATA.zauber).forEach(z => { if (!(DATA.zauber[z].tag >= 1 && DATA.zauber[z].tag <= 24)) E('Zauber ' + z + ': Lerntag fehlt'); });

  // Diego-Geheimnisse: mindestens zwei pro Raum (Story-Bibel 7.2)
  Object.keys(maps).forEach(mid => { const n = (maps[mid].secrets || []).filter(s => s.count !== false).length; if (n < 2) Wn('Karte ' + mid + ': nur ' + n + ' Diego-Geheimnis(se), geplant sind mindestens 2'); });
  // Rückblicke: jede Quest mit Haken braucht einen Titel
  Object.keys(DATA.quests).forEach(id => { const h = DATA.quests[id].haken; if (h && !(DATA.welt.rueckblicke || {})[h]) E('Quest ' + id + ': Haken „' + h + '“ hat keinen Rückblick-Titel (welt.json)'); });
  Object.keys(DATA.welt.rueckblicke || {}).forEach(h => { if (!DATA.szenen[h]) E('Rückblick „' + h + '“: Szene fehlt'); });

  // Phönixlied: 24 gereimte Zeilen, Melodie mit vier Takten
  if (!DATA.lied || !Array.isArray(DATA.lied.zeilen) || DATA.lied.zeilen.length !== 24 || DATA.lied.zeilen.some(z => typeof z !== 'string' || !z)) E('Phönixlied: es braucht genau 24 Zeilen');
  if (!DATA.lied || !Array.isArray(DATA.lied.melodie) || DATA.lied.melodie.length !== 4) E('Phönixlied: Melodie braucht vier Takte');

  // Quests: jeder Schritt muss irgendwo gesetzt werden können
  const days = {};
  Object.keys(DATA.quests).forEach(id => {
    const q = DATA.quests[id];
    if (!(q.day >= (q.neben ? 0 : 1) && q.day <= 24)) E('Quest ' + id + ': Tag ungültig');
    if (!q.neben) { if (days[q.day]) E('Quest ' + id + ': Tag ' + q.day + ' doppelt'); days[q.day] = id; }
    if (!q.title || !Array.isArray(q.steps) || !q.steps.length) E('Quest ' + id + ': Titel oder Schritte fehlen');
    if (q.start) checkDialogRef(q.start, 'Quest ' + id);
    if (q.haken && !DATA.szenen[q.haken]) E('Quest ' + id + ': Haken-Szene „' + q.haken + '“ fehlt');
    (q.steps || []).forEach(st => stepFlags(st).forEach(f => { const m = /^zauber_(\w+)$/.exec(f); if (m && DATA.zauber[m[1]] && DATA.zauber[m[1]].tag !== q.day) E('Quest ' + id + ': ' + DATA.zauber[m[1]].name + ' wird an Tag ' + q.day + ' gelernt, laut zauber.json aber an Tag ' + DATA.zauber[m[1]].tag); }));
    (q.steps || []).forEach((st, i) => stepFlags(st).forEach(f => {
      if (!setFlags.has(f)) {
        if (q.teilweise) Wn('Quest ' + id + ' Schritt ' + (i + 1) + ' (' + f + ') ist noch nicht baubar – Quest als „teilweise“ markiert');
        else E('Quest ' + id + ' Schritt ' + (i + 1) + ': Flag „' + f + '“ wird nirgends gesetzt – nicht abschließbar');
      }
    }));
    if (q.teilweise) Wn('Quest ' + id + ' ist noch nicht vollständig gebaut');
  });
  return { errors, warnings };
}
