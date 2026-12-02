# Project: Ossiarch Bonereapers Battle Assistant (original spec)

> Saved word for word from the prompt the user received from another AI (1 December 2026).
> It is the reference for what this app should do. See README.md for what is built.

## 1. About me and the objective
I am a Warhammer player who has experience playing Necrons in Warhammer 40,000 and is currently learning to play Ossiarch Bonereapers (OBR) in Warhammer Age of Sigmar.
I am also an intermediate programmer with experience in Unity, C++, C# and Godot.
I want you to create a mobile-friendly application that acts as my personal battle assistant when playing Age of Sigmar.
My biggest difficulty is not understanding individual abilities but remembering all the abilities, synergies, reactions and opportunities available during each phase of the game.
I want an interactive application that guides me through an actual battle and helps me develop good habits until I can play my army without assistance.
This is not simply an army builder or a collection of warscrolls. It is an interactive battle companion.

## 2. Application requirements
Create a fully functional application that I can use on my Samsung S24 Android phone and my Windows computer.
Ideally, create a Progressive Web App (PWA) or a standalone HTML application that:
* Works offline.
* Does not require a subscription.
* Does not require an account.
* Automatically saves my battle progress.
* Can be opened from my phone's home screen when supported.
* Has large, easy-to-press buttons.
* Uses a dark interface with gold, ivory and bone-colored accents inspired by Ossiarch Bonereapers.
* Is optimized for portrait orientation.
* Allows me to quickly find information without scrolling through unnecessary rules.
I want a real working application, not just a visual prototype.
Keep the rules database separate from the application logic so that future balance updates and warscroll changes can be implemented easily.

## 3. My two armies
I am developing two different Ossiarch Bonereapers armies.
Army 1 — Katakros army. This army is built around Katakros and focuses on: Relentless Discipline Points; Battlefield control; Durable infantry; Unit synergies; Fighting twice; Protecting important units; Controlling objectives; Disabling enemy commands.
Army 2 — Nagash army. This army is built around Nagash and focuses on: Magic; Manifestations; Resurrection; Powerful elite units; Mortal damage; Improving Ward saves; Magical support; Destroying dangerous enemy heroes and monsters.
The existing application uses the following provisional army configurations.
Katakros profile: Katakros; Mortek Guard; Immortis Guard; Kavalos Deathriders; Necropolis Stalkers; Morghast Archai; Gothizzar Harvester; Mortisan Boneshaper; Mortisan Ossifector; Mortisan Soulreaper; Scourge of Aqshy: Mortis Reapers.
Nagash profile: Nagash; Gothizzar Harvester; Immortis Guard; Morghast Archai.
These are editable application profiles, not confirmed final legal 2,000-point army lists.
Allow me to add, remove, duplicate and reinforce units in either army. Each individual unit should have its own identifier, model count, Health characteristic, damage tracker and ability usage history.
Do not assume that every unit in the database is present in every battle.

## 4. Battle navigation
The application must guide me through the following sequence:
1. Start of battle round. 2. Start of turn. 3. Hero Phase. 4. Movement Phase. 5. Shooting Phase. 6. Charge Phase. 7. Combat Phase. 8. End of turn.
Then proceed to the second player's turn and eventually the next battle round.
The application must support: Five battle rounds by default; My turn and my opponent's turn; Choosing who plays first each battle round; Double turns; Manually changing phases; Returning to a previous phase without accidentally resetting ability restrictions; Reactions during either player's turn; Passive abilities that remain active throughout the game.
Only show relevant abilities for the current phase, but allow me to access the complete rules database at any time.
For example, during my opponent's Combat Phase, show me all the defensive abilities, reactions and offensive abilities that I can legally use during that phase.

## 5. Main dashboard
The main dashboard should always display: Current army; Battle round; Current player turn; Current phase; Command Points (CP); Relentless Discipline Points (RDP); Spells attempted by each Wizard; Victory Points; Friendly units destroyed; Enemy units destroyed.
All counters should have manual adjustment buttons.
When I use an ability, automatically deduct its resource cost when applicable.
Include an undo function that reverses the recorded ability usage and associated resource changes.

