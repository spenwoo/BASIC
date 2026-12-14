// HOW TO PLAY page text. Edit the wording freely; the app doesn't need to change.
// How it works (more in README, "Editing How to Play"):
//   ## Title           starts a new box with that title
//   - text             a bullet point
//   blank line         starts a new paragraph
//   **bold**  *italic*
//   {{minTiles}}       a live number or list from data/game-data.js (names in README)
//   {{#if drinking}} ... {{/if}}   only shown while Drinking Mode is on
//   {{#if addOns}} ... {{/if}}     only shown if the sheet has card add-ons
// Keep the first line (window.HOW_TO_PLAY = String.raw`) and the last line (`;) as they are,
// and don't type the backtick character ( ` ) or a dollar sign followed by { anywhere in between.
window.HOW_TO_PLAY = String.raw`
## Objective
Race {{player1}} vs {{player2}} along a winding track of **{{minTiles}}–{{maxTiles}} tiles**.
The first to reach **FINISH** wins. You don't need an exact count; passing it counts.

## The board
- Every game gets a new random board with **{{ladders}} ladders** and **{{chutes}} chutes**, each count picked at random. Tap ★ in a game to see this board's counts.
- <span class="blue-t">Ladders</span>: land on a tile with a <span class="blue-t">blue ring</span> and you climb up.
- <span class="red-t">Chutes</span>: land on a tile with a <span class="red-t">red ring</span> and you slide back down.

## Your turn: draw a card
Tap the deck to draw a card and follow the instructions to progress along the board. 
On foreplay cards the drawer always acts *on their partner*:
{{cardLines}}
For question cards there is no timer: you **both** answer the question. When you're both done, tap
**We're both done · move on**. The drawer moves **{{questionMove}} spaces**.
Some clit and vagina cards have a **{{untilOrgasmPct}}** chance of **Until Orgasm**: no timer, just tap **Done** when it's done.
On **Massage** and **Stroke**, a **{{withLubePct}}** chance adds **with lube**, except the scalp, ears, and the back of the neck. That roll stands on its own, so it can stack with an add-on or Until Orgasm.
Either of you can draw the **69** card: you do it together, on a timer, and nobody moves.
Some cards are in the deck more than once, and the **69** card is in **{{sixtyNineCopies}}** times.

## Skips
Each of you gets **{{skips}} skips** per game. Don't like your card? Tap **Skip** before its timer starts:
the card is thrown away and you draw a new one.
Either of you can skip the card that's showing, and the skip comes off whoever taps it.
A player with none left can't skip.
Your move stays locked to the first card you drew that turn (even a drinking card or question), so skipping never changes how far you move.
You may see your remaining skips at the top of the board and next to Continue Game on the menu.

## Timers
- Tap **Ready?** for a **{{countdownSeconds}}-second countdown**, then the timer runs. You can pause it or tap **Done early**.
- At zero a chime plays, your piece moves, and it's your partner's turn.

{{#if addOns}}
## Add-ons
Further along the track, a foreplay card can come with an <span class="addon-t">add-on</span>, shown on the card.
It depends on the tile you draw from: each add-on listed for that tile has a **{{addOnPct}}** chance,
never more than one per card, and only with actions it fits.
{{/if}}


{{#if drinking}}
## Drinking cards
Drinking Mode is on in Settings. A drinking card has no timer and nobody moves: do what it says, tap **Done**,
and it's your partner's turn. Each of these is equally likely:
{{drinkChips}}
{{/if}}

## Stakes and the finale
- At the start one **game stake** is rolled from {{stakeCount}}: what the winner gets and the loser delivers. Tap ★ during the game to see it.
- When someone wins, tap **Roll the finale** to pick tonight's position 

## Standings, saving and quick rolls
- Every win counts toward the **lifetime standings** on the main menu. You can reset them in Settings.
- **Came too soon** (top left in a game) ends the game early, after a Yes/No check, and {{tooSoonWinner}} wins.
- The game saves after every turn. Use ☰ to pause, and **Continue Game** to pick it back up.
- **Quick Roll** on the menu gives a random foreplay card (with its timer) or a random position without playing a game.
`;
