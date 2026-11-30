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
- Follow the arrows: the track snakes back and forth from START to FINISH.

## Your turn: draw a card
Tap the deck. **{{actionPct}}** of draws are foreplay cards and **{{questionPct}}** are question cards{{#if drinking}}, and **{{drinkPct}}** are <span class="drink-t">drinking cards</span> (Drinking Mode is on){{/if}}.
On foreplay cards the drawer always acts *on their partner*:
{{cardLines}}

## Skips
Each of you gets **{{skips}} skips** per game. Don't like your card? Tap **Skip** before its timer starts:
the card is thrown away and you draw a fresh one straight away (it's still your turn, and it can be any kind of card).
Skips left show at the top of the board and next to Continue Game on the menu.

## Timers
- Each foreplay card has a time between **{{minTime}}** and **{{maxTime}}**, always a multiple of {{timeStep}} seconds.
- Tap **Ready?** for a **{{countdownSeconds}}-second countdown**, then the timer runs. You can pause it or tap **Done early**.
- At zero a chime plays, your piece moves, and it's your partner's turn.

## Question cards
No timer: you **both** answer the question. When you're both done, tap
**We're both done · move on**. The drawer moves **{{questionMove}} spaces**.

{{#if addOns}}
## Add-ons
Further along the track, a foreplay card can come with an <span class="addon-t">add-on</span>, shown on the card.
It depends on the tile you draw from: each add-on listed for that tile has a **{{addOnPct}}** chance,
never more than one per card, and only with actions it fits.
{{addOnList}}
{{/if}}

{{#if drinking}}
## Drinking cards
Drinking Mode is on in Settings. A drinking card has no timer and nobody moves: do what it says, tap **Done**,
and it's your partner's turn. Each of these is equally likely:
{{drinkChips}}
{{/if}}

## How far you move
Every foreplay card has a hidden level (it isn't shown on the card). Hotter cards have higher levels and move you further,
a random number of spaces within the range below.
{{moveTable}}

## Stakes and the finale
- At the start one **game stake** is rolled from {{stakeCount}}: what the winner gets and the loser delivers. Tap ★ during the game to see it.
- When someone wins, tap **Roll the finale** to pick tonight's position ({{positionCount}} options) and a modifier ({{finaleModifierCount}} options), weighted by these chances:
{{positionChips}}
{{finaleModifierChips}}

## Standings, saving and quick rolls
- Every win counts toward the **lifetime standings** on the main menu. You can reset them in Settings.
- The game saves after every turn. Use ☰ to pause, and **Continue Game** to pick it back up.
- **Quick Roll** on the menu gives a random foreplay card (with its timer) or a random position without playing a game.
`;
