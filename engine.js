/*
  OSSIARCH BONEREAPERS BATTLE ASSISTANT : BATTLE ENGINE
  -----------------------------------------------------
  Pure game logic: no buttons, no HTML. app.js draws the screen and calls
  these functions. tests.js calls them too (in Node or in the browser).

  Key ideas:
  - The position in the game is (round, turn 0/1, phase).
    turnKey  = "2.1"          (round 2, second turn)
    phaseKey = "2.1.combat"
  - Every ability use is stored in state.usage with its turnKey/phaseKey.
    Restrictions ("once per turn", ...) are checked by looking at that list,
    so going back to a previous phase never erases anything.
  - Temporary effects store where they started and when they end; the
    engine computes if they are still active from the current position.
  - Every change first saves a snapshot, so Undo restores everything
    (resources, usage, effects, units).
*/
(function (root) {
  'use strict';

  var PHASES = ['roundStart', 'turnStart', 'hero', 'movement', 'shooting', 'charge', 'combat', 'endTurn'];
  var UNDO_LIMIT = 25;
  var KEY = 'obr-assistant:';
  var R = null; // the rules database (rules.js)

  function setRules(rules) { R = rules; }
  function rules() { return R; }
  function other(p) { return p === 'me' ? 'opp' : 'me'; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  /* ---------------- position helpers ---------------- */
  function ordOf(round, turn) { return round * 2 + turn; }
  function pos(s) { return { ord: ordOf(s.round, s.turn), pidx: PHASES.indexOf(s.phase) }; }
  function cmpPos(a, b) { return (a.ord - b.ord) || (a.pidx - b.pidx); }
  function turnKey(s) { return s.round + '.' + s.turn; }
  function phaseKey(s) { return turnKey(s) + '.' + s.phase; }
  function ownerOfOrd(s, ord) {
    var r = Math.floor(ord / 2), t = ord % 2;
    var k = r + '.' + t;
    if (s.turnOwners[k]) return s.turnOwners[k];
    var firstOwner = s.turnOwners[r + '.0'] || s.first;
    return t === 0 ? firstOwner : other(firstOwner);
  }
  function activePlayer(s) { return ownerOfOrd(s, ordOf(s.round, s.turn)); }
  function isDoubleTurn(s) {
    if (s.round < 2 || s.turn !== 0) return false;
    return ownerOfOrd(s, ordOf(s.round - 1, 1)) === activePlayer(s);
  }
  function phaseDef(id) { return R.phases.filter(function (p) { return p.id === id; })[0]; }

  /* ---------------- log & undo ---------------- */
  function log(s, text) {
    s.log.push({ text: text, where: 'R' + s.round + ' ' + (activePlayer(s) === 'me' ? 'My' : 'Opp') + ' ' + phaseDef(s.phase).short, at: Date.now() });
    if (s.log.length > 300) s.log.shift();
  }
  function pushUndo(s, label) {
    var copy = {};
    for (var k in s) { if (k !== 'undo' && k !== 'log') copy[k] = s[k]; }
    s.undo.push({ label: label, snap: JSON.stringify(copy) });
    if (s.undo.length > UNDO_LIMIT) s.undo.shift();
  }
  function undo(s) {
    var last = s.undo.pop();
    if (!last) return null;
    var restored = JSON.parse(last.snap);
    restored.undo = s.undo;
    restored.log = s.log;
    log(restored, 'Undo: ' + last.label);
    return restored;
  }

  /* ---------------- units ---------------- */
  function unitDef(unitId) { return R.units[unitId] || { name: unitId, health: null, defaultModels: 1, keywords: [] }; }
  function getUnit(s, uid) { return s.units.filter(function (u) { return u.uid === uid; })[0] || null; }
  function aliveUnits(s) { return s.units.filter(function (u) { return !u.destroyed; }); }
  function isHero(u) { return !!unitDef(u.unitId).hero; }
  function isWizard(u) { var d = unitDef(u.unitId); return !!(d.isWizard || d.wizard || u.wizard); }

  function makeUnit(s, unitId, template) {
    var d = unitDef(unitId);
    template = template || {};
    var same = s.units.filter(function (u) { return u.unitId === unitId; }).length;
    var startModels = template.startModels != null ? template.startModels : (d.defaultModels || 1);
    var u = {
      uid: 'u' + (s.nextUid++),
      unitId: unitId,
      name: template.name || (d.name + (same ? ' #' + (same + 1) : '')),
      startModels: startModels,
      models: template.models != null ? template.models : startModels,
      health: template.health != null ? template.health : (d.health != null ? d.health : null),
      rd: template.rd != null ? template.rd : (d.rd != null ? d.rd : null),
      wizard: template.wizard != null ? template.wizard : (d.wizard != null ? d.wizard : null),
      move: template.move != null ? template.move : (typeof d.move === 'number' ? d.move : null),
      damage: 0,
      destroyed: false,
      replacement: !!template.replacement,
      reinforced: !!template.reinforced,
      inCombat: false,
      full: !!d.startsFull,
      t: null,
      effects: [],
      notes: template.notes || '',
      enhancements: (template.enhancements || []).slice()
    };
    s.units.push(u);
    return u;
  }

  function newBattle(profileId, armyTemplate) {
    var prof = R.profiles[profileId];
    var s = {
      v: 1, rulesVersion: R.version, profileId: profileId,
      round: 1, turn: 0, phase: 'roundStart', first: 'me', turnOwners: { '1.0': 'me' }, finished: false,
      maxRounds: R.defaults.maxRounds,
      cp: R.defaults.cpPerRound, rdp: 0, vp: { me: 0, opp: 0 }, vpPrimary: 0, vpTactics: 0, primaryScored: {}, enemyDestroyed: 0, friendlyDestroyedAdj: 0,
      units: [], usage: [], log: [], undo: [], enemyEffects: [], manifestations: {},
      casts: {}, miscasts: {}, invocationTargets: {}, youDareRound: null, nextUid: 1,
      settings: { training: true, quick: false, formation: '', fury: false, cpPerRound: R.defaults.cpPerRound }
    };
    if (armyTemplate && armyTemplate.length) {
      armyTemplate.forEach(function (t) { if (R.units[t.unitId]) makeUnit(s, t.unitId, t); });
    } else {
      prof.units.forEach(function (x) {
        var id = typeof x === 'string' ? x : x.unitId;
        if (!R.units[id]) return;
        var u = makeUnit(s, id);
        if (x.reinforced) { u.startModels *= 2; u.models = u.startModels; u.reinforced = true; }
      });
    }
    R.manifestations.forEach(function (m) {
      s.manifestations[m.id] = { onField: false, summonedBy: null, damage: 0, status: 'available', canSummon: true };
    });
    s.setup = { done: false, checked: {}, hideout: '', fugitive: '', cards: [] };
    s.tactics = [];
    log(s, 'New battle: ' + prof.name);
    return s;
  }
  /* Older saved battles (before the setup / tactics update) get the missing parts */
  function migrate(s) {
    (s.units || []).forEach(function (u) {
      var d = unitDef(u.unitId);
      if (u.health == null && d.health != null) u.health = d.health;
      if (u.rd == null && d.rd != null) u.rd = d.rd;
      if (u.wizard == null && d.wizard != null) u.wizard = d.wizard;
      if (u.move == null && typeof d.move === 'number') u.move = d.move;
      /* values corrected from the warscrolls: replace the old default, keep values the user changed */
      if (d.was) for (var wk in d.was) if (u[wk] === d.was[wk]) u[wk] = d[wk];
      if (d.wasModels && u.startModels === d.wasModels * (u.reinforced ? 2 : 1)) { var full = u.models === u.startModels; u.startModels = d.defaultModels * (u.reinforced ? 2 : 1); if (full) u.models = u.startModels; }
      if (!u.enhancements) u.enhancements = [];
    });
    if (!s.setup) s.setup = { done: true, checked: {}, hideout: '', fugitive: '', cards: R.battleTactics.cards.map(function (c) { return c.id; }) };
    if (!s.tactics) s.tactics = [];
    if (!s.skipped) s.skipped = {};
    if (s.vpPrimary == null) s.vpPrimary = 0;
    if (s.vpTactics == null) s.vpTactics = 0;
    if (!s.primaryScored) s.primaryScored = {};
    return s;
  }

  /* ---------------- pre-game setup ---------------- */
  function setupCheck(s, stepId, val) { pushUndo(s, 'Setup step'); s.setup.checked[stepId] = val; }
  function setSetupField(s, field, val) { s.setup[field] = val; }
  /* Each army picks R.battleTactics.cardsPerArmy cards (2) */
  function toggleCard(s, cardId) {
    var i = s.setup.cards.indexOf(cardId), max = R.battleTactics.cardsPerArmy || 99;
    if (i < 0 && s.setup.cards.length >= max) return { ok: false, error: 'Only ' + max + ' battle tactic cards per army: untick one first.' };
    pushUndo(s, 'Tactic card');
    if (i >= 0) s.setup.cards.splice(i, 1); else s.setup.cards.push(cardId);
    return { ok: true };
  }
  function finishSetup(s) {
    pushUndo(s, 'Start the battle');
    s.setup.done = true;
    var notes = [];
    if (s.setup.hideout) notes.push('hideout: ' + s.setup.hideout);
    if (s.setup.fugitive) notes.push('fugitive: ' + s.setup.fugitive);
    log(s, 'Battle starts' + (notes.length ? ' (' + notes.join(', ') + ')' : ''));
  }
  function reopenSetup(s) { pushUndo(s, 'Pre-game checklist'); s.setup.done = false; }

  /* ---------------- battle tactics ---------------- */
  function findTactic(tacticId) {
    var out = null;
    R.battleTactics.cards.forEach(function (c) { c.tactics.forEach(function (t) { if (t.id === tacticId) out = { card: c, tactic: t }; }); });
    return out;
  }
  /* Every tactic picked this turn (at most 1 per card in play) */
  function tacticsThisTurn(s) { var tk = turnKey(s); return s.tactics.filter(function (p) { return p.turnKey === tk; }); }
  function tacticThisTurn(s) { return tacticsThisTurn(s)[0] || null; }
  function pickOf(s, tacticId) {
    var list = tacticsThisTurn(s);
    if (tacticId) return list.filter(function (p) { return p.tacticId === tacticId; })[0] || null;
    return list.filter(function (p) { return !p.result; })[0] || list[0] || null;
  }
  function tacticCompleted(s, tacticId) { return s.tactics.some(function (p) { return p.tacticId === tacticId && p.result === 'done'; }); }
  function tacticCards(s) { return R.battleTactics.cards.filter(function (c) { return s.setup.cards.indexOf(c.id) >= 0; }); }
  /* A card is done from the top down: Affray, then Strike, then Domination.
     Returns the tactic that must be completed first, or null if this one is unlocked. */
  function tacticLockedBy(s, tacticId) {
    var f = findTactic(tacticId);
    if (!f || !R.battleTactics.inOrder) return null;
    var i = f.card.tactics.indexOf(f.tactic);
    for (var k = 0; k < i; k++) if (!tacticCompleted(s, f.card.tactics[k].id)) return f.card.tactics[k];
    return null;
  }
  function pickTactic(s, tacticId) {
    var f = findTactic(tacticId);
    if (!f) return { ok: false, error: 'Unknown battle tactic' };
    if (activePlayer(s) !== 'me') return { ok: false, error: 'Battle tactics are picked in your own turn' };
    if (isDoubleTurn(s)) return { ok: false, error: 'No battle tactic in a double turn: you can pick again in your next turn' };
    if (s.setup.cards.indexOf(f.card.id) < 0) return { ok: false, error: f.card.name + ' is not in play' };
    if (tacticsThisTurn(s).some(function (p) { return p.cardId === f.card.id; })) return { ok: false, error: 'You already picked a tactic from ' + f.card.name + ' this turn' };
    if (tacticCompleted(s, tacticId)) return { ok: false, error: f.tactic.name + ' is already completed' };
    var lock = tacticLockedBy(s, tacticId);
    if (lock) return { ok: false, error: 'Complete ' + lock.type + ': ' + lock.name + ' first' };
    pushUndo(s, 'Pick ' + f.tactic.name);
    s.tactics.push({ tacticId: tacticId, cardId: f.card.id, turnKey: turnKey(s), round: s.round, result: null });
    log(s, 'Battle tactic picked: ' + f.tactic.name + ' (' + f.card.name + ')');
    return { ok: true };
  }
  function dropTactic(s, tacticId) {
    var p = pickOf(s, tacticId);
    if (!p || p.result) return { ok: false, error: 'Nothing to change' };
    pushUndo(s, 'Change battle tactic');
    s.tactics = s.tactics.filter(function (x) { return x !== p; });
    return { ok: true };
  }
  function resolveTactic(s, done, tacticId) {
    var p = pickOf(s, tacticId);
    if (!p) return { ok: false, error: 'No battle tactic picked this turn' };
    if (p.result) return { ok: false, error: 'Already checked' };
    var f = findTactic(p.tacticId);
    pushUndo(s, 'Battle tactic result');
    p.result = done ? 'done' : 'fail';
    if (done) { s.vp.me += f.tactic.vp; s.vpTactics += f.tactic.vp; }
    log(s, f.tactic.name + (done ? ': completed, +' + f.tactic.vp + ' VP' : ': not completed'));
    return { ok: true, text: f.tactic.name + (done ? ' completed: +' + f.tactic.vp + ' VP' : ' not completed') };
  }

  function armyTemplateOf(s) {
    return s.units.filter(function (u) { return !u.replacement; }).map(function (u) {
      return { unitId: u.unitId, name: u.name, startModels: u.startModels, health: u.health, rd: u.rd, wizard: u.wizard, move: u.move, reinforced: u.reinforced, notes: u.notes, enhancements: u.enhancements || [] };
    });
  }

  function addUnit(s, unitId) { pushUndo(s, 'Add unit'); var u = makeUnit(s, unitId); log(s, 'Added ' + u.name); return u; }
  function removeUnit(s, uid) {
    var u = getUnit(s, uid); if (!u) return;
    pushUndo(s, 'Remove ' + u.name);
    s.units = s.units.filter(function (x) { return x.uid !== uid; });
    log(s, 'Removed ' + u.name);
  }
  function duplicateUnit(s, uid) {
    var u = getUnit(s, uid); if (!u) return null;
    pushUndo(s, 'Duplicate ' + u.name);
    var c = makeUnit(s, u.unitId, { startModels: u.startModels, health: u.health, rd: u.rd, wizard: u.wizard, reinforced: u.reinforced });
    log(s, 'Duplicated ' + u.name + ' as ' + c.name);
    return c;
  }
  function reinforceUnit(s, uid) {
    var u = getUnit(s, uid); if (!u) return;
    pushUndo(s, 'Reinforce ' + u.name);
    if (u.reinforced) { u.startModels = Math.ceil(u.startModels / 2); u.models = Math.min(u.models, u.startModels); u.reinforced = false; log(s, u.name + ' no longer reinforced'); }
    else { u.models += u.startModels; u.startModels *= 2; u.reinforced = true; log(s, u.name + ' reinforced (' + u.startModels + ' models)'); }
  }
  function updateUnit(s, uid, field, value) {
    var u = getUnit(s, uid); if (!u) return;
    pushUndo(s, 'Edit ' + u.name);
    u[field] = value;
    if (field === 'models') { u.models = Math.max(0, value); if (u.models === 0) markDestroyed(s, u, true); else if (u.destroyed) u.destroyed = false; }
  }
  function markDestroyed(s, u, val) {
    if (u.destroyed === val) return;
    u.destroyed = val;
    if (val) { u.models = 0; u.inCombat = false; u.destroyedAt = turnKey(s); log(s, u.name + ' destroyed'); }
  }
  function setDestroyed(s, uid, val) {
    var u = getUnit(s, uid); if (!u) return;
    pushUndo(s, (val ? 'Destroy ' : 'Restore ') + u.name);
    if (!val && u.models === 0) u.models = 1;
    markDestroyed(s, u, val);
  }
  /* Allocated damage. For units of several models, a model is removed each
     time the damage reaches its Health. For a single model (a Hero) the
     total keeps growing: that is what Battle Damaged checks. */
  function addDamage(s, uid, n, pool) {
    var u = getUnit(s, uid); if (!u) return null;
    var before = u.models;
    pushUndo(s, (n > 0 ? 'Damage ' : 'Heal ') + u.name);
    return dealDamage(s, u, n, pool);
  }
  /* Same as addDamage, without an undo step (used inside an ability) */
  function dealDamage(s, u, n, pool) {
    var before = u.models;
    if (n < 0) { u.damage = Math.max(0, u.damage + n); return { slain: 0, left: u.models, destroyed: false }; }
    if (pool) log(s, u.name + ': ' + n + ' damage allocated');
    u.damage += n;
    if (u.health) {
      if (u.startModels === 1 && u.models === 1) {
        if (u.damage >= u.health) markDestroyed(s, u, true);
      } else {
        while (u.damage >= u.health && u.models > 0) { u.damage -= u.health; u.models--; log(s, u.name + ': a model is slain (' + u.models + ' left)'); }
        if (u.models === 0) markDestroyed(s, u, true);
      }
    }
    return { slain: before - u.models, left: u.models, destroyed: !!u.destroyed };
  }
  /* Health still left in the unit: models alive x Health, minus the damage on the wounded model */
  function healthLeft(u) { return u.health ? Math.max(0, u.models * u.health - u.damage) : null; }
  function setInCombat(s, uid, val) { var u = getUnit(s, uid); if (!u) return; pushUndo(s, 'In combat ' + u.name); u.inCombat = val; }

  function tflags(s, u) {
    if (!u.t || u.t.key !== turnKey(s)) return { key: turnKey(s), charged: false, retreated: false, fights: 0, shot: false };
    return u.t;
  }
  function setTurnFlag(s, uid, flag, val) {
    var u = getUnit(s, uid); if (!u) return;
    pushUndo(s, flag + ' ' + u.name);
    var t = tflags(s, u); t[flag] = val; u.t = t;
  }
  function setFull(s, uid, val) { var u = getUnit(s, uid); if (!u) return; pushUndo(s, 'Harvester ' + (val ? 'Full' : 'Empty')); u.full = val; }

  /* ---------------- effects ---------------- */
  function makeEffect(s, e, extra) {
    var out = { name: e.name, until: e.until, kind: e.kind || 'buff', at: pos(s) };
    if (e.flag) out.flag = e.flag;
    if (e.castBonus) out.castBonus = e.castBonus;
    if (e.moveBonus) out.moveBonus = e.moveBonus;
    if (e.asWizard) out.asWizard = true;
    if (e.weaponMod) out.weaponMod = e.weaponMod;
    if (extra) for (var k in extra) out[k] = extra[k];
    return out;
  }
  function effectActive(s, e) {
    var cur = pos(s);
    if (cmpPos(cur, e.at) < 0) return false;
    switch (e.until) {
      case 'endOfPhase': return cur.ord === e.at.ord && cur.pidx === e.at.pidx;
      case 'endOfTurn': return cur.ord === e.at.ord;
      case 'endOfRound': return Math.floor(cur.ord / 2) === Math.floor(e.at.ord / 2);
      case 'startOfMyNextTurn':
        for (var o = e.at.ord + 1; o <= cur.ord; o++) { if (ownerOfOrd(s, o) === 'me') return false; }
        return true;
      default: return true; // "battle"
    }
  }
  function activeEffects(s, u) { return u.effects.filter(function (e) { return effectActive(s, e); }); }
  function hasFlag(s, u, flag) { return activeEffects(s, u).some(function (e) { return e.flag === flag; }); }
  function activeEnemyEffects(s) { return s.enemyEffects.filter(function (e) { return effectActive(s, e); }); }
  function addManualEffect(s, uid, name, until, kind, flag) {
    var u = getUnit(s, uid); if (!u) return;
    pushUndo(s, 'Effect on ' + u.name);
    u.effects.push(makeEffect(s, { name: name, until: until, kind: kind, flag: flag }));
  }
  function removeEffect(s, uid, index) {
    var u = getUnit(s, uid); if (!u) return;
    pushUndo(s, 'Remove effect');
    var act = activeEffects(s, u)[index];
    u.effects = u.effects.filter(function (e) { return e !== act; });
  }
  function untilText(until) {
    return { endOfPhase: 'end of phase', endOfTurn: 'end of turn', endOfRound: 'end of round', startOfMyNextTurn: 'start of my next turn', battle: 'rest of battle' }[until] || until;
  }

  /* ---------------- derived values ---------------- */
  function heroRD(s, u) {
    var d = unitDef(u.unitId);
    if (d.rdDamaged && d.damagedAt && u.damage >= d.damagedAt) return d.rdDamaged;
    return u.rd;
  }
  /* Move characteristic with active bonuses (e.g. Remorseless March +3") */
  function moveOf(s, u) {
    var bonus = 0, why = [];
    activeEffects(s, u).forEach(function (e) { if (e.moveBonus) { bonus += e.moveBonus; why.push(e.name); } });
    return { base: u.move, bonus: bonus, total: u.move == null ? null : u.move + bonus, why: why };
  }
  /* Weapons of a unit with active bonuses (You Dare?!, Pitiless Assault, Refined Creations) */
  function addRoll(v, n) { if (!n) return v; if (typeof v === 'number') return v + n; var m = /^(\d)\+$/.exec(v); return m ? Math.max(2, +m[1] - n) + '+' : v; }
  function weaponsOf(s, u, ranged) {
    var d = unitDef(u.unitId), list = d.weaponList || [], mods = activeEffects(s, u).filter(function (e) { return e.weaponMod; });
    return list.filter(function (w) { return ranged ? !!w.range : !w.range; }).map(function (w) {
      var o = { name: w.name, range: w.range, a: w.a, hit: w.hit, w: w.w, r: w.r, d: w.d, tags: (w.tags || []).slice(), why: [] };
      if (w.damagedA != null && isBattleDamaged(u)) { o.a = w.damagedA; o.why.push('Battle Damaged'); }
      if (!w.range) (u.enhancements || []).forEach(function (id) { var en = getAbility(id); if (en && en.weaponTag && o.tags.indexOf(en.weaponTag) < 0) { o.tags.push(en.weaponTag); o.why.push(en.name); } });
      mods.forEach(function (e) {
        var m = e.weaponMod; if (m.weapon && m.weapon !== w.name) return;
        if (!m.weapon && !m.companion && (w.tags || []).indexOf('Companion') >= 0) return; /* Companion: not affected by the unit's buffs */
        if (m.a) o.a = addRoll(o.a, m.a); if (m.r) o.r = addRoll(o.r, m.r);
        if (m.w) o.w = addRoll(o.w, m.w); if (m.hit) o.hit = addRoll(o.hit, m.hit);
        o.why.push(e.name);
      });
      return o;
    });
  }
  function isBattleDamaged(u) { var d = unitDef(u.unitId); return !!(d.damagedAt && u.damage >= d.damagedAt); }
  /* Power level = the X in Wizard (X). Nagash loses 3 when Battle Damaged. */
  function powerLevel(u) {
    var d = unitDef(u.unitId);
    if (d.powerLevelDamaged == null) return null;
    var dmg = isBattleDamaged(u);
    if (u.wizard == null) return { known: false, damaged: dmg, text: dmg ? 'Wizard level − 3 (set the Wizard level)' : 'Wizard level (not set)' };
    var v = Math.max(0, u.wizard + (dmg ? d.powerLevelDamaged : 0));
    return { known: true, damaged: dmg, value: v, text: v + (dmg ? ' (Battle Damaged: ' + u.wizard + ' − ' + (-d.powerLevelDamaged) + ')' : '') };
  }
  /* How many spells this Wizard can attempt per phase right now */
  function castLimit(u) { var p = powerLevel(u); return p && p.known ? p.value : u.wizard; }

  function rdUsedThisPhase(s, uid) { var pk = phaseKey(s); return s.usage.some(function (x) { return x.rdUid === uid && x.phaseKey === pk; }); }
  function rdUsedThisTurn(s, uid) { var tk = turnKey(s); return s.usage.some(function (x) { return x.rdUid === uid && x.turnKey === tk; }); }
  function rdBlocked(s, u) { return rdUsedThisPhase(s, u.uid) || hasFlag(s, u, 'noRD'); }
  function controlMods(s, u) {
    var out = [];
    var katakros = aliveUnits(s).some(function (x) { return x.unitId === 'katakros'; });
    if (katakros && rdUsedThisTurn(s, u.uid)) out.push({ value: 3, why: 'Mortarch of the Necropolis (used Relentless Discipline this turn, must be visible to Katakros)' });
    return out;
  }
  function friendlyDestroyed(s) { return s.units.filter(function (u) { return u.destroyed; }).length + s.friendlyDestroyedAdj; }
  function youDareThreshold(s) {
    var start = s.units.filter(function (u) { return !u.replacement; });
    var dead = start.filter(function (u) { return u.destroyed; }).length;
    return start.length > 0 && dead * 2 >= start.length;
  }
  function castsThisPhase(s, uid) { var c = s.casts[phaseKey(s)]; return (c && c[uid]) || 0; }
  function miscastThisTurn(s, uid) { var m = s.miscasts[turnKey(s)]; return !!(m && m[uid]); }
  function castingMod(s, u) {
    var d = unitDef(u.unitId), total = 0, parts = [];
    if (d.castBonus) {
      if (d.castBonus.lostOnMiscast && miscastThisTurn(s, u.uid)) parts.push(d.castBonus.name + ': lost (miscast this turn)');
      else { total += d.castBonus.value; parts.push(d.castBonus.name + ' +' + d.castBonus.value); }
    }
    activeEffects(s, u).forEach(function (e) { if (e.castBonus) { total += e.castBonus; parts.push(e.name); } });
    return { total: total, parts: parts };
  }
  function setMiscast(s, uid, val) {
    var u = getUnit(s, uid); if (!u) return;
    pushUndo(s, 'Miscast ' + u.name);
    var tk = turnKey(s); s.miscasts[tk] = s.miscasts[tk] || {}; s.miscasts[tk][uid] = val;
    log(s, u.name + (val ? ' miscast: casting bonus lost this turn' : ' miscast removed'));
  }
  function addCast(s, uid) { var pk = phaseKey(s); s.casts[pk] = s.casts[pk] || {}; s.casts[pk][uid] = (s.casts[pk][uid] || 0) + 1; }

  /* ---------------- abilities ---------------- */
  function getAbility(id) { return R.abilities.filter(function (a) { return a.id === id; })[0]; }
  function isUnitSource(ab) { return !!R.units[ab.source] || ab.source === 'enhancement'; }
  function owns(u, ab) { return ab.source === 'enhancement' ? (u.enhancements || []).indexOf(ab.enhancement) >= 0 : u.unitId === ab.source; }
  /* Enhancements: one per group per unit, and each one only once in the army */
  function enhancementGroupsFor(u) { var hero = isHero(u); return (R.enhancementGroups || []).filter(function (g) { return g.hero === hero; }); }
  function enhancementOf(u, groupId) { var e = (u.enhancements || []).map(getAbility).filter(function (a) { return a && a.group === groupId; })[0]; return e || null; }
  function setEnhancement(s, uid, groupId, enhId) {
    var u = getUnit(s, uid); if (!u) return;
    pushUndo(s, 'Enhancement ' + u.name);
    u.enhancements = (u.enhancements || []).filter(function (id) { var a = getAbility(id); return a && a.group !== groupId; });
    if (enhId) {
      s.units.forEach(function (o) { if (o.enhancements) o.enhancements = o.enhancements.filter(function (id) { return id !== enhId; }); });
      u.enhancements.push(enhId);
      log(s, u.name + ': ' + getAbility(enhId).name);
    }
  }
  function requiresOk(s, ab) {
    if (!ab.requires) return true;
    if (ab.requires.formation && s.settings.formation !== ab.requires.formation) return false;
    if (ab.requires.fury && !s.settings.fury) return false;
    return true;
  }
  /* Magical Intervention: a Wizard can cast in the opponent's Hero Phase */
  function interveners(s) { return aliveUnits(s).filter(function (u) { return isWizard(u) && hasFlag(s, u, 'magicalIntervention'); }); }
  function spellByIntervention(s, ab) { return ab.kind === 'spell' && s.phase === 'hero' && activePlayer(s) === 'opp' && ab.phases.indexOf('hero') >= 0 && interveners(s).length > 0; }
  function endIntervention(s, u) { u.effects = u.effects.filter(function (e) { return e.flag !== 'magicalIntervention'; }); }
  function phaseMatch(s, ab) {
    if (ab.phases.indexOf('any') >= 0) return true;
    if (spellByIntervention(s, ab)) return true;
    if (ab.phases.indexOf(s.phase) < 0) return false;
    return ab.whose === 'any' || ab.whose === whoseKey(s);
  }
  /* rules.js says "mine" / "opp" for whose turn it is */
  function whoseKey(s) { return activePlayer(s) === 'me' ? 'mine' : 'opp'; }
  /* One "instance" per unit that owns the ability (each tracked separately).
     Army / universal / lore abilities have one instance; the user picks who uses it. */
  function instances(s, ab) {
    if (ab.selfDestroyed) return s.units.filter(function (u) { return owns(u, ab); }).map(function (u) { return { ab: ab, uid: u.uid }; });
    if (isUnitSource(ab)) return aliveUnits(s).filter(function (u) { return owns(u, ab); }).map(function (u) { return { ab: ab, uid: u.uid }; });
    if (ab.source === 'lore' && !aliveUnits(s).some(isWizard)) return [];
    if (ab.manifestation) { var mf = s.manifestations && s.manifestations[ab.manifestation]; if (!mf || !mf.onField) return []; }
    return [{ ab: ab, uid: null }];
  }
  function relevantAbilities(s) {
    var out = [];
    R.abilities.forEach(function (ab) {
      if (!requiresOk(s, ab) || !phaseMatch(s, ab)) return;
      instances(s, ab).forEach(function (i) { out.push(i); });
    });
    return out;
  }
  /* Who can be the "user" of an army / universal / lore ability */
  function actorChoices(s, ab) {
    var alive = aliveUnits(s);
    if (isUnitSource(ab)) return (ab.selfDestroyed ? s.units : alive).filter(function (u) { return owns(u, ab); });
    if (ab.special === 'immortalElite' || ab.actor === 'hero') return alive.filter(isHero);
    if (ab.special === 'banish') return alive.filter(function (u) { return isWizard(u) || asWizard(s, u); });
    if (ab.kind === 'spell' || ab.actor === 'wizard') return activePlayer(s) === 'opp' ? interveners(s) : alive.filter(isWizard);
    return alive;
  }
  /* Place of Power: a non-Wizard Hero can Unbind / Banish as Wizard (1) this turn */
  function asWizard(s, u) { return activeEffects(s, u).some(function (e) { return e.asWizard; }); }
  function hasEffect(s, u, name) { return activeEffects(s, u).some(function (e) { return e.name === name; }); }
  function alreadyHas(s, u, ab) {
    if (ab.secondEffect) return hasEffect(s, u, ab.secondEffect.name); /* a 2nd cast is allowed (Empower: crit on 5+), not a 3rd */
    var names = (ab.effects || []).filter(function (e) { return e.on === 'target'; }).map(function (e) { return e.name; });
    return names.length > 0 && activeEffects(s, u).some(function (e) { return names.indexOf(e.name) >= 0; });
  }
  function targetChoices(s, ab, actorUid) {
    var alive = aliveUnits(s);
    switch (ab.target) {
      case 'friendly':
      case 'friendlyOrEnemy':
        return alive.filter(function (u) {
          if (ab.special === 'fightTwice' && u.uid === actorUid) return false; // Katakros must be out of combat, the target in combat
          if (alreadyHas(s, u, ab)) return false; // the same effect does not stack: a unit already affected cannot be picked again
          return !ab.targetUnits || ab.targetUnits.indexOf(u.unitId) >= 0;
        });
      case 'friendlyWizard': return alive.filter(isWizard);
      case 'hero': return alive.filter(isHero);
      case 'destroyedFriendly':
        return s.units.filter(function (u) {
          if (!u.destroyed || u.replacedBy) return false;
          if (ab.targetUnits && ab.targetUnits.indexOf(u.unitId) < 0) return false;
          var f = ab.targetFilter || {}, d = unitDef(u.unitId);
          if (f.notHero && d.hero) return false;
          if (f.notUnique && d.unique) return false;
          return true;
        });
      default: return [];
    }
  }

  function costOf(s, ab, targetUid) {
    var c = { rdp: 0, cp: 0 };
    if (!ab.cost) return c;
    if (ab.cost.cp) c.cp = ab.cost.cp;
    if (ab.cost.rdp === 'targetHealth') { var t = getUnit(s, targetUid); c.rdp = t ? t.health : null; }
    else if (ab.cost.rdp) c.rdp = ab.cost.rdp;
    return c;
  }

  function restrictionReason(s, ab, actorUid) {
    if (ab.restriction === 'passive') return 'Passive: always active';
    var same = s.usage.filter(function (x) { return x.abilityId === ab.id; });
    var perUnit = isUnitSource(ab) || ab.relentless || ab.perUnit; /* perUnit: each unit can use it once (e.g. Banish: once per phase per Wizard) */
    var pool = perUnit ? same.filter(function (x) { return x.uid === actorUid; }) : same;
    var tk = turnKey(s), pk = phaseKey(s);
    switch (ab.restriction) {
      case 'battle': return pool.length ? 'Already used this battle' : null;
      case 'round': return pool.some(function (x) { return x.round === s.round; }) ? 'Already used this battle round' : null;
      case 'turn': return pool.some(function (x) { return x.turnKey === tk; }) ? 'Already used this turn' + (perUnit ? ' by this unit' : '') : null;
      case 'turnArmy': return same.some(function (x) { return x.turnKey === tk; }) ? 'Already used this turn (army)' : null;
      case 'phase': return pool.some(function (x) { return x.phaseKey === pk; }) ? 'Already used this phase' + (perUnit ? ' by this unit' : '') : null;
      case 'phaseArmy': return same.some(function (x) { return x.phaseKey === pk; }) ? 'Already used this phase (army)' : null;
      case 'unit': return pool.length ? 'Already used by this unit' : null;
      default: return null;
    }
  }

  /* Returns { ok, reasons (blocking), warnings (things the app cannot know) } */
  function availability(s, ab, actorUid) {
    var reasons = [], warnings = [];
    if (!requiresOk(s, ab)) reasons.push('Not active with the current settings');
    var r = restrictionReason(s, ab, actorUid); if (r) reasons.push(r);
    var actor = actorUid ? getUnit(s, actorUid) : null;
    if (ab.selfDestroyed) { /* e.g. Soulweb Gem: only for a unit destroyed this turn */
      if (actorUid && (!actor || !actor.destroyed)) reasons.push('Only if this unit was destroyed this turn');
      else if (actor && actor.destroyedAt && actor.destroyedAt !== turnKey(s)) reasons.push(actor.name + ' was not destroyed this turn');
      else if (actor && !actor.destroyedAt) warnings.push('Check that ' + actor.name + ' was destroyed this turn');
    } else if (actorUid && (!actor || actor.destroyed)) reasons.push('Unit destroyed');
    if (actor && ab.relentless && rdBlocked(s, actor)) reasons.push(actor.name + ' already used a Relentless Discipline ability this phase');
    var c = costOf(s, ab, null);
    if (c.rdp && s.rdp < c.rdp) reasons.push('Not enough RDP (' + s.rdp + '/' + c.rdp + ')');
    if (c.cp && s.cp < c.cp) reasons.push('Not enough CP (' + s.cp + '/' + c.cp + ')');
    if (ab.cost && ab.cost.rdp === 'targetHealth' && s.rdp < 1) reasons.push('No RDP left');
    if (ab.actor === 'charger' && actor && !tflags(s, actor).charged) warnings.push('Not marked as Charged this turn: check the requirement.');
    switch (ab.special) {
      case 'youDare':
        if (!youDareThreshold(s)) reasons.push('Less than half of your starting units are destroyed');
        break;
      case 'fightTwice':
        if (s.youDareRound === s.round) reasons.push('Disabled this battle round by You Dare?!');
        if (actor && actor.inCombat) reasons.push('Katakros is marked as in combat');
        break;
      case 'repairConstruct':
        if (actor && !actor.full) reasons.push('The Harvester is Empty');
        break;
      case 'powerThrough':
        if (actor && !tflags(s, actor).charged) warnings.push('Not marked as Charged this turn: check the requirement.');
        break;
      case 'deathriderWedge':
        if (actor && !tflags(s, actor).charged) warnings.push('Not marked as Charged this turn: check the requirement.');
        if (actor && tflags(s, actor).fights >= fightsAllowed(s, actor)) reasons.push('This unit already used its Fight this phase');
        break;
      case 'immortalElite':
        if (!aliveUnits(s).some(isHero)) reasons.push('No friendly Hero on the battlefield');
        break;
    }
    if (ab.kind === 'spell' && actor && activePlayer(s) === 'opp' && !hasFlag(s, actor, 'magicalIntervention')) reasons.push('In the opponent\'s Hero Phase, use Magical Intervention (1 CP) on ' + actor.name + ' first');
    if (ab.kind === 'spell' && actor) {
      if (miscastThisTurn(s, actor.uid) && !unitDef(actor.unitId).ignoresMiscastStop) reasons.push(actor.name + ' miscast this turn: it cannot cast more spells this turn');
      var lvl = castLimit(actor);
      if (lvl != null && castsThisPhase(s, actor.uid) >= lvl) reasons.push(actor.name + ' has used all its casts this phase (' + lvl + ')');
      if (lvl == null) warnings.push('Wizard level of ' + actor.name + ' unknown: check how many spells it can cast.');
    }
    if (ab.usesCast && actor) { /* Banish counts as one of the Wizard's casts (Core Rules 7.2) */
      var lvlB = castLimit(actor); if (lvlB == null && !isWizard(actor) && asWizard(s, actor)) lvlB = 1;
      if (lvlB != null && castsThisPhase(s, actor.uid) >= lvlB) reasons.push(actor.name + ' has used all its casts this phase (' + lvlB + ')');
    }
    if (ab.target === 'destroyedFriendly' && targetChoices(s, ab, actorUid).length === 0) reasons.push('No eligible destroyed unit');
    if (ab.declare && ab.declare !== '-') warnings.push('Check: ' + ab.declare);
    return { ok: reasons.length === 0, reasons: reasons, warnings: warnings };
  }

  function fightsAllowed(s, u) { return hasFlag(s, u, 'fightTwice') ? 2 : 1; }

  /* opts: { uid, targetUid, targetName, result: 'success'|'fail'|'miscast', choice, amount, rdValue } */
  function useAbility(s, abilityId, opts) {
    opts = opts || {};
    var ab = getAbility(abilityId);
    if (!ab) return { ok: false, error: 'Unknown ability' };
    var uid = opts.uid || null;
    if (!uid && !ab.noActor && !isUnitSource(ab) && ab.target !== 'destroyedFriendly' && ab.source !== 'universal') {
      return { ok: false, error: 'Select which unit uses it' };
    }
    var av = availability(s, ab, uid);
    if (!av.ok) return { ok: false, error: av.reasons[0] };
    var actor = uid ? getUnit(s, uid) : null;
    if (ab.actor && !actor) return { ok: false, error: ab.actor === 'runner' ? 'Select the unit that Runs' : ab.actor === 'charger' ? 'Select the unit that charged' : 'Select which unit uses it' };
    var target = opts.targetUid ? getUnit(s, opts.targetUid) : null;
    var needsTarget = ab.target && ['friendly', 'friendlyWizard', 'hero', 'destroyedFriendly'].indexOf(ab.target) >= 0;
    if (needsTarget && !target && ab.special !== 'immortalElite') return { ok: false, error: 'Select a target' };
    if (ab.target === 'enemy' && !opts.targetName) opts.targetName = 'enemy unit';
    if (ab.target === 'friendlyOrEnemy' && !target && !opts.targetName) return { ok: false, error: 'Select a target' };
    if (target && (ab.target === 'friendly' || ab.target === 'friendlyWizard') && targetChoices(s, ab, uid).indexOf(target) < 0) return { ok: false, error: target.name + ' is not an eligible target' };

    // target checks
    if (ab.special === 'fightTwice') {
      if (!target) return { ok: false, error: 'Select a target' };
      if (target.health == null) return { ok: false, error: 'Set the Health of ' + target.name + ' first (Army tab)' };
      if (rdBlocked(s, target)) return { ok: false, error: target.name + ' already used a Relentless Discipline ability this phase' };
    }
    if (ab.special === 'invocation') {
      var key = target ? target.uid : 'enemy:' + String(opts.targetName).trim().toLowerCase();
      var list = s.invocationTargets[turnKey(s)] || [];
      if (list.indexOf(key) >= 0) return { ok: false, error: (target ? target.name : opts.targetName) + ' was already targeted by Invocation this turn' };
      if (target && opts.choice === 'return' && target.health == null) return { ok: false, error: 'Set the Health of ' + target.name + ' first' };
    }
    if (ab.special === 'immortalElite') {
      if (!actor || !isHero(actor)) return { ok: false, error: 'Select a Hero' };
      var rdv = heroRD(s, actor);
      if (rdv == null) rdv = opts.rdValue;
      if (rdv == null || isNaN(rdv)) return { ok: false, error: 'Enter ' + actor.name + "'s Relentless Discipline value", needs: 'rdValue' };
      opts.rdValue = Number(rdv);
    }
    if (ab.special === 'rally') {
      if (!actor) return { ok: false, error: 'Select which unit rallies' };
      if (opts.quartermaster) { /* Legion Quartermaster: non-Hero unit wholly within 12" of a Mortisan Boneshaper rolls 3 more dice */
        if (!aliveUnits(s).some(function (u) { return u.unitId === 'mortisan-boneshaper'; })) return { ok: false, error: 'No Mortisan Boneshaper on the battlefield' };
        if (isHero(actor)) return { ok: false, error: 'Legion Quartermaster is only for non-Hero units' };
      }
      var maxDice = opts.quartermaster ? 9 : 6;
      if (opts.amount == null || isNaN(opts.amount) || opts.amount < 0 || opts.amount > maxDice) return { ok: false, error: 'Enter the rally points (0 to ' + maxDice + ')', needs: 'amount' };
      if (actor.health == null) return { ok: false, error: 'Set the Health of ' + actor.name + ' first (Army tab)' };
    }
    if (ab.special === 'powerThrough') {
      if (!actor) return { ok: false, error: 'Select the unit that charged' };
      if (opts.amount == null || isNaN(opts.amount) || opts.amount < 1 || opts.amount > 3) return { ok: false, error: 'Enter the mortal damage rolled (1 to 3)', needs: 'amount' };
    }
    if (ab.special === 'placeOfPower') {
      if (opts.result === 'success' && ['cast', 'banish'].indexOf(opts.choice) < 0) return { ok: false, error: 'Choose what the Place of Power gives' };
      if (opts.result === 'success' && opts.choice === 'cast' && !isWizard(actor)) return { ok: false, error: actor.name + ' is not a Wizard: choose Unbind / Banish instead' };
      if (opts.result === 'success' && opts.choice === 'banish' && isWizard(actor)) return { ok: false, error: actor.name + ' is already a Wizard: choose +1 to casting instead' };
      if (opts.result === 'fail' && (opts.amount == null || isNaN(opts.amount) || opts.amount < 0)) return { ok: false, error: 'Enter the mortal damage on the Hero (D3)', needs: 'amount' };
    }
    if (ab.special === 'necroticBlast' && (opts.amount == null || isNaN(opts.amount) || opts.amount < 0)) return { ok: false, error: 'Enter the damage actually allocated', needs: 'amount' };

    var cost = costOf(s, ab, opts.targetUid);
    if (cost.rdp > s.rdp) return { ok: false, error: 'Not enough RDP (' + s.rdp + '/' + cost.rdp + ')' };
    if (cost.cp > s.cp) return { ok: false, error: 'Not enough CP (' + s.cp + '/' + cost.cp + ')' };

    var castingNote = null;
    var needsRoll = !!ab.roll || ab.kind === 'spell';
    var result = needsRoll ? (opts.result || null) : 'done';
    if (needsRoll && ['success', 'fail', 'miscast'].indexOf(result) < 0) return { ok: false, error: 'Say if the roll succeeded or failed', needs: 'result' };
    var success = result === 'success' || result === 'done';

    pushUndo(s, ab.name);
    s.rdp -= cost.rdp; s.cp -= cost.cp;
    var rec = {
      abilityId: ab.id, uid: uid, targetUid: opts.targetUid || null, targetName: opts.targetName || null,
      round: s.round, turn: s.turn, phase: s.phase, turnKey: turnKey(s), phaseKey: phaseKey(s),
      rdUid: ab.relentless ? uid : null, result: result, cost: cost, gain: 0, choice: opts.choice || null
    };
    var text = ab.name + (actor ? ' (' + actor.name + ')' : opts.actorName ? ' (' + opts.actorName + ')' : '');
    var tname = target ? target.name : opts.targetName;
    if (tname) text += ' → ' + tname;

    if (ab.usesCast && actor) addCast(s, actor.uid);
    if (ab.kind === 'spell' && actor) {
      addCast(s, actor.uid);
      if (activePlayer(s) === 'opp') { castingNote = castingMod(s, actor).total; endIntervention(s, actor); text += ' (Magical Intervention)'; }
      if (result === 'miscast') { var tk0 = turnKey(s); s.miscasts[tk0] = s.miscasts[tk0] || {}; s.miscasts[tk0][actor.uid] = true; }
    }

    if (ab.heal && actor) { /* Heal (X): remove up to X damage points from the unit */
      var hl = Math.min(ab.heal, actor.damage || 0); actor.damage -= hl;
      text += hl ? ': healed ' + hl + ' damage' : ': no damage to heal';
    }

    if (ab.selfDestroyed && actor) { /* set up the replacement with only 1 Health left */
      actor.destroyed = false; actor.destroyedAt = null; actor.inCombat = false;
      actor.models = actor.startModels || 1;
      actor.damage = actor.health ? actor.health - 1 : 0;
      text += ': ' + actor.name + ' is back' + (actor.health ? ' with 1 Health left' : '');
    }

    switch (ab.special) {
      case 'immortalElite':
        s.rdp += opts.rdValue; rec.gain = opts.rdValue; text += ': +' + opts.rdValue + ' RDP'; break;
      case 'fightTwice':
        rec.rdUid = target.uid;
        target.effects.push(makeEffect(s, { name: 'Can Fight twice (this phase)', until: 'endOfPhase', flag: 'fightTwice' }));
        target.effects.push(makeEffect(s, { name: 'No Relentless Discipline (this phase)', until: 'endOfPhase', kind: 'debuff', flag: 'noRD' }));
        text += ' (cost ' + cost.rdp + ' RDP = Health ' + target.health + ')';
        break;
      case 'youDare':
        s.youDareRound = s.round; break;
      case 'handOfDust':
        if (success) { s.enemyDestroyed++; text += ': target destroyed'; } else text += ': nothing happens';
        break;
      case 'replaceFull':
      case 'replaceHalf':
        var n = ab.special === 'replaceFull' ? target.startModels : Math.ceil(target.startModels / 2);
        var rep = makeUnit(s, target.unitId, { name: target.name + ' (replacement)', startModels: target.startModels, models: n, health: target.health, rd: target.rd, wizard: target.wizard, replacement: true });
        target.replacedBy = rep.uid; rec.createdUid = rep.uid;
        text += ': replacement with ' + n + ' models';
        break;
      case 'repairConstruct':
        var want = target.health === 1 ? 3 : 1;
        var back = Math.max(0, Math.min(want, target.startModels - target.models));
        target.models += back; if (back) target.damage = 0;
        actor.full = false;
        text += ': ' + back + ' model(s) returned. Harvester is now Empty';
        break;
      case 'boneHarvest':
        if (success) { actor.full = true; text += ': Harvester is Full'; } else text += ': no 4+';
        break;
      case 'rally':
        var pts = Number(opts.amount), healed = Math.min(pts, actor.damage), returned = 0;
        actor.damage -= healed; pts -= healed;
        while (pts >= actor.health && actor.models < actor.startModels) { actor.models++; pts -= actor.health; returned++; }
        rec.gain = Number(opts.amount);
        text += ': ' + opts.amount + ' rally point(s)' + (opts.quartermaster ? ' on 9 dice (Legion Quartermaster)' : '') + ', healed ' + healed + (returned ? ', ' + returned + ' model(s) returned' : '') + (pts ? ', ' + pts + ' lost' : '');
        break;
      case 'powerThrough':
        text += ': ' + opts.amount + ' mortal damage'; break;
      case 'placeOfPower':
        if (result === 'fail') {
          var pd = opts.amount ? dealDamage(s, actor, opts.amount) : null;
          text += ': rolled a 1, ' + (opts.amount || 0) + ' mortal damage on ' + actor.name + (pd && pd.destroyed ? ' (destroyed)' : '');
        } else if (opts.choice === 'cast') {
          actor.effects.push(makeEffect(s, { name: 'Place of Power: +1 to casting rolls', until: 'endOfTurn', kind: 'buff', castBonus: 1 }));
          text += ': +1 to casting rolls this turn';
        } else {
          actor.effects.push(makeEffect(s, { name: 'Place of Power: Unbind / Banish as Wizard (1)', until: 'endOfTurn', kind: 'buff', asWizard: true }));
          text += ': can Unbind and Banish as Wizard (1) this turn';
        }
        break;
      case 'necroticBlast':
        s.rdp += Number(opts.amount); rec.gain = Number(opts.amount); text += ': ' + opts.amount + ' damage allocated, +' + opts.amount + ' RDP';
        break;
      case 'deathriderWedge':
        var t = tflags(s, actor); t.fights++; actor.t = t; text += ' (counts as its Fight)';
        break;
      case 'invocation':
        var k = target ? target.uid : 'enemy:' + String(opts.targetName).trim().toLowerCase();
        s.invocationTargets[turnKey(s)] = (s.invocationTargets[turnKey(s)] || []).concat([k]);
        if (success) {
          if (!target) text += ': D3 mortal damage';
          else if (opts.choice === 'ward') { target.effects.push(makeEffect(s, { name: 'Ward 5+ (Invocation)', until: 'startOfMyNextTurn' })); text += ': Ward 5+'; }
          else {
            var maxBack = Math.floor(3 / target.health);
            var ret = Math.max(0, Math.min(maxBack, target.startModels - target.models));
            target.models += ret; text += ': ' + ret + ' model(s) returned (Health up to 3)';
          }
        }
        break;
    }

    if (success && ab.effects) {
      ab.effects.forEach(function (e) {
        if (e.on === 'enemy') s.enemyEffects.push(makeEffect(s, e, { target: opts.targetName || 'enemy unit' }));
        else if (e.on === 'target' && target) {
          if (ab.secondEffect && hasEffect(s, target, e.name)) { target.effects.push(makeEffect(s, ab.secondEffect)); text += ': cast a 2nd time, ' + ab.secondEffect.name; }
          else target.effects.push(makeEffect(s, e));
        }
        else if (e.on === 'actor' && actor) actor.effects.push(makeEffect(s, e));
      });
    }
    if (needsRoll) text += ' [' + ({ success: 'succeeded', fail: 'failed', miscast: 'MISCAST' }[result]) + ']';
    if (cost.rdp) text += ' −' + cost.rdp + ' RDP';
    if (cost.cp) text += ' −' + cost.cp + ' CP';
    s.usage.push(rec);
    log(s, text);
    return { ok: true, rec: rec, text: text };
  }

  function recordFight(s, uid) {
    var u = getUnit(s, uid); if (!u) return { ok: false, error: 'Unknown unit' };
    var t = tflags(s, u), allowed = fightsAllowed(s, u);
    if (t.fights >= allowed) return { ok: false, error: u.name + ' already fought' + (allowed === 2 ? ' twice' : '') + ' this turn' };
    pushUndo(s, 'Fight ' + u.name);
    t = tflags(s, u); t.fights++; u.t = t;
    var text = u.name + ' fights (' + t.fights + '/' + allowed + ')';
    if (allowed === 2 && t.fights === 1) {
      u.effects.push(makeEffect(s, { name: 'Strike-last (fought once, fights twice)', until: 'endOfTurn', kind: 'debuff', flag: 'strikeLast' }));
      text += ': now Strike-last for the rest of the turn';
    }
    log(s, text);
    return { ok: true, text: text };
  }

  /* ---------------- manifestations ---------------- */
  function summonManifestation(s, mId, casterUid, result) {
    var m = s.manifestations[mId], def = R.manifestations.filter(function (x) { return x.id === mId; })[0];
    var caster = getUnit(s, casterUid);
    if (!m || !caster) return { ok: false, error: 'Select a Wizard' };
    if (m.onField) return { ok: false, error: def.name + ' is already on the battlefield' };
    if (!m.canSummon) return { ok: false, error: def.name + ' cannot be summoned again' };
    if (activePlayer(s) === 'opp' && !hasFlag(s, caster, 'magicalIntervention')) return { ok: false, error: 'In the opponent\'s Hero Phase, use Magical Intervention (1 CP) on ' + caster.name + ' first' };
    if (miscastThisTurn(s, casterUid) && !unitDef(caster.unitId).ignoresMiscastStop) return { ok: false, error: caster.name + ' miscast this turn: it cannot cast more spells this turn' };
    if (castLimit(caster) != null && castsThisPhase(s, casterUid) >= castLimit(caster)) return { ok: false, error: caster.name + ' has used all its casts this phase' };
    if (['success', 'fail', 'miscast'].indexOf(result) < 0) return { ok: false, error: 'Say if the cast succeeded' };
    pushUndo(s, 'Summon ' + def.name);
    addCast(s, casterUid);
    if (activePlayer(s) === 'opp') endIntervention(s, caster);
    if (result === 'miscast') { var tk = turnKey(s); s.miscasts[tk] = s.miscasts[tk] || {}; s.miscasts[tk][casterUid] = true; }
    if (result === 'success') { m.onField = true; m.summonedBy = caster.name; m.summonerUid = caster.uid; m.damage = 0; m.status = 'onField'; m.removedTurn = null; }
    log(s, 'Summon ' + def.name + ' (' + caster.name + ') [' + result + ']');
    return { ok: true };
  }
  function removeManifestation(s, mId, how) {
    var m = s.manifestations[mId]; if (!m) return;
    pushUndo(s, 'Manifestation ' + how);
    m.onField = false; m.status = how; m.removedTurn = turnKey(s); log(s, mId + ' ' + how);
  }
  /* Nightmare Predator, Death Incarnate: removed this turn and its summoner still alive */
  function canReform(s, mId) {
    var m = s.manifestations[mId];
    if (!m || m.onField || s.phase !== 'endTurn' || m.removedTurn !== turnKey(s) || m.reformTried === turnKey(s)) return false;
    var c = m.summonerUid ? getUnit(s, m.summonerUid) : null;
    return !!(c && !c.destroyed);
  }
  function reformManifestation(s, mId, success) {
    var m = s.manifestations[mId]; if (!canReform(s, mId)) return;
    pushUndo(s, 'Death Incarnate');
    m.reformTried = turnKey(s);
    if (success) { m.onField = true; m.status = 'onField'; m.damage = 0; }
    log(s, mId + (success ? ' reforms (Death Incarnate)' : ' does not reform'));
  }
  /* Damage pool on a manifestation: destroyed when the damage reaches its Health */
  function damageManifestation(s, mId, n) {
    var m = s.manifestations[mId], def = R.manifestations.filter(function (x) { return x.id === mId; })[0];
    if (!m || !m.onField || !def) return null;
    pushUndo(s, 'Damage ' + def.name);
    m.damage += n;
    log(s, def.name + ': ' + n + ' damage allocated');
    if (def.health && m.damage >= def.health) { m.onField = false; m.status = 'destroyed'; m.removedTurn = turnKey(s); log(s, def.name + ' destroyed'); return { destroyed: true, left: 0 }; }
    return { destroyed: false, left: def.health ? def.health - m.damage : null };
  }
  function updateManifestation(s, mId, field, value) { var m = s.manifestations[mId]; if (!m) return; pushUndo(s, 'Manifestation'); m[field] = value; }

  /* ---------------- navigation ---------------- */
  function nextPhase(s) {
    if (s.finished) return { ok: false, error: 'The battle is over' };
    pushUndo(s, 'Next phase');
    var i = PHASES.indexOf(s.phase);
    if (s.phase !== 'endTurn') { s.phase = PHASES[i + 1]; return { ok: true }; }
    if (s.turn === 0) {
      s.turn = 1; s.phase = 'turnStart';
      s.turnOwners[turnKey(s)] = other(ownerOfOrd(s, ordOf(s.round, 0)));
      log(s, (activePlayer(s) === 'me' ? 'My' : "Opponent's") + ' turn');
      return { ok: true };
    }
    // end of the battle round
    if (s.rdp > 0) log(s, s.rdp + ' unused RDP lost (end of battle round)');
    s.rdp = 0;
    if (s.round >= s.maxRounds) { s.finished = true; log(s, 'Battle over'); return { ok: true }; }
    s.round++; s.turn = 0; s.phase = 'roundStart';
    s.cp = s.settings.cpPerRound;
    var underdog = s.vp.me < s.vp.opp;
    if (underdog) s.cp += (R.defaults.underdogBonus || 0);
    s.turnOwners[turnKey(s)] = s.first;
    log(s, 'Battle round ' + s.round + ' (CP set to ' + s.cp + (underdog ? ', +1 as the underdog' : '') + ')');
    return { ok: true };
  }
  /* Going back only moves the position: usage, resources and effects stay. */
  function prevPhase(s) {
    var i = PHASES.indexOf(s.phase);
    var firstIdx = s.turn === 0 ? 0 : 1;
    if (s.finished) { pushUndo(s, 'Previous phase'); s.finished = false; return { ok: true }; }
    if (i > firstIdx) { pushUndo(s, 'Previous phase'); s.phase = PHASES[i - 1]; return { ok: true }; }
    if (s.turn === 1) { pushUndo(s, 'Previous phase'); s.turn = 0; s.phase = 'endTurn'; return { ok: true }; }
    if (s.round > 1) { pushUndo(s, 'Previous phase'); s.round--; s.turn = 1; s.phase = 'endTurn'; return { ok: true }; }
    return { ok: false, error: 'Already at the start of the battle' };
  }
  function goToPhase(s, phaseId) {
    if (PHASES.indexOf(phaseId) < 0 || (s.turn === 1 && phaseId === 'roundStart')) return;
    pushUndo(s, 'Go to phase'); s.phase = phaseId;
  }
  function setFirst(s, who) {
    pushUndo(s, 'First turn');
    s.first = who; s.turnOwners[s.round + '.0'] = who; delete s.turnOwners[s.round + '.1'];
    log(s, (who === 'me' ? 'I' : 'Opponent') + ' take(s) the first turn of round ' + s.round + (isDoubleTurn(s) ? ' (DOUBLE TURN)' : ''));
  }
  /* Primary mission: tick what you scored at the end of your turn (once per turn each) */
  function primaryThisTurn(s) { return s.primaryScored[turnKey(s)] || []; }
  function togglePrimary(s, itemId) {
    var item = (R.primaryScoring.items || []).filter(function (x) { return x.id === itemId; })[0];
    if (!item) return { ok: false, error: 'Unknown item' };
    var tk = turnKey(s), list = (s.primaryScored[tk] || []).slice(), on = list.indexOf(itemId) >= 0;
    pushUndo(s, 'Primary mission');
    if (on) { list.splice(list.indexOf(itemId), 1); s.vpPrimary = Math.max(0, s.vpPrimary - item.vp); s.vp.me = Math.max(0, s.vp.me - item.vp); }
    else { list.push(itemId); s.vpPrimary += item.vp; s.vp.me += item.vp; }
    s.primaryScored[tk] = list;
    log(s, 'Primary: ' + item.text + (on ? ' (removed, -' : ' (+') + item.vp + ' VP)');
    return { ok: true };
  }
  function adjust(s, field, delta) {
    pushUndo(s, field + (delta > 0 ? ' +' : ' ') + delta);
    if (field === 'vpPrimary') { var np = Math.max(0, s.vpPrimary + delta); s.vp.me = Math.max(0, s.vp.me + np - s.vpPrimary); s.vpPrimary = np; }
    else if (field === 'vpTactics') { var nt = Math.max(0, s.vpTactics + delta); s.vp.me = Math.max(0, s.vp.me + nt - s.vpTactics); s.vpTactics = nt; }
    else if (field === 'vpMe') s.vp.me = Math.max(0, s.vp.me + delta);
    else if (field === 'vpOpp') s.vp.opp = Math.max(0, s.vp.opp + delta);
    else if (field === 'friendlyDestroyed') s.friendlyDestroyedAdj += delta;
    else s[field] = Math.max(0, s[field] + delta);
  }

  /* ---------------- reminders ---------------- */
  function unitsOf(s, id) { return aliveUnits(s).filter(function (u) { return u.unitId === id; }); }
  function reminders(s) {
    var out = [], who = activePlayer(s), ph = s.phase;
    function add(kind, text) { out.push({ kind: kind, text: text }); }
    var stat = (R.reminders.all[ph] || {})[whoseKey(s)] || [];
    var prof = [];
    /* reminders of a general (Katakros, Nagash) when that unit is in the army */
    Object.keys(R.reminders).forEach(function (pid) { if (pid !== 'all' && aliveUnits(s).some(function (u) { return u.unitId === pid; })) prof = prof.concat(((R.reminders[pid] || {})[ph] || {})[whoseKey(s)] || []); });
    var needs = R.reminderNeeds || {}, present = aliveUnits(s).map(function (u) { return u.unitId; });
    prof.concat(stat).filter(function (t) {
      return Object.keys(needs).every(function (word) { return t.indexOf(word) < 0 || needs[word].some(function (id) { return present.indexOf(id) >= 0; }); });
    }).forEach(function (t) { add('tip', t); });

    unitsOf(s, 'katakros').forEach(function (k) { if (isBattleDamaged(k)) add('rule', k.name + ' is Battle Damaged (' + k.damage + ' damage): Relentless Discipline is 4.'); });
    unitsOf(s, 'nagash').forEach(function (n) { var p = powerLevel(n); if (p && p.damaged) add('rule', n.name + ' is Battle Damaged: power level ' + p.text + ' spells per phase.'); });
    if (unitsOf(s, 'katakros').length && youDareThreshold(s) && !s.usage.some(function (x) { return x.abilityId === 'you-dare'; })) add('rule', 'You Dare?! is now available (half of your starting units are destroyed). Start of any turn, once per battle.');
    if (s.youDareRound === s.round) add('rule', 'You Dare?! is active: no fight-twice (Supreme Lord) this battle round.');
    if (ph === 'roundStart' && !s.usage.some(function (x) { return x.abilityId === 'immortal-elite' && x.round === s.round; }) && aliveUnits(s).some(isHero)) add('rule', 'Immortal Elite is mandatory: pick ONE Hero to gain RDP.');

    unitsOf(s, 'gothizzar-harvester').forEach(function (h) {
      if (!h.full) return;
      var hurt = aliveUnits(s).filter(function (u) { return u.models < u.startModels; });
      if (ph === 'hero' && who === 'me') {
        if (hurt.length) {
          hurt.sort(function (a, b) { return (b.health || 0) - (a.health || 0); });
          add('tip', h.name + ' is Full: Repair Construct could return a model to ' + hurt.map(function (u) { return u.name; }).join(', ') + '. Expensive elite models first.');
        } else add('tip', h.name + ' is Full but no friendly unit has lost models: save Repair Construct.');
      }
    });
    if (who === 'opp' && (ph === 'shooting' || ph === 'combat') && unitsOf(s, 'mortek-guard').length) add('tip', 'Enemy attacks a unit near your Mortek Guard? Shields of the Legion: -1 Rend (once per phase).');
    if (who === 'opp' && (ph === 'shooting' || ph === 'combat') && s.rdp > 0) add('tip', 'You have ' + s.rdp + ' RDP: Inviolate Legions gives Ward 5+ to an attacked unit.');
    if (ph === 'combat') {
      unitsOf(s, 'mortisan-soulreaper').forEach(function (u) {
        if (u.inCombat && !s.usage.some(function (x) { return x.abilityId === 'necrotic-blast' && x.turnKey === turnKey(s); })) add('tip', u.name + ' is in combat: use Necrotic Blast BEFORE spending RDP elsewhere.');
      });
      var sl = aliveUnits(s).filter(function (u) { return hasFlag(s, u, 'strikeLast'); });
      if (sl.length) add('rule', 'Strike-last: ' + sl.map(function (u) { return u.name; }).join(', '));
      var ft = aliveUnits(s).filter(function (u) { return hasFlag(s, u, 'fightTwice'); });
      if (ft.length) add('rule', 'Can fight twice: ' + ft.map(function (u) { return u.name + ' (' + tflags(s, u).fights + '/2)'; }).join(', '));
    }
    if (unitsOf(s, 'katakros').length) {
      var ctl = aliveUnits(s).filter(function (u) { return rdUsedThisTurn(s, u.uid); });
      if (ctl.length) add('tip', '+3 control (Mortarch of the Necropolis, if visible): ' + ctl.map(function (u) { return u.name; }).join(', '));
    }
    if (ph === 'endTurn' && canReform(s, 'nightmare-predator')) add('rule', 'Nightmare Predator was destroyed/banished this turn: Death Incarnate, roll a dice (+1 if it slew enemy models in combat this turn). On 4+ it comes back (Magic tab).');
    if (s.manifestations) R.manifestations.forEach(function (def) { var m = s.manifestations[def.id]; if (m && m.onField && ph === 'movement' && who === 'me') add('tip', def.name + ' is on the battlefield: you can move it (Move ' + def.move + ').'); });
    if (ph === 'endTurn' && s.turn === 1 && s.rdp > 0) add('warn', s.rdp + ' RDP will be lost at the end of this battle round.');
    if (who === 'me' && s.tactics) {
      var bts = tacticsThisTurn(s);
      if (ph === 'turnStart' && isDoubleTurn(s)) add('warn', 'Double turn: you cannot pick a battle tactic this turn (to verify with your battle pack).');
      else if (ph === 'turnStart' && bts.length < tacticCards(s).length) add('rule', 'Pick your battle tactics for this turn: 1 per card, top to bottom (see Battle tactics below).');
      bts.forEach(function (bt) {
        if (bt.result) return;
        var ft = findTactic(bt.tacticId);
        if (ph === 'endTurn') add('rule', 'Check your battle tactic: ' + ft.tactic.name + ' (' + ft.tactic.text + ')');
        else add('tip', 'Battle tactic this turn: ' + ft.tactic.name + ': ' + ft.tactic.text);
      });
    }
    if (s.setup && s.setup.hideout && s.setup.cards.indexOf('blazing-onslaught') >= 0 && who === 'me') add('tip', 'Enemy hideout: ' + s.setup.hideout);
    if (s.setup && s.setup.fugitive && s.setup.cards.indexOf('burning-for-vengeance') >= 0 && who === 'me') add('tip', 'Enemy fugitive: ' + s.setup.fugitive);
    activeEnemyEffects(s).forEach(function (e) { add('rule', 'Enemy ' + e.target + ': ' + e.name + ' (until ' + untilText(e.until) + ')'); });
    return out;
  }

  /* Active abilities still available this phase and not used yet (Training mode) */
  function forgotten(s) {
    var pk = phaseKey(s), names = [];
    relevantAbilities(s).forEach(function (i) {
      if (i.ab.kind !== 'active' && i.ab.kind !== 'spell') return;
      if (i.ab.source === 'universal') return;
      if (s.usage.some(function (x) { return x.abilityId === i.ab.id && x.phaseKey === pk; })) return;
      if (availability(s, i.ab, i.uid).ok && names.indexOf(i.ab.name) < 0) names.push(i.ab.name);
    });
    return names;
  }

  /* ---------------- storage ---------------- */

  /* ---------------- practice mode ----------------
     Both armies on one turn track: you play Katakros's army against Nagash's army.
     Each army keeps its own state (units, CP, RDP, usage); positions are moved together
     and turn owners are mirrored (my turn for one = opponent's turn for the other). */
  var PRACTICE_IDS = ['katakros', 'nagash'];
  function practiceOtherId(id) { return id === PRACTICE_IDS[0] ? PRACTICE_IDS[1] : PRACTICE_IDS[0]; }
  function newPractice(tplA, tplB) {
    var a = newBattle(PRACTICE_IDS[0], tplA), b = newBattle(PRACTICE_IDS[1], tplB);
    a.practice = b.practice = true;
    b.first = 'opp'; b.turnOwners = { '1.0': 'opp' };
    var P = { practice: true, sides: {}, view: PRACTICE_IDS[0], undo: [] };
    P.sides[PRACTICE_IDS[0]] = a; P.sides[PRACTICE_IDS[1]] = b;
    return P;
  }
  function stripSide(s) { var u = s.undo, l = s.log; s.undo = []; s.log = []; var t = JSON.stringify(s); s.undo = u; s.log = l; return t; }
  function practicePush(P, label) {
    var snap = { view: P.view };
    PRACTICE_IDS.forEach(function (id) { snap[id] = stripSide(P.sides[id]); });
    P.undo.push({ label: label, snap: JSON.stringify(snap) });
    if (P.undo.length > UNDO_LIMIT) P.undo.shift();
  }
  function practiceUndo(P) {
    var last = P.undo.pop();
    if (!last) return null;
    var o = JSON.parse(last.snap);
    PRACTICE_IDS.forEach(function (id) {
      var r = JSON.parse(o[id]); r.undo = []; r.log = P.sides[id].log;
      log(r, 'Undo: ' + last.label); P.sides[id] = r;
    });
    P.view = o.view;
    return last.label;
  }
  /* VP and destroyed units come from the other army */
  function practiceSync(P) {
    var a = P.sides[PRACTICE_IDS[0]], b = P.sides[PRACTICE_IDS[1]];
    a.vp.opp = b.vp.me; b.vp.opp = a.vp.me;
    a.enemyDestroyed = friendlyDestroyed(b); b.enemyDestroyed = friendlyDestroyed(a);
    a.undo = []; b.undo = []; // the practice game has its own undo
  }
  function practiceActiveId(P) { return activePlayer(P.sides[PRACTICE_IDS[0]]) === 'me' ? PRACTICE_IDS[0] : PRACTICE_IDS[1]; }
  /* what: 'next' | 'prev' | 'goto' (arg = phase) | 'first' (arg = army id that goes first) */
  function practiceNav(P, what, arg) {
    var before = practiceActiveId(P), res = { ok: true };
    PRACTICE_IDS.forEach(function (id) {
      var s = P.sides[id], r = { ok: true };
      if (what === 'next') r = nextPhase(s);
      else if (what === 'prev') r = prevPhase(s);
      else if (what === 'goto') goToPhase(s, arg);
      else if (what === 'first') setFirst(s, id === arg ? 'me' : 'opp');
      if (!r.ok) res = r;
    });
    practiceSync(P);
    var after = practiceActiveId(P);
    if (after !== before || what === 'first') P.view = after;
    return res;
  }
  function savePractice(storage, P) { storage.setItem(KEY + 'practice', JSON.stringify(P)); storage.setItem(KEY + 'current', 'practice'); }
  function loadPractice(storage) {
    var t = storage.getItem(KEY + 'practice');
    if (!t) return null;
    try { var P = JSON.parse(t); PRACTICE_IDS.forEach(function (id) { P.sides[id] = migrate(P.sides[id]); }); P.undo = P.undo || []; return P; } catch (e) { return null; }
  }

  function saveBattle(storage, s) {
    storage.setItem(KEY + 'battle:' + s.profileId, JSON.stringify(s));
    storage.setItem(KEY + 'current', s.profileId);
  }
  function loadBattle(storage, profileId) {
    var t = storage.getItem(KEY + 'battle:' + profileId);
    if (!t) return null;
    try { return migrate(JSON.parse(t)); } catch (e) { return null; }
  }
  function currentProfile(storage) { return storage.getItem(KEY + 'current') || 'katakros'; }
  /* The list of units of a practice army as written in rules.js (changes when the army is updated) */
  function profileSig(profileId) { var p = R.profiles[profileId]; return p ? p.units.map(function (x) { return (x.unitId || x) + (x.reinforced ? '+' : ''); }).join(',') : ''; }
  function saveArmy(storage, s) {
    storage.setItem(KEY + 'army:' + s.profileId, JSON.stringify(armyTemplateOf(s)));
    storage.setItem(KEY + 'army-sig:' + s.profileId, profileSig(s.profileId));
  }
  /* A saved default army made before the practice army was updated gets the new units added */
  function loadArmy(storage, profileId) {
    var t = storage.getItem(KEY + 'army:' + profileId), tpl;
    try { tpl = t ? JSON.parse(t) : null; } catch (e) { return null; }
    if (!tpl || !tpl.length || storage.getItem(KEY + 'army-sig:' + profileId) === profileSig(profileId)) return tpl;
    var have = {};
    tpl.forEach(function (u) { have[u.unitId] = (have[u.unitId] || 0) + 1; });
    R.profiles[profileId].units.forEach(function (x) {
      var id = x.unitId || x, d = R.units[id];
      if (!d) return;
      if (have[id]) { have[id]--; return; }
      var n = (d.defaultModels || 1) * (x.reinforced ? 2 : 1);
      tpl.push({ unitId: id, startModels: n, reinforced: !!x.reinforced, enhancements: [] });
    });
    return tpl;
  }
  function clearArmy(storage, profileId) { storage.removeItem(KEY + 'army:' + profileId); }

  /* ---------------- army lists (saved on this device) ----------------
     list = { id, name, limit, units: [ { unitId, reinforced, enhancements: [abilityId] } ] } */
  function loadLists(storage) { var t = storage.getItem(KEY + 'lists'); try { return t ? JSON.parse(t) : []; } catch (e) { return []; } }
  function saveLists(storage, lists) { storage.setItem(KEY + 'lists', JSON.stringify(lists)); }
  function canReinforce(unitId) { var d = unitDef(unitId); return !d.hero && (d.defaultModels || 1) > 1; }
  function entryPoints(e) {
    var d = unitDef(e.unitId), p = (d.points || 0) * (e.reinforced ? 2 : 1);
    (e.enhancements || []).forEach(function (id) { var a = getAbility(id); if (a && a.points) p += a.points; });
    return p;
  }
  function armyPoints(s) { return s.units.reduce(function (t, u) { return t + entryPoints(u); }, 0); } /* units added, removed, reinforced and enhancements count; destroyed units still count */
  function listPoints(list) { return list.units.reduce(function (t, e) { return t + entryPoints(e); }, 0); }
  function newList(name, limit) { return { id: 'l' + Date.now().toString(36) + Math.floor(Math.random() * 1000), name: name || 'New list', limit: limit || (R.listDefaults || {}).limit || 2000, units: [] }; }
  function listAddUnit(list, unitId) { list.units.push({ unitId: unitId, reinforced: false, enhancements: [] }); }
  function listSetEnhancement(list, index, groupId, enhId) {
    var e = list.units[index]; if (!e) return;
    e.enhancements = (e.enhancements || []).filter(function (id) { var a = getAbility(id); return a && a.group !== groupId; });
    if (enhId) {
      list.units.forEach(function (o) { o.enhancements = (o.enhancements || []).filter(function (id) { return id !== enhId; }); });
      e.enhancements.push(enhId);
    }
  }
  function listToTemplate(list) {
    return list.units.filter(function (e) { return R.units[e.unitId]; }).map(function (e) {
      var d = unitDef(e.unitId);
      return { unitId: e.unitId, startModels: (d.defaultModels || 1) * (e.reinforced ? 2 : 1), reinforced: !!e.reinforced, enhancements: (e.enhancements || []).slice() };
    });
  }
  function listFromBattle(s, name) {
    var l = newList(name);
    s.units.filter(function (u) { return !u.replacement; }).forEach(function (u) { l.units.push({ unitId: u.unitId, reinforced: !!u.reinforced, enhancements: (u.enhancements || []).slice() }); });
    var p = listPoints(l); l.limit = Math.max(l.limit, Math.ceil(p / 500) * 500);
    return l;
  }
  /* A battle played with a saved list: keeps the list's name */
  function battleFromList(profileId, list) { var s = newBattle(profileId, listToTemplate(list)); s.listName = list.name; s.listId = list.id; return s; }
  function practiceFromLists(listA, listB) {
    var P = newPractice(listToTemplate(listA), listToTemplate(listB));
    P.sides[PRACTICE_IDS[0]].listName = listA.name; P.sides[PRACTICE_IDS[1]].listName = listB.name;
    return P;
  }

  var api = {
    PHASES: PHASES, setRules: setRules, rules: rules, clone: clone,
    pos: pos, turnKey: turnKey, phaseKey: phaseKey, activePlayer: activePlayer, isDoubleTurn: isDoubleTurn, phaseDef: phaseDef,
    newBattle: newBattle, armyTemplateOf: armyTemplateOf, undo: undo, log: log, migrate: migrate,
    setupCheck: setupCheck, setSetupField: setSetupField, toggleCard: toggleCard, finishSetup: finishSetup, reopenSetup: reopenSetup,
    findTactic: findTactic, tacticThisTurn: tacticThisTurn, tacticsThisTurn: tacticsThisTurn, tacticLockedBy: tacticLockedBy, tacticCompleted: tacticCompleted, tacticCards: tacticCards,
    pickTactic: pickTactic, dropTactic: dropTactic, resolveTactic: resolveTactic,
    unitDef: unitDef, getUnit: getUnit, aliveUnits: aliveUnits, isHero: isHero, isWizard: isWizard,
    addUnit: addUnit, armyPoints: armyPoints, removeUnit: removeUnit, duplicateUnit: duplicateUnit, reinforceUnit: reinforceUnit, updateUnit: updateUnit,
    setDestroyed: setDestroyed, addDamage: addDamage, asWizard: asWizard, healthLeft: healthLeft, setInCombat: setInCombat, tflags: tflags, setTurnFlag: setTurnFlag, setFull: setFull,
    effectActive: effectActive, activeEffects: activeEffects, hasFlag: hasFlag, activeEnemyEffects: activeEnemyEffects,
    addManualEffect: addManualEffect, removeEffect: removeEffect, untilText: untilText,
    heroRD: heroRD, isBattleDamaged: isBattleDamaged, powerLevel: powerLevel, moveOf: moveOf, weaponsOf: weaponsOf, castLimit: castLimit, rdUsedThisPhase: rdUsedThisPhase, rdUsedThisTurn: rdUsedThisTurn, rdBlocked: rdBlocked,
    controlMods: controlMods, friendlyDestroyed: friendlyDestroyed, youDareThreshold: youDareThreshold,
    castsThisPhase: castsThisPhase, miscastThisTurn: miscastThisTurn, castingMod: castingMod, setMiscast: setMiscast,
    getAbility: getAbility, isUnitSource: isUnitSource, owns: owns, enhancementGroupsFor: enhancementGroupsFor, enhancementOf: enhancementOf, setEnhancement: setEnhancement, relevantAbilities: relevantAbilities, instances: instances, requiresOk: requiresOk, phaseMatch: phaseMatch, interveners: interveners,
    actorChoices: actorChoices, targetChoices: targetChoices, costOf: costOf, availability: availability, restrictionReason: restrictionReason,
    useAbility: useAbility, recordFight: recordFight, fightsAllowed: fightsAllowed,
    summonManifestation: summonManifestation, removeManifestation: removeManifestation, damageManifestation: damageManifestation, updateManifestation: updateManifestation, canReform: canReform, reformManifestation: reformManifestation,
    nextPhase: nextPhase, prevPhase: prevPhase, goToPhase: goToPhase, setFirst: setFirst, adjust: adjust, togglePrimary: togglePrimary, primaryThisTurn: primaryThisTurn,
    reminders: reminders, forgotten: forgotten,
    saveBattle: saveBattle, loadBattle: loadBattle, currentProfile: currentProfile,
    PRACTICE_IDS: PRACTICE_IDS, practiceOtherId: practiceOtherId, newPractice: newPractice, practicePush: practicePush, practiceUndo: practiceUndo, practiceSync: practiceSync, practiceActiveId: practiceActiveId, practiceNav: practiceNav, savePractice: savePractice, loadPractice: loadPractice, saveArmy: saveArmy, loadLists: loadLists, saveLists: saveLists, canReinforce: canReinforce, entryPoints: entryPoints, listPoints: listPoints, newList: newList, listAddUnit: listAddUnit, listSetEnhancement: listSetEnhancement, listToTemplate: listToTemplate, listFromBattle: listFromBattle, battleFromList: battleFromList, practiceFromLists: practiceFromLists, loadArmy: loadArmy, clearArmy: clearArmy
  };
  root.OBR = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
