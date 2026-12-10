/*
  OSSIARCH BONEREAPERS BATTLE ASSISTANT : SCREENS
  -----------------------------------------------
  Draws the 5 tabs and turns button presses into engine calls.
  Every button has a data-action="..." attribute; one click listener
  (at the bottom) reads it and calls the right function.
  After every change: save() then render().
*/
(function () {
  'use strict';

  var RULES = window.OBR_RULES;
  var OBR = window.OBR;
  var view = document.getElementById('view');

  if (!RULES || !OBR) {
    view.innerHTML = '<div class="banner"><b>Rules file error.</b> rules.js could not be read. Check the last change you made in it (a missing comma or quote).</div>';
    return;
  }
  OBR.setRules(RULES);

  var store = window.localStorage;
  var S = null; // the battle state (in practice mode: the army being viewed)
  var P = null; // practice game (both armies), or null
  var ui = { tab: 'battle', open: null, warnedPhase: null, forgotten: null, refQuery: '', openUnits: {}, openGroups: {}, openSections: (function () { try { return JSON.parse(window.localStorage.getItem('obr-assistant:openSections')) || {}; } catch (e) { return {}; } })(), tests: null };

  /* ---------------- helpers ---------------- */
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function load(profileId) {
    var p = profileId || OBR.currentProfile(store);
    if (p === 'practice') {
      P = OBR.loadPractice(store);
      if (P) { S = P.sides[P.view]; if (!S.skipped) S.skipped = {}; return; }
      p = 'katakros';
    }
    P = null;
    if (!RULES.profiles[p]) p = 'katakros';
    S = OBR.loadBattle(store, p) || OBR.newBattle(p, OBR.loadArmy(store, p));
    if (!S.skipped) S.skipped = {};
    save();
  }
  function startPractice() {
    P = OBR.newPractice(OBR.loadArmy(store, 'katakros'), OBR.loadArmy(store, 'nagash'));
    OBR.PRACTICE_IDS.forEach(function (id) { P.sides[id].skipped = {}; });
    S = P.sides[P.view];
  }
  function sideName(id) { var sd = P && P.sides[id]; return (sd && sd.listName) || RULES.profiles[id].name.replace(/\s*\(.*\)$/, ''); }
  function armyName(s) { return s.listName || RULES.profiles[s.profileId].name.replace(/\s*\(\d+ pts\)$/, ''); }
  function armyLabel(s) { return armyName(s) + ' (' + OBR.armyPoints(s) + ' pts)'; }
  /* real points of an army: the practice side if a practice game is open, else its saved battle, else its saved army list */
  function profilePoints(p, mode) {
    if (mode === 'practice') return P && P.sides[p] ? OBR.armyPoints(P.sides[p]) : OBR.armyPoints(OBR.newBattle(p, OBR.loadArmy(store, p)));
    var b = (!P && S.profileId === p) ? S : (OBR.loadBattle(store, p) || OBR.newBattle(p, OBR.loadArmy(store, p)));
    return OBR.armyPoints(b);
  }
  /* what each battle formation does, so you can compare them before choosing; the chosen one is highlighted */
  function formationInfo(sel) {
    return '<div class="stack formation-list">' + RULES.formations.filter(function (f) { return f.id; }).map(function (f) {
      var abs = RULES.abilities.filter(function (a) { return a.requires && a.requires.formation === f.id; });
      return '<div class="formation-info' + (f.id === sel ? ' on' : '') + '"><div class="card-title">' + esc(f.name) + (f.id === sel ? ' <span class="chip green">chosen</span>' : '') + '</div>' +
        abs.map(function (a) { return '<div class="small-text"><b>' + esc(a.name) + '</b> · <span class="muted">' + esc(a.timing) + '</span><br>' + esc(a.effect) + '</div>'; }).join('') + '</div>';
    }).join('') + '</div>';
  }
  function profileLabel(p, mode) { return RULES.profiles[p].name.replace(/\s*\(\d+ pts\)$/, '') + ' (' + profilePoints(p, mode) + ' pts)'; }
  function enemyManifestations() { var os = otherSide(); return RULES.manifestations.filter(function (d) { var m = os.manifestations && os.manifestations[d.id]; return m && m.onField; }); }
  function otherSide() { return P.sides[OBR.practiceOtherId(S.profileId)]; }
  function turnText(who, upper) {
    var t = P ? sideName(who === 'me' ? S.profileId : OBR.practiceOtherId(S.profileId)) + "'s turn" : (who === 'me' ? 'My turn' : "Opponent's turn");
    return upper ? t.toUpperCase() : t;
  }
  function save() {
    if (P) {
      try { OBR.savePractice(store, P); }
      catch (e) { P.undo = P.undo.slice(-5); try { OBR.savePractice(store, P); } catch (e2) { toast('Could not save: ' + e2.message, true); } }
      return;
    }
    try { OBR.saveBattle(store, S); }
    catch (e) { S.undo = S.undo.slice(-5); try { OBR.saveBattle(store, S); } catch (e2) { toast('Could not save: ' + e2.message, true); } }
  }
  var toastTimer = null;
  function toast(msg, isError) {
    var t = document.getElementById('toast');
    t.textContent = msg; t.className = isError ? 'error' : ''; t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, isError ? 5000 : 3500);
  }
  function changed() {
    if (P) { OBR.practiceSync(P); S = P.sides[P.view]; if (!S.skipped) S.skipped = {}; }
    save(); render();
  }
  function restrictionText(r) {
    return { battle: 'Once per battle', round: 'Once per battle round', turn: 'Once per turn', turnArmy: 'Once per turn (Army)', phase: 'Once per phase', phaseArmy: 'Once per phase (Army)', unit: 'Once per unit', repeatable: 'Repeatable', passive: 'Passive' }[r] || r;
  }
  function costText(ab) {
    if (!ab.cost) return '';
    if (ab.cost.rdp === 'targetHealth') return 'RDP = target Health';
    var p = [];
    if (ab.cost.rdp) p.push(ab.cost.rdp + ' RDP');
    if (ab.cost.cp) p.push(ab.cost.cp + ' CP');
    return p.join(' + ');
  }
  function phaseNames(ab) {
    if (ab.phases.indexOf('any') >= 0) return 'Any phase';
    var who = { mine: 'Your ', opp: "Opponent's ", any: 'Any ' }[ab.whose] || '';
    return ab.phases.map(function (p) { return who + OBR.phaseDef(p).name; }).join(', ');
  }
  function sourceName(ab) {
    if (RULES.units[ab.source]) return RULES.units[ab.source].name;
    if (ab.manifestation) { var md = RULES.manifestations.filter(function (m) { return m.id === ab.manifestation; })[0]; if (md) return md.name; }
    if (ab.requires && ab.requires.formation) return 'Battle formation';
    return { army: 'Battle trait', universal: 'Core rules', lore: 'Spell lore', enhancement: 'Enhancement' }[ab.source] || ab.source;
  }
  function isNow(ab) { return OBR.requiresOk(S, ab) && OBR.phaseMatch(S, ab); }
  function skippedNow() { return S.skipped[OBR.phaseKey(S)] || []; }

  /* ---------------- header ---------------- */
  function renderTop() {
    document.getElementById('top-army').textContent = (P ? 'Practice · ' : '') + armyLabel(S);
    document.getElementById('top-cp').innerHTML = '<span class="top-group"><button class="btn tiny" data-action="adj" data-field="cp" data-delta="-1" aria-label="One less CP">−</button><span class="top-cp-val">CP <b>' + S.cp + '</b></span><button class="btn tiny" data-action="adj" data-field="cp" data-delta="1" aria-label="One more CP">+</button></span>' +
      '<span class="top-group"><button class="btn tiny" data-action="adj" data-field="vpPrimary" data-delta="-1" aria-label="One less primary VP">−</button><span class="top-cp-val">Primary <b>' + S.vpPrimary + '</b></span><button class="btn tiny" data-action="adj" data-field="vpPrimary" data-delta="1" aria-label="One more primary VP">+</button></span>' +
      '<span class="top-group"><button class="btn tiny" data-action="adj" data-field="vpTactics" data-delta="-1" aria-label="One less tactics VP">−</button><span class="top-cp-val">Tactics <b>' + S.vpTactics + '</b></span><button class="btn tiny" data-action="adj" data-field="vpTactics" data-delta="1" aria-label="One more tactics VP">+</button></span>';
    var who = turnText(OBR.activePlayer(S));
    document.getElementById('top-where').textContent = 'Round ' + S.round + '/' + S.maxRounds + ' · ' + who + ' · ' + OBR.phaseDef(S.phase).name + (S.finished ? ' · BATTLE OVER' : '');
    document.getElementById('top-counters').innerHTML =
      '<span class="pill">RDP <b>' + S.rdp + '</b></span>' +
      '<span class="pill">VP <b>' + S.vp.me + '</b> – ' + S.vp.opp + '</span>' +
      '<span class="pill">Lost <b>' + OBR.friendlyDestroyed(S) + '</b> · Killed <b>' + S.enemyDestroyed + '</b></span>';
    document.getElementById('btn-undo').disabled = P ? !P.undo.length : !S.undo.length;
    document.querySelectorAll('#tabs button').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-tab') === ui.tab); });
  }

  /* ---------------- shared pieces ---------------- */
  function counter(label, field, value) {
    return '<div class="counter"><div class="label">' + label + '</div><div class="val-row">' +
      '<button class="btn tiny" data-action="adj" data-field="' + field + '" data-delta="-1">−</button>' +
      '<span class="val">' + value + '</span>' +
      '<button class="btn tiny" data-action="adj" data-field="' + field + '" data-delta="1">+</button></div></div>';
  }

  function rulesBlock(ab) {
    var rows = [
      ['Unit', sourceName(ab)], ['Phase', phaseNames(ab)], ['Timing', ab.timing], ['Declare', ab.declare],
      ['Effect', ab.effect], ['Range', rangeText(ab)], ['Cost', costText(ab) || 'None'], ['Restriction', restrictionText(ab.restriction)],
      ['Keywords', (ab.keywords || []).join(', ')], ['Targets', ab.targets], ['Tactical advice', ab.advice], ['Synergies', ab.synergies]
    ];
    if (ab.castValue) rows.splice(2, 0, ['Casting value', ab.castValue]);
    var h = '<dl class="rules">';
    rows.forEach(function (r) { if (r[1] && r[1] !== '-') h += '<dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd>'; });
    h += '<dt>Status</dt><dd>' + (ab.verified ? '<span class="chip green">Verified</span>' : '<span class="chip warn">Provisional: to verify</span>') + (ab.todo ? ' ' + esc(ab.todo) : '') + '</dd>';
    return h + '</dl>';
  }

  /* Range shown on every ability: the "range" field, else a "within X\"" found in its text */
  function rangeText(ab) {
    if (ab.range && ab.range !== '-') return ab.range;
    var m = /(wholly within|within)\s*(\d+)"/i.exec([ab.declare, ab.summary, ab.effect].join(' '));
    return m ? m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase() + ' ' + m[2] + '"' : 'No range';
  }
  function chipsFor(ab) {
    var c = '<span class="chip range">Range: ' + esc(rangeText(ab)) + '</span>';
    if (ab.kind === 'reaction') c += '<span class="chip green">Reaction</span>';
    if (ab.kind === 'passive') c += '<span class="chip green">Passive</span>';
    if (ab.kind === 'spell') c += '<span class="chip">Spell · CV ' + ab.castValue + '</span>';
    if (ab.relentless) c += '<span class="chip">Relentless Discipline</span>';
    var ct = costText(ab); if (ct) c += '<span class="chip cost">' + esc(ct) + '</span>';
    if (ab.restriction !== 'passive') c += '<span class="chip">' + restrictionText(ab.restriction) + '</span>';
    if (ab.roll) c += '<span class="chip warn">Roll: ' + esc(ab.roll) + '</span>';
    if (!ab.verified) c += '<span class="chip warn train-only">to verify</span>';
    return '<div class="chips">' + c + '</div>';
  }

  /* One ability card. inst = { ab, uid }. mode: 'play' (usable) or 'read' (reference). */
  function abilityCard(inst, mode) {
    var ab = inst.ab, uid = inst.uid;
    var key = ab.id + '|' + (uid || 'army');
    var actor = uid ? OBR.getUnit(S, uid) : null;
    var cls = 'card' + (ab.kind === 'passive' ? ' passive' : '') + (ab.kind === 'reaction' ? ' reaction' : '');
    var sub = actor ? actor.name : sourceName(ab);
    var h = '';
    if (mode === 'play' && ab.kind !== 'passive') {
      var av = OBR.availability(S, ab, uid);
      var now = isNow(ab);
      if (!av.ok || !now) cls += ' blocked';
      h += '<div class="' + cls + '">';
      h += '<div class="card-head"><span class="card-title">' + esc(ab.name) + '</span><span class="card-sub">' + esc(sub) + '</span></div>';
      h += chipsFor(ab);
      h += '<div>' + esc(ab.summary) + '</div>';
      if (!now) h += '<div class="status-no">Not now: ' + esc(phaseNames(ab)) + '</div>';
      else if (!av.ok) h += '<div class="status-no">' + esc(av.reasons[0]) + '</div>';
      h += '<details class="train-only"><summary>Full rules</summary>' + rulesBlock(ab) + '</details>';
      if (ui.open === key) h += abilityForm(inst, key, av);
      else if (av.ok && now) {
        h += '<div class="row" style="margin-top:8px"><button class="btn gold grow" data-action="open" data-key="' + key + '">Use ability</button>';
        if (S.phase && skippedNow().indexOf(key) < 0) h += '<button class="btn" data-action="skip" data-key="' + key + '">Skip</button>';
        h += '</div>';
      }
      return h + '</div>';
    }
    h += '<div class="' + cls + '">';
    h += '<div class="card-head"><span class="card-title">' + esc(ab.name) + '</span><span class="card-sub">' + esc(sub) + '</span></div>';
    h += chipsFor(ab) + '<div>' + esc(ab.summary) + '</div>';
    h += '<details><summary>Full rules</summary>' + rulesBlock(ab) + '</details>';
    return h + '</div>';
  }

  function unitOptions(list, labelFn) {
    return list.map(function (u) { return '<option value="' + u.uid + '">' + esc(labelFn ? labelFn(u) : u.name) + '</option>'; }).join('');
  }

  function abilityForm(inst, key, av) {
    var ab = inst.ab, uid = inst.uid;
    var h = '<div class="form stack" data-form="' + key + '">';
    // who uses it
    if (!uid && !ab.noActor) {
      var actors = OBR.actorChoices(S, ab);
      var label = ab.special === 'immortalElite' ? 'Hero that generates the RDP' : (ab.kind === 'spell' ? 'Caster' : ab.actor === 'wizard' ? 'Wizard using it' : ab.actor === 'hero' ? 'Hero within 3" of the Place of Power' : ab.actor === 'runner' ? 'Unit that Runs' : ab.special === 'rally' ? 'Unit that rallies' : (ab.special === 'powerThrough' || ab.actor === 'charger') ? 'Unit that charged' : 'Unit using it');
      h += '<label class="field">' + label + '<select data-f="uid">' +
        (ab.source === 'universal' && !ab.actor && ab.special !== 'rally' && ab.special !== 'powerThrough' ? '<option value="">(not tracked)</option>' : '') +
        unitOptions(actors, function (u) {
          if (ab.special === 'immortalElite') { var v = OBR.heroRD(S, u); return u.name + ' (Relentless Discipline ' + (v == null ? '? to verify' : v) + ')'; }
          if (ab.relentless && OBR.rdBlocked(S, u)) return u.name + ' (already used Relentless Discipline this phase)';
          if (ab.perUnit && OBR.restrictionReason(S, ab, u.uid)) return u.name + ' (already used this phase)';
          return u.name;
        }) + (ab.manifestationsToo && (ab.keywords || []).indexOf('Command') < 0 ? RULES.manifestations.filter(function (d) { var m = S.manifestations[d.id]; return m && m.onField && (ab.manifestationsToo !== 'ranged' || (d.weaponList || []).some(function (w) { return w.range; })); }).map(function (d) { return '<option value="m:' + d.id + '">' + esc(d.name) + ' (manifestation)</option>'; }).join('') : '') + '</select></label>';
      if (ab.special === 'immortalElite') h += '<label class="field">Relentless Discipline value (only if the Hero shows "?")<input type="number" inputmode="numeric" min="0" data-f="rdValue" placeholder="e.g. 3"></label>';
    }
    // target
    if (ab.target === 'friendly' || ab.target === 'friendlyWizard' || ab.target === 'destroyedFriendly') {
      var targets = OBR.targetChoices(S, ab, uid);
      h += '<label class="field">Target<select data-f="targetUid">' + unitOptions(targets, function (u) {
        if (ab.special === 'fightTwice') return u.name + ' (Health ' + (u.health == null ? '?' : u.health) + ' → ' + (u.health == null ? '?' : u.health) + ' RDP)' + (OBR.rdBlocked(S, u) ? ' — used Relentless Discipline' : '');
        if (ab.target === 'destroyedFriendly') return u.name + ' (' + u.startModels + ' models)';
        return u.name + ' (' + u.models + '/' + u.startModels + ')';
      }) + '</select></label>';
    } else if (ab.target === 'enemy') {
      if (P) h += '<label class="field">Enemy unit<select data-f="enemyUid">' + unitOptions(OBR.aliveUnits(otherSide()), function (u) { return u.name + (u.health ? ' (Health ' + u.health + ')' : ''); }) + '</select></label>';
      else h += '<label class="field">Enemy unit (name, optional)<input type="text" data-f="targetName" placeholder="e.g. Gutrippaz"></label>';
    } else if (ab.target === 'friendlyOrEnemy') {
      var used = (S.invocationTargets[OBR.turnKey(S)] || []);
      h += '<label class="field">Target<select data-f="targetUid"><option value="">Enemy unit (type its name below)</option>' +
        unitOptions(OBR.aliveUnits(S).filter(function (u) { return used.indexOf(u.uid) < 0; }), function (u) { return 'Friendly: ' + u.name; }) + '</select></label>';
      h += '<label class="field">Enemy unit name<input type="text" data-f="targetName" placeholder="e.g. Gutrippaz"></label>';
      h += '<label class="field">If friendly, choose<select data-f="choice"><option value="return">Return slain models (combined Health up to 3)</option><option value="ward">Ward 5+ until the start of my next turn</option></select></label>';
      if (used.length) h += '<div class="small-text muted">Already targeted this turn: ' + esc(used.map(function (k) { var u = OBR.getUnit(S, k); return u ? u.name : k.replace('enemy:', ''); }).join(', ')) + '</div>';
    }
    // extra info / inputs
    if (ab.special === 'rally' && OBR.aliveUnits(S).some(function (u) { return u.unitId === 'mortisan-boneshaper'; })) h += '<label class="toggle"><input type="checkbox" data-f="quartermaster"> Wholly within 12" of the Mortisan Boneshaper: roll 9 dice instead of 6 (Legion Quartermaster, non-Hero units only)</label>';
    if (ab.special === 'rally') h += '<label class="field">Rally points (how many 4+ on the dice: 6 dice, or 9 with the Boneshaper)<input type="number" inputmode="numeric" min="0" max="9" data-f="amount" value="0"></label><div class="small-text muted">The app spends them for you: first it heals the wounded model, then it brings back a slain model each time the points reach its Health. Points left over are lost.</div>';
    if (ab.special === 'banish') {
      if (P) {
        var em = enemyManifestations();
        h += em.length ? '<label class="field">Enemy manifestation<select data-f="mid">' + em.map(function (d) { return '<option value="' + d.id + '">' + esc(d.name) + ' (Banishment ' + esc(d.banishment || '?') + ')</option>'; }).join('') + '</select></label>'
          : '<div class="banner">The other army has no manifestation on the battlefield.</div>';
      } else h += '<label class="field">Enemy manifestation (name, and its Banishment value)<input type="text" data-f="targetName" placeholder="e.g. Purple Sun, 8+"></label>';
    }
    if (ab.special === 'powerThrough') h += '<label class="field">Mortal damage rolled (D3)<input type="number" inputmode="numeric" min="1" max="3" data-f="amount" value="1"></label><div class="small-text muted">Only against an enemy unit in combat with it that has a lower Health. Then the unit can move up to its Move.</div>' + (P ? '<div class="small-text muted">The damage is put on that enemy unit in the other army.</div>' : '');
    if (ab.enemyDamage) h += '<label class="field">' + esc(ab.enemyDamage) + '<input type="number" inputmode="numeric" min="0" data-f="amount" placeholder="0"></label>' + (P ? '<div class="small-text muted">The damage is put on that enemy unit in the other army (only if the roll succeeded).</div>' : '');
    if (ab.special === 'placeOfPower') h += '<label class="field">On a 2+, choose<select data-f="choice"><option value="cast">+1 to casting rolls this turn (Wizard)</option><option value="banish">Unbind and Banish as Wizard (1) this turn (not a Wizard)</option></select></label>' +
      '<label class="field">On a 1: mortal damage on the Hero (D3)<input type="number" inputmode="numeric" min="0" max="3" data-f="amount" placeholder="0"></label><div class="small-text muted">Press Roll succeeded on a 2+ (the choice above applies), Roll failed on a 1 (the damage is put on the Hero).</div>';
    if (ab.special === 'necroticBlast') h += '<label class="field">Damage actually allocated (after Ward rolls) = RDP gained<input type="number" inputmode="numeric" min="0" data-f="amount" value="0"></label>';
    if (ab.special === 'boneHarvest') {
      var a = OBR.getUnit(S, uid), fought = a && OBR.tflags(S, a).fights > 0;
      h += '<div class="banner">Roll <b>' + S.enemyDestroyed + ' D6</b> (enemy units destroyed this battle)' + (fought ? ', <b>+1 to each</b> (it fought this turn)' : '') + '. Any 4+ = Full.</div>';
    }
    if (ab.special === 'fourfold') {
      var st = OBR.getUnit(S, uid);
      h += '<div class="banner">Roll 1 D6 per enemy model: mortal damage on <b>' + (st && st.models >= 3 ? '5+' : '6') + '</b> (' + (st ? st.models : '?') + ' Stalkers).</div>';
    }
    if (ab.special === 'deathriderWedge') h += '<div class="banner">D3 mortal damage, +D3 if you picked a Liege-Kavalos. Then move 10". This uses their Fight.</div>';
    if (av.warnings.length) h += '<ul class="warning-list train-only">' + av.warnings.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul>';
    // result buttons
    var isRoll = !!ab.roll || ab.kind === 'spell';
    h += '<div class="row">';
    if (ab.kind === 'spell') {
      h += '<button class="btn ok grow" data-action="submit" data-key="' + key + '" data-result="success">Cast succeeded</button>';
      h += '<button class="btn bad grow" data-action="submit" data-key="' + key + '" data-result="fail">Failed / unbound</button>';
      h += '<button class="btn" data-action="miscast-open" data-box="' + key + '">Miscast</button>';
    } else if (ab.special === 'handOfDust') {
      h += '<button class="btn ok grow" data-action="submit" data-key="' + key + '" data-result="success">Empty hand picked: destroyed</button>';
      h += '<button class="btn bad grow" data-action="submit" data-key="' + key + '" data-result="fail">Die picked: nothing</button>';
    } else if (isRoll) {
      h += '<button class="btn ok grow" data-action="submit" data-key="' + key + '" data-result="success">Roll succeeded</button>';
      h += '<button class="btn bad grow" data-action="submit" data-key="' + key + '" data-result="fail">Roll failed</button>';
    } else {
      h += '<button class="btn gold grow" data-action="submit" data-key="' + key + '" data-result="">Confirm</button>';
    }
    h += '<button class="btn" data-action="cancel">Cancel</button></div>';
    if (ab.kind === 'spell') h += miscastBox(key, 'submit', 'data-key="' + key + '"');
    return h + '</div>';
  }

  /* Box under a Miscast button: the caster suffers D3 mortal damage */
  function miscastBox(id, action, attr) {
    return '<div class="banner miscast-box" data-misbox="' + id + '" hidden><b>Miscast.</b> The spell fails and the caster suffers <b>D3 mortal damage</b>. Roll the D3 and its ward rolls, then enter the damage taken.' +
      '<div class="row" style="margin-top:8px"><label class="field grow">Mortal damage on the caster<input type="number" min="0" max="3" inputmode="numeric" data-misdmg="' + id + '"></label></div>' +
      '<div class="row"><button class="btn bad grow" data-action="' + action + '" ' + attr + ' data-result="miscast">Confirm the miscast</button></div></div>';
  }
  function miscastDamage(id) {
    var inp = view.querySelector('[data-misdmg="' + id + '"]'), v = inp ? inp.value.trim() : '';
    var n = Math.floor(Number(v));
    if (v === '' || isNaN(n) || n < 0) return null;
    return n;
  }
  /* Allocate the miscast damage to the caster; returns text for the toast */
  function hurtCaster(uid, n) {
    var c = uid && OBR.getUnit(S, uid);
    if (!c || !n) return '';
    var dr = OBR.addDamage(S, uid, n);
    return ' — ' + c.name + ' takes ' + n + ' mortal damage' + (dr && dr.destroyed ? ' and is destroyed' : '');
  }

  function submitForm(key, result) {
    var parts = key.split('|'), abId = parts[0], uid = parts[1] === 'army' ? null : parts[1];
    var form = view.querySelector('[data-form="' + key + '"]');
    var opts = { uid: uid, result: result || null };
    if (form) {
      form.querySelectorAll('[data-f]').forEach(function (el) {
        var f = el.getAttribute('data-f'), v = el.value;
        if (el.type === 'checkbox') opts[f] = el.checked;
        else if (f === 'uid') { if (v && v.indexOf('m:') === 0) { var md = RULES.manifestations.filter(function (d) { return d.id === v.slice(2); })[0]; opts.actorName = md ? md.name : v.slice(2); } else if (v) opts.uid = v; }
        else if (f === 'targetUid') { if (v) opts.targetUid = v; }
        else if (f === 'targetName') { if (v.trim()) opts.targetName = v.trim(); }
        else if (f === 'amount' || f === 'rdValue') { if (v !== '') opts[f] = Number(v); }
        else opts[f] = v;
      });
    }
    var ab = OBR.getAbility(abId);
    if (ab.target === 'friendlyOrEnemy' && opts.targetUid) delete opts.targetName;
    var banishDef = null;
    if (ab.special === 'banish' && P) {
      banishDef = RULES.manifestations.filter(function (d) { return d.id === opts.mid; })[0];
      if (!banishDef) { toast('The other army has no manifestation on the battlefield', true); return; }
      opts.targetName = banishDef.name;
    }
    var enemy = P && opts.enemyUid ? OBR.getUnit(otherSide(), opts.enemyUid) : null;
    if (enemy) opts.targetName = enemy.name;
    var misN = 0;
    if (result === 'miscast') {
      misN = miscastDamage(key);
      if (misN == null) { toast('Enter the mortal damage taken by the caster (0 to 3).', true); return; }
    }
    var r = OBR.useAbility(S, abId, opts);
    if (!r.ok) { toast(r.error, true); return; }
    if (misN) r.text += hurtCaster(opts.uid, misN);
    if (banishDef && r.rec.result === 'success') { OBR.removeManifestation(otherSide(), banishDef.id, 'banished'); r.text += ' — ' + banishDef.name + ' is removed from the battlefield'; }
    var dmgOk = ab.special === 'powerThrough' || (ab.enemyDamage && opts.amount > 0 && r.rec.result !== 'fail');
    if (enemy && dmgOk) {
      var dr = OBR.addDamage(otherSide(), enemy.uid, opts.amount);
      if (ab.enemyDamage) r.text += ' — ' + opts.amount + ' mortal damage on ' + enemy.name;
      if (dr && dr.destroyed) { r.text += ' — ' + enemy.name + ' is destroyed'; S.enemyDestroyed++; }
      else if (dr && dr.slain) r.text += ' — ' + dr.slain + ' model(s) slain';
    }
    ui.open = null;
    toast(r.text);
    changed();
  }

  /* ---------------- PRE-GAME checklist ---------------- */
  function renderSetup() {
    var st = S.setup, h = '<h2>Before the battle</h2>';
    h += '<div class="legend">Go through these steps, then press <b>Start the battle</b>. Nothing is forced: tick what helps you.</div>';
    if (P) h += '<div class="banner"><b>Practice game.</b> This checklist is for the ' + esc(sideName(S.profileId)) + '. Each army picks its own battle tactic cards (step 5). Start the battle starts it for both armies.</div>';
    RULES.setupSteps.forEach(function (step, i) {
      var done = !!st.checked[step.id];
      h += '<div class="card' + (done ? ' passive' : '') + '"><div class="row"><button class="btn small ' + (done ? 'ok' : '') + '" data-action="setup-check" data-step="' + step.id + '">' + (done ? '✔' : (i + 1)) + '</button>' +
        '<span class="grow card-title">' + esc(step.text) + '</span></div><div class="small-text muted" style="margin-top:6px">' + esc(step.detail) + '</div>';
      if (step.id === 'army') h += '<button class="btn small" style="margin-top:6px" data-action="tab" data-tab="army">Open the Army tab</button>';
      if (step.input === 'fury') h += '<label class="toggle" style="margin-top:6px"><input type="checkbox" data-setting="fury"' + (S.settings.fury ? ' checked' : '') + '> This game uses the fury mechanic</label>';
      if (step.input === 'formation') h += '<select style="margin-top:6px" data-setting="formation">' + RULES.formations.map(function (f) { return '<option value="' + f.id + '"' + (S.settings.formation === f.id ? ' selected' : '') + '>' + esc(f.name) + '</option>'; }).join('') + '</select>' + formationInfo(S.settings.formation);
      if (step.input === 'tactics') {
        var cardButtons = function (side, other) {
          return '<div class="stack" style="margin-top:6px">' + RULES.battleTactics.cards.map(function (c) {
            var on = side.setup.cards.indexOf(c.id) >= 0;
            return '<button class="btn small ' + (on ? 'on' : '') + '" data-action="setup-card" data-card="' + c.id + '"' + (other ? ' data-other="1"' : '') + '>' + (on ? '✔ ' : '✘ ') + c.number + '. ' + esc(c.name) + '</button>';
          }).join('') + '</div>';
        };
        if (P) {
          var os = otherSide();
          h += '<div class="small-text" style="margin-top:8px"><b>' + esc(sideName(S.profileId)) + '</b></div>' + cardButtons(S, false);
          h += '<div class="small-text" style="margin-top:10px"><b>' + esc(sideName(os.profileId)) + '</b></div>' + cardButtons(os, true);
        } else h += cardButtons(S, false);
      }
      if (step.input === 'startOfBattle') {
        var withSetup = OBR.tacticCards(S).filter(function (c) { return c.setupField; });
        if (!withSetup.length) h += '<div class="small-text" style="margin-top:6px">No card in play needs a start-of-battle choice.</div>';
        withSetup.forEach(function (c) {
          h += '<div class="small-text" style="margin-top:8px">' + esc(c.setup) + '</div><label class="field" style="margin-top:4px">' + esc(c.setupLabel) +
            '<input type="text" data-setupfield="' + c.setupField + '" value="' + esc(st[c.setupField]) + '" placeholder="Name it"></label>';
        });
      }
      h += '</div>';
    });
    h += '<button class="btn gold" style="width:100%;margin-top:8px" data-action="finish-setup">Start the battle (round 1)</button>';
    view.innerHTML = h;
  }

  /* ---------------- battle tactic block (my turn) ---------------- */
  function tacticBlock() {
    var picks = OBR.tacticsThisTurn(S), h = '<h2>Battle tactics</h2>';
    picks.forEach(function (pick) {
      var f = OBR.findTactic(pick.tacticId), d = ' data-tactic="' + pick.tacticId + '"';
      h += '<div class="card"><div class="card-head"><span class="card-title">' + esc(f.tactic.type) + ': ' + esc(f.tactic.name) + '</span><span class="card-sub">' + esc(f.card.name) + '</span></div>';
      h += '<div class="chips"><span class="chip cost">' + f.tactic.vp + ' VP</span><span class="chip">Check at the end of your turn</span></div><div>' + esc(f.tactic.text) + '</div>';
      if (pick.result) h += '<div class="' + (pick.result === 'done' ? 'status-ok' : 'status-no') + '">' + (pick.result === 'done' ? 'Completed: +' + f.tactic.vp + ' VP' : 'Not completed') + '</div>';
      else if (S.phase === 'endTurn') h += '<div class="row" style="margin-top:8px"><button class="btn ok grow" data-action="tactic-result" data-done="1"' + d + '>Completed (+' + f.tactic.vp + ' VP)</button><button class="btn bad grow" data-action="tactic-result" data-done="0"' + d + '>Not completed</button></div>';
      else h += '<div class="row" style="margin-top:8px"><button class="btn small" data-action="tactic-drop"' + d + '>Change tactic</button><button class="btn small" data-action="goto" data-phase="endTurn">Go to End of turn to check it</button></div>';
      h += '</div>';
    });
    var cards = OBR.tacticCards(S);
    if (!cards.length) return h + '<div class="muted">No battle tactic card in play (Settings › pre-game checklist).</div>';
    var free = cards.filter(function (c) { return !picks.some(function (p) { return p.cardId === c.id; }); });
    if (!free.length) return h;
    if (OBR.isDoubleTurn(S)) return h + '<div class="banner"><b>Double turn.</b> You cannot pick a battle tactic this turn. You can pick again in your next turn.</div>';
    h += '<details class="card"' + (S.phase === 'turnStart' ? ' open' : '') + '><summary>' + (picks.length ? 'Pick another battle tactic (other card)' : 'Pick your battle tactics for this turn (1 per card)') + '</summary>';
    h += '<div class="legend train-only">' + esc(RULES.battleTactics.rules) + '</div>';
    free.forEach(function (c) {
      h += '<h3>' + c.number + '. ' + esc(c.name) + '</h3>';
      c.tactics.forEach(function (t) {
        var done = OBR.tacticCompleted(S, t.id), lock = done ? null : OBR.tacticLockedBy(S, t.id);
        h += '<div class="card' + (done || lock ? ' blocked' : '') + '"><div class="card-head"><span class="card-title">' + esc(t.type) + ': ' + esc(t.name) + '</span><span class="chip cost">' + t.vp + ' VP</span></div><div class="small-text">' + esc(t.text) + '</div>' +
          (done ? '<div class="status-ok">Already completed</div>' :
           lock ? '<div class="status-no">Locked: complete ' + esc(lock.type + ': ' + lock.name) + ' first</div>' :
           '<button class="btn small gold" style="margin-top:6px" data-action="tactic-pick" data-tactic="' + t.id + '">Pick this tactic</button>') + '</div>';
      });
    });
    return h + '</details>';
  }

  /* ---------------- practice: switcher and the other army's options ---------------- */
  function practiceBar() {
    var act = OBR.practiceActiveId(P);
    return '<div class="row" style="margin-bottom:8px">' + OBR.PRACTICE_IDS.map(function (id) {
      return '<button class="btn grow ' + (id === P.view ? 'on' : '') + '" data-action="side" data-side="' + id + '">' + esc(sideName(id)) + '<br><span class="small-text">' + OBR.armyPoints(P.sides[id]) + ' pts · ' + (id === act ? 'active turn' : 'reacting') + '</span></button>';
    }).join('') + '</div>';
  }
  function otherArmyBlock() {
    var oid = OBR.practiceOtherId(S.profileId), o = P.sides[oid];
    if (!o.setup.done) return '';
    var seen = {}, names = [];
    OBR.relevantAbilities(o).forEach(function (i) {
      if (i.ab.kind === 'passive' || (i.ab.source === 'universal' && i.ab.id !== 'magical-intervention')) return;
      if (!OBR.availability(o, i.ab, i.uid).ok) return;
      var n = i.ab.name + (i.uid ? ' (' + OBR.getUnit(o, i.uid).name + ')' : '');
      if (!seen[n]) { seen[n] = true; names.push(n); }
    });
    if (!names.length) return '';
    return '<div class="card reaction"><div class="card-head"><span class="card-title">' + esc(sideName(oid)) + ' can also act now</span><span class="card-sub">' + (OBR.activePlayer(o) === 'me' ? 'its turn' : 'reactions') + '</span></div>' +
      '<div class="small-text">' + esc(names.join(' · ')) + '</div>' +
      '<button class="btn small" style="margin-top:6px" data-action="side" data-side="' + oid + '">Switch to the ' + esc(sideName(oid)) + '</button></div>';
  }

  /* Every ability of this army, grouped by phase, so you can read them in any phase */
  function allAbilitiesBlock(rel) {
    var nowKeys = {}; rel.forEach(function (i) { nowKeys[i.ab.id + '|' + (i.uid || 'army')] = true; });
    var groups = {}, order = ['any'].concat(OBR.PHASES), count = 0;
    RULES.abilities.forEach(function (ab) {
      if (ab.source === 'universal' || !OBR.requiresOk(S, ab)) return;
      OBR.instances(S, ab).forEach(function (i) {
        var key = ab.phases.indexOf('any') >= 0 ? 'any' : ab.phases[0];
        (groups[key] = groups[key] || []).push(i); count++;
      });
    });
    var h = '<details class="card"' + (ui.allOpen ? ' open' : '') + ' id="all-abilities"><summary>All abilities of this army, by phase (' + count + ')</summary>';
    h += '<div class="legend">Everything this army can do in the battle. Highlighted ones can be used now.</div>';
    order.forEach(function (p) {
      if (!groups[p]) return;
      h += '<h3>' + esc(p === 'any' ? 'Passive / any phase' : OBR.phaseDef(p).name) + '</h3>';
      h += groups[p].map(function (i) {
        var now = nowKeys[i.ab.id + '|' + (i.uid || 'army')];
        return '<div class="effect-line"' + (now ? ' style="font-weight:bold"' : '') + '><span>' + (now ? '▶ ' : '') + esc(i.ab.name) + ' <span class="muted small-text">' + esc(i.uid ? OBR.getUnit(S, i.uid).name : sourceName(i.ab)) + ' · ' + esc(phaseNames(i.ab)) + '</span><br><span class="small-text">' + esc(i.ab.summary) + '</span></span></div>';
      }).join('');
    });
    return h + '</details>';
  }

  /* Movement Phase: every unit with its Move */
  function movementBlock() {
    var h = '<h2>My units\' movement</h2><div class="legend">Tap a Move value to set it. Normal move = Move. Run = Move + D6 (no Charge or Shoot after, unless an ability says so). A unit in combat can only Retreat.</div><div class="card">';
    OBR.aliveUnits(S).forEach(function (u) {
      var m = OBR.moveOf(S, u), d = OBR.unitDef(u.unitId), fly = (d.keywords || []).indexOf('Fly') >= 0;
      var val = m.total == null ? '?' : m.total + '"';
      h += '<div class="effect-line"><span><b>' + esc(u.name) + '</b>' +
        (fly ? ' <span class="chip green">Fly</span>' : '') +
        (u.inCombat ? ' <span class="chip red">In combat: Retreat only</span>' : '') +
        (OBR.hasFlag(S, u, 'cannotRun') ? ' <span class="chip warn">Cannot Run</span>' : '') +
        (m.bonus ? '<br><span class="small-text buff">' + esc(m.base + '" + ' + m.bonus + '" (' + m.why.join(', ') + ')') + '</span>' : '') +
        '</span><button class="btn small ' + (m.bonus ? 'gold' : '') + '" data-action="set" data-uid="' + u.uid + '" data-field="move">' + val + '</button></div>';
    });
    RULES.manifestations.forEach(function (def) {
      var mm = S.manifestations[def.id];
      if (mm && mm.onField) h += '<div class="effect-line"><span><b>' + esc(def.name) + '</b> <span class="chip green">Fly</span> <span class="muted small-text">manifestation</span></span><span class="btn small">' + esc(def.move) + '</span></div>';
    });
    return h + '</div>';
  }

  /* Combat / Shooting Phase: every unit with its weapons */
  /* Damage pool: type the total damage after saves and wards; models are removed automatically */
  function damagePool(u) {
    var hl = OBR.healthLeft(u);
    return '<div class="row" style="margin-top:6px"><input type="number" inputmode="numeric" min="1" style="flex:1;min-width:0" data-dmgpool="' + u.uid + '" placeholder="Damage to allocate">' +
      '<button class="btn small bad" data-action="dmg-pool" data-uid="' + u.uid + '">Allocate</button></div>' +
      '<div class="small-text muted">' + (hl == null ? 'Health per model unknown: set it in the Army tab.' : 'Health left: <b>' + hl + '</b> (' + u.models + ' × ' + u.health + (u.damage ? ' − ' + u.damage : '') + '). Enter the damage after save and ward rolls.') + '</div>';
  }
  function manifestationPool(def) {
    var m = S.manifestations[def.id] || {};
    return '<div class="row" style="margin-top:6px"><input type="number" inputmode="numeric" min="1" style="flex:1;min-width:0" data-mdmgpool="' + def.id + '" placeholder="Damage to allocate">' +
      '<button class="btn small bad" data-action="mdmg-pool" data-mid="' + def.id + '">Allocate</button></div>' +
      '<div class="small-text muted">Health left: <b>' + (def.health ? Math.max(0, def.health - (m.damage || 0)) : '?') + '</b> of ' + (def.health || '?') + '. Enter the damage after save and ward rolls.</div>';
  }
  function weaponRows(list, models) {
    return list.map(function (w) {
      var tot = typeof w.a === 'number' && models > 1 ? ' <span class="muted">(x' + models + ' = ' + (w.a * models) + ' attacks)</span>' : '';
      return '<div class="small-text' + (w.why.length ? ' buff' : '') + '" style="margin-top:4px"><b>' + esc(w.name) + '</b>' + (w.range ? ' ' + esc(w.range) : '') + ': ' +
        'A ' + w.a + ' · Hit ' + esc(w.hit) + ' · W ' + esc(w.w) + ' · R ' + (w.r ? w.r : '-') + ' · D ' + w.d + tot +
        (w.tags.length ? ' ' + w.tags.map(function (t) { return '<span class="chip">' + esc(t) + '</span>'; }).join(' ') : '') +
        (w.why.length ? '<br>' + esc('Includes: ' + w.why.join(', ')) : '') + '</div>';
    }).join('');
  }
  function attackBlock(ranged) {
    var title = ranged ? 'My units\' shooting' : 'My units in combat';
    var legend = ranged ? 'Ranged weapons only. A unit in combat cannot shoot, unless the weapon has Shoot in Combat.' :
      'Per model: multiply the attacks by the models still alive. Gold = a bonus active now. Anti-X (+1 Rend) applies only against that kind of target. Crit (2 Hits): an unmodified 6 to hit scores 2 hits. Companion: the bonuses of the unit do not apply to that weapon.';
    var h = '', any = false;
    OBR.aliveUnits(S).forEach(function (u) {
      var d = OBR.unitDef(u.unitId), list = OBR.weaponsOf(S, u, ranged);
      if (ranged && !list.length) return;
      any = true;
      var models = u.models || 1;
      h += '<div class="card"><div class="card-head"><span class="card-title">' + esc(u.name) + '</span><span class="card-sub">Save ' + esc(d.save || '?') + (d.ward ? ' · Ward ' + esc(d.ward) : '') + '</span></div>' +
        '<div class="chips">' + (models > 1 ? '<span class="chip">' + models + ' models</span>' : '') + (u.inCombat ? '<span class="chip red">In combat</span>' : '') + (d.weaponsTodo ? '<span class="chip warn">to verify</span>' : '') + '</div>';
      h += list.length ? weaponRows(list, models) : '<div class="muted small-text">Weapons not entered yet.</div>';
      if (d.weaponsTodo) h += '<div class="small-text muted">' + esc(d.weaponsTodo) + '</div>';
      if (!ranged) h += damagePool(u);
      h += '</div>';
    });
    if (!ranged) (RULES.terrain || []).forEach(function (tr) {
      var list = tr.weaponList.map(function (w) { return { name: w.name, a: w.a, hit: w.hit, w: w.w, r: w.r, d: w.d, tags: w.tags || [], why: [] }; });
      h += '<div class="card"><div class="card-head"><span class="card-title">' + esc(tr.name) + '</span><span class="card-sub">Save ' + esc(tr.save) + ' · Health ' + tr.health + '</span></div>' +
        '<div class="chips"><span class="chip">Faction terrain: only if it is on the battlefield</span>' + tr.terrainAbilities.map(function (x) { return '<span class="chip">' + esc(x) + '</span>'; }).join('') + (tr.todo ? '<span class="chip warn">to verify</span>' : '') + '</div>' +
        weaponRows(list, 1) + (tr.auraByRound ? '<div class="small-text"><b>Deadly Aura now: ' + tr.auraByRound[Math.min(S.round, tr.auraByRound.length) - 1] + '"</b> (enemies cannot be set up that close).</div>' : '') + (tr.abilities ? '<div class="small-text muted">' + esc(tr.abilities) + '</div>' : '') + (tr.todo ? '<div class="small-text muted">' + esc(tr.todo) + '</div>' : '') + '</div>';
    });
    RULES.manifestations.forEach(function (def) {
      var mm = S.manifestations[def.id];
      if (!mm || !mm.onField || !def.weaponList) return;
      var list = def.weaponList.filter(function (w) { return ranged ? !!w.range : !w.range; }).map(function (w) { return { name: w.name, range: w.range, a: w.a, hit: w.hit, w: w.w, r: w.r, d: w.d, tags: w.tags || [], why: [] }; });
      if (!list.length) return;
      any = true;
      h += '<div class="card"><div class="card-head"><span class="card-title">' + esc(def.name) + '</span><span class="card-sub">Save ' + esc(def.save) + ' · Ward ' + esc(def.ward) + ' · manifestation</span></div>' + weaponRows(list, 1) + (ranged ? '' : manifestationPool(def)) + '</div>';
    });
    if (!any) return '';
    return '<h2>' + title + '</h2><div class="legend">' + legend + '</div><div id="attack-list">' + h + '</div>';
  }

  /* Shooting Phase: Save and Ward of every unit of both armies (practice game) or of my army, with active effects that change them */
  function savesBlock() {
    var sides = P ? OBR.PRACTICE_IDS.map(function (id) { return P.sides[id]; }) : [S];
    var h = '';
    sides.forEach(function (side) {
      var rows = OBR.aliveUnits(side).map(function (u) {
        var d = OBR.unitDef(u.unitId), ward = u.ward || d.ward;
        var fx = OBR.activeEffects(side, u).filter(function (e) { return /save|ward|cover/i.test(e.name); });
        return '<div class="save-row"><span class="grow">' + esc(u.name) + ((u.models || 1) > 1 ? ' <span class="muted">(' + u.models + ')</span>' : '') + '</span>' +
          '<span class="save-vals">Save <b>' + esc(d.save || '?') + '</b>' + (ward ? ' · Ward <b>' + esc(ward) + '</b>' : '') + '</span></div>' +
          (fx.length ? '<div class="chips save-fx">' + fx.map(function (e) { return '<span class="chip green">' + esc(e.name) + '</span>'; }).join('') + '</div>' : '');
      });
      RULES.manifestations.forEach(function (def) {
        var m = side.manifestations && side.manifestations[def.id];
        if (m && m.onField) rows.push('<div class="save-row"><span class="grow">' + esc(def.name) + ' <span class="muted">(manifestation)</span></span><span class="save-vals">Save <b>' + esc(def.save || '?') + '</b>' + (def.ward ? ' · Ward <b>' + esc(def.ward) + '</b>' : '') + '</span></div>');
      });
      h += '<div class="card"><div class="card-head"><span class="card-title">' + esc(P ? sideName(side.profileId) : armyName(side)) + '</span></div>' + (rows.join('') || '<div class="muted small-text">No unit left.</div>') + '</div>';
    });
    return '<h2>' + (P ? 'Saves of both armies' : 'Saves of my army') + '</h2><div class="legend">Green = an effect active now that changes the save (check it applies to this attack).</div>' + h;
  }

  /* All my units: a stats line each, open one to see its full warscroll (any phase) */
  function warscrollsBlock() {
    var units = S.units.slice().sort(function (a, b) { return (a.destroyed ? 1 : 0) - (b.destroyed ? 1 : 0); });
    var h = '<h2>My units: stats & warscrolls</h2><div class="legend">Tap a unit to see its full warscroll. Gold = a bonus active now.</div>';
    units.forEach(function (u) {
      var d = OBR.unitDef(u.unitId), mv = OBR.moveOf(S, u), hl = OBR.healthLeft(u), ward = u.ward || d.ward, g = 'ws-' + u.uid;
      var stats = [
        ['Move', mv.total == null ? '-' : mv.total + '"', mv.bonus],
        ['Health', u.health == null ? '-' : (hl == null ? u.health : hl + '/' + (u.startModels * u.health)), false],
        ['Save', d.save || '-', false],
        ['Ward', ward || '-', false],
        ['Control', d.control == null ? '-' : d.control, false]
      ];
      var line = stats.map(function (st) { return '<span class="ws-stat' + (st[2] ? ' buff' : '') + '"><span class="muted">' + st[0] + '</span> <b>' + esc(st[1]) + '</b></span>'; }).join('');
      h += '<details class="card' + (u.destroyed ? ' dead' : '') + '" data-group="' + g + '"' + (ui.openGroups[g] ? ' open' : '') + '><summary>' +
        '<div class="unit-summary"><span class="name">' + esc(u.name) + '</span><span class="muted">' + (u.destroyed ? 'Destroyed' : u.models + '/' + u.startModels + ' models') + '</span></div>' +
        '<div class="ws-stats">' + line + '</div></summary>';
      if (u.health != null && (u.startModels || 1) > 1) h += '<div class="small-text muted">Health ' + u.health + ' per model.</div>';
      if (mv.bonus) h += '<div class="small-text buff">Move ' + mv.base + '" + ' + mv.bonus + '" (' + esc(mv.why.join(', ')) + ')</div>';
      if (u.rd || d.rd) h += '<div class="small-text">Relentless Discipline: <b>' + (OBR.heroRD ? OBR.heroRD(S, u) : (u.rd || d.rd)) + '</b></div>';
      if (OBR.isWizard(u)) h += '<div class="small-text">Wizard (' + (OBR.castLimit(u) == null ? '?' : OBR.castLimit(u)) + ' spell(s) per phase)</div>';
      var ranged = OBR.weaponsOf(S, u, true), melee = OBR.weaponsOf(S, u, false), models = u.models || 1;
      if (ranged.length) h += '<h3>Ranged weapons</h3>' + weaponRows(ranged, models);
      if (melee.length) h += '<h3>Melee weapons</h3>' + weaponRows(melee, models);
      var eff = OBR.activeEffects(S, u);
      if (eff.length) h += '<h3>Active now</h3><div class="chips">' + eff.map(function (e) { return '<span class="chip green">' + esc(e.name) + '</span>'; }).join('') + '</div>';
      var abs = RULES.abilities.filter(function (a) { return OBR.owns(u, a); });
      if (abs.length) h += '<h3>Abilities</h3>' + abs.map(function (a) { return abilityCard({ ab: a, uid: u.uid }, 'read'); }).join('');
      if ((d.keywords || []).length) h += '<div class="chips" style="margin-top:6px">' + d.keywords.map(function (k) { return '<span class="chip">' + esc(k) + '</span>'; }).join('') + '</div>';
      h += '</details>';
    });
    return h;
  }

  /* ---------------- BATTLE tab ---------------- */
  function renderBattle() {
    if (!S.setup.done) { renderSetup(); return; }
    var ph = OBR.phaseDef(S.phase), who = OBR.activePlayer(S), h = '';
    h += '<div class="phase-banner ph-' + ph.color + '"><div class="phase-name">' + esc(ph.name) + '</div>';
    h += '<div class="phase-who">Battle round ' + S.round + ' · ' + turnText(who, true) + (OBR.isDoubleTurn(S) ? ' · DOUBLE TURN' : '') + '</div>';
    h += '<div class="phase-strip">' + OBR.PHASES.filter(function (p) { return !(S.turn === 1 && p === 'roundStart'); }).map(function (p) {
      return '<button data-action="goto" data-phase="' + p + '" class="' + (p === S.phase ? 'current' : '') + '">' + esc(OBR.phaseDef(p).short) + '</button>';
    }).join('') + '</div></div>';
    h += '<div class="nav-buttons"><button class="btn" data-action="prev">‹ Previous</button><button class="btn gold" data-action="next">Next phase ›</button></div>';

    if (S.finished) h += '<div class="banner"><b>Battle over.</b> Final score: ' + S.vp.me + ' – ' + S.vp.opp + '. Start a new battle in Settings.</div>';
    if (P) h += otherArmyBlock();
    if (ui.forgotten && ui.forgotten.length) h += '<div class="banner"><b>Still available this phase:</b> ' + esc(ui.forgotten.join(', ')) + '.<br>Press <b>Next phase</b> again to continue anyway.</div>';

    if (S.phase === 'roundStart') {
      var firstOwner = S.turnOwners[S.round + '.0'] || S.first;
      h += '<div class="card"><div class="card-title">Who takes the first turn of round ' + S.round + '?</div><div class="row" style="margin-top:8px">' +
        '<button class="btn grow ' + (firstOwner === 'me' ? 'on' : '') + '" data-action="first" data-who="me">' + (P ? esc(sideName(S.profileId)) : 'Me') + '</button>' +
        '<button class="btn grow ' + (firstOwner === 'opp' ? 'on' : '') + '" data-action="first" data-who="opp">' + (P ? esc(sideName(OBR.practiceOtherId(S.profileId))) : 'Opponent') + '</button></div></div>';
    }

    // dashboard (values are always in the header; the +/- buttons are here)
    var wiz = OBR.aliveUnits(S).filter(OBR.isWizard);
    var dash = '<details class="card"' + (ui.dashOpen ? ' open' : '') + ' id="dash"><summary>Dashboard: adjust CP, RDP, VP, destroyed units</summary><div class="dash">' +
      counter('Command Points', 'cp', S.cp) + counter('Relentless Discipline', 'rdp', S.rdp) +
      counter('My VP', 'vpMe', S.vp.me) + counter('Opponent VP', 'vpOpp', S.vp.opp) +
      counter('Friendly units destroyed', 'friendlyDestroyed', OBR.friendlyDestroyed(S)) + counter('Enemy units destroyed', 'enemyDestroyed', S.enemyDestroyed) + '</div>' +
      '<div class="small-text muted" style="margin-top:6px">Friendly units are counted from the Army tab (mark them Destroyed there).</div></details>';
    if (wiz.length) h += '<div class="small-text muted" style="margin-top:6px">Spells attempted this phase: ' + wiz.map(function (u) { return esc(u.name) + ' ' + OBR.castsThisPhase(S, u.uid) + '/' + (OBR.castLimit(u) == null ? '?' : OBR.castLimit(u)); }).join(' · ') + '</div>';

    // reminders
    var rem = OBR.reminders(S).filter(function (r) { return S.settings.training || r.kind !== 'tip'; });
    if (rem.length) {
      h += '<h2>' + (S.settings.training ? 'What to do now' : 'Reminders') + '</h2>';
      h += '<div class="legend train-only">Gold = rule / state of the game. Blue = tactical suggestion (not mandatory). The app cannot see distances or visibility: you check them.</div>';
      h += '<ul class="reminders">' + rem.map(function (r) { return '<li class="' + r.kind + '">' + esc(r.text) + '</li>'; }).join('') + '</ul>';
    }

    if (who === 'me' && S.phase !== 'roundStart') h += tacticBlock();
    h += warscrollsBlock();
    if (who === 'me' && S.phase === 'endTurn' && RULES.primaryScoring) {
      var ps = OBR.primaryThisTurn(S);
      h += '<h2 class="urgent">Primary mission</h2><div class="legend">' + esc(RULES.primaryScoring.text) + '</div><div class="card"><div class="stack">' +
        RULES.primaryScoring.items.map(function (it) { var on = ps.indexOf(it.id) >= 0; return '<button class="btn ' + (on ? 'on' : '') + '" data-action="primary" data-item="' + it.id + '">' + (on ? '✔ ' : '') + esc(it.text) + ' (+' + it.vp + ' VP)</button>'; }).join('') +
        '</div><div class="small-text muted" style="margin-top:6px">Primary this battle: <b>' + S.vpPrimary + '</b> · Tactics: <b>' + S.vpTactics + '</b> · Total VP: <b>' + S.vp.me + '</b></div></div>';
    }
    if (OBR.canReform(S, 'nightmare-predator')) h += '<h2 class="urgent">Death Incarnate</h2><div class="card"><div class="card-head"><span class="card-title">Death Incarnate</span><span class="card-sub">Nightmare Predator</span></div><div>Roll a dice (+1 if it slew enemy models in combat this turn).</div><div class="row" style="margin-top:6px"><button class="btn ok grow" data-action="mreform" data-mid="nightmare-predator" data-ok="1">4+: comes back</button><button class="btn bad grow" data-action="mreform" data-mid="nightmare-predator" data-ok="0">Failed</button></div></div>';

    // abilities
    var rel = OBR.relevantAbilities(S);
    var skipped = skippedNow();
    function isCommand(i) { var k = i.ab.keywords || []; return i.ab.source === 'universal' && (k.indexOf('Command') >= 0 || k.indexOf('Core') >= 0); } /* Banish is universal but not a command: it goes with the abilities */
    var actives = rel.filter(function (i) { return (i.ab.kind === 'active' || i.ab.kind === 'spell') && !isCommand(i); });
    var reactions = rel.filter(function (i) { return i.ab.kind === 'reaction' && !isCommand(i); });
    var passives = rel.filter(function (i) { return i.ab.kind === 'passive'; });
    var commands = rel.filter(isCommand);
    function keyOf(i) { return i.ab.id + '|' + (i.uid || 'army'); }
    var notSkipped = function (i) { return skipped.indexOf(keyOf(i)) < 0; };

    if (S.phase === 'movement' && who === 'me') h += movementBlock();
    if (S.phase === 'shooting' && who === 'me') h += attackBlock(true);
    if (S.phase === 'shooting') h += savesBlock();
    if (S.phase === 'combat') h += attackBlock(false);
    h += '<h2>Abilities now</h2>';
    var heroWiz = OBR.aliveUnits(S).filter(OBR.isWizard);
    if (S.phase === 'hero' && who === 'me' && !heroWiz.length) h += '<div class="banner">No Wizard in this army: no spells and no manifestations this Hero Phase.</div>';
    var list = actives.filter(notSkipped);
    h += list.length ? list.map(function (i) { return abilityCard(i, 'play'); }).join('') : '<div class="muted">No active ability for your army in this phase.</div>';
    var castWiz = who === 'me' ? heroWiz : OBR.interveners(S);
    if (S.phase === 'hero' && who === 'opp' && castWiz.length) h += '<div class="banner"><b>Magical Intervention:</b> ' + esc(castWiz.map(function (u) { return u.name; }).join(', ')) + ' can cast ONE spell or summon ONE manifestation now (-1 to the casting roll). The spells are in Abilities now.</div>';
    if (S.phase === 'hero' && castWiz.length) {
      heroWiz = castWiz;
      var mfs = RULES.manifestations.filter(function (d) { var mm = S.manifestations[d.id] || {}; return !mm.onField && mm.canSummon !== false; });
      if (mfs.length) h += '<h2>Manifestations you can summon</h2><div class="legend">Manifestation lore: casting roll 2D6 against the casting value, by a Wizard (counts as one of its spells).</div>' + mfs.map(function (d) { return manifestationCard(d, heroWiz); }).join('');
    }
    if (reactions.length) h += '<h2>Reactions</h2>' + reactions.filter(notSkipped).map(function (i) { return abilityCard(i, 'play'); }).join('');
    var sk = actives.concat(reactions, commands).filter(function (i) { return !notSkipped(i); });
    commands = commands.filter(notSkipped);
    if (sk.length) h += '<details class="card" data-group="skipped"' + (ui.openGroups.skipped ? ' open' : '') + '><summary>Skipped this phase (' + sk.length + ')</summary>' + sk.map(function (i) { return abilityCard(i, 'play'); }).join('') + '</details>';
    if (commands.length) h += '<details class="card" data-group="commands"' + (ui.openGroups.commands ? ' open' : '') + '><summary>Core commands & universal abilities (' + commands.length + ')</summary>' + commands.map(function (i) { return abilityCard(i, 'play'); }).join('') + '</details>';
    if (passives.length) h += '<details class="card" data-group="passives"' + (ui.openGroups.passives ? ' open' : '') + '><summary>Passive & always-on (' + passives.length + ')</summary>' + passives.map(function (i) { return abilityCard(i, 'read'); }).join('') + '</details>';
    h += allAbilitiesBlock(rel);

    // fight tracker
    if (S.phase === 'combat') {
      h += '<h2>Fights this phase</h2><div class="legend">Press Fight when a unit uses a Fight ability. Mark units "In combat" in the Army tab.</div>';
      var units = OBR.aliveUnits(S).slice().sort(function (a, b) { return (b.inCombat ? 1 : 0) - (a.inCombat ? 1 : 0); });
      units.forEach(function (u) {
        var t = OBR.tflags(S, u), allowed = OBR.fightsAllowed(S, u);
        h += '<div class="card"><div class="unit-summary"><span class="name">' + esc(u.name) + '</span>' +
          '<button class="btn small ' + (t.fights >= allowed ? '' : 'gold') + '" data-action="fight" data-uid="' + u.uid + '"' + (t.fights >= allowed ? ' disabled' : '') + '>Fight ' + t.fights + '/' + allowed + '</button></div><div class="chips">' +
          (u.inCombat ? '<span class="chip red">In combat</span>' : '') +
          (OBR.hasFlag(S, u, 'fightTwice') ? '<span class="chip cost">Fights twice</span>' : '') +
          (OBR.hasFlag(S, u, 'strikeLast') ? '<span class="chip red">Strike-last</span>' : '') +
          (OBR.hasFlag(S, u, 'strikeFirst') ? '<span class="chip green">Strike-first</span>' : '') + '</div></div>';
      });
    }

    h += dash;
    h += '<details class="card"><summary>Battle log (' + S.log.length + ')</summary><ul class="log">' +
      S.log.slice().reverse().map(function (l) { return '<li><span class="where">' + esc(l.where) + '</span>' + esc(l.text) + '</li>'; }).join('') + '</ul></details>';
    h += '<button class="btn" style="width:100%;margin-top:8px" data-action="tab" data-tab="reference">Open the full rules database</button>';
    view.innerHTML = h;
  }

  /* ---------------- ARMY tab ---------------- */
  function unitCard(u) {
    var d = OBR.unitDef(u.unitId), t = OBR.tflags(S, u), allowed = OBR.fightsAllowed(S, u);
    var eff = OBR.activeEffects(S, u);
    var chips = '';
    if (u.destroyed) chips += '<span class="chip red">Destroyed</span>';
    if (u.replacement) chips += '<span class="chip">Replacement</span>';
    if (u.reinforced) chips += '<span class="chip">Reinforced</span>';
    if (u.inCombat) chips += '<span class="chip red">In combat</span>';
    if (d.tracksFull) chips += '<span class="chip ' + (u.full ? 'cost' : '') + '">' + (u.full ? 'FULL' : 'Empty') + '</span>';
    if (OBR.isBattleDamaged(u)) chips += '<span class="chip warn">Battle Damaged</span>';
    if (eff.length) chips += '<span class="chip green">' + eff.length + ' effect(s)</span>';
    var h = '<details class="card' + (u.destroyed ? ' dead' : '') + '" data-unit="' + u.uid + '"' + (ui.openUnits[u.uid] ? ' open' : '') + '>';
    h += '<summary><div class="unit-summary"><span class="name">' + esc(u.name) + '</span><span class="muted">' + u.models + '/' + u.startModels + ' models · ' + u.damage + ' dmg</span></div><div class="chips">' + chips + '</div></summary>';
    h += '<div class="stack">';
    h += '<div class="grid2">' +
      '<div class="counter"><div class="label">Models (start ' + u.startModels + ')</div><div class="val-row"><button class="btn tiny" data-action="models" data-uid="' + u.uid + '" data-delta="-1">−</button><span class="val">' + u.models + '</span><button class="btn tiny" data-action="models" data-uid="' + u.uid + '" data-delta="1">+</button></div></div>' +
      '<div class="counter"><div class="label">Allocated damage</div><div class="val-row"><button class="btn tiny" data-action="dmg" data-uid="' + u.uid + '" data-delta="-1">−</button><span class="val">' + u.damage + '</span><button class="btn tiny" data-action="dmg" data-uid="' + u.uid + '" data-delta="1">+</button></div></div>' +
      '</div>';
    if (!u.destroyed) h += damagePool(u);
    h += '<div class="row"><button class="btn small" data-action="set" data-uid="' + u.uid + '" data-field="move">Move: <b>' + (u.move == null ? '?' : u.move + '"') + '</b></button><button class="btn small" data-action="set" data-uid="' + u.uid + '" data-field="health">Health per model: <b>' + (u.health == null ? '? (to verify)' : u.health) + '</b></button>';
    if (d.hero) h += '<button class="btn small" data-action="set" data-uid="' + u.uid + '" data-field="rd">Relentless Discipline: <b>' + (OBR.heroRD(S, u) == null ? '?' : OBR.heroRD(S, u)) + '</b></button>';
    if (OBR.isWizard(u)) h += '<button class="btn small" data-action="set" data-uid="' + u.uid + '" data-field="wizard">Wizard level: <b>' + (u.wizard == null ? '?' : u.wizard) + '</b></button>';
    h += '<button class="btn small" data-action="set" data-uid="' + u.uid + '" data-field="startModels">Starting models</button></div>';
    var pl = OBR.powerLevel(u); if (pl) h += '<div class="small-text">Power level: <b>' + esc(pl.text) + '</b></div>';
    if (OBR.isBattleDamaged(u) && u.unitId === 'katakros') h += '<div class="small-text">Battle Damaged: Relentless Discipline is 4.</div>';

    h += '<div class="grid2">' +
      toggleBtn(u, 'combat', 'In combat', u.inCombat) + toggleBtn(u, 'charged', 'Charged this turn', t.charged) +
      toggleBtn(u, 'retreated', 'Retreated this turn', t.retreated) + toggleBtn(u, 'shot', 'Shot this turn', t.shot) +
      '</div>';
    h += '<div class="row"><button class="btn small" data-action="fight" data-uid="' + u.uid + '"' + (t.fights >= allowed ? ' disabled' : '') + '>Fought: ' + t.fights + '/' + allowed + '</button>' +
      '<button class="btn small ' + (OBR.hasFlag(S, u, 'strikeFirst') ? 'on' : '') + '" data-action="strike" data-uid="' + u.uid + '" data-flag="strikeFirst">Strike-first</button>' +
      '<button class="btn small ' + (OBR.hasFlag(S, u, 'strikeLast') ? 'on' : '') + '" data-action="strike" data-uid="' + u.uid + '" data-flag="strikeLast">Strike-last</button>' +
      (d.tracksFull ? '<button class="btn small ' + (u.full ? 'on' : '') + '" data-action="full" data-uid="' + u.uid + '">' + (u.full ? 'Full' : 'Empty') + '</button>' : '') + '</div>';
    h += '<div class="small-text">Relentless Discipline used this phase: <b>' + (OBR.rdUsedThisPhase(S, u.uid) ? 'YES' : 'no') + '</b>' + (OBR.hasFlag(S, u, 'noRD') ? ' (cannot use it this phase)' : '') + '</div>';
    var cm = OBR.controlMods(S, u);
    h += '<div class="small-text">Control score modifiers: ' + (cm.length ? cm.map(function (c) { return '<b>+' + c.value + '</b> ' + esc(c.why); }).join('; ') : 'none') + '</div>';

    // effects
    h += '<h3>Active buffs & debuffs</h3>';
    h += eff.length ? eff.map(function (e, i) {
      return '<div class="effect-line"><span class="' + e.kind + '">' + esc(e.name) + ' <span class="muted small-text">(until ' + OBR.untilText(e.until) + ')</span></span><button class="btn tiny" data-action="effect-remove" data-uid="' + u.uid + '" data-index="' + i + '">×</button></div>';
    }).join('') : '<div class="muted small-text">None</div>';
    h += '<div class="row" style="margin-top:6px"><input class="grow" style="flex:1" type="text" data-effname="' + u.uid + '" placeholder="Add an effect (e.g. Ward 5+)">' +
      '<select style="width:auto" data-effuntil="' + u.uid + '"><option value="endOfPhase">end of phase</option><option value="endOfTurn" selected>end of turn</option><option value="endOfRound">end of round</option><option value="startOfMyNextTurn">start of my next turn</option><option value="battle">rest of battle</option></select>' +
      '<select style="width:auto" data-effkind="' + u.uid + '"><option value="buff">buff</option><option value="debuff">debuff</option></select>' +
      '<button class="btn small" data-action="effect-add" data-uid="' + u.uid + '">Add</button></div>';

    // ability uses
    h += '<h3>Enhancements</h3>';
    OBR.enhancementGroupsFor(u).forEach(function (g) {
      var cur = OBR.enhancementOf(u, g.id);
      h += '<label class="field">' + esc(g.name) + '<select data-enh="' + g.id + '" data-uid="' + u.uid + '"><option value="">None</option>' +
        RULES.abilities.filter(function (a) { return a.source === 'enhancement' && a.group === g.id; }).map(function (a) {
          var other = S.units.filter(function (o) { return o.uid !== u.uid && (o.enhancements || []).indexOf(a.id) >= 0; })[0];
          return '<option value="' + a.id + '"' + (cur && cur.id === a.id ? ' selected' : '') + '>' + esc(a.name) + (a.points ? ' (' + a.points + ' pts)' : '') + (other ? ' — on ' + esc(other.name) : '') + '</option>';
        }).join('') + '</select></label>';
      if (cur) h += '<div class="small-text muted">' + esc(cur.summary) + '</div>';
    });
    var abs = RULES.abilities.filter(function (a) { return OBR.owns(u, a); });
    if (abs.length) {
      h += '<h3>Abilities</h3>';
      abs.forEach(function (a) {
        var r = a.kind === 'passive' ? null : OBR.restrictionReason(S, a, u.uid);
        h += '<div class="effect-line"><span>' + esc(a.name) + ' <span class="muted small-text">' + restrictionText(a.restriction) + '</span></span><span class="' + (a.kind === 'passive' ? 'buff' : (r ? 'debuff' : 'buff')) + ' small-text">' + (a.kind === 'passive' ? 'always on' : (r ? 'used' : 'available')) + '</span></div>';
      });
    }
    if (d.todo && !d.verified) h += '<div class="chips"><span class="chip warn">To verify: ' + esc(d.todo) + '</span></div>';
    h += '<div class="row" style="margin-top:8px">' +
      '<button class="btn small ' + (u.destroyed ? 'ok' : 'bad') + '" data-action="destroy" data-uid="' + u.uid + '">' + (u.destroyed ? 'Restore' : 'Destroyed') + '</button>' +
      '<button class="btn small" data-action="dup" data-uid="' + u.uid + '">Duplicate</button>' +
      '<button class="btn small" data-action="reinforce" data-uid="' + u.uid + '">' + (u.reinforced ? 'Un-reinforce' : 'Reinforce') + '</button>' +
      '<button class="btn small" data-action="rename" data-uid="' + u.uid + '">Rename</button>' +
      '<button class="btn small" data-action="remove" data-uid="' + u.uid + '">Remove</button></div>';
    return h + '</div></details>';
  }
  function toggleBtn(u, flag, label, on) {
    return '<button class="btn small ' + (on ? 'on' : '') + '" data-action="flag" data-uid="' + u.uid + '" data-flag="' + flag + '">' + (on ? '✔ ' : '') + label + '</button>';
  }

  /* ---------------- LISTS (saved army lists) ---------------- */
  function getLists() { return OBR.loadLists(store); }
  function findList(id) { return getLists().filter(function (l) { return l.id === id; })[0] || null; }
  function updateList(id, fn) { var ls = getLists(); var l = ls.filter(function (x) { return x.id === id; })[0]; if (!l) return; fn(l); OBR.saveLists(store, ls); }
  function pointsChip(l) { var p = OBR.listPoints(l); return '<span class="chip ' + (p > l.limit ? 'red' : 'green') + '">' + p + ' / ' + l.limit + ' pts</span>'; }
  function renderLists() {
    if (ui.editList && findList(ui.editList)) return renderListEditor(findList(ui.editList));
    var ls = getLists(), h = '';
    h += '<div class="legend">Make army lists, save them on this phone, then start a battle or a practice game with them. Lists are in the backup file too (Settings).</div>';
    h += '<div class="row" style="margin:8px 0"><button class="btn gold grow" data-action="list-new">+ New list</button><button class="btn grow" data-action="list-from-battle">Save the current army as a list</button></div>';
    if (!ls.length) h += '<div class="muted small-text">No list yet.</div>';
    ls.forEach(function (l) {
      h += '<div class="card"><div class="card-head"><span class="card-title">' + esc(l.name) + '</span>' + pointsChip(l) + '</div>' +
        '<div class="small-text muted">' + l.units.map(function (e) { return esc(OBR.unitDef(e.unitId).name) + (e.reinforced ? ' (R)' : ''); }).join(', ') + '</div>' +
        '<div class="row" style="margin-top:6px"><button class="btn small gold" data-action="list-edit" data-list="' + l.id + '">Edit</button>' +
        '<button class="btn small" data-action="list-play" data-list="' + l.id + '">Battle with it</button>' +
        '<button class="btn small" data-action="list-copy" data-list="' + l.id + '">Copy</button>' +
        '<button class="btn small" data-action="list-delete" data-list="' + l.id + '">Delete</button></div></div>';
    });
    if (ls.length >= 2) {
      var opts = function (sel) { return ls.map(function (l) { return '<option value="' + l.id + '"' + (l.id === sel ? ' selected' : '') + '>' + esc(l.name) + '</option>'; }).join(''); };
      h += '<h2>Practice game with two lists</h2><div class="stack"><label class="field">First army<select id="practice-list-a">' + opts(ls[0].id) + '</select></label>' +
        '<label class="field">Second army<select id="practice-list-b">' + opts(ls[1].id) + '</select></label>' +
        '<button class="btn gold" data-action="list-practice">Start the practice game</button></div>';
    }
    return h;
  }
  function renderListEditor(l) {
    var h = '<div class="row" style="margin:6px 0"><button class="btn small" data-action="list-back">‹ All lists</button><button class="btn small gold" data-action="list-play" data-list="' + l.id + '">Battle with it</button></div>';
    h += '<div class="stack"><label class="field">List name<input type="text" data-listfield="name" value="' + esc(l.name) + '"></label>' +
      '<label class="field">Points limit<input type="number" inputmode="numeric" min="0" step="10" data-listfield="limit" value="' + l.limit + '"></label></div>';
    var p = OBR.listPoints(l);
    h += '<div class="chips" style="margin:8px 0">' + pointsChip(l) + (p > l.limit ? '<span class="chip red">' + (p - l.limit) + ' pts over</span>' : '<span class="chip">' + (l.limit - p) + ' pts left</span>') + '</div>';
    l.units.forEach(function (e, i) {
      var d = OBR.unitDef(e.unitId);
      h += '<div class="card"><div class="card-head"><span class="card-title">' + esc(d.name) + '</span><span class="card-sub">' + OBR.entryPoints(e) + ' pts · ' + ((d.defaultModels || 1) * (e.reinforced ? 2 : 1)) + ' model(s)</span></div>';
      OBR.enhancementGroupsFor(e).forEach(function (g) {
        var cur = (e.enhancements || []).filter(function (id) { var ab = OBR.getAbility(id); return ab && ab.group === g.id; })[0] || '';
        h += '<label class="field">' + esc(g.name) + '<select data-listenh="' + g.id + '" data-index="' + i + '"><option value="">None</option>' +
          RULES.abilities.filter(function (ab) { return ab.source === 'enhancement' && ab.group === g.id; }).map(function (ab) {
            var other = l.units.filter(function (o, j) { return j !== i && (o.enhancements || []).indexOf(ab.id) >= 0; })[0];
            return '<option value="' + ab.id + '"' + (cur === ab.id ? ' selected' : '') + '>' + esc(ab.name) + (ab.points ? ' (' + ab.points + ' pts)' : '') + (other ? ' — on ' + esc(OBR.unitDef(other.unitId).name) : '') + '</option>';
          }).join('') + '</select></label>';
      });
      h += '<div class="row" style="margin-top:6px">' + (OBR.canReinforce(e.unitId) ? '<button class="btn small ' + (e.reinforced ? 'on' : '') + '" data-action="list-reinforce" data-index="' + i + '">' + (e.reinforced ? '✔ Reinforced' : 'Reinforce') + '</button>' : '') +
        '<button class="btn small" data-action="list-remove" data-index="' + i + '">Remove</button></div></div>';
    });
    h += '<h2>Add a unit</h2><div class="row"><select class="grow" style="flex:1" id="list-add-select">' +
      Object.keys(RULES.units).map(function (id) { var d = RULES.units[id]; return '<option value="' + id + '">' + esc(d.name) + (d.points ? ' (' + d.points + ' pts)' : '') + '</option>'; }).join('') +
      '</select><button class="btn gold" data-action="list-add">Add</button></div>';
    return h;
  }

  function renderArmy() {
    var h = '<div class="row" style="margin-bottom:6px"><button class="btn grow ' + (ui.armyView !== 'lists' ? 'on' : '') + '" data-action="army-view" data-view="battle">This battle</button>' +
      '<button class="btn grow ' + (ui.armyView === 'lists' ? 'on' : '') + '" data-action="army-view" data-view="lists">My lists</button></div>';
    if (ui.armyView === 'lists') { view.innerHTML = h + renderLists(); return; }
    h += '<h2>' + esc(armyLabel(S)) + '</h2>';
    h += '<div class="legend">Tap a unit to open it. Changes here count for this battle; save the list as your default in Settings.</div>';
    var alive = S.units.filter(function (u) { return !u.destroyed; }), dead = S.units.filter(function (u) { return u.destroyed; });
    h += alive.map(unitCard).join('');
    if (dead.length) h += '<h2>Destroyed</h2>' + dead.map(unitCard).join('');
    h += '<h2>Add a unit</h2><div class="row"><select class="grow" style="flex:1" id="add-unit-select">' +
      Object.keys(RULES.units).map(function (id) { return '<option value="' + id + '">' + esc(RULES.units[id].name) + '</option>'; }).join('') +
      '</select><button class="btn gold" data-action="add-unit">Add</button></div>';
    var ee = OBR.activeEnemyEffects(S);
    h += '<h2>Effects on enemy units</h2>' + (ee.length ? ee.map(function (e) { return '<div class="effect-line"><span class="debuff">' + esc(e.target) + ': ' + esc(e.name) + '</span><span class="muted small-text">until ' + OBR.untilText(e.until) + '</span></div>'; }).join('') : '<div class="muted">None</div>');
    view.innerHTML = h;
  }

  function manifestationCard(def, wiz) {
    var h = '';
      var m = S.manifestations[def.id] || {};
      h += '<div class="card"><div class="card-head"><span class="card-title">' + esc(def.name) + '</span><span class="card-sub">CV ' + def.castValue + '</span></div>';
      h += '<div class="chips"><span class="chip ' + (m.onField ? 'cost' : '') + '">' + (m.onField ? 'On the battlefield' : ({ banished: 'Banished', destroyed: 'Destroyed' }[m.status] || 'Not summoned')) + '</span>' +
        (m.summonedBy ? '<span class="chip">Summoned by ' + esc(m.summonedBy) + '</span>' : '') +
        '<span class="chip ' + (m.canSummon ? 'green' : 'red') + '">' + (m.canSummon ? 'Can be summoned' : 'Cannot be summoned again') + '</span>' + (def.verified ? '' : '<span class="chip warn">to verify</span>') + '</div>';
      h += '<div class="small-text">Move ' + esc(def.move || '?') + ' · Health ' + (def.health || '?') + ' · Save ' + esc(def.save || '?') + ' · Ward ' + esc(def.ward || '-') + ' · Banishment ' + esc(def.banishment || '?') + '</div>';
      if (def.weapons) h += '<div class="small-text">' + esc(def.weapons) + '</div>';
      if (def.abilities) h += '<div class="small-text"><b>' + esc(def.abilities) + '</b></div>';
      h += '<div class="small-text muted">Set-up: ' + esc(def.setup) + '</div>';
      if (OBR.canReform(S, def.id)) {
        h += '<div class="status-no" style="margin-top:6px">Death Incarnate: roll a dice now (+1 if it slew enemy models in combat this turn).</div><div class="row"><button class="btn ok grow" data-action="mreform" data-mid="' + def.id + '" data-ok="1">4+: comes back</button><button class="btn bad grow" data-action="mreform" data-mid="' + def.id + '" data-ok="0">Failed</button></div>';
      }
      if (m.onField) {
        h += '<div class="counter" style="margin-top:6px"><div class="label">Damage (Health ' + (def.health || '?') + ')</div><div class="val-row"><button class="btn tiny" data-action="mdmg" data-mid="' + def.id + '" data-delta="-1">−</button><span class="val">' + m.damage + '</span><button class="btn tiny" data-action="mdmg" data-mid="' + def.id + '" data-delta="1">+</button></div></div>' + manifestationPool(def);
        h += '<div class="row" style="margin-top:6px"><button class="btn small" data-action="mremove" data-mid="' + def.id + '" data-how="banished">Banished</button><button class="btn small" data-action="mremove" data-mid="' + def.id + '" data-how="destroyed">Destroyed</button></div>';
      } else if (wiz.length) {
        h += '<div class="form stack"><label class="field">Caster<select data-mcaster="' + def.id + '">' + unitOptions(wiz) + '</select></label><div class="row">' +
          '<button class="btn ok grow" data-action="summon" data-mid="' + def.id + '" data-result="success">Summoned</button>' +
          '<button class="btn bad grow" data-action="summon" data-mid="' + def.id + '" data-result="fail">Failed</button>' +
          '<button class="btn" data-action="miscast-open" data-box="m-' + def.id + '">Miscast</button></div>' + miscastBox('m-' + def.id, 'summon', 'data-mid="' + def.id + '"') + '</div>';
      }
      h += '<button class="btn small" style="margin-top:6px" data-action="mcan" data-mid="' + def.id + '">Toggle "can be summoned again"</button></div>';
    return h;
  }

  /* ---------------- MAGIC tab ---------------- */
  function renderMagic() {
    var h = '<h2>Wizards</h2>';
    var wiz = OBR.aliveUnits(S).filter(OBR.isWizard);
    if (!wiz.length) h += '<div class="muted">No Wizard in this army.</div>';
    wiz.forEach(function (u) {
      var m = OBR.castingMod(S, u), pl = OBR.powerLevel(u);
      h += '<div class="card"><div class="card-head"><span class="card-title">' + esc(u.name) + '</span><span class="card-sub">Wizard (' + (u.wizard == null ? '?' : u.wizard) + ')</span></div>';
      h += '<div>Spells attempted this phase: <b>' + OBR.castsThisPhase(S, u.uid) + ' / ' + (OBR.castLimit(u) == null ? '? (set Wizard level in Army)' : OBR.castLimit(u)) + '</b></div>';
      h += '<div>Casting modifier: <b>' + (m.total >= 0 ? '+' : '') + m.total + '</b> <span class="muted small-text">' + esc(m.parts.join(', ') || 'none') + '</span></div>';
      if (pl) h += '<div>Power level: <b>' + esc(pl.text) + '</b></div>';
      var mis = OBR.miscastThisTurn(S, u.uid);
      h += '<div class="row" style="margin-top:8px"><button class="btn small ' + (mis ? 'bad' : '') + '" data-action="miscast" data-uid="' + u.uid + '">' + (mis ? 'Miscast this turn ✔' : 'Mark a miscast') + '</button></div></div>';
    });
    var used = S.invocationTargets[OBR.turnKey(S)] || [];
    if (used.length) h += '<div class="small-text">Invocation of Nagash targets this turn: ' + esc(used.map(function (k) { var u = OBR.getUnit(S, k); return u ? u.name : k.replace('enemy:', ''); }).join(', ')) + '</div>';

    h += '<h2>Spells</h2>';
    RULES.abilities.filter(function (a) { return a.kind === 'spell' || a.id === 'banish-manifestation'; }).forEach(function (ab) {
      OBR.instances(S, ab).forEach(function (i) { h += abilityCard(i, 'play'); });
    });

    h += '<h2>Manifestations</h2><div class="legend">Their abilities appear in the Battle tab while they are on the battlefield.</div>';
    RULES.manifestations.forEach(function (def) { h += manifestationCard(def, wiz); });
    view.innerHTML = h;
  }

  /* ---------------- REFERENCE tab ---------------- */
  function renderReference() {
    var h = '<h2>Rules database</h2><input type="search" id="ref-search" placeholder="Search abilities, units, keywords…" value="' + esc(ui.refQuery) + '">';
    h += '<div class="legend" style="margin-top:6px">Rules version ' + esc(RULES.version) + ' · updated ' + esc(RULES.lastUpdated) + '. ' + esc(RULES.source) + '</div>';
    h += '<div id="ref-list"></div>';
    view.innerHTML = h;
    fillReference();
  }
  function fillReference() {
    var q = ui.refQuery.trim().toLowerCase();
    var match = function (txt) { return !q || txt.toLowerCase().indexOf(q) >= 0; };
    var h = '';
    var abs = RULES.abilities.filter(function (a) { return match([a.name, sourceName(a), a.summary, a.effect, a.timing, (a.keywords || []).join(' '), a.synergies, a.advice].join(' ')); });
    var groups = {};
    abs.forEach(function (a) { var g = sourceName(a); (groups[g] = groups[g] || []).push(a); });
    Object.keys(groups).forEach(function (g) {
      h += '<h3>' + esc(g) + '</h3>' + groups[g].map(function (a) { return abilityCard({ ab: a, uid: null }, 'read'); }).join('');
    });
    var units = Object.keys(RULES.units).filter(function (id) { var u = RULES.units[id]; return match(u.name + ' ' + (u.keywords || []).join(' ')); });
    if (units.length) {
      h += '<h2>Units</h2>';
      units.forEach(function (id) {
        var u = RULES.units[id];
        h += '<div class="card"><div class="card-title">' + esc(u.name) + '</div><div class="small-text">Health: ' + (u.health == null ? '? ' : u.health) +
          (u.rd != null || u.hero ? ' · Relentless Discipline: ' + (u.rd == null ? '?' : u.rd) : '') + (u.ward ? ' · Ward ' + esc(u.ward) : '') +
          (u.wizard != null ? ' · Wizard (' + u.wizard + ')' : '') + '</div><div class="small-text muted">' + esc((u.keywords || []).join(', ')) + '</div>' +
          (u.verified ? '' : '<div class="chips"><span class="chip warn">To verify: ' + esc(u.todo || 'all') + '</span></div>') + '</div>';
      });
    }
    var tac = [];
    RULES.battleTactics.cards.forEach(function (c) {
      c.tactics.forEach(function (t) { if (match([c.name, t.type, t.name, t.text].join(' '))) tac.push('<div class="card"><div class="card-head"><span class="card-title">' + esc(t.type) + ': ' + esc(t.name) + '</span><span class="chip cost">' + t.vp + ' VP</span></div><div class="card-sub">' + c.number + '. ' + esc(c.name) + '</div><div class="small-text">' + esc(t.text) + '</div></div>'); });
    });
    if (tac.length) h += '<h2>Battle tactics</h2>' + tac.join('');
    var gl = RULES.glossary.filter(function (g) { return match(g.term + ' ' + g.text); });
    if (gl.length) h += '<h2>Glossary</h2>' + gl.map(function (g) { return '<div class="card"><b>' + esc(g.term) + '</b><div class="small-text">' + esc(g.text) + '</div></div>'; }).join('');
    if (!h) h = '<div class="muted" style="margin-top:12px">Nothing found.</div>';
    document.getElementById('ref-list').innerHTML = h;
  }

  /* ---------------- SETTINGS tab ---------------- */
  function renderSettings() {
    var st = S.settings, h = '';
    h += '<h2>Practice game</h2>';
    if (P) h += '<div class="legend">You are playing the ' + esc(sideName('katakros')) + ' (' + OBR.armyPoints(P.sides.katakros) + ' pts) against the ' + esc(sideName('nagash')) + ' (' + OBR.armyPoints(P.sides.nagash) + ' pts) on one turn track. The app shows the army whose turn it is; switch with the buttons at the top.</div><div class="stack" style="margin-top:6px"><button class="btn" data-action="practice-leave">Leave practice mode (it stays saved)</button></div>';
    else h += '<div class="legend">Play your two armies against each other: one turn track, each army with its own CP, RDP and abilities.</div><div class="stack" style="margin-top:6px">' +
      (store.getItem('obr-assistant:practice') ? '<button class="btn gold" data-action="practice-resume">Resume the practice game</button>' : '') +
      '<button class="btn ' + (store.getItem('obr-assistant:practice') ? '' : 'gold') + '" data-action="practice-start">New practice game: ' + esc(profileLabel('katakros', 'practice')) + ' vs ' + esc(profileLabel('nagash', 'practice')) + '</button></div>';
    h += '<h2>Single army</h2><div class="row">' + Object.keys(RULES.profiles).map(function (p) {
      return '<button class="btn grow ' + (!P && p === S.profileId ? 'on' : '') + '" data-action="profile" data-profile="' + p + '">' + esc(profileLabel(p, 'single')) + '</button>';
    }).join('') + '</div><div class="legend" style="margin-top:6px">Each army keeps its own saved battle.</div>';

    h += '<h2>Mode</h2><div class="row"><button class="btn grow ' + (st.training ? 'on' : '') + '" data-action="mode" data-mode="training">Training mode</button>' +
      '<button class="btn grow ' + (st.quick ? 'on' : '') + '" data-action="mode" data-mode="quick">Quick play</button></div>' +
      '<div class="legend" style="margin-top:6px">Training: tips, full rules, reminders of unused abilities before leaving a phase. Quick play: short cards, rules and warnings only.</div>';

    h += '<h2>Battlepack</h2><div class="stack">' +
      '<label class="field">Battle formation<select data-setting="formation">' + RULES.formations.map(function (f) { return '<option value="' + f.id + '"' + (st.formation === f.id ? ' selected' : '') + '>' + esc(f.name) + '</option>'; }).join('') + '</select></label>' + formationInfo(st.formation) +
      '<label class="toggle"><input type="checkbox" data-setting="fury"' + (st.fury ? ' checked' : '') + '> This game uses the fury mechanic</label>' +
      '<label class="field">CP at the start of each battle round (+1 for the underdog, automatic)<input type="number" inputmode="numeric" min="0" data-setting="cpPerRound" value="' + st.cpPerRound + '"></label>' +
      '<label class="field">Number of battle rounds<input type="number" inputmode="numeric" min="1" data-setting="maxRounds" value="' + S.maxRounds + '"></label>' +
      '<div class="legend">' + esc(RULES.defaults.cpNote) + '</div></div>';

    h += '<h2>Game</h2><div class="stack">' +
      '<button class="btn gold" data-action="new-battle">New battle (same army list)</button>' +
      '<button class="btn" data-action="reopen-setup">Show the pre-game checklist (battle tactic cards, hideout, fugitive)</button>' +
      '<button class="btn" data-action="save-army">Save this army list as my default</button>' +
      '<button class="btn" data-action="reset-army">Go back to the database army list</button></div>';

    h += '<h2>Data</h2><div class="stack">' +
      '<button class="btn" data-action="export">Export (download a backup file)</button>' +
      '<label class="btn" style="text-align:center">Import a backup file<input type="file" accept=".json,application/json" id="import-file" hidden></label>' +
      '<div class="legend">Your battles are saved automatically on this device. Export to move them to another phone or computer.</div></div>';

    var unver = RULES.abilities.filter(function (a) { return !a.verified; }).length;
    h += '<h2>Rules</h2><div class="card small-text">Version <b>' + esc(RULES.version) + '</b>, last updated ' + esc(RULES.lastUpdated) + '.<br>' + unver + ' of ' + RULES.abilities.length + ' abilities still marked "to verify". Edit <b>rules.js</b> to update them.</div>';

    h += '<h2>Self-tests</h2><button class="btn" data-action="tests">Run the self-tests</button>';
    if (ui.tests) {
      var pass = ui.tests.filter(function (t) { return t.ok; }).length;
      h += '<div class="card"><b>' + pass + '/' + ui.tests.length + ' passed</b><ul class="log">' + ui.tests.map(function (t) { return '<li class="' + (t.ok ? 'buff' : 'debuff') + '">' + (t.ok ? '✔ ' : '✘ ') + esc(t.name) + (t.msg ? ' — ' + esc(t.msg) : '') + '</li>'; }).join('') + '</ul></div>';
    }
    view.innerHTML = h;
  }

  /* ---------------- render ---------------- */
  function render() {
    document.body.classList.toggle('quick', !!S.settings.quick);
    renderTop();
    ({ battle: renderBattle, army: renderArmy, magic: renderMagic, reference: renderReference, settings: renderSettings })[ui.tab]();
    sectionize();
    if (P && ui.tab !== 'settings' && ui.tab !== 'reference') view.insertAdjacentHTML('afterbegin', practiceBar());
  }

  /* Each title (h2) and what follows it becomes a bar: tap the title to open or close it.
     The app remembers which ones are open (per tab and title). Not on the Reference tab (search). */
  function sectionize() {
    if (ui.tab === 'reference') return;
    var cur = null;
    Array.prototype.slice.call(view.children).forEach(function (el) {
      if (el.tagName === 'H2') {
        var key = ui.tab + ':' + el.textContent, d = document.createElement('details'), sm = document.createElement('summary');
        d.className = 'section'; d.setAttribute('data-section', key); if (ui.openSections[key] || (el.classList.contains('urgent') && ui.openSections[key] !== false)) d.open = true;
        if (el.classList.contains('urgent')) d.setAttribute('data-urgent', '1');
        sm.className = 'section-title'; sm.textContent = el.textContent;
        d.appendChild(sm); el.parentNode.replaceChild(d, el); cur = d;
      } else if (cur) cur.appendChild(el);
    });
  }

  /* ---------------- actions ---------------- */
  function goNext() {
    if (S.settings.training && !S.finished) {
      var pk = OBR.phaseKey(S);
      var skippedNames = skippedNow().map(function (k) { return OBR.getAbility(k.split('|')[0]).name; });
      var f = OBR.forgotten(S).filter(function (n) { return skippedNames.indexOf(n) < 0; });
      if (f.length && ui.warnedPhase !== pk) { ui.warnedPhase = pk; ui.forgotten = f; render(); window.scrollTo(0, 0); return; }
    }
    if (P) OBR.practicePush(P, 'Next phase');
    var r = P ? OBR.practiceNav(P, 'next') : OBR.nextPhase(S);
    if (!r.ok) { toast(r.error, true); return; }
    ui.forgotten = null; ui.open = null;
    changed(); window.scrollTo(0, 0);
  }

  function downloadBackup() {
    var data = {};
    for (var i = 0; i < store.length; i++) { var k = store.key(i); if (k.indexOf('obr-assistant:') === 0) data[k] = store.getItem(k); }
    var blob = new Blob([JSON.stringify({ app: 'obr-battle-assistant', exported: new Date().toISOString(), data: data }, null, 1)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'obr-backup-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a); a.click(); a.remove();
  }
  function importBackup(file) {
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var obj = JSON.parse(reader.result);
        if (obj.app !== 'obr-battle-assistant' || !obj.data) throw new Error('This is not an OBR Battle Assistant backup.');
        if (!confirm('Replace the battles and army lists on this device with the backup?')) return;
        Object.keys(obj.data).forEach(function (k) { if (k.indexOf('obr-assistant:') === 0) store.setItem(k, obj.data[k]); });
        load(); toast('Backup imported.'); render();
      } catch (e) { toast('Import failed: ' + e.message, true); }
    };
    reader.readAsText(file);
  }

  function handle(action, el) {
    var uid = el.getAttribute('data-uid');
    var noSnap = ['tab', 'open', 'cancel', 'export', 'tests', 'undo', 'next', 'side', 'profile', 'practice-start', 'practice-resume', 'practice-leave', 'new-battle', 'save-army', 'reset-army'];
    if (P && noSnap.indexOf(action) < 0) OBR.practicePush(P, action);
    if (P) {
      switch (action) {
        case 'undo': var pl = OBR.practiceUndo(P); if (pl) { ui.open = null; ui.forgotten = null; toast('Undone: ' + pl); changed(); } return;
        case 'prev': var pp = OBR.practiceNav(P, 'prev'); if (!pp.ok) toast(pp.error, true); ui.forgotten = null; ui.open = null; changed(); return;
        case 'goto': OBR.practiceNav(P, 'goto', el.getAttribute('data-phase')); ui.forgotten = null; ui.open = null; changed(); return;
        case 'first': OBR.practiceNav(P, 'first', el.getAttribute('data-who') === 'me' ? S.profileId : OBR.practiceOtherId(S.profileId)); changed(); return;
        case 'adj':
          var af = el.getAttribute('data-field'), ad = Number(el.getAttribute('data-delta'));
          if (af === 'vpOpp') { OBR.adjust(otherSide(), 'vpMe', ad); changed(); return; }
          if (af === 'enemyDestroyed' || af === 'friendlyDestroyed') { toast('Practice game: mark the unit Destroyed in the Army tab of the army that lost it.', true); return; }
          break;
        case 'finish-setup':
          var other = otherSide();
          OBR.finishSetup(S); OBR.finishSetup(other);
          toast('Battle started for both armies: choose who goes first, then Immortal Elite for each army.'); changed(); window.scrollTo(0, 0); return;
        case 'new-battle':
          if (!confirm('Start a new practice game? The current one will be replaced.')) return;
          var tk = OBR.armyTemplateOf(P.sides.katakros), tn = OBR.armyTemplateOf(P.sides.nagash);
          var sk = P.sides.katakros.settings, sn = P.sides.nagash.settings;
          var nk = P.sides.katakros.listName, nn2 = P.sides.nagash.listName;
          P = OBR.newPractice(tk, tn); P.sides.katakros.settings = sk; P.sides.nagash.settings = sn; P.sides.katakros.listName = nk; P.sides.nagash.listName = nn2;
          OBR.PRACTICE_IDS.forEach(function (id) { P.sides[id].skipped = {}; P.sides[id].cp = P.sides[id].settings.cpPerRound; });
          S = P.sides[P.view]; ui.tab = 'battle'; toast('New practice game started.'); changed(); return;
      }
    }
    switch (action) {
      case 'undo': var r = OBR.undo(S); if (r) { S = r; ui.open = null; ui.forgotten = null; toast('Undone.'); changed(); } return;
      case 'side': P.view = el.getAttribute('data-side'); S = P.sides[P.view]; if (!S.skipped) S.skipped = {}; ui.open = null; ui.forgotten = null; save(); render(); window.scrollTo(0, 0); return;
      case 'practice-start':
        if (store.getItem('obr-assistant:practice') && !confirm('Start a new practice game? The saved one will be replaced.')) return;
        save(); startPractice(); ui.tab = 'battle'; toast('Practice game: Katakros army vs Nagash army.'); changed(); window.scrollTo(0, 0); return;
      case 'practice-resume': save(); load('practice'); ui.tab = 'battle'; toast('Practice game resumed.'); render(); return;
      case 'practice-leave': save(); P = null; load('katakros'); save(); toast('Left practice mode.'); render(); return;
      case 'tab': ui.tab = el.getAttribute('data-tab'); ui.open = null; render(); window.scrollTo(0, 0); return;
      case 'next': goNext(); return;
      case 'prev': var p = OBR.prevPhase(S); if (!p.ok) toast(p.error, true); ui.forgotten = null; ui.open = null; changed(); return;
      case 'goto': OBR.goToPhase(S, el.getAttribute('data-phase')); ui.forgotten = null; ui.open = null; changed(); return;
      case 'first': OBR.setFirst(S, el.getAttribute('data-who')); changed(); return;
      case 'primary': var pr = OBR.togglePrimary(S, el.getAttribute('data-item')); if (!pr.ok) toast(pr.error, true); changed(); return;
      case 'adj': OBR.adjust(S, el.getAttribute('data-field'), Number(el.getAttribute('data-delta'))); changed(); return;
      case 'open': ui.open = el.getAttribute('data-key'); render(); return;
      case 'cancel': ui.open = null; render(); return;
      case 'miscast-open':
        var mb = view.querySelector('[data-misbox="' + el.getAttribute('data-box') + '"]');
        if (mb) { mb.hidden = !mb.hidden; if (!mb.hidden) { var mi = mb.querySelector('input'); if (mi) mi.focus(); } }
        return;
      case 'submit': submitForm(el.getAttribute('data-key'), el.getAttribute('data-result')); return;
      case 'skip':
        var pk = OBR.phaseKey(S); S.skipped[pk] = (S.skipped[pk] || []).concat([el.getAttribute('data-key')]); changed(); return;
      case 'fight': var fr = OBR.recordFight(S, uid); if (!fr.ok) toast(fr.error, true); else toast(fr.text); changed(); return;
      case 'models': var u = OBR.getUnit(S, uid); OBR.updateUnit(S, uid, 'models', u.models + Number(el.getAttribute('data-delta'))); changed(); return;
      case 'dmg': OBR.addDamage(S, uid, Number(el.getAttribute('data-delta'))); changed(); return;
      case 'dmg-pool':
        var inp = view.querySelector('[data-dmgpool="' + uid + '"]'), amt = Math.floor(Number(inp && inp.value));
        if (!amt || amt < 1) { toast('Enter the damage to allocate (1 or more).', true); return; }
        var du = OBR.getUnit(S, uid), res = OBR.addDamage(S, uid, amt, true);
        toast(res.destroyed ? du.name + ' is destroyed.' : du.name + ': ' + amt + ' damage, ' + res.slain + ' model(s) slain, ' + res.left + ' left.');
        changed(); return;
      case 'set':
        var field = el.getAttribute('data-field'), un = OBR.getUnit(S, uid);
        var label = { move: 'Move characteristic in inches', health: 'Health of ONE model', rd: 'Relentless Discipline', wizard: 'Wizard level (spells per phase)', startModels: 'Starting number of models' }[field];
        var val = prompt(label + ' for ' + un.name + ' (leave empty = unknown):', un[field] == null ? '' : un[field]);
        if (val === null) return;
        if (val.trim() === '') { if (field !== 'startModels') { OBR.updateUnit(S, uid, field, null); changed(); } return; }
        if (isNaN(Number(val)) || Number(val) < 0) { toast('Enter a number.', true); return; }
        OBR.updateUnit(S, uid, field, Number(val));
        if (field === 'startModels') { un.models = Math.min(un.models, un.startModels); if (un.models === 0 && !un.destroyed) un.models = un.startModels; }
        changed(); return;
      case 'flag':
        var fl = el.getAttribute('data-flag'), uu = OBR.getUnit(S, uid);
        if (fl === 'combat') OBR.setInCombat(S, uid, !uu.inCombat);
        else OBR.setTurnFlag(S, uid, fl, !OBR.tflags(S, uu)[fl]);
        changed(); return;
      case 'strike':
        var sf = el.getAttribute('data-flag'), us = OBR.getUnit(S, uid);
        if (OBR.hasFlag(S, us, sf)) { var idx = OBR.activeEffects(S, us).map(function (e) { return e.flag; }).indexOf(sf); OBR.removeEffect(S, uid, idx); }
        else OBR.addManualEffect(S, uid, sf === 'strikeFirst' ? 'Strike-first' : 'Strike-last', 'endOfTurn', sf === 'strikeFirst' ? 'buff' : 'debuff', sf);
        changed(); return;
      case 'full': OBR.setFull(S, uid, !OBR.getUnit(S, uid).full); changed(); return;
      case 'effect-add':
        var nameEl = view.querySelector('[data-effname="' + uid + '"]');
        if (!nameEl.value.trim()) { toast('Type the effect name first.', true); return; }
        OBR.addManualEffect(S, uid, nameEl.value.trim(), view.querySelector('[data-effuntil="' + uid + '"]').value, view.querySelector('[data-effkind="' + uid + '"]').value);
        changed(); return;
      case 'effect-remove': OBR.removeEffect(S, uid, Number(el.getAttribute('data-index'))); changed(); return;
      case 'destroy': OBR.setDestroyed(S, uid, !OBR.getUnit(S, uid).destroyed); changed(); return;
      case 'dup': var c = OBR.duplicateUnit(S, uid); ui.openUnits[c.uid] = true; changed(); return;
      case 'reinforce': OBR.reinforceUnit(S, uid); changed(); return;
      case 'rename': var ur = OBR.getUnit(S, uid); var nn = prompt('New name:', ur.name); if (nn && nn.trim()) { OBR.updateUnit(S, uid, 'name', nn.trim()); changed(); } return;
      case 'remove': var ux = OBR.getUnit(S, uid); if (confirm('Remove ' + ux.name + ' from this battle? (Undo can bring it back.)')) { OBR.removeUnit(S, uid); changed(); } return;
      case 'army-view': ui.armyView = el.getAttribute('data-view'); ui.editList = null; render(); window.scrollTo(0, 0); return;
      case 'list-new':
        var ls0 = getLists(), nl = OBR.newList('List ' + (ls0.length + 1)); ls0.push(nl); OBR.saveLists(store, ls0); ui.editList = nl.id; render(); window.scrollTo(0, 0); return;
      case 'list-from-battle':
        var nm = prompt('Name of the new list:', armyName(S)); if (!nm || !nm.trim()) return;
        var ls1 = getLists(); ls1.push(OBR.listFromBattle(S, nm.trim())); OBR.saveLists(store, ls1); toast('List saved.'); render(); return;
      case 'list-edit': ui.editList = el.getAttribute('data-list'); render(); window.scrollTo(0, 0); return;
      case 'list-back': ui.editList = null; render(); window.scrollTo(0, 0); return;
      case 'list-copy':
        var src = findList(el.getAttribute('data-list')); if (!src) return;
        var cp = OBR.newList(src.name + ' (copy)', src.limit); cp.units = JSON.parse(JSON.stringify(src.units));
        var ls2 = getLists(); ls2.push(cp); OBR.saveLists(store, ls2); toast('List copied.'); render(); return;
      case 'list-delete':
        var dl = findList(el.getAttribute('data-list')); if (!dl || !confirm('Delete the list "' + dl.name + '"? This cannot be undone.')) return;
        OBR.saveLists(store, getLists().filter(function (x) { return x.id !== dl.id; })); toast('List deleted.'); render(); return;
      case 'list-add': updateList(ui.editList, function (l) { OBR.listAddUnit(l, document.getElementById('list-add-select').value); }); render(); return;
      case 'list-remove': updateList(ui.editList, function (l) { l.units.splice(Number(el.getAttribute('data-index')), 1); }); render(); return;
      case 'list-reinforce': updateList(ui.editList, function (l) { var en = l.units[Number(el.getAttribute('data-index'))]; en.reinforced = !en.reinforced; }); render(); return;
      case 'list-play':
        var pl = findList(el.getAttribute('data-list')); if (!pl) return;
        if (!pl.units.length) { toast('Add units to the list first.', true); return; }
        var slot = P ? 'katakros' : S.profileId;
        if (!confirm('Start a new battle with "' + pl.name + '"? The saved single-army battle will be replaced.')) return;
        var keepS = S.settings; save(); P = null;
        S = OBR.battleFromList(slot, pl); S.settings = keepS; S.settings.cpPerRound = keepS.cpPerRound; S.cp = keepS.cpPerRound; S.skipped = {};
        ui.tab = 'battle'; ui.armyView = 'battle'; ui.editList = null; toast('Battle started with ' + pl.name + '.'); changed(); window.scrollTo(0, 0); return;
      case 'list-practice':
        var la = findList(document.getElementById('practice-list-a').value), lb = findList(document.getElementById('practice-list-b').value);
        if (!la || !lb || !la.units.length || !lb.units.length) { toast('Both lists need units.', true); return; }
        if (store.getItem('obr-assistant:practice') && !confirm('Start a new practice game? The saved one will be replaced.')) return;
        save(); P = OBR.practiceFromLists(la, lb); OBR.PRACTICE_IDS.forEach(function (id) { P.sides[id].skipped = {}; }); S = P.sides[P.view];
        ui.tab = 'battle'; ui.armyView = 'battle'; toast('Practice game: ' + la.name + ' vs ' + lb.name + '.'); changed(); window.scrollTo(0, 0); return;
      case 'add-unit': var nu = OBR.addUnit(S, document.getElementById('add-unit-select').value); ui.openUnits[nu.uid] = true; changed(); return;
      case 'miscast': OBR.setMiscast(S, uid, !OBR.miscastThisTurn(S, uid)); changed(); return;
      case 'summon':
        var mid = el.getAttribute('data-mid'), scaster = view.querySelector('[data-mcaster="' + mid + '"]').value, sres = el.getAttribute('data-result'), smis = 0;
        if (sres === 'miscast') {
          smis = miscastDamage('m-' + mid);
          if (smis == null) { toast('Enter the mortal damage taken by the caster (0 to 3).', true); return; }
        }
        var sr = OBR.summonManifestation(S, mid, scaster, sres);
        if (!sr.ok) toast(sr.error, true);
        else if (sres === 'miscast') toast('Miscast' + (hurtCaster(scaster, smis) || ': no damage on the caster'));
        changed(); return;
      case 'mremove': OBR.removeManifestation(S, el.getAttribute('data-mid'), el.getAttribute('data-how')); changed(); return;
      case 'mreform': OBR.reformManifestation(S, el.getAttribute('data-mid'), el.getAttribute('data-ok') === '1'); changed(); return;
      case 'mdmg': var m = S.manifestations[el.getAttribute('data-mid')]; OBR.updateManifestation(S, el.getAttribute('data-mid'), 'damage', Math.max(0, m.damage + Number(el.getAttribute('data-delta')))); changed(); return;
      case 'mdmg-pool':
        var mid = el.getAttribute('data-mid'), minp = view.querySelector('[data-mdmgpool="' + mid + '"]'), mamt = Math.floor(Number(minp && minp.value));
        if (!mamt || mamt < 1) { toast('Enter the damage to allocate (1 or more).', true); return; }
        var mdef = RULES.manifestations.filter(function (d) { return d.id === mid; })[0], mres = OBR.damageManifestation(S, mid, mamt);
        if (mres) toast(mres.destroyed ? mdef.name + ' is destroyed.' : mdef.name + ': ' + mamt + ' damage, ' + mres.left + ' Health left.');
        changed(); return;
      case 'mcan': var mc = S.manifestations[el.getAttribute('data-mid')]; OBR.updateManifestation(S, el.getAttribute('data-mid'), 'canSummon', !mc.canSummon); changed(); return;
      case 'profile': save(); P = null; load(el.getAttribute('data-profile')); ui.open = null; toast(armyLabel(S) + ' loaded.'); render(); return;
      case 'mode':
        var training = el.getAttribute('data-mode') === 'training';
        S.settings.training = training; S.settings.quick = !training; changed(); return;
      case 'new-battle':
        if (!confirm('Start a new battle? The current one will be replaced.')) return;
        var tpl = OBR.armyTemplateOf(S), keep = S.settings;
        var keepName = S.listName, keepId = S.listId;
        S = OBR.newBattle(S.profileId, tpl); S.settings = keep; S.cp = keep.cpPerRound; S.skipped = {}; if (keepName) { S.listName = keepName; S.listId = keepId; }
        ui.tab = 'battle'; toast('New battle started.'); changed(); return;
      case 'save-army': OBR.saveArmy(store, S); toast('Army list saved as default for new battles.'); return;
      case 'reset-army':
        if (!confirm('Use the database army list for the NEXT new battle? (The current battle is not changed.)')) return;
        OBR.clearArmy(store, S.profileId); toast('Default list removed.'); return;
      case 'setup-check': OBR.setupCheck(S, el.getAttribute('data-step'), !S.setup.checked[el.getAttribute('data-step')]); changed(); return;
      case 'setup-card': var tcr = OBR.toggleCard(el.getAttribute('data-other') && P ? otherSide() : S, el.getAttribute('data-card')); if (!tcr.ok) { toast(tcr.error, true); return; } changed(); return;
      case 'finish-setup': OBR.finishSetup(S); toast('Battle started: choose who goes first, then Immortal Elite.'); changed(); window.scrollTo(0, 0); return;
      case 'reopen-setup': OBR.reopenSetup(S); ui.tab = 'battle'; changed(); window.scrollTo(0, 0); return;
      case 'tactic-pick': var tp = OBR.pickTactic(S, el.getAttribute('data-tactic')); if (!tp.ok) toast(tp.error, true); changed(); return;
      case 'tactic-drop': OBR.dropTactic(S, el.getAttribute('data-tactic')); changed(); return;
      case 'tactic-result': var tr = OBR.resolveTactic(S, el.getAttribute('data-done') === '1', el.getAttribute('data-tactic')); if (!tr.ok) toast(tr.error, true); else toast(tr.text); changed(); return;
      case 'export': downloadBackup(); return;
      case 'tests':
        var saved = JSON.stringify(RULES);
        ui.tests = window.OBR_TESTS.runTests(OBR, RULES);
        window.OBR_RULES = RULES = JSON.parse(saved); OBR.setRules(RULES);
        render(); return;
    }
  }

  document.addEventListener('click', function (e) {
    var tabBtn = e.target.closest('#tabs button');
    if (tabBtn) { ui.tab = tabBtn.getAttribute('data-tab'); ui.open = null; render(); window.scrollTo(0, 0); return; }
    var el = e.target.closest('[data-action]');
    if (el && !el.disabled) handle(el.getAttribute('data-action'), el);
  });
  view.addEventListener('toggle', function (e) {
    var uid = e.target.getAttribute && e.target.getAttribute('data-unit');
    if (uid) ui.openUnits[uid] = e.target.open;
    if (e.target.id === 'dash') ui.dashOpen = e.target.open;
    if (e.target.id === 'all-abilities') ui.allOpen = e.target.open;
    var sec = e.target.getAttribute && e.target.getAttribute('data-section');
    if (sec) { if (e.target.open) ui.openSections[sec] = true; else if (e.target.getAttribute('data-urgent')) ui.openSections[sec] = false; else delete ui.openSections[sec]; store.setItem('obr-assistant:openSections', JSON.stringify(ui.openSections)); }
    var grp = e.target.getAttribute && e.target.getAttribute('data-group');
    if (grp) ui.openGroups[grp] = e.target.open;
  }, true);
  view.addEventListener('input', function (e) {
    if (e.target.id === 'ref-search') { ui.refQuery = e.target.value; fillReference(); }
    var sf = e.target.getAttribute('data-setupfield');
    if (sf) { OBR.setSetupField(S, sf, e.target.value); save(); }
  });
  view.addEventListener('change', function (e) {
    var s = e.target.getAttribute('data-setting');
    if (s) {
      if (s === 'fury') S.settings.fury = e.target.checked;
      else if (s === 'formation') S.settings.formation = e.target.value;
      else if (s === 'cpPerRound') S.settings.cpPerRound = Math.max(0, Number(e.target.value) || 0);
      else if (s === 'maxRounds') { S.maxRounds = Math.max(1, Number(e.target.value) || 5); S.finished = false; }
      changed(); return;
    }
    var lf = e.target.getAttribute('data-listfield');
    if (lf) { var val = e.target.value; updateList(ui.editList, function (l) { if (lf === 'name') l.name = val.trim() || l.name; else l.limit = Math.max(0, Number(val) || 0); }); render(); return; }
    var le = e.target.getAttribute('data-listenh');
    if (le) { var li = Number(e.target.getAttribute('data-index')), lv = e.target.value || null; updateList(ui.editList, function (l) { OBR.listSetEnhancement(l, li, le, lv); }); render(); return; }
    var eg = e.target.getAttribute('data-enh');
    if (eg) { OBR.setEnhancement(S, e.target.getAttribute('data-uid'), eg, e.target.value || null); changed(); return; }
    if (e.target.id === 'import-file' && e.target.files[0]) importBackup(e.target.files[0]);
  });

  // offline support when served from a web address (GitHub Pages, Live Server)
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }

  load();
  render();
})();
