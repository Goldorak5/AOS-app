/*
  OSSIARCH BONEREAPERS BATTLE ASSISTANT : RULES DATABASE
  ------------------------------------------------------
  This file holds ONLY game data (units, abilities, spells, reminders).
  The app logic lives in engine.js and app.js, so you can edit this file
  when a battletome or balance update changes a rule.

  How to edit safely:
  - Keep the commas and quotes. Open the app afterwards: if it shows
    "Rules file error", check the last thing you changed.
  - Change "version" and "lastUpdated" every time you edit.
  - "verified": false means the value comes from the spec / old app and
    still has to be checked against your Age of Sigmar app screenshots.
  - null means "unknown, to verify". The app will ask you for the value
    when it needs it instead of guessing.

  Ability fields:
    source       unit id that owns the ability, or "army" (battle trait),
                 "universal" (core rules) or "lore" (spell lore)
    kind         "active" | "reaction" | "passive" | "spell"
    phases       list of phase ids where it can be used, or ["any"]
                 roundStart, turnStart, hero, movement, shooting, charge, combat, endTurn
    whose        "mine" | "opp" | "any"   (whose turn it must be)
    restriction  "battle" | "round" | "turn" | "turnArmy" | "phase" |
                 "phaseArmy" | "unit" | "repeatable" | "passive"
                 (without "Army" = tracked separately for each of your units)
    cost         { "rdp": 1 } | { "cp": 1 } | { "rdp": "targetHealth" } | null
    relentless   true if it is a Relentless Discipline ability
    target       null | "friendly" | "enemy" | "friendlyOrEnemy" | "destroyedFriendly" | "friendlyWizard" | "hero"
    targetUnits  optional list of unit ids allowed as targets
    roll         text of the roll needed (the app asks "succeeded / failed"), or null
    special      name of a special behaviour coded in engine.js
    effects      what happens on success: { on: "actor"|"target"|"enemy", name, until, ... }
                 until = "endOfPhase" | "endOfTurn" | "endOfRound" | "startOfMyNextTurn"
*/
window.OBR_RULES = {
  "version": "0.25.0",
  "lastUpdated": "2026-12-10",
  "source": "Spec from the user's Age of Sigmar app screenshots and previous battle assistant. Nothing here is verified yet.",

  "phases": [
    { "id": "roundStart", "name": "Start of Battle Round", "short": "Round start", "color": "black" },
    { "id": "turnStart",  "name": "Start of Turn",         "short": "Turn start",  "color": "black" },
    { "id": "hero",       "name": "Hero Phase",            "short": "Hero",        "color": "gold" },
    { "id": "movement",   "name": "Movement Phase",        "short": "Movement",    "color": "grey" },
    { "id": "shooting",   "name": "Shooting Phase",        "short": "Shooting",    "color": "blue" },
    { "id": "charge",     "name": "Charge Phase",          "short": "Charge",      "color": "orange" },
    { "id": "combat",     "name": "Combat Phase",          "short": "Combat",      "color": "red" },
    { "id": "endTurn",    "name": "End of Turn",           "short": "End of turn", "color": "purple" }
  ],

  "defaults": {
    "maxRounds": 5,
    "cpPerRound": 4,
    "underdogBonus": 1,
    "cpNote": "Each player gets 4 CP at the start of each battle round. The underdog (the player with fewer victory points) gets 5."
  },

  "formations": [
    { "id": "", "name": "No formation selected" },
    { "id": "grim-sentinels", "name": "Border Guards" },
    { "id": "remorseless-conquerors", "name": "Remorseless Conquerors" },
    { "id": "ruthless-legion", "name": "Ruthless Legion" },
    { "id": "inevitable-empire", "name": "The Inevitable Empire" }
  ],

  "units": {
    "katakros":        { "name": "Katakros", "points": 450, "save": "3+", "ward": "6+", "control": 10, "weaponList": [{"name":"Inda-Khaat","a":3,"hit":"3+","w":"3+","r":2,"d":3,"tags":["Crit (2 Hits)"]},{"name":"Retinue Blades","a":10,"hit":"3+","w":"4+","r":1,"d":1},{"name":"The Shield Immortis","a":3,"hit":"3+","w":"3+","r":2,"d":2}], "move": 4, "hero": true, "unique": true, "wizard": null, "health": 20, "defaultModels": 1, "rd": 10, "rdDamaged": 4, "damagedAt": 10, "keywords": ["Hero", "Unique", "Death", "Ossiarch Bonereapers"], "verified": true },
    "nagash":          { "name": "Nagash", "points": 790, "weaponList": [{"name":"Alakanash, the Staff of Power","a":4,"hit":"3+","w":"3+","r":2,"d":"D6"},{"name":"Zefet-nebtar, the Mortis Blade","a":4,"hit":"3+","w":"3+","r":2,"d":3}], "hero": true, "unique": true, "wizard": 9, "isWizard": true, "health": 18, "move": 10, "save": "3+", "control": 10, "defaultModels": 1, "rd": 3, "damagedAt": 10, "powerLevelDamaged": -3, "ward": "5+", "castBonus": { "value": 2, "name": "Staff of Power", "lostOnMiscast": true }, "ignoresMiscastStop": true, "keywords": ["Warmaster", "Unique", "Hero", "Monster", "Wizard", "Fly", "Death", "Ossiarch Bonereapers"], "verified": true, "todo": "Power level = the number in Wizard (9). Battle Damaged: -3, so 6 spells per phase (check the Battle Damaged box on his warscroll)." },
    "mortek-guard":    { "name": "Mortek Guard", "points": 100, "save": "4+", "ward": "6+", "control": 1, "weaponList": [{"name":"Nadirite Weapons","a":2,"hit":"3+","w":"4+","r":0,"d":1,"tags":["Anti-Cavalry (+1 Rend)"]}], "move": 4, "was": { "move": 5 }, "health": 1, "defaultModels": 10, "keywords": ["Infantry", "Death", "Ossiarch Bonereapers"], "verified": true },
    "immortis-guard":  { "name": "Immortis Guard", "points": 150, "save": "3+", "ward": "6+", "control": 1, "weaponList": [{"name":"Dread Halberd","a":3,"hit":"3+","w":"3+","r":1,"d":2}], "move": 5, "health": 4, "defaultModels": 3, "keywords": ["Infantry", "Death", "Ossiarch Bonereapers"], "verified": true },
    "kavalos-deathriders": { "name": "Kavalos Deathriders", "points": 160, "save": "4+", "ward": "6+", "control": 1, "weaponList": [{"name":"Kavalos Blades","a":3,"hit":"3+","w":"4+","r":1,"d":1},{"name":"Kavalos Steed's Hooves and Teeth","a":2,"hit":"5+","w":"3+","r":0,"d":1,"tags":["Companion"]}], "move": 10, "health": 3, "defaultModels": 5, "keywords": ["Cavalry", "Death", "Ossiarch Bonereapers"], "verified": true },
    "necropolis-stalkers": { "name": "Necropolis Stalkers", "points": 120, "save": "4+", "ward": "6+", "control": 1, "weaponList": [{"name":"Stalker Blades","a":4,"hit":"3+","w":"3+","r":2,"d":1}], "move": 7, "health": 4, "defaultModels": 3, "keywords": ["Infantry", "Death", "Ossiarch Bonereapers"], "verified": true },
    "morghast-archai": { "name": "Morghast Archai", "points": 240, "save": "3+", "control": 2, "weaponList": [{"name":"Spirit Weapons","a":3,"hit":"3+","w":"2+","r":2,"d":3,"tags":["Anti-Monster (+1 Rend)","Crit (2 Hits)"]}], "move": 10, "health": 6, "defaultModels": 2, "ward": "6+", "keywords": ["Infantry", "Fly", "Death", "Ossiarch Bonereapers"], "verified": true },
    "gothizzar-harvester": { "name": "Gothizzar Harvester", "points": 180, "save": "4+", "ward": "6+", "control": 5, "weaponList": [{"name":"Soulcrusher Weapons","a":6,"hit":"4+","w":"2+","r":2,"d":3}], "move": 6, "health": 10, "defaultModels": 1, "tracksFull": true, "startsFull": true, "keywords": ["Monster", "Death", "Ossiarch Bonereapers"], "verified": true },
    "mortisan-boneshaper": { "name": "Mortisan Boneshaper", "points": 140, "save": "4+", "ward": "6+", "control": 2, "weaponList": [{"name":"Ossified Talons","a":3,"hit":"4+","w":"4+","r":0,"d":"D3"}], "move": 5, "hero": true, "wizard": 1, "isWizard": true, "health": 5, "was": { "health": 6 }, "defaultModels": 1, "rd": 2, "keywords": ["Hero", "Wizard", "Death", "Ossiarch Bonereapers"], "verified": true },
    "mortisan-ossifector": { "name": "Mortisan Ossifector", "points": 110, "save": "4+", "ward": "6+", "control": 2, "weaponList": [{"name":"Ossified Talons","a":3,"hit":"4+","w":"4+","r":0,"d":"D3"}], "move": 5, "hero": true, "wizard": 1, "isWizard": true, "health": 5, "was": { "health": 6 }, "defaultModels": 1, "rd": 2, "keywords": ["Hero", "Wizard", "Infantry", "Fly", "Death", "Ossiarch Bonereapers"], "verified": true },
    "mortisan-soulreaper": { "name": "Mortisan Soulreaper", "points": 110, "save": "4+", "ward": "6+", "control": 2, "weaponList": [{"name":"Soulreaper Scythe","a":4,"hit":"3+","w":"4+","r":2,"d":"D3","tags":["Crit (2 Hits)"]}], "move": 5, "hero": true, "wizard": 1, "isWizard": true, "health": 5, "was": { "health": 6 }, "defaultModels": 1, "rd": 2, "keywords": ["Hero", "Wizard", "Death", "Ossiarch Bonereapers"], "verified": true },
    "mortis-reapers":  { "name": "Scourge of Aqshy: Mortis Reapers", "points": 90, "save": "5+", "ward": "6+", "control": 1, "weaponList": [{"name":"Reaper's Blades","a":3,"hit":"3+","w":"4+","r":1,"d":1,"tags":["Anti-Hero (+1 Rend)"]}], "move": 6, "health": 2, "defaultModels": 5, "wasModels": 3, "keywords": ["Infantry", "Champion", "Death", "Ossiarch Bonereapers"], "verified": true },
    "mortis-reapers-tithe": { "name": "Mortis Reapers", "points": 110, "save": "5+", "ward": "6+", "control": 1, "weaponList": [{"name":"Reaper's Blades","a":3,"hit":"3+","w":"4+","r":1,"d":1,"tags":["Anti-Hero (+1 Rend)"]}], "move": 6, "health": 2, "defaultModels": 5, "keywords": ["Infantry", "Champion", "Death", "Ossiarch Bonereapers"], "verified": true },
    "mortek-triaxes":  { "name": "Mortek Triaxes", "points": 130, "save": "5+", "ward": "6+", "control": 1, "weaponList": [{"name":"Osseous Bow","range":"18\"","a":2,"hit":"3+","w":"4+","r":1,"d":1},{"name":"Nadirite Dagger","a":1,"hit":"3+","w":"4+","r":0,"d":1}], "move": 4, "health": 1, "defaultModels": 10, "keywords": ["Infantry", "Champion", "Death", "Ossiarch Bonereapers"], "verified": true },
    "revenant-draconith": { "name": "Revenant Draconith", "points": 160, "save": "5+", "ward": "6+", "control": 5, "weaponList": [{"name":"Pestilential Miasma","range":"10\"","a":5,"hit":"3+","w":"3+","r":1,"d":2,"tags":["Shoot in Combat","Companion"]},{"name":"Draconic Claws","a":7,"damagedA":5,"hit":"4+","w":"2+","r":1,"d":2,"tags":["Companion"]},{"name":"Draconic Maw","a":3,"hit":"4+","w":"2+","r":2,"d":3,"tags":["Companion"]}], "move": 12, "health": 16, "defaultModels": 1, "damagedAt": 10, "keywords": ["Monster", "Fly", "Death", "Soulblight Gravelords"], "verified": true, "todo": "Taken as the Regiment of Renown The Beast of Castle Sternieste (160 pts)." }
  },

  "listDefaults": { "limit": 2000 },

  "profiles": {
    /* Your 3310-point collection split into two armies of about the same points, to play against each other.
       Points per unit (from your army builder): reinforced units are split in two (half the points each). */
    "katakros": { "name": "Katakros army (1680 pts)", "general": "katakros",
      "units": [
        { "unitId": "katakros", "points": 450 },
        { "unitId": "mortisan-soulreaper", "points": 110 },
        { "unitId": "mortisan-boneshaper", "points": 140 },
        { "unitId": "mortek-guard", "reinforced": true, "points": 200 },
        { "unitId": "mortek-triaxes", "reinforced": true, "points": 260 },
        { "unitId": "immortis-guard", "points": 150 },
        { "unitId": "kavalos-deathriders", "points": 160 },
        { "unitId": "necropolis-stalkers", "points": 120 },
        { "unitId": "mortis-reapers", "points": 90 }
      ] },
    "nagash": { "name": "Nagash army (1630 pts)", "general": "nagash",
      "units": [
        { "unitId": "nagash", "points": 790 },
        { "unitId": "mortisan-ossifector", "points": 110 },
        { "unitId": "revenant-draconith", "points": 160 },
        { "unitId": "gothizzar-harvester", "points": 180 },
        { "unitId": "morghast-archai", "points": 240 },
        { "unitId": "immortis-guard", "points": 150 }
      ] }
  },


  /* Enhancement groups: heroes can take 1 artefact + 1 heroic trait, other units 1 refinement */
  "enhancementGroups": [
    { "id": "trait", "name": "Heroic trait (Imbuements of the Tithe-Reapers)", "hero": true },
    { "id": "artefact", "name": "Artefact (Relics of the Empire)", "hero": true },
    { "id": "refinement", "name": "Mortisan Refinement", "hero": false }
  ],

  "abilities": [
    /* ---------- ENHANCEMENTS (picked per unit in the Army tab) ---------- */
    { "source": "enhancement", "advice": "", "synergies": "", "verified": true, "range": "-", "keywords": [], "id": "manufactured-mind", "name": "Manufactured Mind", "group": "trait", "enhancement": "manufactured-mind", "kind": "active", "phases": ["roundStart"], "whose": "any", "restriction": "battle", "cost": null, "summary": "Once per battle, start of the round: Immortal Elite can pick a friendly OBR Hero that was destroyed.", "timing": "Once per battle, start of the battle round.", "declare": "-", "effect": "This battle round, when you pick the Hero for Immortal Elite, you can pick a friendly OBR Hero that has been destroyed.", "targets": "-" },
    { "source": "enhancement", "advice": "", "synergies": "", "verified": true, "range": "-", "keywords": [], "id": "immaculate-defender", "name": "Immaculate Defender", "group": "trait", "enhancement": "immaculate-defender", "kind": "passive", "phases": ["combat"], "whose": "any", "restriction": "passive", "cost": null, "summary": "Passive: friendly OBR Infantry wholly within 12\" ignore the first damage point allocated to them in the Combat Phase.", "timing": "Passive, Combat Phase.", "declare": "-", "effect": "Ignore the first damage point allocated to each friendly OBR Infantry unit in the Combat Phase while it is wholly within 12\" of this unit.", "targets": "Friendly OBR Infantry within 12\"" },
    { "source": "enhancement", "advice": "", "synergies": "", "verified": true, "range": "-", "keywords": [], "id": "imperious-will", "name": "Imperious Will", "group": "trait", "points": 20, "enhancement": "imperious-will", "kind": "reaction", "phases": ["combat"], "whose": "any", "restriction": "repeatable", "cost": null, "summary": "Reaction (20 pts): a non-Hero OBR unit wholly within 12\" fights: roll a D3 against an enemy that did not charge; on 2+, that much mortal damage.", "timing": "Reaction: you declared a Fight ability for a non-Hero OBR unit wholly within 12\" of this unit.", "declare": "Target: an enemy unit in combat with that unit that did not charge this turn.", "effect": "Roll a D3. On a 2+, inflict mortal damage on the target equal to the roll. Usable more than once per phase, but only once per Fight ability.", "targets": "Enemy unit" },
    { "source": "enhancement", "advice": "", "synergies": "Rally", "verified": true, "range": "-", "keywords": [], "id": "banner-of-old-ossia", "name": "Banner of Old Ossia", "group": "artefact", "enhancement": "banner-of-old-ossia", "kind": "reaction", "phases": ["hero"], "whose": "mine", "restriction": "repeatable", "cost": null, "summary": "Reaction to Rally on an OBR unit wholly within 12\": rally points can also heal another unit or return a slain model.", "timing": "Reaction: you declared the Rally command for a visible OBR unit wholly within 12\" of this unit.", "declare": "-", "effect": "When resolving that Rally, you can also spend rally points: 1 point = Heal (1) another visible friendly non-Hero OBR unit wholly within 12\"; or points equal to a unit's Health = return a slain model to a visible friendly OBR unit wholly within 12\".", "targets": "Friendly OBR units within 12\"" },
    { "source": "enhancement", "advice": "", "synergies": "", "verified": true, "range": "-", "keywords": [], "id": "scarabaean-cloak", "name": "Scarabaean Cloak", "group": "artefact", "enhancement": "scarabaean-cloak", "kind": "active", "phases": ["movement"], "whose": "mine", "restriction": "battle", "cost": null, "summary": "Once per battle, your Movement Phase: remove this unit and set it up again more than 9\" from all enemies.", "timing": "Once per battle, your Movement Phase.", "declare": "-", "effect": "Remove this unit from the battlefield and set it up again more than 9\" from all enemy units.", "targets": "This unit" },
    { "source": "enhancement", "advice": "", "synergies": "", "verified": true, "range": "-", "keywords": [], "id": "soulweb-gem", "name": "Soulweb Gem", "group": "artefact", "enhancement": "soulweb-gem", "kind": "active", "phases": ["endTurn"], "whose": "any", "restriction": "battle", "cost": null, "selfDestroyed": true, "summary": "Once per battle, end of any turn, if this unit was destroyed this turn: set up a replacement with only 1 Health left.", "timing": "Once per battle, end of any turn. Only if this unit was destroyed this turn.", "declare": "This unit was destroyed this turn.", "effect": "Set up an identical replacement wholly within friendly territory and not in combat. Then allocate damage points equal to its Health minus 1 (no ward rolls for them).", "targets": "This unit (destroyed)" },
    { "source": "enhancement", "advice": "", "synergies": "", "verified": true, "range": "-", "keywords": [], "id": "shard-of-necris", "name": "Shard of Necris", "group": "artefact", "enhancement": "shard-of-necris", "kind": "passive", "phases": ["shooting","combat"], "whose": "any", "restriction": "passive", "cost": null, "summary": "Passive: an attack against this unit fails on an unmodified hit roll of 1-4, unless this unit charged this turn.", "timing": "Passive.", "declare": "-", "effect": "If the unmodified hit roll for an attack that targets this unit is 1-4 and this unit did not charge in the same turn, the attack fails and the attack sequence ends.", "targets": "This unit" },
    { "source": "enhancement", "advice": "", "synergies": "", "verified": true, "range": "-", "keywords": [], "id": "blade-of-the-nadir", "name": "Blade of the Nadir", "group": "artefact", "enhancement": "blade-of-the-nadir", "kind": "passive", "phases": ["combat"], "whose": "any", "restriction": "passive", "cost": null, "summary": "Picked at deployment: one non-Companion melee weapon. Unmodified wound roll of 6 = D3 mortal damage after the Fight.", "timing": "Pick the weapon in the Deployment Phase; then passive.", "declare": "-", "effect": "For the rest of the battle, each unmodified wound roll of 6 with that weapon inflicts D3 mortal damage on the target after the Fight ability has been resolved.", "targets": "Enemy target" },
    { "source": "enhancement", "advice": "", "synergies": "", "verified": true, "range": "-", "keywords": [], "id": "amulet-of-gnosis", "name": "Amulet of Gnosis", "group": "artefact", "enhancement": "amulet-of-gnosis", "kind": "passive", "phases": ["movement"], "whose": "mine", "restriction": "passive", "cost": null, "summary": "Passive: no mortal damage from Retreat for friendly OBR units wholly within 12\".", "timing": "Passive.", "declare": "-", "effect": "No mortal damage is inflicted on friendly OBR units by Retreat abilities while they are wholly within 12\" of this unit.", "targets": "Friendly OBR units within 12\"" },
    { "source": "enhancement", "advice": "", "synergies": "", "verified": true, "range": "-", "keywords": [], "id": "perpetually-empowered-weapons", "name": "Perpetually Empowered Weapons", "group": "refinement", "points": 10, "enhancement": "perpetually-empowered-weapons", "kind": "passive", "phases": ["combat"], "whose": "any", "restriction": "passive", "cost": null, "weaponTag": "Crit (2 Hits)", "summary": "Refinement (10 pts): this unit's melee weapons, Companion included, have Crit (2 Hits).", "timing": "Passive.", "declare": "-", "effect": "This unit's melee weapons, including Companion weapons, have Crit (2 Hits).", "targets": "This unit" },
    { "source": "enhancement", "advice": "", "synergies": "", "verified": true, "range": "-", "keywords": [], "id": "elongated-tibias", "name": "Elongated Tibias", "group": "refinement", "points": 10, "enhancement": "elongated-tibias", "kind": "passive", "phases": ["charge"], "whose": "any", "restriction": "passive", "cost": null, "summary": "Refinement (10 pts): +1 to charge rolls for this unit.", "timing": "Passive.", "declare": "-", "effect": "Add 1 to charge rolls for this unit.", "targets": "This unit" },
    { "source": "enhancement", "advice": "", "synergies": "", "verified": true, "range": "-", "keywords": [], "id": "utterly-unquestioning", "name": "Utterly Unquestioning", "group": "refinement", "points": 10, "enhancement": "utterly-unquestioning", "kind": "passive", "phases": ["any"], "whose": "any", "restriction": "passive", "cost": null, "summary": "Refinement (10 pts): when this unit uses a Relentless Discipline ability, roll a dice: on 5+ it costs 1 point less.", "timing": "Passive (roll as a reaction).", "declare": "-", "effect": "Each time this unit uses a Relentless Discipline ability, roll a dice. On a 5+, subtract 1 from the relentless discipline points needed for that ability.", "targets": "This unit" },

    /* ---------- BATTLE TRAITS ---------- */
    { "id": "immortal-elite", "name": "Immortal Elite", "source": "army", "kind": "active",
      "phases": ["roundStart"], "whose": "any", "restriction": "round", "cost": null, "target": "hero",
      "special": "immortalElite",
      "summary": "Pick ONE friendly OBR Hero: gain RDP equal to its Relentless Discipline.",
      "timing": "Start of battle round. Mandatory if you have a friendly OBR Hero on the battlefield.",
      "declare": "Select one friendly Ossiarch Bonereapers Hero.",
      "effect": "Gain RDP equal to that Hero's Relentless Discipline characteristic. Unused RDP are lost at the end of the battle round. Do NOT add the values of all your Heroes: only the selected Hero counts.",
      "range": "-", "keywords": [], "targets": "One friendly OBR Hero",
      "advice": "Katakros gives 4 once he has 10+ damage allocated. Nagash gives 3.",
      "synergies": "More RDP = more Remorseless March, Pitiless Assault and Supreme Lord of the Bonereaper Legions.",
      "verified": true },

    { "id": "remorseless-march", "name": "Remorseless March", "source": "army", "kind": "active",
      "phases": ["movement"], "whose": "mine", "restriction": "repeatable", "cost": { "rdp": 1 }, "relentless": true,
      "effects": [ { "on": "actor", "name": "+3\" Move (this phase)", "until": "endOfPhase", "kind": "buff", "moveBonus": 3 },
                   { "on": "actor", "name": "Cannot Run (this turn)", "until": "endOfTurn", "kind": "debuff", "flag": "cannotRun" } ],
      "summary": "1 RDP: a unit gets +3\" Move this phase but cannot Run this turn.",
      "timing": "Your Movement Phase.",
      "declare": "Select a friendly OBR unit that has not used a Relentless Discipline ability this phase.",
      "effect": "Add 3\" to its Move characteristic for the rest of the phase. That unit cannot Run for the rest of the turn. Can be used on several units if you have enough RDP.",
      "range": "-", "keywords": [], "targets": "The unit using it",
      "advice": "Great to reach objectives early. Remember it blocks Running.",
      "synergies": "A unit that used it counts as having used Relentless Discipline: +3 control with Katakros (Mortarch of the Necropolis).",
      "verified": true },

    { "id": "impassive-retreat", "name": "Impassive Retreat", "source": "army", "kind": "active",
      "phases": ["movement"], "whose": "mine", "restriction": "repeatable", "cost": { "rdp": 1 }, "relentless": true,
      "effects": [ { "on": "actor", "name": "Can Charge after Retreat (this turn)", "until": "endOfTurn", "kind": "buff" } ],
      "summary": "1 RDP: a unit can Charge this turn even if it Retreated.",
      "timing": "Your Movement Phase.",
      "declare": "Select a friendly OBR unit that has not used a Relentless Discipline ability this phase.",
      "effect": "That unit can Charge this turn even if it used a Retreat ability. Other consequences of retreating still apply.",
      "range": "-", "keywords": [], "targets": "The unit using it",
      "advice": "Get out of a bad combat and charge a better target the same turn.",
      "synergies": "Pairs with Deathrider Wedge hit-and-run.",
      "verified": true },

    { "id": "ruthless-extermination", "name": "Ruthless Extermination", "source": "army", "kind": "reaction",
      "phases": ["shooting"], "whose": "any", "restriction": "turnArmy", "cost": { "rdp": 1 }, "relentless": true,
      "effects": [ { "on": "actor", "name": "Enemy Ward -1 vs this Shoot", "until": "endOfPhase", "kind": "buff" } ],
      "summary": "Reaction, 1 RDP, once per turn (army): -1 to enemy Ward rolls vs that Shoot.",
      "timing": "Reaction: you declared a Shoot ability.",
      "declare": "The shooting unit must not have used a Relentless Discipline ability this phase.",
      "effect": "Subtract 1 from ward rolls for damage points inflicted by attacks of that Shoot ability.",
      "range": "-", "keywords": ["Reaction"], "targets": "The shooting unit",
      "advice": "Use it against units with a Ward save.", "synergies": "", "verified": true },

    { "id": "pitiless-assault", "name": "Pitiless Assault", "source": "army", "kind": "reaction",
      "phases": ["combat"], "whose": "any", "restriction": "repeatable", "cost": { "rdp": 1 }, "relentless": true,
      "effects": [ { "on": "actor", "name": "+1 to wound (this Fight)", "until": "endOfPhase", "kind": "buff", "weaponMod": { "w": 1 } } ],
      "summary": "Reaction, 1 RDP: +1 to wound for that Fight.",
      "timing": "Reaction: you declared a Fight ability.",
      "declare": "The unit must not have used a Relentless Discipline ability this phase.",
      "effect": "Add 1 to wound rolls for attacks made during that Fight ability.",
      "range": "-", "keywords": ["Reaction"], "targets": "The fighting unit",
      "advice": "Don't use it on a unit you plan to make fight twice with Katakros: that unit must not have used Relentless Discipline this phase.",
      "synergies": "Conflicts with Supreme Lord of the Bonereaper Legions on the same unit in the same phase.",
      "verified": true },

    { "id": "inviolate-legions", "name": "Inviolate Legions", "source": "army", "kind": "reaction",
      "phases": ["shooting", "combat"], "whose": "opp", "restriction": "repeatable", "cost": { "rdp": 1 }, "relentless": true,
      "effects": [ { "on": "actor", "name": "Ward 5+ vs this attack", "until": "endOfPhase", "kind": "buff" } ],
      "summary": "Reaction, 1 RDP: the targeted unit gets Ward 5+ vs that attack.",
      "timing": "Reaction: your opponent declared an Attack ability targeting an eligible friendly OBR unit.",
      "declare": "Used by a friendly OBR unit targeted by that Attack ability. Several units can use it in the same phase.",
      "effect": "The target receives Ward 5+ against damage inflicted by that Attack ability. Can be used more than once per phase.",
      "range": "-", "keywords": ["Reaction"], "targets": "The friendly unit being attacked (pick it as the user)",
      "advice": "Save RDP in your opponent's turn for this when your key unit is targeted.", "synergies": "",
      "verified": true },

    { "id": "grim-sentinels", "name": "Grim Sentinels", "source": "army", "kind": "passive",
      "phases": ["combat"], "whose": "any", "restriction": "passive", "requires": { "formation": "grim-sentinels" },
      "summary": "Formation: melee weapons gain Anti-charge (+1 Rend) in neutral territory.",
      "timing": "Battle formation (passive).",
      "declare": "Only if you chose the Border Guards formation.",
      "effect": "Friendly units' melee weapons gain Anti-charge (+1 Rend) while wholly within neutral territory, or wholly within 6\" of both friendly and enemy territory.",
      "range": "-", "keywords": [], "targets": "-", "advice": "Hold the middle of the board and let them charge you.", "synergies": "", "verified": true },

    { "id": "unfaltering-pace", "name": "Unfaltering Pace", "source": "army", "kind": "reaction", "actor": "runner",
      "phases": ["movement"], "whose": "mine", "restriction": "repeatable", "cost": null, "requires": { "formation": "remorseless-conquerors" },
      "effects": [ { "on": "actor", "name": "Unfaltering Pace: a run roll of 1-3 counts as 4", "until": "endOfPhase", "kind": "buff" } ],
      "summary": "Formation, reaction: when a unit Runs, a run roll of 1-3 counts as 4.",
      "timing": "Reaction: you declared a Run ability for a friendly OBR unit. Remorseless Conquerors formation.",
      "declare": "Used by the unit that Runs.",
      "effect": "If the run roll is 1, 2 or 3, you can use 4 instead.",
      "range": "-", "keywords": ["Reaction"], "targets": "The unit that Runs",
      "advice": "Every Run is at least 4\": safe to plan a Run onto an objective.", "synergies": "At the Double (no run roll at all)", "verified": true },

    { "id": "nadirite-wedge", "name": "Nadirite Wedge", "source": "army", "kind": "active", "actor": "charger",
      "phases": ["combat"], "whose": "any", "restriction": "turnArmy", "cost": null, "roll": "D6: 3+", "requires": { "formation": "ruthless-legion" },
      "effects": [ { "on": "actor", "name": "Nadirite Wedge: melee and Companion weapons have Crit (2 Hits)", "until": "endOfTurn", "kind": "buff" } ],
      "summary": "Formation: a unit that charged, on 3+, gets Crit (2 Hits) on melee weapons this turn.",
      "timing": "Any Combat Phase. Once per turn (army). Ruthless Legion formation.",
      "declare": "Pick a friendly OBR unit that charged this turn. Roll a D6.",
      "effect": "On a 3+, that unit's melee weapons, Companion weapons included, have Crit (2 Hits) for the rest of the turn.",
      "range": "-", "keywords": [], "targets": "A friendly unit that charged",
      "advice": "Use it before that unit fights, on your hardest-hitting charger.", "synergies": "Empower Nadirite Weapons (2nd cast: crits on 5+)", "verified": true },

    { "id": "silent-empire", "name": "Silent Empire", "source": "army", "kind": "active", "noActor": true,
      "phases": ["hero"], "whose": "mine", "restriction": "turnArmy", "cost": null, "target": "enemy", "roll": "D6: 3+", "requires": { "formation": "inevitable-empire" },
      "effects": [ { "on": "enemy", "name": "Silent Empire: control score max 1 in neutral or your territory", "until": "startOfMyNextTurn", "kind": "debuff" } ],
      "summary": "Formation: enemy unit, on 3+, control score max 1 in neutral or your territory until your next turn.",
      "timing": "Your Hero Phase. Once per turn (army). The Inevitable Empire formation.",
      "declare": "Pick an enemy unit. Roll a D6.",
      "effect": "On a 3+, until the start of your next turn, that unit has a maximum control score of 1 while it is in neutral territory or your territory.",
      "range": "-", "keywords": [], "targets": "Enemy unit",
      "advice": "Pick the big enemy unit that would take your objectives.", "synergies": "", "verified": true },

    /* ---------- KATAKROS ---------- */
    { "id": "aviarch-spymaster", "name": "Aviarch Spymaster", "source": "katakros", "kind": "active",
      "phases": ["hero"], "whose": "any", "restriction": "phase", "cost": null, "target": "enemy", "roll": "D6: 3+",
      "effects": [ { "on": "enemy", "name": "Cannot use commands (this turn)", "until": "endOfTurn", "kind": "debuff" } ],
      "summary": "Enemy unit within 18\": on 3+ it cannot use commands this turn.",
      "timing": "Any Hero Phase.",
      "declare": "Select a visible enemy unit within 18\". Roll a D6.",
      "effect": "On a 3+, that enemy unit cannot use commands for the rest of the turn.",
      "range": "18\"", "keywords": [], "targets": "Visible enemy unit within 18\"",
      "advice": "Use it on a dangerous enemy unit before it gets All-out Attack / All-out Defence or a key command.",
      "synergies": "", "verified": true },

    { "id": "katakros-battle-damaged", "name": "Battle Damaged (Katakros)", "source": "katakros", "kind": "passive",
      "phases": ["any"], "whose": "any", "restriction": "passive",
      "summary": "10+ damage allocated: Relentless Discipline becomes 4.",
      "timing": "Passive.", "declare": "-",
      "effect": "While Katakros has 10 or more damage points allocated, his Relentless Discipline characteristic is 4.",
      "range": "-", "keywords": [], "targets": "-", "advice": "", "synergies": "Immortal Elite", "verified": true },

    { "id": "mortarch-of-the-necropolis", "name": "Mortarch of the Necropolis", "source": "katakros", "kind": "passive",
      "phases": ["any"], "whose": "any", "restriction": "passive",
      "summary": "+3 control to visible friendly OBR units that used Relentless Discipline this turn.",
      "timing": "Passive.", "declare": "-",
      "effect": "Add 3 to the control scores of visible friendly OBR units that have used a Relentless Discipline ability during the current turn. No distance given in the screenshot.",
      "range": "Visible", "keywords": [], "targets": "-",
      "advice": "Spend 1 RDP (e.g. Remorseless March) on units sitting on objectives to win control.",
      "synergies": "Any Relentless Discipline ability.", "verified": true },

    { "id": "supreme-lord-legions", "name": "Supreme Lord of the Bonereaper Legions", "source": "katakros", "kind": "active",
      "phases": ["combat"], "whose": "any", "restriction": "repeatable", "cost": { "rdp": "targetHealth" }, "target": "friendly",
      "special": "fightTwice",
      "summary": "RDP = target's Health per model: that unit can Fight twice (Strike-last after the first).",
      "timing": "Any Combat Phase.",
      "declare": "Katakros must not be in combat. Target: visible friendly OBR unit wholly within 12\" of Katakros, in combat, that has not used a Relentless Discipline ability this phase.",
      "effect": "The unit can use two Fight abilities this phase. After its first Fight it has Strike-last for the rest of the turn. It cannot use Relentless Discipline abilities for the rest of the phase. Cost = Health of ONE model (20 Mortek Guard with Health 1 = 1 RDP).",
      "range": "Wholly within 12\"", "keywords": [], "targets": "Friendly OBR unit in combat",
      "advice": "Reinforced units with low Health per model are the most efficient targets.",
      "synergies": "Necrotic Blast first to gain RDP. Don't use Pitiless Assault on that unit before (it would have used Relentless Discipline).",
      "verified": true },

    { "id": "you-dare", "name": "You Dare?!", "source": "katakros", "kind": "active",
      "phases": ["turnStart"], "whose": "any", "restriction": "battle", "cost": null, "special": "youDare",
      "effects": [ { "on": "actor", "name": "Inda-Khaat +5 attacks", "until": "endOfRound", "kind": "buff", "weaponMod": { "weapon": "Inda-Khaat", "a": 5 } },
                   { "on": "actor", "name": "Shield Immortis +3 attacks", "until": "endOfRound", "kind": "buff", "weaponMod": { "weapon": "The Shield Immortis", "a": 3 } },
                   { "on": "actor", "name": "No Supreme Lord of the Bonereaper Legions", "until": "endOfRound", "kind": "debuff" } ],
      "summary": "Once per battle, when half your starting units are destroyed: +5 attacks Inda-Khaat, +3 attacks Shield Immortis this round; no Supreme Lord of the Bonereaper Legions.",
      "timing": "Start of any turn. Once per battle.",
      "declare": "At least half of the units of your starting army have been destroyed.",
      "effect": "For the rest of the battle round: +5 attacks to Inda-Khaat, +3 attacks to The Shield Immortis, Katakros cannot use Supreme Lord of the Bonereaper Legions.",
      "range": "-", "keywords": [], "targets": "-",
      "advice": "It turns off fight-twice for the round: use it when Katakros himself must kill something.",
      "synergies": "", "verified": true },

    /* ---------- NAGASH ---------- */
    { "id": "nagash-battle-damaged", "name": "Battle Damaged (Nagash)", "source": "nagash", "kind": "passive",
      "phases": ["any"], "whose": "any", "restriction": "passive",
      "summary": "10+ damage allocated: power level -3. Ward 5+, Relentless Discipline 3.",
      "timing": "Passive.", "declare": "-",
      "effect": "While Nagash has 10 or more damage points allocated, subtract 3 from his power level. Nagash has Ward 5+ and Relentless Discipline 3.",
      "range": "-", "keywords": [], "targets": "-", "advice": "", "synergies": "", "verified": true },

    { "id": "hand-of-dust", "name": "Hand of Dust", "source": "nagash", "kind": "active",
      "phases": ["endTurn"], "whose": "any", "restriction": "turnArmy", "cost": null, "target": "enemy", "roll": "Opponent picks the empty hand",
      "special": "handOfDust",
      "summary": "Rampage: hide a die; if the opponent picks the empty hand, the enemy Hero/Monster is destroyed.",
      "timing": "End of any turn. Once per turn (army).",
      "declare": "Select a visible enemy Hero or Monster in combat with Nagash.",
      "effect": "Hide a die in one of two hands. The opponent picks one. Die picked: nothing happens. Empty hand picked: the target is destroyed.",
      "range": "In combat", "keywords": ["Rampage"], "targets": "Enemy Hero or Monster in combat with Nagash",
      "advice": "Ignores the target's remaining Health: perfect against huge monsters.", "synergies": "", "verified": true },

    { "id": "supreme-lord-undead", "name": "Supreme Lord of the Undead", "source": "nagash", "kind": "active",
      "phases": ["hero"], "whose": "mine", "restriction": "battle", "cost": null, "target": "destroyedFriendly",
      "targetFilter": { "notHero": true, "notUnique": true }, "special": "replaceFull",
      "summary": "Once per battle: bring back an identical copy of a destroyed non-Hero, non-Unique unit.",
      "timing": "Your Hero Phase. Once per battle.",
      "declare": "Select a destroyed friendly non-Hero, non-Unique Death unit.",
      "effect": "Create an identical replacement unit wholly within 12\" of Nagash and more than 9\" from all enemy units. It comes back with ALL its models, not half.",
      "range": "Wholly within 12\" of Nagash, more than 9\" from enemies", "keywords": [], "targets": "Destroyed friendly unit",
      "advice": "Save it for an expensive, reinforced elite unit.", "synergies": "", "verified": true },

    { "id": "staff-of-power", "name": "The Staff of Power", "source": "nagash", "kind": "passive",
      "phases": ["hero"], "whose": "any", "restriction": "passive",
      "summary": "+2 to casting rolls until Nagash miscasts this turn. A miscast does not stop him casting.",
      "timing": "Passive.", "declare": "-",
      "effect": "Add 2 to Nagash's casting rolls while he has not miscast this turn. If he miscasts, he loses the +2 for the rest of the turn but ignores the rule that would stop him casting more spells this turn.",
      "range": "-", "keywords": [], "targets": "-", "advice": "Mark a miscast in the Magic tab: the modifier updates.", "synergies": "Discharge Armour: up to +3 total.", "verified": true },

    { "id": "invocation-of-nagash", "name": "Invocation of Nagash", "source": "nagash", "kind": "spell", "castValue": 7,
      "phases": ["hero"], "whose": "mine", "restriction": "repeatable", "cost": null, "target": "friendlyOrEnemy",
      "special": "invocation",
      "summary": "CV 7: enemy D3 mortal damage, OR friendly Death unit: return models (Health up to 3) or Ward 5+.",
      "timing": "Your Hero Phase. Can be cast several times per phase, each target only once per turn.",
      "declare": "Target wholly within 18\" and visible.",
      "effect": "Enemy unit: D3 mortal damage. Friendly Death unit, choose: return slain models with a combined Health of up to 3, OR Ward 5+ until the start of your next turn. Returning Health 3 is NOT healing 3 damage.",
      "range": "Wholly within 18\"", "keywords": ["Spell"], "targets": "Any unit, each once per turn",
      "advice": "Ward 5+ on a key unit before the enemy turn, or return 3 Mortek Guard.", "synergies": "Cast after Discharge Armour.", "verified": true },

    /* ---------- GOTHIZZAR HARVESTER ---------- */
    { "id": "bone-harvest", "name": "Bone Harvest", "source": "gothizzar-harvester", "kind": "active",
      "phases": ["endTurn"], "whose": "any", "restriction": "turnArmy", "cost": null, "roll": "Any result of 4+", "special": "boneHarvest",
      "summary": "Roll a D6 per enemy unit destroyed this BATTLE (+1 if it fought this turn): any 4+ = Full.",
      "timing": "End of any turn. Once per turn (army).", "declare": "-",
      "effect": "Roll one D6 for every enemy unit destroyed during the whole battle. Add 1 to each roll if the Harvester used a Fight ability this turn. Any 4+: the Harvester becomes Full.",
      "range": "-", "keywords": [], "targets": "-", "advice": "Mark enemy units destroyed on the dashboard so the dice count is right.", "synergies": "Repair Construct", "verified": true },

    { "id": "repair-construct", "name": "Repair Construct", "source": "gothizzar-harvester", "kind": "active",
      "phases": ["hero"], "whose": "mine", "restriction": "turnArmy", "cost": null, "target": "friendly", "special": "repairConstruct",
      "summary": "Harvester must be Full: return 1 slain model (3 if Health 1), then it becomes Empty.",
      "timing": "Your Hero Phase. Once per turn (army).",
      "declare": "The Harvester must be Full. Select a visible friendly OBR unit wholly within 12\".",
      "effect": "Return one slain model to it. If its Health characteristic is 1, return three slain models instead. The Harvester becomes Empty.",
      "range": "Wholly within 12\"", "keywords": [], "targets": "Friendly OBR unit",
      "advice": "One Morghast Archai model is worth more than three Mortek Guard.", "synergies": "Bone Harvest", "verified": true },

    /* ---------- IMMORTIS GUARD ---------- */
    { "id": "immortal-bulwark", "name": "Immortal Bulwark", "source": "immortis-guard", "kind": "active",
      "phases": ["combat"], "whose": "any", "restriction": "turnArmy", "cost": null, "target": "enemy",
      "effects": [ { "on": "enemy", "name": "Combat weapon abilities have no effect (except Companion)", "until": "endOfTurn", "kind": "debuff" } ],
      "summary": "Enemy that charged this turn: its combat weapon abilities do nothing this turn (except Companion).",
      "timing": "Any Combat Phase. Once per turn (army).",
      "declare": "Select an enemy unit in combat with the Immortis Guard that charged this turn.",
      "effect": "The enemy's combat weapon abilities have no effect for the rest of the turn, except Companion. Immortis Guard also have Ward 6+.",
      "range": "In combat", "keywords": [], "targets": "Enemy unit that charged",
      "advice": "Shuts off crit effects and Anti-X bonuses on the unit that just charged you.", "synergies": "", "verified": true },

    /* ---------- KAVALOS DEATHRIDERS ---------- */
    { "id": "deathrider-wedge", "name": "Deathrider Wedge", "source": "kavalos-deathriders", "kind": "active",
      "phases": ["combat"], "whose": "any", "restriction": "repeatable", "cost": null, "target": "enemy", "special": "deathriderWedge",
      "summary": "FIGHT ability after charging: D3 mortal (+D3 with a Liege-Kavalos), then move 10\".",
      "timing": "Any Combat Phase.",
      "declare": "The Deathriders charged this turn. Select an enemy unit in combat with them. Optionally pick a friendly Liege-Kavalos within their combat range.",
      "effect": "D3 mortal damage to the enemy (+D3 if a Liege-Kavalos was picked). Then the Deathriders (and the Liege) can move 10\", through enemy combat ranges, but not end in combat. This IS their Fight: no normal Fight after it.",
      "range": "In combat", "keywords": ["Core", "Attack", "Fight"], "targets": "Enemy unit in combat",
      "advice": "Hit-and-run: damage, then jump onto an objective or out of danger.", "synergies": "Impassive Retreat", "verified": true },

    /* ---------- MORGHAST ARCHAI ---------- */
    { "id": "discharge-armour", "name": "Discharge Armour", "source": "morghast-archai", "kind": "active",
      "phases": ["hero"], "whose": "any", "restriction": "turnArmy", "cost": null, "target": "friendlyWizard", "roll": "D6: 3+",
      "effects": [ { "on": "target", "name": "+1 to casting rolls (Discharge Armour)", "until": "endOfTurn", "kind": "buff", "castBonus": 1 } ],
      "summary": "Wizard within 12\": on 3+, +1 to its casting rolls this turn.",
      "timing": "Any Hero Phase. Once per turn (army).",
      "declare": "Select a visible friendly OBR Wizard wholly within 12\". Roll a D6.",
      "effect": "On a 3+, add 1 to that Wizard's casting rolls for the rest of the turn.",
      "range": "Wholly within 12\"", "keywords": [], "targets": "Friendly Wizard",
      "advice": "Use it BEFORE Nagash casts: Staff of Power + this = +3.", "synergies": "The Staff of Power", "verified": true },

    { "id": "ebon-wrought-armour", "name": "Ebon-wrought Armour", "source": "morghast-archai", "kind": "passive",
      "phases": ["any"], "whose": "any", "restriction": "passive",
      "summary": "Ward 3+ vs spells, prayers and manifestations only.",
      "timing": "Passive.", "declare": "-",
      "effect": "Ward 3+ against damage from Spell abilities, Prayer abilities and abilities used by Manifestations. Not a Ward against everything.",
      "range": "-", "keywords": [], "targets": "-", "advice": "", "synergies": "", "verified": true },

    /* ---------- MORTEK GUARD ---------- */
    { "id": "shields-of-the-legion", "name": "Shields of the Legion", "source": "mortek-guard", "kind": "reaction",
      "phases": ["shooting", "combat"], "whose": "opp", "restriction": "phaseArmy", "cost": null,
      "summary": "Reaction: -1 Rend vs friendly units in the Mortek Guard's combat range.",
      "timing": "Reaction: opponent declares an Attack ability targeting a visible friendly OBR unit within the Mortek Guard's combat range. Once per phase (army).",
      "declare": "-",
      "effect": "Subtract 1 from the Rend of weapons used in that Attack ability against friendly OBR units within the Mortek Guard's combat range.",
      "range": "Combat range", "keywords": ["Reaction"], "targets": "-",
      "advice": "Protects nearby units too, not only the Mortek Guard.", "synergies": "", "verified": true },

    /* ---------- MORTISAN BONESHAPER ---------- */
    { "id": "legion-quartermaster", "name": "Legion Quartermaster", "source": "mortisan-boneshaper", "kind": "passive",
      "phases": ["hero"], "whose": "any", "restriction": "passive",
      "summary": "Non-Hero OBR units wholly within 12\" roll 3 extra dice for Rally.",
      "timing": "Passive.", "declare": "-",
      "effect": "Whenever a friendly non-Hero OBR unit wholly within 12\" uses Rally, roll three additional D6 for Rally.",
      "range": "Wholly within 12\"", "keywords": [], "targets": "-", "advice": "In the Rally form, tick the Boneshaper box: you can then enter up to 9 rally points.", "synergies": "Rally", "verified": true },

    { "id": "boneshaper-rebuild", "name": "Boneshaper", "source": "mortisan-boneshaper", "kind": "active",
      "phases": ["hero"], "whose": "mine", "restriction": "phase", "cost": { "cp": 1 }, "target": "destroyedFriendly",
      "targetUnits": ["mortek-guard", "mortek-triaxes"], "special": "replaceHalf",
      "summary": "1 CP: rebuild a destroyed Mortek Guard / Triaxes unit at half size.",
      "timing": "Your Hero Phase.",
      "declare": "The Boneshaper is not in combat. Select a destroyed friendly Mortek Guard or Mortek Triaxes unit.",
      "effect": "Create a replacement unit with half the original models (round up), wholly within 12\" of the Boneshaper and not in combat.",
      "range": "Wholly within 12\"", "keywords": [], "targets": "Destroyed Mortek Guard / Triaxes",
      "advice": "Best with reinforced Mortek Guard.", "synergies": "", "verified": true },

    /* ---------- MORTISAN OSSIFECTOR ---------- */
    { "id": "refined-creations", "name": "Refined Creations", "source": "mortisan-ossifector", "kind": "active",
      "phases": ["hero"], "whose": "mine", "restriction": "turnArmy", "cost": null, "target": "friendly", "roll": "D6: 3+",
      "targetUnits": ["mortek-crawler", "gothizzar-harvester", "morghast-archai", "morghast-harbingers"],
      "effects": [ { "on": "target", "name": "+1 Rend (Refined Creations)", "until": "startOfMyNextTurn", "kind": "buff", "weaponMod": { "r": 1 } } ],
      "summary": "Crawler / Harvester / Morghast within 12\": on 3+, +1 Rend until your next turn.",
      "timing": "Your Hero Phase. Once per turn (army).",
      "declare": "Select a visible eligible friendly unit wholly within 12\": Mortek Crawler, Gothizzar Harvester, Morghast Archai or Morghast Harbingers. Roll a D6.",
      "effect": "On a 3+, add 1 to the Rend of the target's weapons until the start of your next turn. The Ossifector has Wizard (1).",
      "range": "Wholly within 12\"", "keywords": [], "targets": "Eligible constructs", "advice": "", "synergies": "", "verified": true },

    /* ---------- MORTISAN SOULREAPER ---------- */
    { "id": "necrotic-blast", "name": "Necrotic Blast", "source": "mortisan-soulreaper", "kind": "active",
      "phases": ["combat"], "whose": "any", "restriction": "turnArmy", "cost": null, "special": "necroticBlast",
      "summary": "D3 per enemy in combat (2+ = that much mortal damage); gain RDP = damage actually allocated.",
      "timing": "Any Combat Phase. Once per turn (army).",
      "declare": "Select every enemy unit in combat with the Soulreaper.",
      "effect": "Roll a D3 for each target. On 2+, inflict mortal damage equal to the roll. Then gain RDP equal to the damage points actually allocated (after Ward rolls).",
      "range": "In combat", "keywords": [], "targets": "All enemy units in combat with it",
      "advice": "Use it EARLY in the Combat Phase so the RDP can fuel other abilities.", "synergies": "Supreme Lord of the Bonereaper Legions, Pitiless Assault", "verified": true },

    { "id": "soulreaper-aura", "name": "Soulreaper", "source": "mortisan-soulreaper", "kind": "passive",
      "phases": ["combat"], "whose": "any", "restriction": "passive",
      "summary": "Enemies in combat with it: -1 to wound with ALL their combat attacks.",
      "timing": "Passive.", "declare": "-",
      "effect": "Subtract 1 from wound rolls for combat attacks made by enemy units while they are in combat with the Soulreaper (whatever they target).",
      "range": "In combat", "keywords": [], "targets": "-", "advice": "", "synergies": "", "verified": true },

    /* ---------- NECROPOLIS STALKERS ---------- */
    { "id": "fourfold-slayers", "name": "Fourfold Slayers", "source": "necropolis-stalkers", "kind": "active",
      "phases": ["combat"], "whose": "any", "restriction": "turnArmy", "cost": null, "target": "enemy", "special": "fourfold",
      "summary": "D6 per enemy model: mortal on 6 (on 5+ if 3+ Stalkers).",
      "timing": "Any Combat Phase. Once per turn (army).",
      "declare": "Select an enemy unit in combat with the Stalkers.",
      "effect": "Roll one D6 per model in the target unit. 1 mortal damage on the target for each 6, or for each 5+ if the Stalkers have 3 or more models.",
      "range": "In combat", "keywords": [], "targets": "Enemy unit in combat",
      "advice": "Excellent against big infantry hordes.", "synergies": "", "verified": true },

    /* ---------- MORTIS REAPERS (regular version) ---------- */
    { "id": "necrocaches", "name": "Necrocaches", "source": "mortis-reapers-tithe", "kind": "active",
      "phases": ["endTurn"], "whose": "any", "restriction": "turnArmy", "cost": null,
      "summary": "D3 per enemy in combat (2+ = that much mortal damage), then move 6\" out of combat.",
      "timing": "End of any turn. Once per turn (army).", "declare": "Pick every enemy unit in combat with this unit.",
      "effect": "Roll a D3 for each target. On a 2+, inflict mortal damage on it equal to the roll. Then this unit can move 6\": it can pass through enemy combat ranges but cannot end the move in combat.",
      "range": "In combat", "keywords": [], "targets": "All enemy units in combat with it", "advice": "Hit and get out before the enemy fights back.", "synergies": "", "verified": true },
    { "id": "no-escaping-the-tithe", "name": "No Escaping the Tithe", "source": "mortis-reapers-tithe", "kind": "active",
      "phases": ["movement"], "whose": "any", "restriction": "turnArmy", "cost": null,
      "summary": "No enemy within 6\": pick terrain within 3\", set the unit up again wholly within 3\" of it and more than 9\" from enemies.",
      "timing": "Any Movement Phase. Once per turn (army).", "declare": "No enemy units within 6\" of this unit. Pick a terrain feature within 3\" of this unit.",
      "effect": "Remove this unit and set it up again wholly within 3\" of that terrain feature and more than 9\" from all enemy units.",
      "range": "Terrain within 3\"", "keywords": [], "targets": "Terrain feature", "advice": "", "synergies": "", "verified": true },

    /* ---------- MORTEK TRIAXES ---------- */
    { "id": "balefire-braziers", "name": "Balefire Braziers", "source": "mortek-triaxes", "kind": "passive",
      "phases": ["any"], "whose": "any", "restriction": "passive",
      "summary": "Tokens: 2 Balefire Braziers per 10 models, placed next to the unit when it is first set up.",
      "timing": "Passive.", "declare": "-",
      "effect": "This unit has 2 Balefire Brazier tokens for every 10 models. After it is set up for the first time, place them next to it.",
      "range": "-", "keywords": [], "targets": "-", "advice": "", "synergies": "Cursed Flames, Atavistic Nightmares", "verified": true },
    { "id": "cursed-flames", "name": "Cursed Flames", "source": "mortek-triaxes", "kind": "reaction",
      "phases": ["shooting"], "whose": "any", "restriction": "turnArmy", "cost": null,
      "summary": "Reaction after shooting: if all attacks hit the same enemy, move 1 Brazier from the Triaxes next to that enemy.",
      "timing": "Reaction: you declared a Shoot ability for this unit. Once per turn (army).", "declare": "-",
      "effect": "After the Shoot ability is resolved, if all of this unit's attacks targeted the same enemy unit and this unit has a Balefire Brazier next to it, place 1 of those Braziers next to that enemy unit.",
      "range": "-", "keywords": ["Reaction"], "targets": "The enemy unit that was shot", "advice": "Shoot everything at one unit to mark it.", "synergies": "Atavistic Nightmares", "verified": true },
    { "id": "atavistic-nightmares", "name": "Atavistic Nightmares", "source": "mortek-triaxes", "kind": "passive",
      "phases": ["any"], "whose": "any", "restriction": "passive",
      "summary": "Enemy with a Brazier: -3 control to enemies in its combat range, and it cannot be healed or get models back.",
      "timing": "Passive.", "declare": "-",
      "effect": "While a Brazier of this unit is next to an enemy unit: subtract 3 from the control scores of enemy units within that enemy unit's combat range. If an ability would heal it or return slain models to it, nothing happens; instead, those Braziers go back next to the Triaxes.",
      "range": "-", "keywords": [], "targets": "-", "advice": "Great to steal an objective or stop a healing army.", "synergies": "Cursed Flames", "verified": true },

    /* ---------- REVENANT DRACONITH ---------- */
    { "id": "death-on-tattered-wings", "name": "Death on Tattered Wings", "source": "revenant-draconith", "kind": "passive",
      "phases": ["roundStart"], "whose": "any", "restriction": "passive",
      "summary": "Deployment: instead of deploying it, set it up in reserve high above the battlefield.",
      "timing": "Deployment Phase, if it has not been deployed.", "declare": "-",
      "effect": "Set up this unit in reserve high above the battlefield. It counts as deployed. Bring it down later with Loathsome Descent.",
      "range": "-", "keywords": ["Deploy"], "targets": "-", "advice": "", "synergies": "Loathsome Descent", "verified": true },
    { "id": "loathsome-descent", "name": "Loathsome Descent", "source": "revenant-draconith", "kind": "active",
      "phases": ["movement"], "whose": "mine", "restriction": "turn", "cost": null,
      "summary": "If high above the battlefield: set it up anywhere more than 9\" from all enemy units.",
      "timing": "Your Movement Phase.", "declare": "This unit is high above the battlefield.",
      "effect": "Set up this unit anywhere on the battlefield more than 9\" from all enemy units.",
      "range": "-", "keywords": [], "targets": "-", "advice": "", "synergies": "Death on Tattered Wings, Red Ruin", "verified": true },
    { "id": "red-ruin", "name": "Red Ruin", "source": "revenant-draconith", "kind": "active",
      "phases": ["endTurn"], "whose": "any", "restriction": "turnArmy", "cost": null, "target": "enemy", "roll": "D3: 2+",
      "summary": "Enemy in combat with it: D3, on 2+ that much mortal damage, heal that much, and it can go back high above the battlefield.",
      "timing": "End of any turn. Once per turn (army). Rampage.", "declare": "Pick an enemy unit in combat with this unit.",
      "effect": "Roll a D3. On a 2+: inflict mortal damage on the target equal to the roll, Heal (X) this unit where X is the roll, and you can remove this unit and set it up in reserve high above the battlefield.",
      "range": "In combat", "keywords": ["Rampage"], "targets": "Enemy unit in combat", "advice": "Hit, heal, then fly away and drop again next turn with Loathsome Descent.", "synergies": "Loathsome Descent", "verified": true },
    { "id": "deathless-monstrosity", "name": "Deathless Monstrosity", "source": "revenant-draconith", "kind": "active",
      "phases": ["hero"], "whose": "mine", "restriction": "turnArmy", "cost": null, "heal": 3,
      "summary": "Heal (3) this unit.",
      "timing": "Your Hero Phase. Once per turn (army). The Beast of Castle Sternieste.", "declare": "-",
      "effect": "Heal (3) this unit: remove up to 3 damage points from it.",
      "range": "-", "keywords": [], "targets": "This unit", "advice": "Use it every turn it has taken damage.", "synergies": "Red Ruin (also heals)", "verified": true },

    /* ---------- MORTIS REAPERS ---------- */
    { "id": "terminate-their-command", "name": "Terminate Their Command", "source": "mortis-reapers", "kind": "active",
      "phases": ["charge"], "whose": "any", "restriction": "turnArmy", "cost": null, "target": "enemy", "enemyDamage": "Mortal damage on the enemy Hero (after its ward rolls)", "roll": "Automatic if the Hero is isolated (3\"), else D6: 3+",
      "summary": "In combat: jump next to a visible enemy Hero within 12\" (automatic if it is 3\"+ from other enemies, else 3+).",
      "timing": "Any Charge Phase. Once per turn (army).",
      "declare": "The Mortis Reapers are in combat. Select a visible enemy Hero within 12\".",
      "effect": "If that Hero is more than 3\" from every other enemy unit, it works automatically; otherwise roll a D6, 3+. Remove the Mortis Reapers and set them up within 1\" of the target. The target also suffers mortal damage: enter it in the box (amount to verify with your warscroll).",
      "range": "12\"", "keywords": [], "targets": "Enemy Hero",
      "advice": "Escape a bad combat and threaten a Hero.", "synergies": "", "verified": false },

    { "id": "coldness-of-death", "name": "The Coldness of Death", "source": "mortis-reapers", "kind": "active",
      "phases": ["endTurn"], "whose": "any", "restriction": "turnArmy", "cost": null, "requires": { "fury": true },
      "summary": "If they killed an enemy Hero in combat this turn: opponent's fury goes to 0.",
      "timing": "End of any turn. Once per turn (army).",
      "declare": "An enemy Hero was destroyed by this unit's combat attacks this turn.",
      "effect": "The opponent reduces their fury level to 0.",
      "range": "-", "keywords": [], "targets": "-", "advice": "", "synergies": "", "verified": true },

    /* ---------- SPELL LORE ---------- */
    { "id": "drain-vitality", "name": "Drain Vitality", "source": "lore", "kind": "spell", "castValue": 7,
      "phases": ["hero"], "whose": "mine", "restriction": "turnArmy", "cost": null, "target": "enemy",
      "effects": [ { "on": "enemy", "name": "-1 to hit and -1 to save", "until": "startOfMyNextTurn", "kind": "debuff" } ],
      "summary": "CV 7: enemy within 12\": -1 to hit and save until your next turn.",
      "timing": "Your Hero Phase.", "declare": "Visible enemy unit within 12\" of the caster.",
      "effect": "Subtract 1 from its hit rolls and save rolls until the start of your next turn.",
      "range": "12\"", "keywords": ["Spell"], "targets": "Enemy unit", "advice": "", "synergies": "", "verified": true },

    { "id": "empower-nadirite-weapons", "name": "Empower Nadirite Weapons", "source": "lore", "kind": "spell", "castValue": 5,
      "phases": ["hero"], "whose": "mine", "restriction": "repeatable", "cost": null, "target": "friendly",
      "effects": [ { "on": "target", "name": "Empower: melee weapons have Crit (2 Hits)", "until": "startOfMyNextTurn", "kind": "buff" } ],
      "secondEffect": { "on": "target", "name": "Empower x2: melee crits on unmodified 5+", "until": "startOfMyNextTurn", "kind": "buff" },
      "summary": "CV 5, Unlimited: friendly unit's melee weapons gain Crit (2 Hits). Cast it again on the same unit: crits on 5+.",
      "timing": "Your Hero Phase. Unlimited.", "declare": "Visible friendly OBR unit wholly within 12\".",
      "effect": "Its melee weapons gain Crit (2 Hits) until the start of your next turn. If all its non-Companion melee weapons already have Crit (2 Hits), crits happen on unmodified 5+ instead.",
      "range": "Wholly within 12\"", "keywords": ["Spell", "Unlimited"], "targets": "Friendly unit", "advice": "", "synergies": "", "verified": true },

    { "id": "immolating-flames", "name": "Immolating Flames", "source": "lore", "kind": "spell", "castValue": 6,
      "phases": ["hero"], "whose": "mine", "restriction": "turnArmy", "cost": null, "target": "friendly",
      "effects": [ { "on": "target", "name": "Immolating Flames (slain models hit back)", "until": "startOfMyNextTurn", "kind": "buff" } ],
      "summary": "CV 6: when a model of the target is slain in combat, roll Health dice: 5+ = 1 mortal back.",
      "timing": "Your Hero Phase.", "declare": "Visible friendly OBR unit wholly within 12\".",
      "effect": "Until the start of your next turn, when a model from the target is slain by a combat attack, roll dice equal to the target's Health. Each 5+ inflicts 1 mortal damage on the attacking unit after the Fight is resolved.",
      "range": "Wholly within 12\"", "keywords": ["Spell"], "targets": "Friendly unit",
      "advice": "Best on high-Health models (Morghast, Immortis Guard).", "synergies": "", "verified": true },

    /* ---------- UNIVERSAL (core rules, short summaries, all to verify) ---------- */
    { "id": "rally", "name": "Rally", "source": "universal", "kind": "active", "special": "rally",
      "phases": ["hero"], "whose": "any", "restriction": "phaseArmy", "cost": { "cp": 1 },
      "summary": "Command, 1 CP, any Hero Phase: a unit not in combat makes 6 rally rolls; each 4+ = 1 rally point to heal or return models.",
      "timing": "Any Hero Phase. Command.", "declare": "A friendly unit that is not in combat.",
      "effect": "Make 6 rally rolls (D6). Each 4+ gives 1 rally point. Spend them in any mix: 1 point = Heal (1) that unit; points equal to its Health = return 1 slain model to it. Unspent points are lost.",
      "range": "-", "keywords": ["Command"], "targets": "Your unit", "advice": "", "synergies": "Banner of Old Ossia (spend rally points on other units). Legion Quartermaster (Mortisan Boneshaper: 3 more dice).", "verified": true },
    { "id": "redeploy", "name": "Redeploy", "source": "universal", "kind": "active", "manifestationsToo": true, "phases": ["movement"], "whose": "opp", "restriction": "phaseArmy", "cost": {"cp":1}, "summary": "Command, 1 CP: in the enemy Movement Phase, a unit not in combat moves up to D6\".", "timing": "Opponent's Movement Phase. Command.", "declare": "A friendly unit that is not in combat.", "effect": "Each model in that unit can move up to D6\". It cannot pass through or end within the combat range of an enemy unit. Keywords: Run, Move.", "keywords": ["Command","Run","Move"], "targets": "Your unit", "advice": "", "synergies": "", "verified": true },
    { "id": "counter-charge", "name": "Counter-charge", "source": "universal", "kind": "active", "phases": ["charge"], "whose": "opp", "restriction": "phaseArmy", "cost": {"cp":2}, "summary": "Command, 2 CP: in the enemy Charge Phase, a unit not in combat can Charge.", "timing": "Opponent's Charge Phase. Command.", "declare": "A friendly unit that is not in combat.", "effect": "That unit can use a Charge ability as if it were your Charge Phase.", "keywords": ["Command"], "targets": "Your unit", "advice": "", "synergies": "", "verified": true },
    { "id": "all-out-attack", "name": "All-out Attack", "source": "universal", "kind": "reaction", "phases": ["shooting","combat"], "whose": "any", "restriction": "phaseArmy", "cost": {"cp":1}, "effects": [{"on":"actor","name":"All-out Attack: +1 to hit (this attack)","until":"endOfPhase","kind":"buff","weaponMod":{"hit":1,"companion":true}},{"on":"actor","name":"All-out Attack: -1 to save rolls (rest of the turn)","until":"endOfTurn","kind":"debuff"}], "summary": "Reaction, 1 CP: +1 to hit for that attack (Companion weapons too), but -1 to save for the rest of the turn.", "timing": "Reaction: you declared an Attack ability. Command.", "declare": "The unit using that Attack ability.", "effect": "Add 1 to hit rolls for that Attack ability, also for Companion weapons. For the rest of the turn, subtract 1 from save rolls for that unit.", "keywords": ["Command"], "targets": "Attacking unit", "advice": "", "synergies": "", "verified": true },
    { "id": "all-out-defence", "name": "All-out Defence", "source": "universal", "kind": "reaction", "phases": ["shooting","combat"], "whose": "any", "restriction": "phaseArmy", "cost": {"cp":1}, "summary": "Reaction, 1 CP: +1 to save rolls for a unit targeted by an enemy attack.", "timing": "Reaction: your opponent declared an Attack ability. Command.", "declare": "A unit targeted by that Attack ability.", "effect": "Add 1 to save rolls for that unit until that Attack ability has been resolved.", "keywords": ["Command"], "targets": "Your unit", "advice": "", "synergies": "Inviolate Legions (Ward 5+) on the same attack.", "verified": true },
    { "id": "activate-place-of-power", "name": "Activate Place of Power", "source": "universal", "kind": "active", "special": "placeOfPower", "actor": "hero",
      "phases": ["turnStart"], "whose": "any", "restriction": "turnArmy", "cost": null, "roll": "D6: 2+ (on a 1, D3 mortal damage on the Hero)",
      "summary": "Start of any turn: a Hero within 3\" of a Place of Power rolls a D6. 2+: +1 to casting rolls this turn (Wizard), OR Unbind and Banish as a Wizard (1) this turn (non-Wizard). On a 1: D3 mortal damage on the Hero.",
      "timing": "Start of any turn. Once per turn (army).", "declare": "Pick a friendly Hero within 3\" of a terrain feature with the Place of Power ability.",
      "effect": "Roll a D6. On a 1, the Hero suffers D3 mortal damage. On a 2+, pick one for the rest of the turn: a Wizard (or Priest) Hero adds 1 to its casting (or chanting) rolls; or a Hero that is not a Wizard or Priest can use Unbind and Banish Manifestation as if it had Wizard (1). (A third option, rage dice, only concerns other armies.)",
      "range": "Within 3\" of the Place of Power", "keywords": ["Core"], "targets": "Your Hero",
      "advice": "Mark the Places of Power on the battleplan. A Wizard near one casts with +1 all turn; a fighting Hero near one can banish enemy manifestations.",
      "synergies": "Nagash, Boneshaper, Soulreaper casting rolls. Banish Manifestation.", "verified": false, "todo": "Sources disagree on the exact wording (Core Rules terrain 2026-27): check your rules." },
    { "id": "banish-manifestation", "name": "Banish Manifestation", "source": "universal", "kind": "active", "special": "banish", "perUnit": true, "usesCast": true,
      "phases": ["hero"], "whose": "any", "restriction": "phase", "cost": null, "actor": "wizard", "roll": "2D6 banishment roll: equal or higher than the manifestation's Banishment value",
      "summary": "A Wizard (or Priest) picks an enemy manifestation within 30\": 2D6, equal or higher than its Banishment value = banished. Uses one cast.",
      "timing": "Your Hero Phase (or the enemy one with Magical Intervention).", "declare": "Pick a friendly Wizard or Priest, then a visible enemy manifestation within 30\" of it.",
      "effect": "Make a banishment roll of 2D6. If it is equal to or higher than the manifestation's Banishment value, the manifestation is banished and removed from the battlefield. It uses one of the Wizard's casts for this phase (Core Rules 7.2).",
      "range": "30\"", "keywords": [], "targets": "Enemy manifestation", "advice": "Look at the enemy manifestation's warscroll for its Banishment value.", "synergies": "Magical Intervention", "verified": false },
    { "id": "magical-intervention", "name": "Magical Intervention", "source": "universal", "kind": "reaction",
      "phases": ["hero"], "whose": "opp", "restriction": "phaseArmy", "cost": { "cp": 1 }, "target": "friendlyWizard",
      "effects": [ { "on": "target", "name": "Magical Intervention: can cast 1 spell or summon now (-1 to cast)", "until": "endOfPhase", "kind": "buff", "flag": "magicalIntervention", "castBonus": -1 } ],
      "summary": "Command, 1 CP: one Wizard can cast a spell (or summon a manifestation) in the opponent's Hero Phase, -1 to cast.",
      "timing": "Enemy Hero Phase. Command.", "declare": "Pick a friendly Wizard (or Priest).", "effect": "That unit can use a Spell (or Prayer, Banish) ability as if it were your Hero Phase, with -1 to the casting (or chanting) roll. After you choose it, its spells and the manifestation summons are unlocked in the Battle tab until it casts.",
      "range": "-", "keywords": ["Command"], "targets": "Your Wizard", "advice": "", "synergies": "", "verified": true },
    { "id": "covering-fire", "name": "Covering Fire", "source": "universal", "kind": "active", "phases": ["shooting"], "whose": "opp", "restriction": "phaseArmy", "cost": {"cp":1}, "summary": "Command, 1 CP: in the enemy Shooting Phase, a unit not in combat shoots the closest enemy (-1 to hit).", "timing": "Opponent's Shooting Phase. Command.", "declare": "A friendly unit that did not Run this turn and is not in combat. Target: the closest enemy unit it can shoot (not a manifestation or faction terrain).", "effect": "Resolve shooting attacks against that target, with -1 to the hit rolls.", "keywords": ["Command","Attack","Shoot"], "targets": "Your unit", "advice": "Only units with ranged weapons. Manifestations cannot use commands (to verify), so not the Bone-tithe Shrieker or the Soulstealer Carrion.", "synergies": "Ruthless Extermination", "verified": true },
    { "id": "at-the-double", "name": "At the Double", "source": "universal", "kind": "reaction", "actor": "runner", "effects": [{"on":"actor","name":"At the Double: Run = Move + 6 (no run roll)","until":"endOfPhase","kind":"buff","moveBonus":6}], "phases": ["movement"], "whose": "mine", "restriction": "phaseArmy", "cost": {"cp":1}, "summary": "Reaction, 1 CP: when a unit Runs, no run roll: it moves Move + 6\".", "timing": "Reaction: you declared a Run ability. Command.", "declare": "The unit using that Run ability.", "effect": "Do not make a run roll. Add 6\" to the Move characteristic for that Run instead.", "keywords": ["Command"], "targets": "Your unit", "advice": "Not for a unit that used Remorseless March (it cannot Run).", "synergies": "", "verified": true },
    { "id": "forward-to-victory", "name": "Forward to Victory", "source": "universal", "kind": "reaction", "phases": ["charge"], "whose": "any", "restriction": "phaseArmy", "cost": {"cp":1}, "summary": "Reaction, 1 CP: re-roll the charge roll.", "timing": "Reaction: you declared a Charge ability. Command.", "declare": "The unit using that Charge ability.", "effect": "You can re-roll the charge roll.", "keywords": ["Command"], "targets": "Your unit", "advice": "", "synergies": "Counter-charge in the enemy Charge Phase.", "verified": true },
    { "id": "power-through", "name": "Power Through", "source": "universal", "kind": "active", "special": "powerThrough", "target": "enemy", "phases": ["endTurn"], "whose": "any", "restriction": "phaseArmy", "cost": {"cp":1}, "summary": "Command, 1 CP, end of any turn: a unit that charged deals D3 mortal damage to an enemy in combat with lower Health, then moves.", "timing": "End of any turn. Command.", "declare": "A friendly unit that charged this turn. Target: an enemy unit in combat with it, with a lower Health characteristic.", "effect": "Inflict D3 mortal damage on the target. Then the unit can move up to its Move. It can pass through and end within the combat range of enemies that were in combat with it, but not other enemies. It does not have to end in combat.", "keywords": ["Command","Move"], "targets": "Your unit", "advice": "Great for Kavalos (Health 3) or the Harvester (10) against weaker units.", "synergies": "", "verified": true },

    /* ---------- MANIFESTATIONS (shown only while on the battlefield) ---------- */
    { "id": "no-escape", "name": "No Escape", "source": "manifestation", "manifestation": "bone-tithe-shrieker", "kind": "passive",
      "phases": ["any"], "whose": "any", "restriction": "passive",
      "summary": "Bone-tithe Shrieker: enemy units within 12\" subtract 1 from ward rolls.",
      "timing": "Passive, while the Bone-tithe Shrieker is on the battlefield.", "declare": "-",
      "effect": "Subtract 1 from ward rolls for enemy units while they are within 12\" of this manifestation.",
      "range": "12\"", "keywords": [], "targets": "Enemy units within 12\"",
      "advice": "Park it near enemy units that rely on a Ward save before you attack them.", "synergies": "Ruthless Extermination (also vs Ward)", "verified": true },
    { "id": "aviarch-sentry", "name": "Aviarch Sentry", "source": "manifestation", "manifestation": "soulstealer-carrion", "kind": "passive",
      "phases": ["any"], "whose": "any", "restriction": "passive",
      "summary": "Soulstealer Carrion: enemy units within 6\" get -10 control score.",
      "timing": "Passive, while the Soulstealer Carrion is on the battlefield.", "declare": "-",
      "effect": "Subtract 10 from the control scores of enemy units while they are within 6\" of this manifestation.",
      "range": "6\"", "keywords": [], "targets": "Enemy units within 6\"",
      "advice": "Fly it (Move 10\") onto a contested objective to steal it before the end of the turn.", "synergies": "Mortarch of the Necropolis (+3 control)", "verified": true }
  ],

  /* Faction terrain: fights in the Combat Phase like a unit */
  "terrain": [
    { "id": "bone-tithe-nexus", "name": "Bone-tithe Nexus", "health": 13, "save": "4+", "terrainAbilities": ["Unstable", "Cover"],
      "weaponList": [ { "name": "Almighty Obsidian Blade", "a": 2, "hit": "4+", "w": "2+", "r": 2, "d": 3 } ],
      "auraByRound": [9, 12, 15, 18, 21],
      "abilities": "Deadly Aura (passive): enemy units cannot be set up within X\" of this terrain feature. X depends on the battle round: 1: 9\", 2: 12\", 3: 15\", 4: 18\", 5: 21\"." }
  ],

  "manifestations": [
    { "id": "bone-tithe-shrieker", "name": "Bone-tithe Shrieker", "castValue": 6, "setup": "Wholly within 12\" of the caster, visible to them, more than 9\" from all enemy units. Only if there is no friendly Bone-tithe Shrieker on the battlefield.",
      "move": "8\"", "health": 7, "save": "5+", "banishment": "7+", "ward": "6+", "keywords": ["Manifestation", "Endless Spell", "Fly", "Ward (6+)"],
      "weapons": "Soul-rending Shriek: ranged 12\" (Shoot in Combat) and melee, 4 attacks, Hit 3+, Wound 4+, Rend 1, Damage D3.", "weaponList": [{"name":"Soul-rending Shriek","a":4,"hit":"3+","w":"4+","r":1,"d":"D3","range":"12\"","tags":["Shoot in Combat"]},{"name":"Soul-rending Shriek","a":4,"hit":"3+","w":"4+","r":1,"d":"D3"}],
      "abilities": "No Escape (passive): enemy units within 12\" subtract 1 from their ward rolls.", "verified": true },
    { "id": "nightmare-predator", "name": "Nightmare Predator", "castValue": 6, "setup": "Wholly within 12\" of the caster, visible, more than 9\" from enemy units (to verify).",
      "move": "8\"", "health": 7, "save": "5+", "banishment": "7+", "ward": "6+", "keywords": ["Manifestation", "Endless Spell", "Fly", "Ward (6+)"],
      "weapons": "Lacerating Claws: melee, 6 attacks, Hit 4+, Wound 2+, Rend 2, Damage 2.", "weaponList": [{"name":"Lacerating Claws","a":6,"hit":"4+","w":"2+","r":2,"d":2}],
      "abilities": "Death Incarnate (end of any turn): if destroyed or banished this turn and its summoner is still on the battlefield, roll a dice (+1 if it slew enemy models in combat this turn). On 4+ it comes back.", "verified": true },
    { "id": "soulstealer-carrion", "name": "Soulstealer Carrion", "castValue": 6, "setup": "Wholly within 12\" of the caster, visible, more than 9\" from enemy units (to verify).",
      "move": "10\"", "health": 7, "save": "5+", "banishment": "7+", "ward": "6+", "keywords": ["Manifestation", "Endless Spell", "Fly", "Ward (6+)"],
      "weapons": "Spectral Claws and Beak: melee, 6 attacks, Hit 4+, Wound 2+, Rend 1, Damage D3.", "weaponList": [{"name":"Spectral Claws and Beak","a":6,"hit":"4+","w":"2+","r":1,"d":"D3"}],
      "abilities": "Aviarch Sentry (passive): enemy units within 6\" get -10 to their control scores.", "verified": true }
  ],

  /* Static order-of-operations checklists, shown in the Battle tab.
     Key: profile -> phase -> "mine" / "opp". These are SUGGESTIONS, not rules. */
  /* A tip that contains one of these words is shown only if one of those units is alive in the army */
  "reminderNeeds": {
    "Harvester": ["gothizzar-harvester"],
    "Ossifector": ["mortisan-ossifector"],
    "Morghast": ["morghast-archai"],
    "Ebon-wrought": ["morghast-archai"],
    "Boneshaper": ["mortisan-boneshaper"],
    "Necrotic Blast": ["mortisan-soulreaper"],
    "Immortal Bulwark": ["immortis-guard"],
    "Fourfold Slayers": ["necropolis-stalkers"],
    "Mortek Guard": ["mortek-guard"],
    "Shields of the Legion": ["mortek-guard"],
    "Terminate Their Command": ["mortis-reapers"],
    "Nagash": ["nagash"],
    "Hand of Dust": ["nagash"],
    "Supreme Lord of the Undead": ["nagash"],
    "Invocation": ["nagash"],
    "Katakros": ["katakros"],
    "Aviarch Spymaster": ["katakros"],
    "Wizard": ["nagash", "mortisan-boneshaper", "mortisan-ossifector", "mortisan-soulreaper"],
    "manifestations": ["nagash", "mortisan-boneshaper", "mortisan-ossifector", "mortisan-soulreaper"],
    "Magical Intervention": ["nagash", "mortisan-boneshaper", "mortisan-ossifector", "mortisan-soulreaper"]
  },

  "reminders": {
    "all": {
      "roundStart": { "mine": ["Choose who takes the first turn (roll-off).", "Immortal Elite: pick ONE Hero to generate RDP.", "Add this round's CP."], "opp": ["Choose who takes the first turn (roll-off).", "Immortal Elite: pick ONE Hero to generate RDP.", "Add this round's CP."] },
      "turnStart": { "mine": ["Check start-of-turn abilities.", "Effects 'until the start of your next turn' end now."], "opp": ["Check start-of-turn abilities."] },
      "movement": { "mine": ["Spend RDP: Remorseless March (+3\") or Impassive Retreat.", "A unit can only use ONE Relentless Discipline ability per phase.", "Units on objectives that used RDP get +3 control with Katakros."], "opp": ["Redeploy (1 CP) if an enemy ends a move within 9\"."] },
      "shooting": { "mine": ["Ruthless Extermination vs units with a Ward."], "opp": ["Keep RDP for Inviolate Legions (Ward 5+).", "Shields of the Legion: -1 Rend near the Mortek Guard."] },
      "charge": { "mine": ["Terminate Their Command (Mortis Reapers in combat)."], "opp": ["Covering Fire / Counter-charge if useful."] },
      "endTurn": { "mine": ["Bone Harvest (Harvester).", "Hand of Dust (Nagash in combat with a Hero/Monster)."], "opp": ["Bone Harvest (Harvester).", "Hand of Dust (Nagash in combat with a Hero/Monster)."] }
    },
    "katakros": {
      "hero": { "mine": ["Aviarch Spymaster on the most dangerous enemy unit.", "Refined Creations (Ossifector) on a Harvester / Morghast.", "Repair Construct if the Harvester is Full.", "Boneshaper: rebuild destroyed Mortek Guard (1 CP)."], "opp": ["Aviarch Spymaster: stop a key enemy unit from using commands."] },
      "combat": { "mine": ["1. Is Katakros OUT of combat? (needed for fight-twice)", "2. Which friendly units in combat are wholly within 12\" of him?", "3. Necrotic Blast FIRST to gain RDP.", "4. Fight twice on a unit with low Health per model (cheap).", "5. Immortal Bulwark vs a unit that charged you.", "6. Fourfold Slayers vs a big unit.", "7. Pitiless Assault (+1 to wound) on units that won't fight twice.", "8. Track Strike-last after a first Fight.", "9. +3 control for units that used RDP (Katakros)."], "opp": ["Inviolate Legions when a key unit is attacked.", "Shields of the Legion (-1 Rend).", "Necrotic Blast early for RDP.", "Fight twice is usable in ANY Combat Phase."] }
    },
    "nagash": {
      "hero": { "mine": ["1. Is Nagash Battle Damaged? (power level)", "2. Discharge Armour (Morghast) on Nagash BEFORE casting.", "3. Is the Harvester Full? Repair Construct.", "4. Supreme Lord of the Undead: bring back an expensive unit?", "5. Cast spells: Invocation (each target once per turn), lore spells.", "6. Summon manifestations.", "7. Check remaining casts per Wizard."], "opp": ["Magical Intervention (1 CP) to cast in the enemy Hero Phase."] },
      "combat": { "mine": ["Immortal Bulwark vs a unit that charged.", "Pitiless Assault (+1 to wound).", "Plan Hand of Dust at end of turn: is Nagash in combat with a Hero/Monster?"], "opp": ["Inviolate Legions when a key unit is attacked.", "Ebon-wrought Armour: Ward 3+ vs spells only.", "Plan Hand of Dust at end of turn."] }
    }
  },

  /* Pre-game checklist, shown in the Battle tab before round 1.
     "input" = something the app lets you fill in at that step. To verify against your battle pack. */
  "setupSteps": [
    { "id": "army", "text": "Check your army list", "detail": "Army tab: units, model counts, Health, Relentless Discipline and Wizard levels. Fill in anything marked ?." },
    { "id": "battleplan", "text": "Pick the battleplan / battle pack", "detail": "Note if this game uses the fury mechanic (Settings).", "input": "fury" },
    { "id": "formation", "text": "Choose your battle formation", "detail": "What each formation does is shown below. Pick one.", "input": "formation" },
    { "id": "enhancements", "text": "Note your enhancements, spell lore and manifestation lore", "detail": "Heroic trait, artefact, spell lore, manifestation lore (Army tab notes)." },
    { "id": "tactics", "text": "Choose your 2 battle tactic cards", "detail": "Each army picks 2 battle tactic cards for the whole battle.", "input": "tactics" },
    { "id": "terrain", "text": "Set up terrain and objectives", "detail": "As shown on the battleplan map." },
    { "id": "deploy", "text": "Roll off, pick territories and deploy", "detail": "Alternate deployment. Use Deployment Phase abilities." },
    { "id": "startOfBattle", "text": "Start-of-battle choices", "detail": "After Deployment Phase abilities, before deciding who goes first: hideout (Blazing Onslaught), fugitive (Burning for Vengeance).", "input": "startOfBattle" },
    { "id": "first", "text": "Decide who takes the first turn", "detail": "Then press Start the battle: round 1 begins with Immortal Elite." }
  ],

  /* Battle tactic cards. Short summaries in my own words: check the exact wording on your cards.
     "vp" is added to your score when you mark a tactic as completed. */
  "primaryScoring": {
    "text": "End of your turn: score the primary mission. To verify with your battleplan (some battleplans score differently).",
    "items": [
      { "id": "one", "text": "You control at least 1 objective", "vp": 1 },
      { "id": "two", "text": "You control 2 or more objectives", "vp": 1 },
      { "id": "more", "text": "You control more objectives than your opponent", "vp": 1 }
    ],
    "verified": false
  },
  "battleTactics": {
    "rules": "At the start of your turn, you can pick 1 battle tactic from EACH card in play. On a card, go from the top down: Strike unlocks once Affray is completed, Domination once Strike is completed. At the end of your turn, check each one. A completed tactic cannot be picked again. If you take a double turn (first turn of a round right after your last turn), you cannot pick a battle tactic in that turn (to verify with your battle pack).",
    "inOrder": true,
    "cardsPerArmy": 2,
    "cards": [
      { "id": "blazing-onslaught", "number": 1, "name": "Blazing Onslaught",
        "setup": "Start of battle (after Deployment Phase abilities, before choosing who goes first): your opponent picks 1 non-Faction Terrain feature in their territory as their hideout. It cannot be removed.",
        "setupField": "hideout", "setupLabel": "Enemy hideout (terrain feature)",
        "tactics": [
          { "id": "master-of-arms", "type": "Affray", "name": "Master of Arms", "vp": 5, "text": "The same enemy unit had damage allocated to it in 3 different phases this turn." },
          { "id": "break-their-defences", "type": "Strike", "name": "Break Their Defences", "vp": 5, "text": "You control the enemy hideout." },
          { "id": "no-survivors", "type": "Domination", "name": "No Survivors", "vp": 5, "text": "2+ enemy units were destroyed this turn AND you control the enemy hideout." }
        ] },
      { "id": "siege-of-ashes", "number": 2, "name": "Siege of Ashes",
        "tactics": [
          { "id": "form-a-wall", "type": "Affray", "name": "Form a Wall", "vp": 5, "text": "2+ friendly units wholly outside friendly territory, wholly within 6\" of it, and within 3\" of each other." },
          { "id": "outpost-resupply", "type": "Strike", "name": "Outpost Resupply", "vp": 5, "text": "You control an objective in enemy territory contested by a friendly unit that did not use a Move ability this turn AND another friendly unit that charged this turn." },
          { "id": "repel-the-attackers", "type": "Domination", "name": "Repel the Attackers", "vp": 5, "text": "3+ friendly units within 3\" of the centre of the battlefield, not in combat." }
        ] },
      { "id": "flanking-firestorm", "number": 3, "name": "Flanking Firestorm",
        "tactics": [
          { "id": "ambuscade", "type": "Affray", "name": "Ambuscade", "vp": 5, "text": "2+ objectives or non-Faction terrain features you control are each contested by a different friendly unit that is more than 6\" from friendly territory and was not set up this turn." },
          { "id": "surround-the-enemy", "type": "Strike", "name": "Surround the Enemy", "vp": 5, "text": "2+ friendly units (not set up this turn) are each within 9\" of a different battlefield corner and wholly outside friendly territory." },
          { "id": "claim-whats-yours", "type": "Domination", "name": "Claim What's Yours", "vp": 5, "text": "More friendly than enemy units in enemy territory AND at least 1 friendly Hero wholly within enemy territory." }
        ] },
      { "id": "smokescreen", "number": 4, "name": "Smokescreen",
        "tactics": [
          { "id": "keep-the-enemy-close", "type": "Affray", "name": "Keep the Enemy Close", "vp": 5, "text": "You control an objective that is contested by at least 1 enemy unit." },
          { "id": "feign-weakness", "type": "Strike", "name": "Feign Weakness", "vp": 5, "text": "More friendly units than enemy units were destroyed this turn." },
          { "id": "execute-the-plan", "type": "Domination", "name": "Execute the Plan", "vp": 5, "text": "You control every objective in enemy territory." }
        ] },
      { "id": "burning-for-vengeance", "number": 5, "name": "Burning for Vengeance",
        "setup": "Start of battle (after Deployment Phase abilities, before choosing who goes first): pick an enemy Hero (on the battlefield or in reserve) to be the fugitive for the rest of the battle.",
        "setupField": "fugitive", "setupLabel": "Enemy fugitive (Hero)",
        "tactics": [
          { "id": "search-every-inch", "type": "Affray", "name": "Search Every Inch", "vp": 5, "text": "A different friendly unit wholly within each large quarter, all more than 9\" from the centre, and no more than 1 of them set up this turn." },
          { "id": "quick-pursuit", "type": "Strike", "name": "Quick Pursuit", "vp": 5, "text": "EITHER 3+ friendly units not in combat within 12\" of the fugitive, OR the fugitive is not on the battlefield." },
          { "id": "bring-them-in", "type": "Domination", "name": "Bring Them In", "vp": 5, "text": "EITHER 3+ friendly units in combat with the fugitive, OR no fugitive on the battlefield and 3+ friendly units contest the same objective wholly outside friendly territory." }
        ] },
      { "id": "legend-of-the-parch", "number": 6, "name": "Legend of the Parch",
        "tactics": [
          { "id": "daring-rescue", "type": "Affray", "name": "Daring Rescue", "vp": 5, "text": "An enemy unit that was in combat at the start of the turn was destroyed by a combat attack from a friendly unit that charged this turn." },
          { "id": "command-from-the-front", "type": "Strike", "name": "Command from the Front", "vp": 5, "text": "2+ friendly Heroes on the battlefield, all of them within 9\" of a visible enemy unit, and no friendly Hero was slain this turn." },
          { "id": "hero-of-legend", "type": "Domination", "name": "Hero of Legend", "vp": 5, "text": "You control an objective wholly outside your territory that you did not control at the start of the turn, and a friendly Hero is contesting it." }
        ] }
    ]
  },

  "glossary": [
    { "term": "Wholly within", "text": "Every part of every model's base is within the distance." },
    { "term": "Combat range", "text": "Distance within which a unit counts as in combat with an enemy (usually 3\")." },
    { "term": "Ward", "text": "A roll made for each damage point: on the value or more, that damage point is ignored." },
    { "term": "Rend", "text": "Subtracted from the target's save roll." },
    { "term": "Mortal damage", "text": "Damage that skips hit, wound and save rolls (Ward still applies)." },
    { "term": "Strike-first / Strike-last", "text": "Changes the order in which units fight in the Combat Phase." },
    { "term": "Crit (2 Hits)", "text": "An unmodified hit roll of 6 scores 2 hits instead of 1." },
    { "term": "Anti-charge (+1 Rend)", "text": "+1 Rend against a unit that charged this turn." },
    { "term": "Control score", "text": "Used to decide who controls an objective." },
    { "term": "Reaction", "text": "An ability used in response to something (e.g. an enemy declaring an attack)." },
    { "term": "Command", "text": "An ability that costs Command Points (CP). Each command once per phase per army." },
    { "term": "Miscast", "text": "Casting roll that fails badly: Nagash loses the Staff of Power bonus for the turn." },
    { "term": "Relentless Discipline (RDP)", "text": "OBR resource gained at the start of each round (Immortal Elite). Lost at the end of the round. A unit can use only one Relentless Discipline ability per phase." }
  ]
};