## 6. Ability tracking system
Each ability must contain: Ability name; Unit name; Phase; Timing; Declaration requirements; Effect; Range; Resource cost; Usage restriction; Keywords; Eligible targets; Tactical advice; Relevant unit synergies.
The system must distinguish between: Once per battle; Once per battle round; Once per turn; Once per turn (Army); Once per phase; Once per phase (Army); Once per unit; Repeatable abilities; Reactions; Passive abilities.
Do not confuse once per turn with once per battle round.
If an ability can be used by multiple units, track each unit separately.
If an ability is restricted to once per turn (Army), using it with one unit must prevent another unit from using that same ability during the same turn.
For abilities that require a dice roll, let me enter whether the roll succeeded or failed.
The application should not automatically assume an ability succeeded simply because I pressed the button.

## 7. Ossiarch Bonereapers Battle Traits
Use the following rules collected from my current Age of Sigmar application screenshots and the existing battle assistant.
Immortal Elite — Timing: Start of battle round. Mandatory if there is a friendly Ossiarch Bonereapers Hero on the battlefield. Select one friendly Ossiarch Bonereapers Hero. Gain RDP equal to that Hero's Relentless Discipline characteristic. Unused RDP are lost at the end of the battle round. Important: Do not add the Relentless Discipline values of all Heroes together. Only the selected Hero generates these points. Nagash has Relentless Discipline 3. Katakros has Relentless Discipline 4 when he has at least 10 allocated damage points. His normal value must be verified from his complete warscroll.
Remorseless March — Timing: My Movement Phase. Cost: 1 RDP. Select a friendly OBR unit that has not used a Relentless Discipline ability during this phase. Add 3 inches to its Move characteristic for the remainder of the phase. That unit cannot Run for the remainder of the turn. Can be used on multiple eligible units if sufficient RDP are available.
Impassive Retreat — Timing: My Movement Phase. Cost: 1 RDP. Select a friendly OBR unit that has not used a Relentless Discipline ability during this phase. That unit can Charge during this turn even if it used a Retreat ability. This does not automatically remove any other consequences of retreating.
Ruthless Extermination — Timing: Reaction when declaring a Shoot ability. Restriction: Once per turn (Army). Cost: 1 RDP. The shooting unit must not have used a Relentless Discipline ability during this phase. Subtract 1 from enemy Ward rolls against damage inflicted by that Shoot ability.
Pitiless Assault — Timing: Reaction when declaring a Fight ability. Cost: 1 RDP. The unit must not have used a Relentless Discipline ability during this phase. Add 1 to wound rolls for attacks made during that Fight ability.
Inviolate Legions — Timing: Reaction when an opponent declares an Attack ability targeting an eligible friendly OBR unit. Cost: 1 RDP. The target receives Ward 5+ against damage inflicted by that Attack ability. This ability can be used more than once per phase, subject to its complete eligibility restrictions. Verify the full declaration requirements before implementing automatic eligibility.
Grim Sentinels — Battle formation ability. Friendly units' melee weapons gain Anti-charge (+1 Rend) while the units are wholly within neutral territory or wholly within 6 inches of both friendly and enemy territory. Only activate this ability if I have selected the appropriate battle formation.

## 8. Katakros abilities
Aviarch Spymaster — Timing: Any Hero Phase. Select a visible enemy unit within 18 inches. Roll a D6. On 3+, that enemy unit cannot use commands for the remainder of the turn. Tactical reminder: Use this on a dangerous enemy unit before it can benefit from important offensive or defensive commands.
Battle Damaged — Passive. When Katakros has 10 or more allocated damage points, his Relentless Discipline characteristic becomes 4. Automatically display this reminder when his damage tracker reaches 10.
Mortarch of the Necropolis — Passive. Add 3 to the control scores of visible friendly OBR units that have used a Relentless Discipline ability during the current turn. There is no distance restriction specified in the supplied screenshot. The application should identify units that qualify for this bonus.
Supreme Lord of the Bonereaper Legions — Timing: Any Combat Phase. Requirements: Katakros must not be in combat; The target must be a visible friendly OBR unit; The target must be wholly within 12 inches of Katakros; The target must be in combat; The target must not have used a Relentless Discipline ability during this phase. Cost: RDP equal to the target's Health characteristic. The selected unit can use two Fight abilities during this phase. After its first Fight ability, it receives Strike-last for the remainder of the turn. It cannot use Relentless Discipline abilities for the remainder of the phase. Important implementation details: The cost is based on the Health characteristic of an individual model, not the total Health of the unit. For example, if a unit contains 20 models with Health 1, the ability costs only 1 RDP. A unit with Health 5 costs 5 RDP regardless of how many models it contains. The application must track the first and second Fight separately and display the Strike-last restriction. Tactical reminder: Reinforced units with low individual Health characteristics can be especially efficient targets.
You Dare?! — Timing: Start of any turn. Restriction: Once per battle. Can only be used if at least half of the units from my starting army have been destroyed. For the remainder of the battle round: Add 5 attacks to Inda-Khaat; Add 3 attacks to The Shield Immortis; Katakros cannot use Supreme Lord of the Bonereaper Legions. The application should automatically remind me when the destroyed-unit threshold has been reached. If activated, disable the fight-twice ability until the next battle round.

