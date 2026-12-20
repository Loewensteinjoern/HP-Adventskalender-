// ===== Kampf: Regeln ohne Darstellung (in Node testbar) =====
// Rundenbasiert: Charly wählt eine Aktion (für sich, Jörn oder Diego), danach handeln die Gegner.
// Wärme statt Lebenspunkte, Energie für Zauber, Kakao begrenzt (Jörn kann neuen kochen).
// Bei 0 Wärme kein Game Over: Charly wacht im Warmen wieder auf.

const WAERME_GRUND = 10;
const ENERGIE_MAX = 6;
const KAKAO_MAX = 5, KAKAO_START = 3;
const STUFE_MAX = 20;
// Je 3 Glutsplitter: 2 Wärme mehr; dazu je 2 Wärme für jede Stufe, bei der „Lebenspunkte“ gewählt wurde
function waermeMax(save) { return WAERME_GRUND + 2 * Math.floor(((save && save.glut) || []).length / 3) + 2 * ((save && save.lp) || 0); }

// --- Erfahrung und Stufen ---
// EP bis zur nächsten Stufe: 10, 15, 20, …
function epFuerStufe(stufe) { return 10 + 5 * (stufe - 1); }
// Gibt EP; liefert die Zahl der neuen Stufen (jede Stufe = eine Wahl: Kraft oder Lebenspunkte)
function epGeben(save, n) {
  let neu = 0;
  save.ep = (save.ep || 0) + n;
  while (save.stufe < STUFE_MAX && save.ep >= epFuerStufe(save.stufe)) { save.ep -= epFuerStufe(save.stufe); save.stufe++; save.wahl = (save.wahl || 0) + 1; neu++; }
  if (save.stufe >= STUFE_MAX) save.ep = 0;
  return neu;
}
function stufeWaehlen(save, was) {
  if (!(save.wahl > 0)) return false;
  save.wahl--;
  if (was === 'kraft') save.kraft = (save.kraft || 0) + 1; else { save.lp = (save.lp || 0) + 1; save.waerme = (save.waerme || 0) + 2; }
  return true;
}
// Charlys Schaden: Kraft macht den richtigen Zauber stärker, jede zweite Kraft auch Schneeball und andere Zauber
function schadenStark(F) { return DATA.kampf.regeln.zauberSchaden + F.kraft; }
function schadenSchwach(F) { return 1 + Math.floor(F.kraft / 2); }

function kampfNeu(gruppeId, opt) {
  opt = opt || {};
  const g = DATA.kampf.gruppen[gruppeId];
  const max = opt.max || WAERME_GRUND, emax = opt.emax || ENERGIE_MAX;
  return {
    gruppe: gruppeId, tutorial: !!g.tutorial, flucht: g.flucht !== false,
    gegner: g.gegner.map((id, i) => { const t = DATA.kampf.gegner[id]; return { id, nr: i, kraft: t.kraft, max: t.kraft, aus: 0, immun: false, erkannt: false, weit: !!t.fern }; }),
    waerme: clamp(isNum(opt.waerme) ? opt.waerme : max, 1, max), max,
    energie: clamp(isNum(opt.energie) ? opt.energie : emax, 0, emax), emax,
    kakao: clamp(isNum(opt.kakao) ? opt.kakao : KAKAO_START, 0, KAKAO_MAX),
    kochen: 0, eingefroren: false, mut: 0, kuppel: 0, runde: 1, ende: null, kraft: opt.kraft || 0,
    zauber: opt.zauber || [], diego: opt.diego !== false, joern: opt.joern !== false, helfer: opt.helfer || 'joern',
    // Phönixfunke (Q19): Schatten schleichen zum Funken (lauer = Gegner-Nr.), Diego kann ihn decken
    funke: g.funke || 0, funkeMax: g.funke || 0, lauer: -1, gedeckt: false,
    // Eisdrache Skarn (Q20): Gegner sind seine Eisketten; Raureifs Frost sitzt immer in einer davon (frost = Gegner-Nr.)
    drache: g.drache || null, frost: g.drache ? Math.floor((opt.rnd || Math.random)() * g.gegner.length) % g.gegner.length : -1,
  };
}
// Wer Charly im Kampf hilft (sonst Jörn): in der Frostnacht Lotte mit Kräutertee statt Kakao
function kampfText(F, key) { const T = DATA.kampf.texte; return (F && F.helfer && F.helfer !== 'joern' && T[key + '_' + F.helfer]) || T[key]; }
function kampfLebend(F) { return F.gegner.filter(e => e.kraft > 0); }
const gName = e => DATA.kampf.gegner[e.id].name;
const fill = (s, e) => s.replace(/\{name\}/g, e ? gName(e) : '');

