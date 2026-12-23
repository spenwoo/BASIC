# Becca and Spencer's Foreplay Game

A private, fully offline foreplay board game for Spencer and Becca: a random
winding Chutes-and-Ladders style track, a deck of action/question cards, timers,
game stakes, a final position roll, and lifetime standings.

Nothing is loaded from the network: no CDNs, fonts, or analytics. Sounds are
generated in the browser (Web Audio), and saves/standings live in the browser's
`localStorage` on that device.

## Running it

**Easiest:** open `index.html` in a browser (double-click it). Everything works from `file://`.

**Quick test on a phone:** serve the folder on your local network and open it on the phone:

```bash
python3 -m http.server 8000          # from the repo root
# then open http://<your-computer-ip>:8000 on the phone
```

This plays fine, but a plain `http://` address on your network is not a
*secure context*, so the browser won't run the offline service worker or
allow **Keep screen awake** there.

**Installable, offline app (recommended for phones):** host the folder over
**https**, for example with GitHub Pages (see below). After the first visit the
service worker caches everything, so it keeps working with no connection, and
you can "Add to Home Screen". `http://localhost` also counts as secure for testing
on the computer itself. Saves, standings and settings are per browser/device.

**Updates:** the app loads every file fresh from the server each time it opens while
online (and refreshes its offline copy), so edits to existing files such as
`data/game-data.js` or `data/how-to-play.js` show up on the next open. When code
changes or files are added, also bump `CACHE` in `sw.js` (for example `bsic-v6` → `bsic-v7`)
so installed phones replace their whole offline copy; the new version appears on the
next open (or reloads itself if you're on the main menu).

### Hosting on GitHub Pages

Everything uses relative paths, so the repo works as-is from a Pages project
URL such as `https://<user>.github.io/BASIC/`. In the repo's **Settings → Pages**,
choose "Deploy from a branch", pick `main` and `/ (root)`. Notes:

- Pages on a **private** repo needs a paid GitHub plan (Pro/Team). On the Free plan the repo must be public.
- Even from a private repo, the published site itself is **publicly reachable** by anyone with the URL
  (only GitHub Enterprise Cloud can restrict Pages to signed-in members). The page asks search engines
  not to index it (`noindex`), but treat the URL as unlisted, not secret.
- The password screen is a casual front door only. Because GitHub Pages serves static files, its passcode
  can be found or bypassed by someone inspecting the site; it does not protect the game data or provide
  account-level access control.

## How a game works

- **Start Game** picks who goes first, builds a random board (30–40 tiles on a
  serpentine track with 2–4 ladders and 2–4 chutes, each count random), and rolls one **game stake**
  (tap the star to see it again).
- On your turn tap the deck. You get either:
  - a **foreplay card** (90%): an action *you* do to your partner (e.g. "Spencer,
    on Becca: Kiss · Becca's Ear"), a time, and how many spaces you'll move. Tap
    **Ready?** for a 3-second countdown, then the timer runs; at zero a chime plays
    and your piece moves.
  - a **question card** (10%): you both answer it, then tap **We're both done ·
    move on** at the bottom. The drawer moves 2 spaces.
- **Skips:** each player has 3 per game (`settings.skipsPerGame`). Tap **Skip** on any card
  (foreplay, question or drinking) before its timer starts: the card is thrown away and the same
  player draws a fresh one right away, with the normal odds (questions, drinking cards and add-ons
  included). It's still their turn. At 0 the button is disabled. Skips left show next to the
  player's name at the top of the board and with **Continue Game** on the menu, and are saved with the game.
- Ladders move you up, chutes send you back. First to the FINISH tile wins (you don't need an exact roll).
- At the end the winner's stake is shown and **Roll the finale** picks tonight's position + modifier.
- The ☰ button saves and opens the pause menu (Resume, How to Play, Settings, Save & exit);
  **Continue Game** on the main menu resumes a saved game.
- **Quick Roll** on the menu spins a slot-style reel (about 3 seconds) and lands on a random foreplay card
  (with optional timer) or a random position + modifier, without playing a game. The result is picked
  first with the normal weights; the reel just animates toward it.

## How to Play and Settings

- **How to Play** (main menu, or ☰ in a game) explains the rules. Its wording is in
  `data/how-to-play.js` (see [Editing How to Play](#editing-how-to-play)); its numbers (tile range,
  ladders/chutes, card odds, timer range, move ranges, skips, stakes and position chances) are read
  from `data/game-data.js`, so it stays accurate when the data changes.
- **Settings** (gear icon, top-right of the menu, or ☰ → Settings in a game), saved in `localStorage`:
  - **Sound** on/off.
  - **Keep screen awake** (phones/tablets only) uses the Screen Wake Lock API and re-acquires the lock
    whenever you come back to the app (the browser drops it when the tab is hidden). It needs a
    **secure context** (https or localhost) and a supporting browser (iOS 16.4+, recent Chrome/Firefox on Android);
    otherwise it is shown disabled with the reason. Desktop browsers show it disabled. Separately, the
    screen is always kept awake while a card timer runs, where supported.
  - **Drinking Mode**: each draw is a drinking card 35% of the time, a question 6% and a
    foreplay card 59% (normally 10% questions, 90% foreplay). A drinking card (for example
    "Give two drinks") has no timer and moves nobody: tap **Done** and it's the partner's turn.
    How to Play describes it while it's on.
  - **Test sound** plays the timer-end chime and shows whether audio is ready.
  - **Reset standings** sets the lifetime standings back to 0–0, after a second "Reset / Cancel" confirm.

### Editing How to Play

All How to Play text lives in one file, **`data/how-to-play.js`**. Rewrite it however you like; no app
code changes are needed. To edit on GitHub: open the file in the repo, click the pencil (Edit), change
the text, then **Commit changes** to `main`. GitHub Pages republishes in a minute or two, and phones
show the new text the next time the app is opened online.

Format (also summarised at the top of the file):

- `## Title` starts a new box with that title. Text up to the next `##` goes in the box.
- `- text` is a bullet point; a blank line starts a new paragraph; `**bold**`, `*italic*`.
  Plain HTML also works (for example `<span class="blue-t">Ladders</span>`).
- `{{name}}` inserts a live value from `data/game-data.js`. Inside a sentence:
  `player1`, `player2`, `minTiles`, `maxTiles`, `ladders`, `chutes` (like "2–4"), `actionPct`,
  `questionPct`, `drinkPct` (like "59%"), `skips`, `minTime`, `maxTime`, `timeStep`, `countdownSeconds`,
  `questionMove`, `addOnPct`, `stakeCount`, `positionCount`, `finaleModifierCount`, `drinkCount`.
  On a line of their own (they draw a list, table or chips): `{{cardLines}}`, `{{addOnList}}`,
  `{{drinkChips}}`, `{{moveTable}}`, `{{positionChips}}`, `{{finaleModifierChips}}`.
  A misspelled name shows up highlighted in pink on the page, so it's easy to spot.
- `{{#if drinking}} ... {{/if}}` is only shown while Drinking Mode is on; `{{#if addOns}} ... {{/if}}`
  only if the sheet has card add-ons. These can wrap whole sections or part of a sentence.
- Keep the file's first line (`` window.HOW_TO_PLAY = String.raw` ``) and last line (`` `; ``) as they are,
  and don't type a backtick (`` ` ``) or `${` in the text; either would break the file (the page then
  says it couldn't load). `node tools/test-logic.js` checks the file renders with no unknown names.

### Sound on phones

All sounds are generated with Web Audio. Mobile browsers only start audio from a tap, so the app
unlocks audio on the first tap (and again after the phone locks or the app is switched away, since
iOS suspends audio then). On iPhone, Web Audio is normally silenced by the **ring/silent switch**; the
app declares its audio as media playback (Safari 17+ Audio Session API, or a silent looping audio
element on older iOS) so sounds play with the switch on silent. The **volume buttons** still apply:
media volume must be up. If you hear nothing, open Settings → Test sound.

## Editing the game data

All content lives in **`data/game-data.js`**. It is plain JSON after
`window.GAME_DATA =` (keep it valid JSON: double quotes, no trailing commas, no comments inside).
Reload the page after editing.

| Key | What it is |
| --- | --- |
| `players` | Names, gender (`M`/`F`, used to filter cards), and colour for each player. |
| `settings` | `questionChance` (0.10 = 10%), `questionMove`, `skipsPerGame` (3), `cardModifierChance` (0.20: the chance of each add-on that covers the drawer's tile), `drinkingModeOdds` (`drink` / `question` / `action` chances while Drinking Mode is on, normalised if they don't add up to 1), `minTiles`/`maxTiles`, `minLadders`/`maxLadders`, `minChutes`/`maxChutes` (each board picks both counts at random, independently), `timeRoundTo` (seconds), `countdownSeconds`, `moveRanges` (see below), `cameTooSoonWinner` (the player id who wins when **Came too soon** ends a game early; `becca`). |
| `actions` | Each action with `minSeconds`/`maxSeconds`. A card's time is random in that range (inclusive), rounded to the nearest `timeRoundTo`. |
| `bodyParts` | Each body part, whose body it is (`who`: `MF`, `M`, `F`), and `actions`: each allowed action mapped to `{level, copies, secondHalfCopies}`. `level` is how far the card moves. `copies` is how many times that card is in the deck before the halfway tile, and `secondHalfCopies` is the weight after it. A 0 is not in that half. A 2 is twice as likely as a 1. Levels aren't shown on cards, and a higher copy count is still one card. |
| `cardModifiers` | Add-ons for foreplay cards: `text`, the tile range `minTile`–`maxTile` (inclusive; `maxTile: null` = no limit), and the `actions` it can go with. |
| `untilOrgasm` | `chance` (0.5) and `cards` (`part` + `action` pairs). Each listed card gets its own roll for "Until Orgasm", separate from the add-on roll, so both can appear. An Until Orgasm card has no countdown or timer: tap **Done**. Its move is unchanged. Not in the spreadsheet, so the converter keeps it. |
| `withLube` | `chance` (0.5), `actions` (`Massage` and `Stroke`), and `excludedParts` (`Scalp`, `Ear`, `Neck (back)`). A hit appends "with lube" and keeps the timer. The roll is separate from add-ons and Until Orgasm, so they can stack. Not in the spreadsheet, so the converter keeps it. |
| `sharedCards` | Foreplay cards either player can draw, done together (the **69** card): `action`, `part` (shown under it), `minSeconds`/`maxSeconds`, `move` (0), and `copies` (or `weight`). The 69 card's `copies` is 3, so it is three times as likely as one ordinary single-copy action card, in both players' decks. Not in the spreadsheet, so the converter keeps it. |
| `questions` | List of question strings. |
| `drinks` | Drinking Mode cards; each is equally likely. Not in the spreadsheet, so the converter keeps this list. |
| `sex.positions` / `sex.modifiers` | Each with a `weight`. The chance of a position+modifier combo is `position.weight × modifier.weight` (same as the spreadsheet's Positions grid). Weights don't need to add up to 1. |
| `stakes` | List of stake strings; one is rolled at the start of each game, each with equal chance. |

### Spaces moved per level

`settings.moveRanges` maps each level to `[min, max]` spaces (inclusive, picked uniformly):

| Level | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Spaces | 1–2 | 2–3 | 2–4 | 3–5 | 4–5 | 4–6 | 4–6 | 5–6 | 5–6 |

Levels 5, 7 and 8 aren't used in the sheet today; they're filled in between
their neighbours. A level with no entry uses the closest listed level below it.

### Regenerating from the spreadsheet

`game data.xlsx` is the original source. After editing it, rebuild the data file:

```bash
pip install -r tools/requirements.txt
python3 tools/xlsx_to_data.py            # or: python3 tools/xlsx_to_data.py other.xlsx
```

The script reads tabs by their header text, so adding rows (body parts,
positions, questions) or columns (actions, modifiers) works without code
changes. It overwrites `actions`, `bodyParts`, `cardModifiers`, `questions` and `sex`, and keeps
`players`, `settings`, `drinks`, `untilOrgasm`, `withLube` and `sharedCards` from the existing `data/game-data.js`.
`stakes` comes from the **Game Stakes** (or **Stakes**) tab: one stake per row in column A, header in row 1.

### Checking the rules

```bash
node tools/test-logic.js
```

Runs sanity checks (board shape, card filtering, move ranges, time rounding,
question rate, position weights) and prints the average move per level.

## How the spreadsheet is interpreted

- **Actions tab:** two decks, titled **First Half Matrix** and **Second Half Matrix**. Each cell in the body part × action grid is how many copies of that card are in that half. Blank means the card does not exist in that half. A 1 is one copy and a 2 is two, so a 2 is twice as likely as a 1 inside that half. A column named "with lube" is not a card. The copy count does not change the card's level, timer, add-ons, or Until Orgasm roll.
  Once a player's own tile is past halfway (`tile > board length / 2`), that player's action draws use the second matrix. The halfway tile, and any tile before it, uses the first. Sliding back to the halfway tile or earlier switches that player back. The other player is judged on their own tile. Quick Roll has no tile, so it uses the first matrix. The 69 card is not in either matrix and keeps its weight all game.
  The drawer performs the action on their partner, so column B is matched against
  the *partner's* gender: Spencer draws `MF` and `F` rows (Becca's body), Becca
  draws `MF` and `M` rows (Spencer's body). The min/max time rows ("Short Time" / "Long Time") sit below both matrices and apply to both halves.
- **Card add-ons (the "Squares …" rows under the matrices):** column A is a tile range ("Squares 1-10", "Squares 11-25",
  "Squares 26+"), column B the add-on, and an `X` under an action means the add-on goes with that action.
  - Ranges are **tile numbers as printed on the board** (START is 1), inclusive, checked against the
    tile the drawer stands on when drawing. They aren't scaled to the board's length. Boards have 30–40 tiles and
    no card is drawn on FINISH, so the 26+ add-ons come up on every board. The bands don't overlap.
  - Each add-on covering the tile has a 20% chance, decided by **one** roll per card so a card never gets
    two (tiles 1–10: 20% eye contact, 20% kissing their neck, 60% none). If the rolled add-on has no
    `X` for the card's action, the card simply has no add-on (it isn't rerolled).
  - Only foreplay cards drawn on the board get add-ons: not questions, drinking cards or Quick Roll.
  - Compatibility is by action only; the sheet has no body-part column for add-ons.
- **Level Matrix:** gives the level for each card. A missing level is a warning and defaults to 1. Rows whose names differ from the Actions tab only by swapped letters are still matched, with a warning.
  A column whose name contains "with lube" is ignored. Levels present without a copy count are ignored.
- **Spaces moved:** uniform within the level's range in `settings.moveRanges` (table above).
- **Card times:** random within the action's min/max, rounded to the nearest 10 seconds (minimum 10).
- **Questions:** level 1, flat 2 spaces, no timer.
- **Positions:** cell chance = the row's `Chance` × the column's `Chance` (the row and column labelled Chance; the formulas point at them). "No Modifiers" is shown as "No modifiers".
- **Game Stakes:** column A, every stake equally likely. Edit the tab and regenerate, or edit `stakes` directly.
- Recently drawn cards (last 30) are avoided so repeats are rare.