## 9. Nagash abilities
Battle Damaged — Passive. While Nagash has 10 or more allocated damage points, subtract 3 from his power level. Nagash has Ward 5+ and Relentless Discipline 3. The application should automatically update his displayed power level when the damage threshold is reached. Verify his normal power level from the complete warscroll.
Hand of Dust — Timing: End of any turn. Restriction: Once per turn (Army). Keyword: Rampage. Select a visible enemy Hero or Monster in combat with Nagash. Hide a die in one of two hands or appropriate containers. The opponent selects one. If the opponent selects the die, nothing happens. If the opponent selects the empty hand or container, the target is automatically destroyed. Tactical reminder: This ability can destroy extremely powerful enemy Heroes and Monsters regardless of their remaining Health.
Supreme Lord of the Undead — Timing: My Hero Phase. Restriction: Once per battle. Select a destroyed friendly non-Hero, non-Unique Death unit. Create an identical replacement unit wholly within 12 inches of Nagash and more than 9 inches from all enemy units. This returns an identical unit, not merely half of its models. The application should allow me to select a destroyed eligible unit and create its replacement. Tactical reminder: Consider saving this ability for an expensive reinforced elite unit.
The Staff of Power — Passive. Add 2 to Nagash's casting rolls while he has not miscast a spell during the current turn. If he miscasts, he loses this casting bonus for the remainder of the turn, but the miscast does not prevent him from casting additional spells. Include a miscast toggle and automatically update the casting modifier.
Invocation of Nagash — Timing: My Hero Phase. Casting value: 7. Range: Wholly within 18 inches and visible. Nagash can cast this spell multiple times per phase, but each target can only be selected once during the turn. If the target is an enemy unit: Inflict D3 mortal damage. If the target is a friendly Death unit, choose one: Return slain models with a combined Health characteristic of up to 3; Give the unit Ward 5+ until the start of my next turn. The application must remember which units have already been targeted. Important: Returning models with a combined Health of 3 does not mean healing 3 damage points or returning any model regardless of its Health characteristic.