// Welche Aktionen gerade möglich sind (ok) und warum nicht (warum)
function kampfAktionen(F) {
  const K = DATA.kampf, T = K.texte, kosten = K.regeln.zauberKosten;
  const charly = (art, label, ok, warum) => ({ art, label, wer: 'charly', ok: ok && !F.eingefroren, warum: F.eingefroren ? T.warum_eingefroren : warum });
  const a = [
    charly('zaubern', 'Zaubern', F.zauber.length > 0 && F.energie >= kosten, !F.zauber.length ? T.warum_keinzauber : T.warum_energie),
    charly('schneeball', 'Schneeball', true, ''),
  ];
  if (F.joern) {
    const h = F.helfer || 'joern', tx = k => kampfText(F, k), tee = h === 'lotte';
    a.push({ art: 'kakao', label: (tee ? 'Kräutertee (' : 'Kakao (') + F.kakao + ')', wer: h, ok: F.kakao > 0 && !F.kochen, warum: F.kochen ? tx('warum_kocht') : tx('warum_kakao') });
    a.push({ art: 'kochen', label: tee ? 'Tee kochen' : 'Kakao kochen', wer: h, ok: !F.kochen && F.kakao < KAKAO_MAX, warum: F.kochen ? tx('warum_kocht') : tx('warum_voll') });
    a.push({ art: 'mut', label: 'Mut zusprechen', wer: h, ok: !F.kochen && F.energie > 0, warum: F.kochen ? tx('warum_kocht') : tx('warum_mut') });
  }
  if (F.diego) a.push({ art: 'bellen', label: 'Bellen', wer: 'diego', ok: true }, { art: 'schnueffeln', label: 'Schnüffeln', wer: 'diego', ok: true });
  // Beim Phönixfunken (Q19) gibt es kein Zurück – statt „Zurückziehen“ deckt Diego den Funken
  if (F.funkeMax) a.push({ art: 'decken', label: 'Funken decken', wer: 'diego', ok: F.diego && F.funke > 0, warum: T.warum_decken || '' });
  else a.push({ art: 'flucht', label: 'Zurückziehen', wer: 'charly', ok: F.flucht, warum: T.keine_flucht });
  // Keine Sackgasse: Ist Charly eingefroren und kann sonst niemand handeln (kein Diego, Helfer kocht), schüttelt sie das Eis ab
  if (F.eingefroren && !a.some(x => x.ok)) a.unshift({ art: 'abschuetteln', label: 'Eis abschütteln', wer: 'charly', ok: true });
  return a;
}
// Braucht die Aktion ein Ziel?
function kampfZielNoetig(art) { return art === 'zauber' || art === 'schneeball' || art === 'bellen'; }

