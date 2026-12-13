/*
  The 20 test scenarios from SPEC.md section 19.
  Run them:
   - in the app: Settings > "Run self-tests"
   - or in a terminal (if Node is installed):  node tests.js
*/
(function (root) {
  'use strict';

  function memoryStorage() {
    var data = {};
    return {
      getItem: function (k) { return Object.prototype.hasOwnProperty.call(data, k) ? data[k] : null; },
      setItem: function (k, v) { data[k] = String(v); },
      removeItem: function (k) { delete data[k]; }
    };
  }

  function runTests(OBR, RULES) {
    OBR.setRules(RULES);
    var results = [];
    function test(name, fn) {
      try { var msg = fn(); results.push({ name: name, ok: true, msg: msg || '' }); }
      catch (e) { results.push({ name: name, ok: false, msg: e.message }); }
    }
    function assert(cond, msg) { if (!cond) throw new Error(msg); }
    function find(s, id) { return s.units.filter(function (u) { return u.unitId === id; })[0]; }
    function goTo(s, round, turn, phase) {
      var guard = 0;
      while (!(s.round === round && s.turn === turn && s.phase === phase)) { OBR.nextPhase(s); if (++guard > 200) throw new Error('could not reach phase'); }
    }
    function use(s, id, opts) { var r = OBR.useAbility(s, id, opts); return r; }

    test('1. RDP expire at the end of the battle round', function () {
      var s = OBR.newBattle('nagash');
      var r = use(s, 'immortal-elite', { uid: find(s, 'nagash').uid });
      assert(r.ok && s.rdp === 3, 'Nagash should give 3 RDP, got ' + s.rdp);
      goTo(s, 1, 1, 'endTurn');
      assert(s.rdp === 3, 'RDP should still be there at the end of turn 2');
      OBR.nextPhase(s);
      assert(s.round === 2 && s.rdp === 0, 'RDP should be 0 in round 2, got ' + s.rdp);
    });

    test('2. Once-per-turn abilities reset between player turns', function () {
      var s = OBR.newBattle('katakros');
      goTo(s, 1, 0, 'combat');
      var sr = find(s, 'mortisan-soulreaper');
      assert(use(s, 'necrotic-blast', { uid: sr.uid, amount: 2 }).ok, 'first use should work');
      assert(!use(s, 'necrotic-blast', { uid: sr.uid, amount: 1 }).ok, 'second use in the same turn must be blocked');
      goTo(s, 1, 1, 'combat');
      assert(use(s, 'necrotic-blast', { uid: sr.uid, amount: 1 }).ok, 'should be usable again in the next turn');
    });

    test('3. Once-per-battle abilities never reset during a battle', function () {
      var s = OBR.newBattle('nagash');
      var g = find(s, 'immortis-guard');
      OBR.setDestroyed(s, g.uid, true);
      goTo(s, 1, 0, 'hero');
      var n = find(s, 'nagash');
      assert(use(s, 'supreme-lord-undead', { uid: n.uid, targetUid: g.uid }).ok, 'first use should work');
      var h = find(s, 'gothizzar-harvester');
      OBR.setDestroyed(s, h.uid, true);
      goTo(s, 3, 0, 'hero');
      var r = use(s, 'supreme-lord-undead', { uid: n.uid, targetUid: h.uid });
      assert(!r.ok && /battle/.test(r.error), 'must stay used in round 3: ' + r.error);
    });

    test('4. Once-per-phase (Army) restrictions apply across duplicate units', function () {
      var s = OBR.newBattle('katakros');
      var mg = find(s, 'mortek-guard');
      var mg2 = OBR.duplicateUnit(s, mg.uid);
      goTo(s, 1, 1, 'combat'); // opponent's turn (I go first)
      assert(OBR.activePlayer(s) === 'opp', 'should be the opponent turn');
      assert(use(s, 'shields-of-the-legion', { uid: mg.uid }).ok, 'first Mortek Guard should use it');
      var r = use(s, 'shields-of-the-legion', { uid: mg2.uid });
      assert(!r.ok && /army/.test(r.error), 'the duplicate must be blocked: ' + r.error);
    });

    test('5. Multiple units can use Remorseless March independently', function () {
      var s = OBR.newBattle('katakros');
      s.rdp = 3; goTo(s, 1, 0, 'movement'); s.rdp = 3;
      assert(use(s, 'remorseless-march', { uid: find(s, 'mortek-guard').uid }).ok, 'unit 1');
      assert(use(s, 'remorseless-march', { uid: find(s, 'immortis-guard').uid }).ok, 'unit 2');
      assert(s.rdp === 1, 'RDP should be 1, got ' + s.rdp);
    });

    test('6. One unit cannot use Remorseless March and Impassive Retreat in the same phase', function () {
      var s = OBR.newBattle('katakros');
      goTo(s, 1, 0, 'movement'); s.rdp = 3;
      var u = find(s, 'mortek-guard');
      assert(use(s, 'remorseless-march', { uid: u.uid }).ok, 'march');
      var r = use(s, 'impassive-retreat', { uid: u.uid });
      assert(!r.ok && /Relentless/.test(r.error), 'retreat must be blocked: ' + r.error);
      assert(use(s, 'impassive-retreat', { uid: find(s, 'immortis-guard').uid }).ok, 'another unit can');
    });

    test("7. Katakros's fight-twice costs the target's Health per model", function () {
      var s = OBR.newBattle('katakros');
      goTo(s, 1, 0, 'combat'); s.rdp = 6;
      var k = find(s, 'katakros'), mg = find(s, 'mortek-guard'), st = find(s, 'necropolis-stalkers');
      OBR.reinforceUnit(s, mg.uid); // 20 models, Health 1
      assert(use(s, 'supreme-lord-legions', { uid: k.uid, targetUid: mg.uid }).ok, 'Mortek Guard target');
      assert(s.rdp === 5, '20 Mortek Guard with Health 1 must cost 1 RDP, rdp=' + s.rdp);
      OBR.updateUnit(s, st.uid, 'health', 5);
      assert(use(s, 'supreme-lord-legions', { uid: k.uid, targetUid: st.uid }).ok, 'Stalkers target');
      assert(s.rdp === 0, 'Health 5 must cost 5 RDP, rdp=' + s.rdp);
    });

    test('8. You Dare?! disables fight-twice for the rest of the battle round', function () {
      var s = OBR.newBattle('katakros');
      var k = find(s, 'katakros');
      s.units.filter(function (u) { return u !== k; }).slice(0, 6).forEach(function (u) { OBR.setDestroyed(s, u.uid, true); });
      goTo(s, 1, 0, 'turnStart');
      assert(OBR.youDareThreshold(s), 'threshold should be reached (6 of 11)');
      assert(use(s, 'you-dare', { uid: k.uid }).ok, 'You Dare?! should work');
      goTo(s, 1, 1, 'combat'); s.rdp = 5;
      var mg = find(s, 'mortis-reapers'); // still alive
      OBR.updateUnit(s, mg.uid, 'health', 1);
      var r = use(s, 'supreme-lord-legions', { uid: k.uid, targetUid: mg.uid });
      assert(!r.ok && /You Dare/.test(r.error), 'must be blocked this round: ' + r.error);
      goTo(s, 2, 0, 'combat'); s.rdp = 5;
      r = use(s, 'supreme-lord-legions', { uid: k.uid, targetUid: mg.uid });
      assert(r.ok, 'works again next round: ' + r.error);
    });

    test('9. Invocation of Nagash cannot target the same unit twice in a turn', function () {
      var s = OBR.newBattle('nagash');
      goTo(s, 1, 0, 'hero');
      var n = find(s, 'nagash'); n.wizard = 3;
      assert(use(s, 'invocation-of-nagash', { uid: n.uid, targetName: 'Gutrippaz', result: 'success' }).ok, 'first cast');
      var r = use(s, 'invocation-of-nagash', { uid: n.uid, targetName: 'gutrippaz ', result: 'success' });
      assert(!r.ok && /already/.test(r.error), 'same target must be blocked: ' + r.error);
      assert(use(s, 'invocation-of-nagash', { uid: n.uid, targetName: 'Orruks', result: 'fail' }).ok, 'another target is fine');
    });

    test("10. Nagash's casting modifier changes after a miscast", function () {
      var s = OBR.newBattle('nagash');
      goTo(s, 1, 0, 'hero');
      var n = find(s, 'nagash'); n.wizard = 3;
      assert(OBR.castingMod(s, n).total === 2, 'should be +2 before');
      use(s, 'drain-vitality', { uid: n.uid, targetName: 'X', result: 'miscast' });
      assert(OBR.castingMod(s, n).total === 0, 'should be +0 after a miscast, got ' + OBR.castingMod(s, n).total);
      goTo(s, 2, 0, 'hero');
      assert(OBR.castingMod(s, n).total === 2, 'back to +2 next turn');
    });

    test("11. Nagash's power level changes when Battle Damaged", function () {
      var s = OBR.newBattle('nagash');
      var n = find(s, 'nagash');
      assert(!OBR.powerLevel(n).damaged, 'not damaged at start');
      OBR.addDamage(s, n.uid, 10);
      var p = OBR.powerLevel(n);
      assert(p.damaged && p.value === 6, 'Wizard (9) Battle Damaged should give 6, got ' + p.text);
      assert(OBR.castLimit(n) === 6, 'only 6 spells per phase when Battle Damaged');
    });

    test('12. The Harvester becomes Empty after Repair Construct', function () {
      var s = OBR.newBattle('nagash'); OBR.addUnit(s, 'mortek-guard');
      goTo(s, 1, 0, 'hero');
      var h = find(s, 'gothizzar-harvester'), mg = find(s, 'mortek-guard');
      assert(h.full, 'the Harvester starts the battle Full');
      OBR.setFull(s, h.uid, false);
      assert(!use(s, 'repair-construct', { uid: h.uid, targetUid: mg.uid }).ok, 'blocked while Empty');
      OBR.setFull(s, h.uid, true);
      OBR.updateUnit(s, mg.uid, 'models', 5);
      assert(use(s, 'repair-construct', { uid: h.uid, targetUid: mg.uid }).ok, 'should work when Full');
      assert(!h.full, 'Harvester should be Empty');
      assert(mg.models === 8, 'Health 1 target gets 3 models back, has ' + mg.models);
    });

    test('13. Necrotic Blast gives RDP equal to the damage actually allocated', function () {
      var s = OBR.newBattle('katakros');
      goTo(s, 1, 0, 'combat'); s.rdp = 1;
      var r = use(s, 'necrotic-blast', { uid: find(s, 'mortisan-soulreaper').uid, amount: 4 });
      assert(r.ok && s.rdp === 5, 'RDP should be 5, got ' + s.rdp);
    });

    test('14. Returning to a previous phase does not reset ability usage', function () {
      var s = OBR.newBattle('katakros');
      goTo(s, 1, 0, 'hero');
      var k = find(s, 'katakros');
      assert(use(s, 'aviarch-spymaster', { uid: k.uid, targetName: 'X', result: 'success' }).ok, 'use');
      OBR.nextPhase(s); OBR.prevPhase(s);
      assert(s.phase === 'hero', 'back in hero phase');
      assert(!use(s, 'aviarch-spymaster', { uid: k.uid, targetName: 'Y', result: 'success' }).ok, 'still used');
    });

    test('15. Undo restores resources and usage restrictions', function () {
      var s = OBR.newBattle('katakros');
      goTo(s, 1, 0, 'movement'); s.rdp = 2;
      var u = find(s, 'mortek-guard');
      assert(use(s, 'remorseless-march', { uid: u.uid }).ok, 'use');
      assert(s.rdp === 1 && OBR.rdUsedThisPhase(s, u.uid), 'used');
      s = OBR.undo(s);
      u = find(s, 'mortek-guard');
      assert(s.rdp === 2, 'RDP restored, got ' + s.rdp);
      assert(!OBR.rdUsedThisPhase(s, u.uid) && OBR.activeEffects(s, u).length === 0, 'usage and effects removed');
      assert(use(s, 'impassive-retreat', { uid: u.uid }).ok, 'unit can use a Relentless ability again');
    });

    test('16. Closing and reopening keeps the battle progress', function () {
      var st = memoryStorage();
      var s = OBR.newBattle('katakros');
      goTo(s, 2, 1, 'charge'); s.rdp = 3; s.vp.me = 7;
      OBR.saveBattle(st, s);
      var back = OBR.loadBattle(st, OBR.currentProfile(st));
      assert(back.round === 2 && back.turn === 1 && back.phase === 'charge' && back.rdp === 3 && back.vp.me === 7, 'state reloaded');
    });

    test('17. Katakros and Nagash keep separate saved battles', function () {
      var st = memoryStorage();
      var a = OBR.newBattle('katakros'); a.vp.me = 4; OBR.saveBattle(st, a);
      var b = OBR.newBattle('nagash'); b.vp.me = 9; OBR.saveBattle(st, b);
      assert(OBR.loadBattle(st, 'katakros').vp.me === 4 && OBR.loadBattle(st, 'nagash').vp.me === 9, 'separate states');
      assert(OBR.currentProfile(st) === 'nagash', 'remembers the last army');
    });

    test('18. Reactions are offered in the right opponent phases', function () {
      var s = OBR.newBattle('katakros');
      goTo(s, 1, 1, 'combat');
      var ids = OBR.relevantAbilities(s).map(function (i) { return i.ab.id; });
      ['inviolate-legions', 'shields-of-the-legion', 'pitiless-assault', 'supreme-lord-legions'].forEach(function (id) { assert(ids.indexOf(id) >= 0, id + ' missing in opponent combat'); });
      assert(ids.indexOf('remorseless-march') < 0, 'Remorseless March must not show');
      goTo(s, 2, 0, 'combat');
      ids = OBR.relevantAbilities(s).map(function (i) { return i.ab.id; });
      assert(ids.indexOf('inviolate-legions') < 0, 'Inviolate Legions is for the opponent turn only');
      goTo(s, 2, 1, 'movement'); // opponent movement
      ids = OBR.relevantAbilities(s).map(function (i) { return i.ab.id; });
      assert(ids.indexOf('remorseless-march') < 0 && ids.indexOf('redeploy') >= 0, 'opponent movement: Redeploy yes, Remorseless March no');
      goTo(s, 3, 0, 'movement'); // my movement
      ids = OBR.relevantAbilities(s).map(function (i) { return i.ab.id; });
      assert(ids.indexOf('remorseless-march') >= 0 && ids.indexOf('redeploy') < 0, 'my movement: Remorseless March yes, Redeploy no');
      assert(OBR.reminders(s).length > 0, 'reminders shown in my movement');
    });

    test('19. Deathrider Wedge uses up the Fight activation', function () {
      var s = OBR.newBattle('katakros');
      goTo(s, 1, 0, 'combat');
      var d = find(s, 'kavalos-deathriders');
      OBR.setTurnFlag(s, d.uid, 'charged', true);
      assert(use(s, 'deathrider-wedge', { uid: d.uid, targetName: 'X' }).ok, 'wedge');
      assert(!OBR.recordFight(s, d.uid).ok, 'no normal Fight after the Wedge');
    });

    test('20. Temporary effects expire at the right time', function () {
      var s = OBR.newBattle('katakros');
      goTo(s, 1, 0, 'movement'); s.rdp = 1;
      var u = find(s, 'mortek-guard');
      use(s, 'remorseless-march', { uid: u.uid });
      assert(OBR.activeEffects(s, u).length === 2, 'two effects in movement');
      OBR.nextPhase(s);
      assert(OBR.activeEffects(s, u).length === 1, '+3" gone after the phase, Cannot Run stays');
      goTo(s, 1, 1, 'turnStart');
      assert(OBR.activeEffects(s, u).length === 0, 'Cannot Run gone next turn');
      // start of my next turn
      goTo(s, 1, 0 + 1, 'hero');
      OBR.addUnit(s, 'mortisan-ossifector'); OBR.addUnit(s, 'gothizzar-harvester');
      var o = find(s, 'mortisan-ossifector'), h = find(s, 'gothizzar-harvester');
      goTo(s, 2, 0, 'hero');
      assert(use(s, 'refined-creations', { uid: o.uid, targetUid: h.uid, result: 'success' }).ok, 'refined creations');
      goTo(s, 2, 1, 'combat');
      assert(OBR.activeEffects(s, h).length === 1, 'still active in the opponent turn');
      goTo(s, 3, 0, 'turnStart');
      assert(OBR.activeEffects(s, h).length === 0, 'gone at the start of my next turn');
      // fight twice gives Strike-last after the first fight
      goTo(s, 3, 0, 'combat'); s.rdp = 1;
      var k = find(s, 'katakros');
      use(s, 'supreme-lord-legions', { uid: k.uid, targetUid: u.uid });
      assert(OBR.recordFight(s, u.uid).ok && OBR.hasFlag(s, u, 'strikeLast'), 'Strike-last after first fight');
      assert(OBR.recordFight(s, u.uid).ok, 'second fight allowed');
      assert(!OBR.recordFight(s, u.uid).ok, 'no third fight');
    });

    test('21. Battle tactics: 1 per card per turn, top to bottom, VP added, completed ones blocked', function () {
      var s = OBR.newBattle('katakros');
      assert(s.setup.cards.length === 0, 'no card picked at first');
      assert(OBR.toggleCard(s, 'smokescreen').ok && OBR.toggleCard(s, 'siege-of-ashes').ok, 'pick 2 cards');
      assert(!OBR.toggleCard(s, 'blazing-onslaught').ok, 'a 3rd card is refused');
      OBR.finishSetup(s);
      goTo(s, 1, 0, 'turnStart');
      var r = OBR.pickTactic(s, 'feign-weakness');
      assert(!r.ok && /Keep the Enemy Close/.test(r.error), 'Strike locked until Affray is done: ' + r.error);
      assert(OBR.pickTactic(s, 'keep-the-enemy-close').ok, 'pick Affray of Smokescreen');
      assert(!OBR.pickTactic(s, 'execute-the-plan').ok, 'only one per card');
      assert(OBR.pickTactic(s, 'form-a-wall').ok, 'one from another card too');
      assert(OBR.tacticsThisTurn(s).length === 2, 'two tactics this turn');
      assert(OBR.dropTactic(s, 'form-a-wall').ok && OBR.pickTactic(s, 'form-a-wall').ok, 'can change one before checking');
      goTo(s, 1, 0, 'endTurn');
      assert(OBR.resolveTactic(s, true, 'keep-the-enemy-close').ok && s.vp.me === 5, 'VP should be 5, got ' + s.vp.me);
      assert(OBR.resolveTactic(s, true, 'form-a-wall').ok && s.vp.me === 10, 'VP should be 10, got ' + s.vp.me);
      goTo(s, 1, 1, 'turnStart');
      assert(!OBR.pickTactic(s, 'feign-weakness').ok, 'not in the opponent turn');
      goTo(s, 2, 0, 'turnStart');
      assert(!OBR.pickTactic(s, 'keep-the-enemy-close').ok, 'completed tactic blocked');
      assert(OBR.pickTactic(s, 'feign-weakness').ok, 'Strike unlocked after Affray');
      goTo(s, 2, 0, 'endTurn');
      OBR.resolveTactic(s, false, 'feign-weakness');
      assert(s.vp.me === 10, 'failed tactic gives no VP');
      var s2 = OBR.undo(JSON.parse(JSON.stringify(s)));
      assert(OBR.tacticThisTurn(s2).result === null, 'undo un-checks the tactic');
      goTo(s, 3, 0, 'turnStart');
      assert(!OBR.pickTactic(s, 'execute-the-plan').ok, 'Domination still locked: Strike failed');
    });

    test('22. Tactic cards not in play cannot be picked', function () {
      var s = OBR.newBattle('nagash');
      OBR.toggleCard(s, 'siege-of-ashes'); OBR.finishSetup(s);
      goTo(s, 1, 0, 'hero');
      var r = OBR.pickTactic(s, 'feign-weakness');
      assert(!r.ok && /not in play/.test(r.error), r.error);
    });

    test('23. Manifestation abilities show only while on the battlefield; Nightmare Predator can reform', function () {
      var s = OBR.newBattle('nagash'); OBR.finishSetup(s);
      goTo(s, 1, 0, 'hero');
      var ids = function () { return OBR.relevantAbilities(s).map(function (i) { return i.ab.id; }); };
      assert(ids().indexOf('no-escape') < 0, 'No Escape hidden before summoning');
      var nag = s.units.filter(function (u) { return u.unitId === 'nagash'; })[0];
      assert(nag.health === 18 && nag.wizard === 9, 'Nagash stats from rules');
      assert(OBR.summonManifestation(s, 'bone-tithe-shrieker', nag.uid, 'success').ok, 'summon');
      assert(ids().indexOf('no-escape') >= 0, 'No Escape shown once summoned');
      assert(OBR.summonManifestation(s, 'nightmare-predator', nag.uid, 'success').ok, 'summon predator');
      goTo(s, 1, 0, 'combat');
      OBR.removeManifestation(s, 'nightmare-predator', 'destroyed');
      assert(!OBR.canReform(s, 'nightmare-predator'), 'not before end of turn');
      goTo(s, 1, 0, 'endTurn');
      assert(OBR.canReform(s, 'nightmare-predator'), 'can reform at end of turn');
      OBR.reformManifestation(s, 'nightmare-predator', true);
      assert(s.manifestations['nightmare-predator'].onField, 'back on the battlefield');
      assert(!OBR.canReform(s, 'nightmare-predator'), 'only once');
    });

    test('24. Two practice armies: 15 units, Triaxes 20 and Draconith added, Immortis Guard 3 + 3, Mortek Guard 20', function () {
      var k = OBR.newBattle('katakros'), n = OBR.newBattle('nagash');
      assert(k.units.length + n.units.length === 15, 'expected 15 units in total, got ' + (k.units.length + n.units.length));
      assert(find(k, 'immortis-guard').startModels === 3 && find(n, 'immortis-guard').startModels === 3, 'Immortis Guard 3 + 3');
      assert(find(k, 'mortek-guard').startModels === 20, 'Mortek Guard reinforced to 20');
      assert(find(k, 'mortek-triaxes').startModels === 20, 'Mortek Triaxes reinforced to 20');
      assert(find(n, 'revenant-draconith'), 'Revenant Draconith in the Nagash army');
      var pts = function (id) { return RULES.profiles[id].units.reduce(function (t, u) { return t + u.points; }, 0); };
      assert(pts('katakros') + pts('nagash') === 3310, 'total 3310');
      assert(Math.abs(pts('katakros') - pts('nagash')) <= 50, 'armies within 50 points');
    });

    test('25. Practice mode: both armies on one turn track, mirrored turns, shared undo', function () {
      var P = OBR.newPractice();
      var k = function () { return P.sides.katakros; }, n = function () { return P.sides.nagash; };
      assert(OBR.activePlayer(k()) === 'me' && OBR.activePlayer(n()) === 'opp', 'mirrored at start');
      OBR.practicePush(P, 'first'); OBR.practiceNav(P, 'first', 'nagash');
      assert(OBR.activePlayer(n()) === 'me' && OBR.activePlayer(k()) === 'opp' && P.view === 'nagash', 'Nagash goes first and is shown');
      for (var i = 0; i < 9; i++) OBR.practiceNav(P, 'next');
      assert(k().round === 1 && k().turn === 1 && n().turn === 1 && k().phase === n().phase, 'same position on both sides');
      assert(OBR.activePlayer(k()) === 'me' && P.view === 'katakros', 'second turn is Katakros, view switched');
      OBR.practicePush(P, 'vp'); OBR.adjust(k(), 'vpMe', 5); OBR.practiceSync(P);
      assert(n().vp.opp === 5, 'opponent VP comes from the other army');
      OBR.practicePush(P, 'destroy'); OBR.setDestroyed(n(), find(n(), 'immortis-guard').uid, true); OBR.practiceSync(P);
      assert(k().enemyDestroyed === 1, 'enemy destroyed counted from the other army');
      OBR.practiceUndo(P);
      assert(k().enemyDestroyed === 0 && !find(n(), 'immortis-guard').destroyed, 'undo restores both armies');
      for (var j = 0; j < 10; j++) OBR.practiceNav(P, 'next');
      assert(k().round === 2 && n().round === 2 && k().rdp === 0 && n().rdp === 0, 'round 2 on both, RDP reset');
    });

    test('26. A miscast stops a Wizard casting for the turn, except Nagash (Staff of Power)', function () {
      var s = OBR.newBattle('nagash'); OBR.finishSetup(s);
      goTo(s, 1, 0, 'hero');
      var o = find(s, 'mortisan-ossifector'), n = find(s, 'nagash');
      OBR.setMiscast(s, o.uid, true); OBR.setMiscast(s, n.uid, true);
      assert(!OBR.availability(s, OBR.getAbility('drain-vitality'), o.uid).ok, 'Ossifector blocked after a miscast');
      assert(OBR.availability(s, OBR.getAbility('drain-vitality'), n.uid).ok, 'Nagash can still cast');
      assert(!OBR.summonManifestation(s, 'nightmare-predator', o.uid, 'success').ok, 'Ossifector cannot summon after a miscast');
    });

    test('27. Magical Intervention unlocks one spell or summon in the opponent Hero Phase', function () {
      var s = OBR.newBattle('nagash'); OBR.finishSetup(s);
      goTo(s, 1, 1, 'hero'); s.cp = 2;
      var o = find(s, 'mortisan-ossifector'), drain = OBR.getAbility('drain-vitality');
      var ids = function () { return OBR.relevantAbilities(s).map(function (i) { return i.ab.id; }); };
      assert(ids().indexOf('drain-vitality') < 0, 'no spells in the opponent Hero Phase without it');
      assert(!OBR.summonManifestation(s, 'soulstealer-carrion', o.uid, 'success').ok, 'no summon without it');
      assert(use(s, 'magical-intervention', { targetUid: o.uid }).ok, 'Magical Intervention used');
      assert(s.cp === 1, '1 CP spent');
      assert(ids().indexOf('drain-vitality') >= 0, 'spells unlocked');
      assert(OBR.castingMod(s, o).total === -1, '-1 to cast');
      assert(use(s, 'drain-vitality', { uid: o.uid, targetName: 'Enemy', result: 'success' }).ok, 'cast the spell');
      assert(ids().indexOf('drain-vitality') < 0, 'only one spell');
    });

    test('28. Move values: Nagash 10", Remorseless March adds 3" for the phase', function () {
      var s = OBR.newBattle('nagash'); OBR.finishSetup(s);
      var n = find(s, 'nagash');
      assert(OBR.moveOf(s, n).total === 10, 'Nagash moves 10"');
      goTo(s, 1, 0, 'movement'); s.rdp = 1;
      assert(use(s, 'remorseless-march', { uid: n.uid }).ok, 'Remorseless March');
      assert(OBR.moveOf(s, n).total === 13, '13" this phase');
      OBR.nextPhase(s);
      assert(OBR.moveOf(s, n).total === 10, 'back to 10" after the phase');
    });

    test('29. Weapons: Katakros profiles, You Dare?! +5 attacks Inda-Khaat, Pitiless Assault +1 to wound', function () {
      var s = OBR.newBattle('katakros');
      var k = find(s, 'katakros');
      var ws = OBR.weaponsOf(s, k, false);
      assert(ws.length === 3 && ws[0].name === 'Inda-Khaat' && ws[0].a === 3, '3 weapons, Inda-Khaat 3 attacks');
      assert(OBR.weaponsOf(s, k, true).length === 0, 'no ranged weapons');
      s.units.filter(function (u) { return u !== k; }).slice(0, 6).forEach(function (u) { OBR.setDestroyed(s, u.uid, true); });
      goTo(s, 1, 0, 'turnStart');
      assert(use(s, 'you-dare', { uid: k.uid }).ok, 'You Dare?!');
      goTo(s, 1, 0, 'combat'); s.rdp = 5;
      assert(use(s, 'pitiless-assault', { uid: k.uid }).ok, 'Pitiless Assault');
      ws = OBR.weaponsOf(s, k, false);
      assert(ws[0].a === 8 && ws[0].w === '2+', 'Inda-Khaat 8 attacks, wound 2+: ' + ws[0].a + ' ' + ws[0].w);
      assert(ws[1].a === 10 && ws[1].w === '3+', 'Retinue Blades only +1 to wound');
      var m = find(s, 'mortek-guard');
      assert(m.move === 4 && OBR.unitDef('mortek-guard').save === '4+', 'Mortek Guard Move 4, Save 4+');
      assert(find(s, 'mortisan-boneshaper').health === 5, 'Mortisans have Health 5');
      var s3 = OBR.newBattle('katakros'); OBR.finishSetup(s3); goTo(s3, 1, 0, 'combat'); s3.rdp = 5;
      var kv = find(s3, 'kavalos-deathriders');
      assert(use(s3, 'pitiless-assault', { uid: kv.uid }).ok, 'Pitiless Assault on Kavalos');
      var kw = OBR.weaponsOf(s3, kv, false);
      assert(kw.length === 2 && kw[0].w === '3+' && kw[1].w === '3+', 'blades get +1 to wound, the Companion steed does not: ' + kw[0].w + ' ' + kw[1].w);
    });

    test('30. Core commands: All-out Attack +1 to hit also on Companion weapons; Power Through at the end of the turn', function () {
      var s = OBR.newBattle('katakros'); OBR.finishSetup(s);
      goTo(s, 1, 0, 'combat'); s.cp = 3;
      var kv = find(s, 'kavalos-deathriders');
      assert(use(s, 'all-out-attack', { uid: kv.uid }).ok, 'All-out Attack');
      var kw = OBR.weaponsOf(s, kv, false);
      assert(kw[0].hit === '2+' && kw[1].hit === '4+', 'blades 2+, steed 4+: ' + kw[0].hit + ' ' + kw[1].hit);
      goTo(s, 1, 0, 'endTurn');
      var ids = OBR.relevantAbilities(s).map(function (i) { return i.ab.id; });
      assert(ids.indexOf('power-through') >= 0, 'Power Through offered at the end of the turn');
    });

    test('31. Unit sizes and enhancements: Reapers 5, refinement adds Crit, artefact unique in the army', function () {
      var s = OBR.newBattle('katakros'); OBR.finishSetup(s);
      var rp = find(s, 'mortis-reapers');
      assert(rp.startModels === 5, 'Mortis Reapers start with 5, has ' + rp.startModels);
      var old = OBR.newBattle('katakros'); var orp = find(old, 'mortis-reapers'); orp.startModels = 3; orp.models = 3; delete orp.enhancements;
      OBR.migrate(old);
      assert(orp.startModels === 5 && orp.models === 5 && Array.isArray(orp.enhancements), 'old save migrated to 5 Reapers');
      var kv = find(s, 'kavalos-deathriders');
      assert(OBR.enhancementGroupsFor(kv).length === 1, 'non-Hero: refinement only');
      OBR.setEnhancement(s, kv.uid, 'refinement', 'perpetually-empowered-weapons');
      var kw = OBR.weaponsOf(s, kv, false);
      assert(kw[0].tags.indexOf('Crit (2 Hits)') >= 0 && kw[1].tags.indexOf('Crit (2 Hits)') >= 0, 'blades and steed have Crit');
      var bs = find(s, 'mortisan-boneshaper'), sr = find(s, 'mortisan-soulreaper');
      assert(OBR.enhancementGroupsFor(bs).length === 2, 'Hero: trait + artefact');
      OBR.setEnhancement(s, bs.uid, 'artefact', 'scarabaean-cloak');
      OBR.setEnhancement(s, sr.uid, 'artefact', 'scarabaean-cloak');
      assert(bs.enhancements.length === 0 && sr.enhancements[0] === 'scarabaean-cloak', 'an artefact moves to the new bearer');
      goTo(s, 1, 0, 'movement');
      var ins = OBR.relevantAbilities(s).filter(function (i) { return i.ab.id === 'scarabaean-cloak'; });
      assert(ins.length === 1 && ins[0].uid === sr.uid, 'Scarabaean Cloak offered for the Soulreaper only');
    });

    test('32. Command points: 4 per round, 5 for the underdog (fewer victory points)', function () {
      var s = OBR.newBattle('katakros'); OBR.finishSetup(s);
      assert(s.cp === 4, 'round 1: 4 CP, has ' + s.cp);
      s.vp.me = 2; s.vp.opp = 5;
      goTo(s, 2, 0, 'roundStart');
      assert(s.cp === 5, 'underdog gets 5 CP, has ' + s.cp);
      s.vp.me = 8;
      goTo(s, 3, 0, 'roundStart');
      assert(s.cp === 4, 'leading: back to 4 CP, has ' + s.cp);
    });

    test('33. Army lists: points, reinforced, enhancements, saved, battle and practice from lists', function () {
      var mem = {}, st = { getItem: function (k) { return k in mem ? mem[k] : null; }, setItem: function (k, v) { mem[k] = String(v); } };
      var l = OBR.newList('Test', 2000);
      OBR.listAddUnit(l, 'katakros'); OBR.listAddUnit(l, 'mortek-guard'); OBR.listAddUnit(l, 'mortisan-boneshaper');
      l.units[1].reinforced = true;
      assert(!OBR.canReinforce('katakros') && OBR.canReinforce('mortek-guard'), 'heroes cannot be reinforced');
      OBR.listSetEnhancement(l, 2, 'trait', 'imperious-will');
      OBR.listSetEnhancement(l, 1, 'refinement', 'elongated-tibias');
      assert(OBR.listPoints(l) === 450 + 200 + 140 + 20 + 10, 'points 820, got ' + OBR.listPoints(l));
      OBR.saveLists(st, [l]);
      var back = OBR.loadLists(st)[0];
      assert(back.name === 'Test' && back.units.length === 3, 'list saved and loaded');
      var s = OBR.battleFromList('katakros', back);
      var mg = find(s, 'mortek-guard');
      assert(mg.startModels === 20 && mg.reinforced && mg.enhancements[0] === 'elongated-tibias', 'Mortek 20 with the refinement');
      assert(s.listName === 'Test' && s.units.length === 3, 'battle uses the list');
      var l2 = OBR.newList('Other'); OBR.listAddUnit(l2, 'nagash');
      var P = OBR.practiceFromLists(back, l2);
      assert(P.sides.katakros.listName === 'Test' && P.sides.nagash.units[0].unitId === 'nagash', 'practice from two lists');
      var fb = OBR.listFromBattle(OBR.newBattle('katakros'), 'From battle');
      assert(OBR.listPoints(fb) === 1680, 'Katakros army list is 1680 pts, got ' + OBR.listPoints(fb));
    });

    test('34. Damage pool: 9 damage on Immortis Guard (Health 4) slays 2, 1 damage stays on the next one', function () {
      var s = OBR.newBattle('katakros'); OBR.finishSetup(s);
      var ig = find(s, 'immortis-guard');
      assert(OBR.healthLeft(ig) === 12, 'health left 12, got ' + OBR.healthLeft(ig));
      var res = OBR.addDamage(s, ig.uid, 9, true);
      assert(res.slain === 2 && res.left === 1 && ig.damage === 1 && OBR.healthLeft(ig) === 3, 'slain ' + res.slain + ', left ' + res.left + ', dmg ' + ig.damage);
      res = OBR.addDamage(s, ig.uid, 5, true);
      assert(res.destroyed && ig.destroyed, 'extra damage destroys the unit');
    });

    test('35. New units: Triaxes and Draconith in a list; Draconic Claws go to 5 attacks when Battle Damaged', function () {
      var l = OBR.newList('Test'); OBR.listAddUnit(l, 'mortek-triaxes'); OBR.listAddUnit(l, 'revenant-draconith');
      assert(OBR.canReinforce('mortek-triaxes') && !OBR.canReinforce('revenant-draconith'), 'reinforce rules');
      var s = OBR.battleFromList('katakros', l), tx = find(s, 'mortek-triaxes'), dr = find(s, 'revenant-draconith');
      assert(tx && tx.models === 10 && dr && dr.health === 16, 'units created');
      assert(OBR.weaponsOf(s, tx, true)[0].name === 'Osseous Bow', 'Triaxes bow is ranged');
      var claws = function () { return OBR.weaponsOf(s, dr, false).filter(function (w) { return w.name === 'Draconic Claws'; })[0]; };
      assert(claws().a === 7, 'claws 7 attacks');
      OBR.addDamage(s, dr.uid, 10);
      assert(claws().a === 5, 'claws 5 attacks when damaged, got ' + claws().a);
    });

    test('36. Damage pool on a manifestation: Shrieker (Health 7) keeps 3 damage, then is destroyed', function () {
      var s = OBR.newBattle('nagash'); OBR.finishSetup(s);
      goTo(s, 1, 0, 'hero');
      var nag = find(s, 'nagash');
      assert(OBR.summonManifestation(s, 'bone-tithe-shrieker', nag.uid, 'success').ok, 'summon');
      var r = OBR.damageManifestation(s, 'bone-tithe-shrieker', 3);
      assert(!r.destroyed && r.left === 4, 'left ' + r.left);
      r = OBR.damageManifestation(s, 'bone-tithe-shrieker', 5);
      var m = s.manifestations['bone-tithe-shrieker'];
      assert(r.destroyed && !m.onField && m.status === 'destroyed', 'destroyed');
    });

    test('37. Tips about a unit (Harvester) only show when that unit is in the army', function () {
      var s = OBR.newBattle('katakros'); OBR.finishSetup(s);
      goTo(s, 1, 0, 'hero');
      var harvTip = function () { return OBR.reminders(s).some(function (x) { return /Harvester/.test(x.text); }); };
      assert(!harvTip(), 'no Harvester tip without a Harvester');
      OBR.addUnit(s, 'gothizzar-harvester');
      assert(harvTip(), 'Harvester tip once a Harvester is in the army');
    });

    test('38. A destroyed unit: its abilities and the tips about it disappear in every phase', function () {
      var s = OBR.newBattle('katakros'); OBR.finishSetup(s);
      var mg = find(s, 'mortek-guard');
      OBR.addDamage(s, mg.uid, 999);
      assert(mg.destroyed, 'Mortek Guard destroyed');
      var guard = 0;
      while (s.round === 1 && guard++ < 100) {
        assert(!OBR.relevantAbilities(s).some(function (i) { return i.ab.id === 'shields-of-the-legion'; }), 'Shields of the Legion still shown in ' + s.phase);
        assert(!OBR.reminders(s).some(function (x) { return /Mortek Guard|Shields of the Legion/.test(x.text); }), 'Mortek Guard tip still shown in ' + s.phase);
        OBR.nextPhase(s);
      }
    });

    test('39. Rally: points heal the wounded model, then bring back slain models', function () {
      var s = OBR.newBattle('katakros'); OBR.finishSetup(s);
      goTo(s, 1, 0, 'hero');
      var mg = find(s, 'mortek-guard'); mg.health = 1;
      OBR.addDamage(s, mg.uid, 3);
      var before = mg.models;
      assert(!use(s, 'rally', { uid: mg.uid }).ok, 'needs the rally points');
      var r = use(s, 'rally', { uid: mg.uid, amount: 2 });
      assert(r.ok, r.error);
      assert(mg.models === before + 2, 'two models back, got ' + (mg.models - before));
      s = OBR.newBattle('katakros'); OBR.finishSetup(s); goTo(s, 1, 0, 'hero');
      var h = OBR.addUnit(s, 'gothizzar-harvester'); h.health = 10; OBR.addDamage(s, h.uid, 5); s.cp = 5;
      assert(use(s, 'rally', { uid: h.uid, amount: 4 }).ok, 'rally the Harvester');
      assert(h.damage === 1, 'Harvester healed 4, damage left ' + h.damage);
    });

    test('40. Power Through needs the unit that charged and the D3 damage; Death Incarnate can be rolled at the end of the turn', function () {
      var s = OBR.newBattle('katakros'); OBR.finishSetup(s);
      goTo(s, 1, 0, 'endTurn');
      var kav = find(s, 'kavalos-deathriders');
      assert(!use(s, 'power-through', { amount: 2 }).ok, 'needs the unit');
      assert(!use(s, 'power-through', { uid: kav.uid }).ok, 'needs the damage');
      var r = use(s, 'power-through', { uid: kav.uid, amount: 2, targetName: 'Gutrippaz' });
      assert(r.ok && /2 mortal damage/.test(r.text), r.error || r.text);
      s = OBR.newBattle('katakros'); OBR.finishSetup(s); goTo(s, 1, 0, 'hero');
      var w = OBR.aliveUnits(s).filter(OBR.isWizard)[0];
      assert(OBR.summonManifestation(s, 'nightmare-predator', w.uid, 'success').ok, 'summoned');
      OBR.damageManifestation(s, 'nightmare-predator', 7);
      goTo(s, 1, 0, 'endTurn');
      assert(OBR.canReform(s, 'nightmare-predator'), 'Death Incarnate offered at the end of the turn');
      OBR.reformManifestation(s, 'nightmare-predator', true);
      assert(s.manifestations['nightmare-predator'].onField, 'back on the battlefield');
    });

    test('41. At the Double: the unit that Runs gets Move + 6 for this phase', function () {
      var s = OBR.newBattle('katakros'); OBR.finishSetup(s);
      goTo(s, 1, 0, 'movement');
      var mg = find(s, 'mortek-guard'), base = OBR.moveOf(s, mg).total;
      assert(!use(s, 'at-the-double', {}).ok, 'needs the unit');
      var r = use(s, 'at-the-double', { uid: mg.uid });
      assert(r.ok, r.error);
      assert(OBR.moveOf(s, mg).total === base + 6, 'Move + 6, got ' + OBR.moveOf(s, mg).total);
      OBR.nextPhase(s);
      assert(OBR.moveOf(s, mg).total === base, 'back to normal after the phase');
    });

    test('42. Empower Nadirite Weapons: a 2nd cast on the same unit gives crit on 5+, a 3rd is refused', function () {
      var s = OBR.newBattle('katakros'); OBR.finishSetup(s);
      goTo(s, 1, 0, 'hero');
      var wiz = OBR.aliveUnits(s).filter(OBR.isWizard), mg = find(s, 'mortek-guard');
      var r = use(s, 'empower-nadirite-weapons', { uid: wiz[0].uid, targetUid: mg.uid, result: 'success' });
      assert(r.ok, r.error);
      var ab = OBR.getAbility('empower-nadirite-weapons');
      assert(OBR.targetChoices(s, ab, wiz[1].uid).indexOf(mg) >= 0, 'Mortek Guard can be picked a 2nd time');
      var r2 = use(s, 'empower-nadirite-weapons', { uid: wiz[1].uid, targetUid: mg.uid, result: 'success' });
      assert(r2.ok && /5+/.test(r2.text), r2.error || r2.text);
      assert(OBR.activeEffects(s, mg).some(function (e) { return /5+/.test(e.name); }), 'crit on 5+ effect on the unit');
      assert(OBR.targetChoices(s, ab, wiz[0].uid).indexOf(mg) < 0, 'no 3rd time');
    });

    test('43. Redeploy can be used by a manifestation (its name goes in the log)', function () {
      var s = OBR.newBattle('katakros'); OBR.finishSetup(s);
      goTo(s, 1, 1, 'movement');
      var r = use(s, 'redeploy', { actorName: 'Nightmare Predator' });
      assert(r.ok && /Nightmare Predator/.test(r.text), r.error || r.text);
    });

    test('44. Primary mission and tactics VP are counted apart and add up to the total', function () {
      var s = OBR.newBattle('katakros'); OBR.finishSetup(s);
      goTo(s, 1, 0, 'endTurn');
      assert(OBR.togglePrimary(s, 'one').ok && OBR.togglePrimary(s, 'two').ok, 'tick two items');
      assert(s.vpPrimary === 2 && s.vp.me === 2, 'primary 2, total 2');
      OBR.togglePrimary(s, 'two');
      assert(s.vpPrimary === 1 && s.vp.me === 1, 'untick gives the point back');
      OBR.adjust(s, 'vpTactics', 5);
      assert(s.vpTactics === 5 && s.vp.me === 6, 'tactics 5, total 6');
      OBR.adjust(s, 'vpPrimary', -3);
      assert(s.vpPrimary === 0 && s.vp.me === 5, 'primary never below 0');
    });

    test('45. Banish: each Wizard can try once per phase', function () {
      var s = OBR.newBattle('katakros'); OBR.finishSetup(s);
      goTo(s, 1, 0, 'hero');
      var wiz = OBR.aliveUnits(s).filter(OBR.isWizard);
      var r1 = use(s, 'banish-manifestation', { uid: wiz[0].uid, targetName: 'Purple Sun', result: 'fail' });
      assert(r1.ok, r1.error);
      assert(!use(s, 'banish-manifestation', { uid: wiz[0].uid, targetName: 'Purple Sun', result: 'fail' }).ok, 'same Wizard twice is refused');
      var r2 = use(s, 'banish-manifestation', { uid: wiz[1].uid, targetName: 'Purple Sun', result: 'success' });
      assert(r2.ok, r2.error);
    });

    test('46. Covering Fire can be used by a shooting manifestation', function () {
      var s = OBR.newBattle('katakros'); OBR.finishSetup(s);
      goTo(s, 1, 1, 'charge');
      var r = use(s, 'covering-fire', { actorName: 'Bone-tithe Shrieker' });
      assert(r.ok && /Shrieker/.test(r.text), r.error || r.text);
    });

    test('47. Formations: Unfaltering Pace, Nadirite Wedge and Silent Empire only with their formation', function () {
      var s = OBR.newBattle('katakros'); OBR.finishSetup(s);
      goTo(s, 1, 0, 'movement');
      var mg = find(s, 'mortek-guard');
      assert(!use(s, 'unfaltering-pace', { uid: mg.uid }).ok, 'refused without the formation');
      s.settings.formation = 'remorseless-conquerors';
      var r = use(s, 'unfaltering-pace', { uid: mg.uid });
      assert(r.ok, r.error);
      s = OBR.newBattle('katakros'); OBR.finishSetup(s); s.settings.formation = 'ruthless-legion';
      goTo(s, 1, 0, 'combat');
      assert(!use(s, 'nadirite-wedge', { result: 'success' }).ok, 'needs the unit that charged');
      r = use(s, 'nadirite-wedge', { uid: mg.uid, result: 'success' });
      assert(r.ok, r.error);
      assert(!use(s, 'nadirite-wedge', { uid: mg.uid, result: 'success' }).ok, 'once per turn');
      s = OBR.newBattle('katakros'); OBR.finishSetup(s); s.settings.formation = 'inevitable-empire';
      goTo(s, 1, 0, 'hero');
      r = use(s, 'silent-empire', { targetName: 'Gutrippaz', result: 'success' });
      assert(r.ok, r.error);
    });

    test('48. Army points follow the units added, reinforced and removed', function () {
      var s = OBR.newBattle('katakros'); OBR.finishSetup(s);
      var base = OBR.armyPoints(s);
      assert(base === 1680, 'Katakros army is 1680 pts, got ' + base);
      var u = OBR.addUnit(s, 'mortek-guard');
      assert(OBR.armyPoints(s) === base + 100, 'added Mortek Guard: ' + OBR.armyPoints(s));
      OBR.reinforceUnit(s, u.uid);
      assert(OBR.armyPoints(s) === base + 200, 'reinforced: ' + OBR.armyPoints(s));
      OBR.removeUnit(s, u.uid);
      assert(OBR.armyPoints(s) === base, 'removed: ' + OBR.armyPoints(s));
    });

    test('49. Deathless Monstrosity heals 3 on the Revenant Draconith, once per turn', function () {
      var s = OBR.newBattle('katakros'); OBR.finishSetup(s);
      var d = OBR.addUnit(s, 'revenant-draconith');
      goTo(s, 1, 0, 'hero');
      d.damage = 5;
      var r = use(s, 'deathless-monstrosity', { uid: d.uid });
      assert(r.ok, r.error);
      assert(d.damage === 2, '5 - 3 = 2, got ' + d.damage);
      assert(!use(s, 'deathless-monstrosity', { uid: d.uid }).ok, 'once per turn');
    });

    test('50. Banish uses one of the Wizard casts (Core Rules 7.2)', function () {
      var s = OBR.newBattle('katakros'); OBR.finishSetup(s);
      goTo(s, 1, 0, 'hero');
      var w = OBR.aliveUnits(s).filter(function (u) { return OBR.isWizard(u) && OBR.castLimit(u) === 1; })[0];
      assert(w, 'a Wizard with 1 cast');
      var r = use(s, 'banish-manifestation', { uid: w.uid, targetName: 'Purple Sun', result: 'fail' });
      assert(r.ok, r.error);
      var av = OBR.availability(s, OBR.getAbility('empower-nadirite-weapons'), w.uid);
      assert(!av.ok, 'no cast left for a spell after banishing');
    });

    test('51. Legion Quartermaster: Rally with 9 dice near the Boneshaper, non-Hero only', function () {
      var s = OBR.newBattle('katakros'); OBR.finishSetup(s);
      goTo(s, 1, 0, 'hero');
      assert(find(s, 'mortisan-boneshaper'), 'the Katakros army has a Boneshaper');
      var mg = find(s, 'mortek-guard'); mg.models = 2;
      assert(!use(s, 'rally', { uid: mg.uid, amount: 8 }).ok, '8 points refused without the Boneshaper box');
      var hero = OBR.aliveUnits(s).filter(OBR.isHero)[0];
      assert(!use(s, 'rally', { uid: hero.uid, amount: 8, quartermaster: true }).ok, 'refused for a Hero');
      var r = use(s, 'rally', { uid: mg.uid, amount: 8, quartermaster: true });
      assert(r.ok, r.error);
      assert(mg.models === 10, '8 models back, got ' + mg.models);
    });

    test('52. Double turn: no battle tactic that turn, back next turn', function () {
      var s = OBR.newBattle('katakros'); OBR.toggleCard(s, 'siege-of-ashes'); OBR.finishSetup(s);
      OBR.setFirst(s, 'opp');
      goTo(s, 2, 0, 'roundStart');
      OBR.setFirst(s, 'me');
      assert(OBR.isDoubleTurn(s), 'this is a double turn');
      goTo(s, 2, 0, 'turnStart');
      var tid = OBR.tacticCards(s)[0].tactics[0].id;
      assert(!OBR.pickTactic(s, tid).ok, 'refused in the double turn');
      goTo(s, 3, 0, 'roundStart');
      OBR.setFirst(s, 'me');
      goTo(s, 3, 0, 'turnStart');
      assert(!OBR.isDoubleTurn(s), 'not a double turn any more');
      var r = OBR.pickTactic(s, tid);
      assert(r.ok, r.error);
    });

    test('53. Soulweb Gem: a Hero destroyed this turn comes back with 1 Health', function () {
      var s = OBR.newBattle('katakros'); OBR.finishSetup(s);
      var hero = OBR.aliveUnits(s).filter(OBR.isHero)[0];
      hero.enhancements.push('soulweb-gem');
      goTo(s, 1, 0, 'combat');
      OBR.addDamage(s, hero.uid, hero.health);
      assert(hero.destroyed, 'the Hero is destroyed');
      goTo(s, 1, 0, 'endTurn');
      var r = use(s, 'soulweb-gem', { uid: hero.uid });
      assert(r.ok, r.error);
      assert(!hero.destroyed && hero.models === 1, 'the Hero is back');
      assert(hero.health - hero.damage === 1, '1 Health left');
      assert(!use(s, 'soulweb-gem', { uid: hero.uid }).ok, 'once per battle');
    });

    test('54. Place of Power: +1 casting, Banish for a non-Wizard Hero, D3 on a 1', function () {
      var s = OBR.newBattle('katakros'); OBR.finishSetup(s);
      goTo(s, 1, 0, 'turnStart');
      var wiz = OBR.aliveUnits(s).filter(OBR.isWizard)[0];
      var hero = OBR.aliveUnits(s).filter(function (u) { return OBR.isHero(u) && !OBR.isWizard(u); })[0];
      assert(!use(s, 'activate-place-of-power', { uid: hero.uid, result: 'success', choice: 'cast' }).ok, '+1 casting refused for a non-Wizard');
      var r = use(s, 'activate-place-of-power', { uid: hero.uid, result: 'success', choice: 'banish' });
      assert(r.ok, r.error);
      assert(OBR.asWizard(s, hero), 'the Hero can banish this turn');
      assert(OBR.actorChoices(s, OBR.getAbility('banish-manifestation')).indexOf(hero) >= 0, 'listed for Banish');
      assert(!use(s, 'activate-place-of-power', { uid: wiz.uid, result: 'success', choice: 'cast' }).ok, 'once per turn (army)');
      goTo(s, 1, 1, 'turnStart');
      var before = OBR.castingMod(s, wiz).total;
      r = use(s, 'activate-place-of-power', { uid: wiz.uid, result: 'success', choice: 'cast' });
      assert(r.ok, r.error);
      assert(OBR.castingMod(s, wiz).total === before + 1, '+1 to casting');
      goTo(s, 2, 0, 'turnStart');
      var d0 = wiz.damage;
      r = use(s, 'activate-place-of-power', { uid: wiz.uid, result: 'fail', amount: 2 });
      assert(r.ok, r.error);
      assert(wiz.damage === d0 + 2, '2 mortal damage on a 1');
    });

    test('55. An old saved default army gets the new practice units (Triaxes, Draconith)', function () {
      var mem = {}, st = { getItem: function (k) { return k in mem ? mem[k] : null; }, setItem: function (k, v) { mem[k] = String(v); }, removeItem: function (k) { delete mem[k]; } };
      var old = OBR.newBattle('katakros');
      old.units = old.units.filter(function (u) { return u.unitId !== 'mortek-triaxes'; });
      OBR.saveArmy(st, old);
      delete mem['obr-assistant:army-sig:katakros'];
      var b = OBR.newBattle('katakros', OBR.loadArmy(st, 'katakros'));
      var tx = find(b, 'mortek-triaxes');
      assert(tx && tx.startModels === 20 && tx.reinforced, 'Triaxes 20 added');
      assert(OBR.armyPoints(b) === 1680, '1680 pts, got ' + OBR.armyPoints(b));
      OBR.saveArmy(st, old);
      assert(!find(OBR.newBattle('katakros', OBR.loadArmy(st, 'katakros')), 'mortek-triaxes'), 'a list saved after the update is kept as it is');
    });

    return results;
  }

  root.OBR_TESTS = { runTests: runTests };

  // Run from a terminal: node tests.js
  if (typeof module !== 'undefined' && require.main === module) {
    global.window = global;
    require('./rules.js');
    var OBR = require('./engine.js');
    var res = runTests(OBR, global.OBR_RULES);
    var failed = 0;
    res.forEach(function (r) { if (!r.ok) failed++; console.log((r.ok ? 'PASS ' : 'FAIL ') + r.name + (r.msg ? '  -> ' + r.msg : '')); });
    console.log('\n' + (res.length - failed) + '/' + res.length + ' passed');
    process.exit(failed ? 1 : 0);
  }
})(typeof window !== 'undefined' ? window : globalThis);