## 10. Unit abilities
Gothizzar Harvester — Bone Harvest: Timing: End of any turn. Restriction: Once per turn (Army). Roll one D6 for every enemy unit destroyed during the entire battle. Add 1 to each roll if the Harvester used a Fight ability during the current turn. If any result is 4+, the Harvester becomes Full. Important: Count enemy units destroyed throughout the battle, not only during the current turn. Repair Construct: Timing: My Hero Phase. Restriction: Once per turn (Army). The Harvester must be Full. Select a visible friendly OBR unit wholly within 12 inches. Return one slain model. If the target's Health characteristic is 1, return three slain models instead. The Harvester then becomes Empty. Include a Full/Empty tracker. Tactical reminder: Returning one expensive elite model can be more valuable than returning three Mortek Guard.
Immortis Guard — Immortal Bulwark: Timing: Any Combat Phase. Restriction: Once per turn (Army). Select an enemy unit in combat with the Immortis Guard that charged during the current turn. The enemy's combat weapon abilities have no effect for the remainder of the turn, except Companion. This can disable weapon abilities such as critical hit effects and anti-unit bonuses. The Immortis Guard also have Ward 6+.
Kavalos Deathriders — Deathrider Wedge: Timing: Any Combat Phase. Requirements: The Deathriders charged during the current turn; Select an enemy unit in combat with them; Optionally select a friendly Liege-Kavalos within their combat range. Inflict D3 mortal damage on the enemy. Inflict an additional D3 mortal damage if a Liege-Kavalos was selected. The Deathriders and selected Liege-Kavalos can then move 10 inches. They can move through enemy combat ranges but cannot finish the move in combat. Keywords: Core, Attack, Fight. Important: This is a Fight ability, not a free extra ability that automatically allows a normal Fight afterward. Tactical reminder: Use this ability for hit-and-run tactics, objective control, escaping dangerous enemies and repositioning.
Morghast Archai — Discharge Armour: Timing: Any Hero Phase. Restriction: Once per turn (Army). Select a visible friendly OBR Wizard wholly within 12 inches. Roll a D6. On 3+, add 1 to that Wizard's casting rolls for the remainder of the turn. Tactical reminder: Use this before Nagash attempts his spells. His Staff of Power and Discharge Armour can potentially provide a combined +3 casting modifier while both effects are active. Ebon-wrought Armour: Passive. Ward 3+ against damage inflicted by: Spell abilities; Prayer abilities; Abilities used by Manifestations. This is not a universal Ward 3+ against all damage.
Mortek Guard — Shields of the Legion: Timing: Reaction when the opponent declares an Attack ability targeting a visible friendly OBR unit within the Mortek Guard's combat range. Restriction: Once per phase (Army). Subtract 1 from the Rend characteristic of weapons used during that Attack ability against friendly OBR units within the Mortek Guard's combat range. Tactical reminder: Mortek Guard can help protect nearby friendly units, not only themselves.
Mortisan Boneshaper — Legion Quartermaster: Passive. Whenever a friendly non-Hero OBR unit wholly within 12 inches uses Rally, roll three additional D6 for Rally. Boneshaper: Timing: My Hero Phase. Cost: 1 CP. The Boneshaper must not be in combat. Select a destroyed friendly Mortek Guard or Mortek Triaxes unit. Create a replacement unit containing half the original number of models, rounding up. Set it up wholly within 12 inches of the Boneshaper and not in combat. Tactical reminder: This is especially useful with reinforced Mortek Guard units.
Mortisan Ossifector — Refined Creations: Timing: My Hero Phase. Restriction: Once per turn (Army). Select a visible friendly eligible unit wholly within 12 inches: Mortek Crawler; Gothizzar Harvester; Morghast Archai; Morghast Harbingers. Roll a D6. On 3+, add 1 to the Rend characteristic of the target's weapons until the start of my next turn. The Ossifector has Wizard (1).
Mortisan Soulreaper — Necrotic Blast: Timing: Any Combat Phase. Restriction: Once per turn (Army). Select every enemy unit in combat with the Soulreaper. Roll a D3 for each target. On 2+, inflict mortal damage equal to the result. After resolving the ability, gain RDP equal to the actual total damage points allocated by this ability. The application must allow me to enter the actual damage allocated after Ward rolls and then add the correct number of RDP. Tactical reminder: Use this early in the Combat Phase when additional RDP could help other units. Soulreaper: Passive. Subtract 1 from wound rolls for combat attacks made by enemy units while those enemy units are in combat with the Soulreaper. This affects the enemy unit's combat attacks, not exclusively attacks targeting the Soulreaper.
Necropolis Stalkers — Fourfold Slayers: Timing: Any Combat Phase. Restriction: Once per turn (Army). Select an enemy unit in combat with the Stalkers. Roll one D6 for every model in the enemy unit. If the Stalkers have fewer than three models, inflict one mortal damage for every 6. If the Stalkers have at least three models, inflict one mortal damage for every 5+. Tactical reminder: This is particularly effective against large infantry units.
Scourge of Aqshy: Mortis Reapers — Terminate Their Command: Timing: Any Charge Phase. Restriction: Once per turn (Army). The Mortis Reapers must be in combat. Select a visible enemy Hero within 12 inches. If that Hero is more than 3 inches from every other enemy unit, the ability succeeds automatically. Otherwise, roll a D6 and succeed on 3+. Remove the Mortis Reapers from the battlefield and set them up again within 1 inch of the target. Tactical reminder: This can allow the unit to escape its current combat and threaten an enemy Hero. The Coldness of Death: Timing: End of any turn. Restriction: Once per turn (Army). If an enemy Hero was destroyed by this unit's combat attacks during the current turn, the opponent reduces their fury level to 0. Only display fury-related effects when playing a game format that uses the fury mechanic.