// Führt Charlys Wahl aus und lässt danach die Gegner handeln.
// akt: { art, z (Zauber), ziel (Index) }. Liefert eine Liste von Ereignissen für die Darstellung.
function kampfZug(F, akt, rnd) {
  rnd = rnd || Math.random;
  const ev = [], K = DATA.kampf, R = K.regeln;
  if (F.ende) return ev;
  const erlaubt = kampfAktionen(F).find(a => a.art === (akt.art === 'zauber' ? 'zaubern' : akt.art));
  if (!erlaubt || !erlaubt.ok) { ev.push({ wer: '', text: (erlaubt && erlaubt.warum) || '…', nix: true }); return ev; }
  const lebend = kampfLebend(F);
  let ziel = F.gegner[akt.ziel];
  if (!ziel || ziel.kraft <= 0) ziel = lebend[0];
  const hit = (e, dmg, text, fx) => {
    e.kraft = Math.max(0, e.kraft - dmg);
    ev.push({ wer: 'charly', text, fx, ziel: e.nr, dmg });
    if (e.kraft <= 0) ev.push({ wer: '', text: fill(K.gegner[e.id].besiegt, e), fx: 'weg', ziel: e.nr });
  };
  switch (akt.art) {
    case 'zauber': {
      const T = K.gegner[ziel.id], Z = DATA.zauber[akt.z] || { name: akt.z };
      F.energie = Math.max(0, F.energie - R.zauberKosten);
      if (T.kette) {
        // Skarns Ketten (Q20): Nur die Kette, in der Raureifs Frost sitzt, schmilzt unter Flammula.
        // Danach flieht der Frost in eine andere Kette. Alles andere prallt am uralten Eis ab.
        if (akt.z === 'custodia' && F.drache && K.gegner[F.drache].custodia) {
          F.kuppel = 1;
          ev.push({ wer: 'charly', text: Z.name + '! ' + K.texte.kuppel_drache, fx: 'zauber_custodia', ziel: ziel.nr, dmg: 0, kuppel: true });
        } else if (akt.z === T.schwaeche && ziel.nr === F.frost) {
          ziel.erkannt = true;
          hit(ziel, ziel.kraft, Z.name + '! ' + fill(T.treffer, ziel), 'zauber_' + akt.z);
          F.gegner.forEach(e => { e.erkannt = false; });
          const rest = kampfLebend(F);
          if (rest.length) { F.frost = rest[Math.floor(rnd() * rest.length) % rest.length].nr; ev.push({ wer: '', text: K.texte.frost_flieht, fx: 'frost_flieht' }); }
          else F.frost = -1;
        } else if (akt.z === T.schwaeche) ev.push({ wer: 'charly', text: Z.name + '! ' + fill(T.falsche_kette, ziel), fx: 'zauber_' + akt.z, ziel: ziel.nr, dmg: 0, vorbei: true });
        else ev.push({ wer: 'charly', text: Z.name + '! ' + fill(T.abgeprallt, ziel), fx: 'zauber_' + akt.z, ziel: ziel.nr, dmg: 0, vorbei: true });
      } else if (T.fern) {
        // Eisgolem (Q18): steht zu weit weg und trägt einen Eispanzer. Erst Advoco zieht ihn heran,
        // dann frisst sich Flammula hinein – danach stampft er wieder zurück. Alles andere prallt ab.
        if (akt.z === 'advoco') {
          if (ziel.weit) { ziel.weit = false; ev.push({ wer: 'charly', text: Z.name + '! ' + fill(T.herangezogen, ziel), fx: 'zauber_advoco', ziel: ziel.nr, dmg: 0, weit: false }); }
          else ev.push({ wer: 'charly', text: Z.name + '! ' + fill(T.schon_nah, ziel), fx: 'zauber_advoco', ziel: ziel.nr, dmg: 0, vorbei: true });
        } else if (ziel.weit) ev.push({ wer: 'charly', text: Z.name + '! ' + fill(T.zu_weit, ziel), fx: 'zauber_' + akt.z, ziel: ziel.nr, dmg: 0, vorbei: true });
        else if (akt.z === T.schwaeche) {
          ziel.erkannt = true;
          hit(ziel, schadenStark(F), Z.name + '! ' + fill(T.treffer, ziel), 'zauber_' + akt.z);
          if (ziel.kraft > 0) { ziel.weit = true; ev.push({ wer: '', text: fill(T.zurueck, ziel), fx: 'zurueck', ziel: ziel.nr, weit: true }); }
        } else ev.push({ wer: 'charly', text: Z.name + '! ' + fill(T.abgeprallt, ziel), fx: 'zauber_' + akt.z, ziel: ziel.nr, dmg: 0, vorbei: true });
      } else if (akt.z === 'custodia' && kampfLebend(F).some(e => K.gegner[e.id].custodia)) {
        // Custodia gegen starke Frostschatten (Q18): eine goldene Kuppel halbiert ihre Angriffe bis zum Kampfende
        // und lässt sie keine Wärme mehr stehlen
        F.kuppel = 1;
        ev.push({ wer: 'charly', text: Z.name + '! ' + K.texte.kuppel, fx: 'zauber_custodia', ziel: ziel.nr, dmg: 0, kuppel: true });
      } else if (akt.z === T.schwaeche) {
        // Betäuben nur mit etwas Glück und nie zwei Runden hintereinander
        ziel.erkannt = true;
        const betaeubt = !ziel.immun && rnd() < R.betaeubChance;
        if (betaeubt) ziel.aus = Math.max(ziel.aus, 1);
        hit(ziel, schadenStark(F), Z.name + '! ' + fill(T.treffer, ziel) + (betaeubt ? ' ' + fill(T.betaeubt, ziel) : ''), 'zauber_' + akt.z);
      } else if (T.ausweichen && rnd() < T.ausweichen) {
        ev.push({ wer: 'charly', text: Z.name + '! ' + fill(T.ausgewichen, ziel), fx: 'zauber_' + akt.z, ziel: ziel.nr, dmg: 0, vorbei: true });
      } else hit(ziel, schadenSchwach(F), Z.name + '! ' + fill(K.texte.zauber_schwach, ziel), 'zauber_' + akt.z);
      break;
    }
    case 'schneeball': {
      const T = K.gegner[ziel.id];
      if (T.kette) ev.push({ wer: 'charly', text: fill(T.abgeprallt_ball, ziel), fx: 'schneeball', ziel: ziel.nr, dmg: 0, vorbei: true });
      else if (T.fern) ev.push({ wer: 'charly', text: fill(ziel.weit ? T.zu_weit_ball : T.abgeprallt_ball, ziel), fx: 'schneeball', ziel: ziel.nr, dmg: 0, vorbei: true });
      else if (T.ausweichen && rnd() < T.ausweichen) ev.push({ wer: 'charly', text: fill(T.ausgewichen, ziel), fx: 'schneeball', ziel: ziel.nr, dmg: 0, vorbei: true });
      else hit(ziel, schadenSchwach(F), fill(K.texte.schneeball, ziel), 'schneeball');
      break;
    }
    case 'kakao': {
      F.kakao--;
      const w = Math.min(R.kakaoWaerme, F.max - F.waerme), e = Math.min(R.kakaoEnergie, F.emax - F.energie);
      F.waerme += w; F.energie += e;
      ev.push({ wer: F.helfer, text: kampfText(F, 'kakao').replace('{w}', String(w)).replace('{e}', String(e)), fx: 'kakao', heil: w, energie: e });
      break;
    }
    case 'kochen': F.kochen = R.kochRunden; ev.push({ wer: F.helfer, text: kampfText(F, 'kochen'), fx: 'kochen' }); break;
    case 'mut': F.mut = R.mutRunden; ev.push({ wer: F.helfer, text: kampfText(F, 'mut'), fx: 'mut' }); break;
    case 'bellen':
      if (K.gegner[ziel.id].fern || K.gegner[ziel.id].kette) { ev.push({ wer: 'diego', text: fill(K.gegner[ziel.id].bellen_nix, ziel), fx: 'bellen', ziel: ziel.nr }); break; }
      if (ziel.immun) { ev.push({ wer: 'diego', text: fill(K.texte.bellen_immun, ziel), fx: 'bellen', ziel: ziel.nr }); break; }
      ziel.aus = Math.max(ziel.aus, 1); ev.push({ wer: 'diego', text: fill(K.texte.bellen, ziel), fx: 'bellen', ziel: ziel.nr }); break;
    case 'schnueffeln': {
      // Skarns Ketten: Diego riecht, in welcher Kette Raureifs Frost gerade sitzt
      if (F.drache) {
        const e = F.gegner[F.frost]; if (!e) break;
        e.erkannt = true;
        ev.push({ wer: 'diego', text: fill(K.gegner[e.id].hinweis, e), fx: 'schnueffeln', ziel: e.nr });
        break;
      }
      lebend.forEach(e => {
        e.erkannt = true;
        const z = K.gegner[e.id].schwaeche, Z = DATA.zauber[z];
        const kann = F.zauber.indexOf(z) >= 0;
        ev.push({ wer: 'diego', text: fill(K.gegner[e.id].hinweis, e) + (kann ? ' ' + K.texte.hinweis_kann.replace('{z}', Z.name) : ' ' + K.texte.hinweis_fehlt), fx: 'schnueffeln', ziel: e.nr });
      });
      break;
    }
    case 'decken': F.gedeckt = true; ev.push({ wer: 'diego', text: K.texte.decken, fx: 'decken' }); break;
    case 'abschuetteln': ev.push({ wer: 'charly', text: K.texte.abschuetteln || 'Brrr! Charly schüttelt das Eis ab.' }); break;
    case 'flucht': F.ende = 'flucht'; ev.push({ wer: '', text: kampfText(F, 'flucht'), fx: 'flucht' }); return ev;
    default: return ev;
  }
  F.eingefroren = false;
  if (!kampfLebend(F).length) { F.ende = 'sieg'; kochFertig(F, ev, true); return ev; }
  // Gegner sind dran (ein besiegter Schleicher bedroht den Funken nicht mehr)
  if (F.lauer >= 0 && !(F.gegner[F.lauer].kraft > 0)) F.lauer = -1;
  // Skarn greift statt seiner Ketten an – nur nicht, wenn Diego schnüffelt: Den mag er sofort und schaut ihm zu
  const angreifer = F.drache ? (akt.art === 'schnueffeln' ? [] : [{ id: F.drache, nr: -1, kraft: 1, max: 1, aus: 0 }]) : kampfLebend(F);
  if (F.drache && akt.art === 'schnueffeln') ev.push({ wer: '', text: K.texte.skarn_schaut, fx: 'skarn_schaut' });
  angreifer.forEach(e => {
    if (F.ende) return;
    const T = K.gegner[e.id];
    if (e.aus > 0) {
      e.aus--; e.immun = true; ev.push({ wer: '', text: fill(T.aussetzen, e), fx: 'aus', ziel: e.nr });
      if (F.lauer === e.nr) { F.lauer = -1; ev.push({ wer: '', text: fill(K.texte.lauer_weg, e), fx: 'lauer_weg', ziel: e.nr }); }
      return;
    }
    e.immun = false;
    // Phönixfunke (Q19): Wer zum Funken geschlichen ist, greift jetzt ihn an statt Charly
    if (F.funkeMax && F.lauer === e.nr) {
      F.lauer = -1;
      if (F.gedeckt) {
        // Diego steht im Weg, der Funke flammt hinter ihm auf und blendet den Schatten
        ev.push({ wer: 'diego', text: fill(K.texte.funke_gedeckt, e), fx: 'gedeckt', von: e.nr });
        const bl = Math.min(e.kraft, R.zauberSchaden); e.kraft -= bl;
        ev.push({ wer: '', text: fill(K.texte.funke_blendet, e), fx: 'geblendet', ziel: e.nr, dmg: bl });
        if (e.kraft <= 0) ev.push({ wer: '', text: fill(T.besiegt, e), fx: 'weg', ziel: e.nr });
      } else {
        F.funke = Math.max(0, F.funke - 1);
        ev.push({ wer: '', text: fill(K.texte.funke_treffer, e), fx: 'funke_treffer', von: e.nr, funke: F.funke });
        if (F.funke <= 0) { F.ende = 'funke'; ev.push({ wer: '', text: K.texte.funke_aus, fx: 'kalt' }); }
      }
      return;
    }
    // Langsame Gegner (Eisgolem) holen in jeder ungeraden Runde nur aus und schlagen erst in der nächsten zu
    if (T.langsam && F.runde % 2 === 1) { ev.push({ wer: '', text: fill(T.ausholen, e), fx: 'aus', ziel: e.nr }); return; }
    // Frost-Angriff: Charly friert fest und muss eine Runde aussetzen
    if (T.frieren && !F.eingefroren && rnd() < T.frieren) {
      const dmg = 1; F.waerme = Math.max(0, F.waerme - dmg); F.eingefroren = true;
      ev.push({ wer: '', text: fill(T.frost, e) + ' ' + K.texte.kalt.replace('{n}', String(dmg)), fx: 'angriff', frost: true, von: e.nr, schaden: dmg });
    } else {
      let dmg = pickOne(T.angriff, rnd);
      const geschuetzt = F.mut > 0 && dmg > 0;
      if (geschuetzt) dmg = Math.max(0, dmg - R.mutSchutz);
      const kuppel = F.kuppel > 0 && T.custodia && dmg > 0;
      if (kuppel) dmg = Math.floor(dmg / 2);
      F.waerme = Math.max(0, F.waerme - dmg);
      // Frostschatten stehlen Wärme: was Charly verliert, macht sie selbst stärker
      // … außer unter Custodias Kuppel: Die Wärme bleibt drinnen
      const heil = T.stehlen && dmg > 0 && !kuppel ? Math.min(T.stehlen, e.max - e.kraft) : 0;
      e.kraft += heil;
      ev.push({ wer: '', text: fill(pickOne(T.angriffe, rnd), e) + (geschuetzt ? ' ' + kampfText(F, 'geschuetzt') : '') + (kuppel ? ' ' + K.texte.kuppel_haelt : '') + (dmg ? ' ' + K.texte.kalt.replace('{n}', String(dmg)) : '') + (heil ? ' ' + fill(T.stiehlt || '', e) : ''), fx: 'angriff', von: e.nr, schaden: dmg });
    }
    if (F.waerme <= 0) { F.ende = 'kalt'; ev.push({ wer: '', text: K.texte.erfroren, fx: 'kalt' }); }
  });
  if (F.mut > 0) F.mut--;
  F.gedeckt = false;
  // Der aufflammende Funke kann den letzten Schatten vertreiben
  if (!F.ende && !kampfLebend(F).length) { F.ende = 'sieg'; kochFertig(F, ev, true); F.runde++; return ev; }
  // Nach dem Gegnerzug schleicht oft ein neuer Schatten zum Funken – eine Runde Vorwarnung
  if (F.funkeMax && !F.ende && F.lauer < 0) {
    const L = kampfLebend(F).filter(e => !e.aus);
    if (L.length && rnd() < (K.gruppen[F.gruppe].lauern || 0.6)) {
      const e = L[Math.floor(rnd() * L.length) % L.length]; F.lauer = e.nr;
      ev.push({ wer: '', text: fill(K.texte.lauer, e), fx: 'lauer', ziel: e.nr });
    }
  }
  if (!F.ende) kochFertig(F, ev, false);
  F.runde++;
  return ev;
}
// Jörns Kakao am Feuer: nach drei Runden 2 Becher mehr (bei Kampfende sofort fertig)
function kochFertig(F, ev, sofort) {
  if (!F.kochen) return;
  F.kochen = sofort ? 0 : F.kochen - 1;
  if (F.kochen) return;
  const plus = Math.min(DATA.kampf.regeln.kochMenge, KAKAO_MAX - F.kakao); F.kakao += plus;
  ev.push({ wer: F.helfer || 'joern', text: kampfText(F, 'kakao_fertig').replace('{n}', String(plus)), fx: 'kakao_fertig', kakaoPlus: plus });
}

// Zufällige Begegnung für eine Karte und einen Tag (gewichtete Auswahl)
function kampfGruppeWaehlen(kampf, day, rnd, stufe) {
  const list = (kampf.gruppen || []).filter(g => day >= g.ab && (stufe || 1) >= (g.stufe || 1));
  const sum = list.reduce((s, g) => s + (g.w || 1), 0);
  if (!sum) return null;
  let r = (rnd || Math.random)() * sum;
  for (const g of list) { r -= g.w || 1; if (r < 0) return g.g; }
  return list[list.length - 1].g;
}
