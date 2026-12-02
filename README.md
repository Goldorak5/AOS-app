# OBR Battle Assistant

A battle companion for **Ossiarch Bonereapers** in Warhammer Age of Sigmar (4th edition).
Put your phone next to the table, go through the phases, and it reminds you what your army can do.

Plain HTML / CSS / JavaScript: no install, no account, no build step. Works offline once opened from a web address.

## Files

| File | What it is |
|---|---|
| `index.html` | The page (header, 5 tabs) |
| `style.css` | Dark theme, gold/ivory/bone, phase colours |
| `rules.js` | **The rules database**: units, abilities, spells, manifestations, reminders. Edit this for rule updates. |
| `engine.js` | Battle logic: rounds, turns, phases, RDP/CP, usage restrictions, effects, undo, saving |
| `app.js` | Draws the screens and handles buttons |
| `tests.js` | The self-tests (the 20 scenarios from the spec + battle tactics + manifestations) |
| `manifest.json`, `sw.js`, `icons/` | Lets the app be installed on a phone and work offline |
| `SPEC.md` | The original request, word for word |

## Open it on your computer (VS Code + Live Server)

1. In VS Code: **File › Open Folder…** and choose the `AOS APP` folder.
2. Right-click `index.html` › **Open with Live Server**.
3. Press **F12** and use the phone icon (device toolbar) to see it at phone size.

You can also just double-click `index.html`: everything works, except offline install.

## Put it on GitHub (GitHub Desktop)

1. GitHub Desktop › **File › Add local repository…** › choose the `AOS APP` folder.
   It will say it is not a repository yet: click **create a repository** (name: `obr-battle-assistant`), then **Create repository**.
2. Write a summary like `First version` and click **Commit to main**.
3. Click **Publish repository**. Untick **Keep this code private** if you want to use GitHub Pages with a free account.
4. After each change: write a summary, **Commit to main**, then **Push origin**.

## Put it online with GitHub Pages (to use it on your phone)

1. On github.com, open the repository › **Settings › Pages**.
2. Under **Branch**, choose `main` and `/ (root)`, then **Save**.
3. After a minute the address appears, like `https://YOUR-NAME.github.io/obr-battle-assistant/`.

Note: a public repository means anyone can see the files. The rules text in `rules.js` is your own short summaries; keep it that way rather than pasting full warscroll text.

## Install on Android (Samsung S24)

1. Open the GitHub Pages address in **Chrome**.
2. Menu **⋮ › Add to Home screen › Install**.
3. It opens full screen like an app and works without internet afterwards.

## Install on Windows

- Open the GitHub Pages address in **Chrome or Edge**, then click the **install** icon in the address bar (or menu › *Apps › Install this site as an app*).
- Or keep opening it with Live Server from VS Code.

## Your data

- Battles save **automatically** in the browser on that device (each army has its own saved battle).
- **Settings › Export** downloads a backup file; **Import** loads it on another device.
- Clearing the browser data deletes the saved battles: export first.

## How to use it in a game

1. **Settings**: pick the army (Katakros army 1420 pts or Nagash army 1470 pts: your collection split in two, to play one against the other), Training or Quick play, battle formation, fury, CP per round.
2. **Army**: check the units, set unknown values (Health, Relentless Discipline, Wizard level) the first time. **Settings › Save this army list as my default** keeps them for next games.
3. **Battle**: a new battle opens on the **pre-game checklist** (army check, battleplan, formation, enhancements, which battle tactic cards are in play, terrain, deployment, hideout / fugitive). Press **Start the battle**.
   Then choose who goes first, use **Immortal Elite**, and press **Next phase** through the turn.
   - **Battle tactics**: at the start of your turn, pick one from the cards in play. At End of turn, press **Completed** (VP added) or **Not completed**. A completed tactic can't be picked again (assumption: check your battle pack).
   - Settings › *Show the pre-game checklist* reopens it.
   - Gold notes = rules / game state. Blue notes = suggestions only.
   - **Use ability** → choose the unit/target → **Roll succeeded / failed** (or Confirm). Costs are taken automatically.
   - **Undo** (top right) reverses the last action, including RDP/CP and usage limits.
   - **Previous** goes back a phase without erasing what you used.
**Practice game (playing your two armies against each other)**: Settings › **New practice game**. Both armies move through the same rounds and phases; the app shows the army whose turn it is, and a green card tells you what the other army can do right now (reactions, Immortal Elite…). Tap the army buttons at the top to switch. Each army has its own CP, RDP and abilities; VP and destroyed units are shared automatically. Undo works for both armies. **Leave practice mode** keeps it saved; **Resume** brings it back.

4. In combat, press **Fight** for each unit that fights (fight twice and Strike-last are tracked).

## Updating the rules

Open `rules.js` in VS Code. Each ability has a `"verified": false` flag and sometimes a `"todo"`. When you check one against your Age of Sigmar app screenshots, fix the text and set `"verified": true`. Unknown numbers are `null` (the app asks for them).
Change `"version"` and `"lastUpdated"` at the top. If you published the app online, also change `CACHE` in `sw.js` (e.g. `obr-v2`) so phones download the new files.

**Still to verify**: unit sizes (check model counts in the Army tab), Inviolate Legions' full requirements, CP per round, the core commands' exact wording, and whether a completed battle tactic can be picked again.

## Tests

Settings › **Run the self-tests**, or in a terminal: `node tests.js`.