## 11. Spell lore
Include the following spells from the existing application database. Verify the complete spell declarations against my supplied rules before implementing automatic restrictions.
Drain Vitality — Casting value: 7. Select a visible enemy unit within 12 inches of the caster. Subtract 1 from its hit rolls and save rolls until the start of my next turn.
Empower Nadirite Weapons — Casting value: 5. Select a visible friendly OBR unit wholly within 12 inches. Its melee weapons gain Crit (2 Hits) until the start of my next turn. If all of its non-Companion melee weapons already have Crit (2 Hits), critical hits occur on unmodified hit rolls of 5+ instead. Unlimited spell.
Immolating Flames — Casting value: 6. Select a visible friendly OBR unit wholly within 12 inches. Until the start of my next turn, when a model from the target is slain by a combat attack while in combat with the attacking unit, roll dice equal to the target's Health characteristic. For each 5+, inflict one mortal damage on the attacking unit after the Fight ability is resolved.

## 12. Manifestations
Include the Ossiarch Bonereapers manifestations: Bone-tithe Shrieker; Nightmare Predator; Soulstealer Carrion.
The existing database records each summoning spell with casting value 6. The recorded setup conditions are wholly within 12 inches of the caster, visible to the caster and more than 9 inches from enemy units. Verify these conditions individually against their current rules.
The application should track: Whether each manifestation is on the battlefield; Which Wizard summoned it; Its abilities; Its movement; Its damage; Whether it has been banished or destroyed; Whether it can be summoned again.
The individual manifestation warscroll abilities have not yet been fully collected. Do not invent them. Allow me to provide additional screenshots later to complete the database.

## 13. Intelligent tactical reminders
This is one of the most important features of the application. I want the app to teach me how to play my army better, not simply tell me what buttons are available.
Example: Nagash Hero Phase — The application could recommend: 1. Check whether Nagash is Battle Damaged. 2. Use Discharge Armour with Morghast Archai before casting. 3. Check whether the Harvester is Full. 4. Consider resurrecting an expensive destroyed unit. 5. Cast offensive or defensive spells. 6. Consider summoning manifestations. 7. Check remaining casting opportunities.
Example: Katakros Combat Phase — The application could recommend: 1. Check whether Katakros is outside combat. 2. Check which friendly units are wholly within 12 inches. 3. Consider Necrotic Blast to generate additional RDP. 4. Identify efficient targets for fighting twice. 5. Check Immortis Guard defensive abilities. 6. Check Necropolis Stalkers mortal damage ability. 7. Remind me about Pitiless Assault. 8. Remind me about Inviolate Legions when attacked. 9. Track units that have gained Strike-last. 10. Remind me about the additional control score from Katakros.
Example: Harvester synergy — If my Harvester is Full and I have lost a Morghast Archai model, remind me that Repair Construct could return an expensive elite model. If no eligible models have been destroyed, suggest saving the ability.
Example: Mortek Guard protection — When an enemy attacks an eligible unit near my Mortek Guard, remind me that Shields of the Legion could reduce the enemy's Rend.
Example: Soulreaper synergy — If the Soulreaper is in combat with multiple enemy units, remind me to use Necrotic Blast before spending RDP elsewhere.
Clearly distinguish tactical suggestions from mandatory rules. Do not automatically declare an ability legal if the application does not know the required distances, visibility or battlefield conditions.

## 14. Unit tracking
I want to select any unit and see: Starting model count; Current model count; Health per model; Allocated damage; Whether it is destroyed; Whether it is a replacement unit; Whether it charged this turn; Whether it retreated; Whether it is in combat; Whether it has fought; Whether it has shot; Whether it has Strike-first or Strike-last; Whether it has used a Relentless Discipline ability during the current phase; Active buffs and debuffs; Remaining ability uses; Current control score modifiers.
Allow me to manually enter battlefield conditions rather than requiring a digital representation of the battlefield.
Automatically remove temporary effects when their duration expires.

## 15. General Age of Sigmar rules
Eventually, I want the application to include relevant universal abilities and commands, such as: Rally; Redeploy; Counter-charge; All-out Attack; All-out Defence; Magical Intervention; Covering Fire; Normal Move; Run; Retreat; Charge; Fight; Pile-in.
Use the current official Age of Sigmar rules for these abilities. Do not mix Warhammer 40,000 rules with Age of Sigmar rules. Allow battlepack-specific mechanics to be enabled or disabled.

## 16. User interface design
I would like the main interface to contain five sections.
Battle: The current phase, available abilities, reactions and recommended actions.
Army: My selected units, their characteristics, damage, active effects and status.
Magic: Wizards, casting modifiers, remaining casting opportunities, spells and manifestations.
Reference: A searchable database of all abilities, rules and unit synergies.
Settings: Army configuration, battlepack, game reset, data import/export and interface preferences.
Use phase-specific colors: Gold: Hero Phase. Grey: Movement Phase. Blue: Shooting Phase. Orange: Charge Phase. Red: Combat Phase. Purple: End of Turn. Green: Passive and defensive abilities. Black: Start of Turn or Battle Round.
Each ability card should have a short summary that can be expanded to display its complete rules.
Include buttons such as: Use ability; Roll succeeded; Roll failed; Skip; Undo; Select target; Next phase; Previous phase.

## 17. Training mode
Add an optional Training Mode. In Training Mode: Explain why an ability is useful; Recommend an order of operations; Highlight strong unit combinations; Remind me about forgotten abilities before leaving a phase; Explain important rules terminology; Warn me about potential conflicts between abilities; Suggest efficient uses of CP and RDP.
Add a Quick Play Mode for when I become more experienced. Quick Play Mode should display shorter summaries and require fewer interactions.
Do not force me to resolve every ability before moving to the next phase.

## 18. Data accuracy and rule updates
The rules supplied above originate from my Age of Sigmar app screenshots and an existing HTML application. Treat the screenshots as the primary reference when available. Do not silently replace these rules with older faction rules.
If a rule is missing, incomplete or ambiguous: Clearly identify it; Ask me for the relevant screenshot; Do not invent missing statistics; Do not assume old warscrolls are still correct; Distinguish verified rules from provisional application data.
Make it possible to update the rules database without rebuilding the entire application. Include a rules version or last-updated field.

## 19. Testing requirements
Before delivering the application, test these scenarios:
1. RDP expire at the end of the battle round. 2. Once-per-turn abilities reset between player turns. 3. Once-per-battle abilities never reset during a battle. 4. Once-per-phase Army restrictions apply across duplicate units. 5. Multiple units can use Remorseless March independently. 6. One unit cannot use Remorseless March and Impassive Retreat in the same phase. 7. Katakros's fight-twice ability costs the target's individual Health characteristic. 8. You Dare?! disables Katakros's fight-twice ability for the rest of the battle round. 9. Nagash cannot target the same unit twice with Invocation of Nagash during the same turn. 10. Nagash's casting modifier changes after a miscast. 11. Nagash's power level changes when Battle Damaged. 12. The Harvester becomes Empty after Repair Construct. 13. Necrotic Blast generates RDP based on actual allocated damage. 14. Returning to a previous phase does not reset ability usage. 15. Undo correctly restores resources and usage restrictions. 16. Closing and reopening the application preserves battle progress. 17. Katakros and Nagash profiles maintain separate saved battle states. 18. Reactions are available during the appropriate opponent phases. 19. Deathrider Wedge consumes a Fight activation. 20. Temporary effects expire at the correct time.

## 20. Final deliverable
Create the actual functional application. Provide all necessary source files and clear installation instructions for Android and Windows. Prioritize functionality, accuracy, ease of use and mobile performance over complicated visual effects.
The ultimate goal is that I can place my phone next to the battlefield, advance through the phases of Age of Sigmar, and have the application remind me of everything my Ossiarch Bonereapers army can do.
I want this application to help me become a better player, understand my unit synergies and progressively learn to play without assistance.
