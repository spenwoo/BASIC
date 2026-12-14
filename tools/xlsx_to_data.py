#!/usr/bin/env python3
"""Regenerate data/game-data.js from "game data.xlsx".

Usage (from the repo root):
    pip install -r tools/requirements.txt
    python3 tools/xlsx_to_data.py                      # uses "game data.xlsx"
    python3 tools/xlsx_to_data.py path/to/other.xlsx   # any workbook with the same tabs

Sheets are read by their header text, not fixed cell positions, so new rows
(body parts, positions, questions) and new columns (actions, modifiers) are
picked up automatically as long as the layout stays the same:

  Actions       Two decks on one sheet. A title row "First Half Matrix" (then a
                header row) and, below it, "Second Half Matrix" (then its own
                header row). A = body part, B = who (MF / M / F), C.. = one
                column per action. A cell is how many copies of that part/action
                are in that half's deck: blank means the card does not exist,
                1 is one copy, 2 is two. (An old "X" is read as one copy.)
                A column whose name contains "with lube" is not a card.
                Rows whose column A starts with "Short Time" / "Long Time" hold
                min / max seconds per action (shared by both halves).
                Rows whose column A is "Squares 1-10" / "Squares 26+" (tile
                numbers, inclusive) are card modifiers: B = modifier text,
                "X" under an action = the modifier can go with that action.
                Copy counts do not change add-ons, levels, or timers.
  Level Matrix  Same body parts x actions grid, each cell a level number. A row whose
                name is spelled slightly differently from the Actions tab (swapped
                letters, e.g. "Perinuem" / "Perineum") is still matched, with a warning.
                A column whose name contains "with lube" is ignored. It is not a card.
  Questions     Column A, one question per row (row 1 is the header).
  Positions     A = position, header row = modifiers, column "Chance" = position
                weight, row "Chance" = modifier weight. Cell weight = product.
  Stakes        Tab named "Stakes" or "Game Stakes": column A, one stake per row
                (row 1 is the header), all equally likely. If there is no such
                tab, the stakes already in data/game-data.js are kept.

Players, settings, the Drinking Mode cards ("drinks"), the "Until Orgasm" card
list ("untilOrgasm"), the "with lube" add-on ("withLube") and the cards either
player can draw ("sharedCards") are always kept from the existing data/game-data.js.
"""
import difflib
import json
import re
import sys
from pathlib import Path

try:
    import openpyxl
except ImportError:
    sys.exit("openpyxl is required: pip install -r tools/requirements.txt")

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "game-data.js"
PREFIX = "window.GAME_DATA = "

DEFAULT_PLAYERS = [
    {"id": "spencer", "name": "Spencer", "gender": "M", "color": "#1ea7ff"},
    {"id": "becca", "name": "Becca", "gender": "F", "color": "#ff2a6d"},
]
DEFAULT_SETTINGS = {
    "questionChance": 0.10,
    "questionMove": 2,
    # Skips each player gets per game (a skip swaps the card for a fresh draw).
    "skipsPerGame": 3,
    # Chance of each card modifier whose tile range covers the drawer's tile (at most one per card).
    "cardModifierChance": 0.20,
    # Draw odds while Drinking Mode is on (normalised if they don't add up to 1).
    "drinkingModeOdds": {"drink": 0.35, "question": 0.06, "action": 0.59},
    "minTiles": 30,
    "maxTiles": 40,
    # Each board gets a random number of ladders and of chutes in these ranges.
    "minLadders": 2,
    "maxLadders": 4,
    "minChutes": 2,
    "maxChutes": 4,
    "timeRoundTo": 10,
    "countdownSeconds": 3,
    # Who gets the win when "Came too soon" ends a game early (a player id).
    "cameTooSoonWinner": "becca",
    # Spaces moved per card level: [min, max] inclusive, picked uniformly.
    "moveRanges": {"1": [1, 2], "2": [2, 3], "3": [2, 4], "4": [3, 5], "5": [4, 5],
                   "6": [4, 6], "7": [4, 6], "8": [5, 6], "9": [5, 6]},
}
DEFAULT_STAKES = [
    "The loser takes Alonzo walking duties for the next walk",
    "The loser must go out and get a sweet treat for both partners",
    "The winner gets one 10 minute scalp massage anytime over the next week",
    "The loser has laundry duty for the next week",
    "The winner gets to choose the restaurant for the next dinner out or order in",
    "The loser goes and picks out a bottle of wine for both players to share",
    "The loser is on trash duty for the next week",
    "The winner picks the next movie that the players watch",
    "The winner gets one 15 minute foot rub anytime over the next week",
]

DEFAULT_DRINKS = [
    "Take one drink",
    "Take two drinks",
    "Give one drink",
    "Give two drinks",
    "Everyone drinks",
    "Everyone drinks twice",
]

DEFAULT_UNTIL_ORGASM = {
    "chance": 0.5,
    "cards": [
        {"part": "Clit", "action": "Suck"},
        {"part": "Clit", "action": "Lick"},
        {"part": "Clit", "action": "Use Vibrator"},
        {"part": "Vagina", "action": "Suck"},
        {"part": "Vagina", "action": "Lick"},
        {"part": "Vagina", "action": "Use Vibrator"},
    ],
}

# Separate from the sheet. Massage and Stroke only, not on these parts.
DEFAULT_WITH_LUBE = {
    "chance": 0.5,
    "actions": ["Massage", "Stroke"],
    "excludedParts": ["Scalp", "Ear", "Neck (back)"],
}

DEFAULT_SHARED_CARDS = [
    {"action": "69", "part": "Together", "minSeconds": 30, "maxSeconds": 90, "move": 0, "copies": 3},
]


def text(v):
    return "" if v is None else str(v).strip()


def num(v):
    if v is None or text(v) == "":
        return None
    try:
        return float(v)
    except (TypeError, ValueError):
        return None


def clean_num(x):
    return int(x) if x is not None and float(x).is_integer() else x


def copy_count(raw, where, warnings):
    """Copies of one body-part/action card. None means the card does not exist."""
    if raw is None or text(raw) == "":
        return None
    if text(raw).upper() == "X":
        warnings.append(f"{where}: 'X' is not a copy count (blank, 1, or 2); counting it as 1")
        return 1
    n = num(raw)
    if n is None or n <= 0 or not float(n).is_integer():
        warnings.append(f"{where}: {raw!r} is not blank, 1, or 2, so that card was skipped")
        return None
    copies = int(n)
    if copies not in (1, 2):
        warnings.append(f"{where}: copy count {copies} is not 1 or 2; using {copies}")
    return copies


def header_cols(ws, start_col):
    cols = {}
    for c in range(start_col, ws.max_column + 1):
        h = text(ws.cell(1, c).value)
        if h:
            cols[h] = c
    return cols


def load_existing():
    if not OUT.exists():
        return {}
    src = OUT.read_text(encoding="utf-8")
    start = src.index(PREFIX) + len(PREFIX)
    end = src.rindex("}") + 1
    return json.loads(src[start:end])


SQUARES = re.compile(r"^squares?\s+(\d+)\s*(?:(?:-|–|to)\s*(\d+)|(\+))\s*$", re.I)
MATRIX_TITLE = re.compile(r"^(first|second)\s+half\s+matrix$", re.I)
LUBE_ACTION = re.compile(r"\bwith\s+lube\b", re.I)


def is_lube_action(name):
    return bool(LUBE_ACTION.search(name or ""))


def clean_part_label(label):
    return re.sub(r"[\\\s]+$", "", label or "").strip()


def matrix_blocks(ws):
    """(title, header_row) for each half. An older sheet with no title uses row 1."""
    titles = []
    for r in range(1, ws.max_row + 1):
        label = text(ws.cell(r, 1).value)
        if MATRIX_TITLE.match(label):
            titles.append((label, r))
    if not titles:
        return [("First Half Matrix", 1)]
    blocks = []
    for title, r in titles:
        header = r + 1
        while header <= ws.max_row and not text(ws.cell(header, 1).value) and not text(ws.cell(header, 3).value):
            header += 1
        blocks.append((title, header))
    return blocks


def read_grid(ws, header_row, warnings, where):
    """Body-part rows under one matrix header. Lube columns are not cards."""
    cols = {}
    for c in range(3, ws.max_column + 1):
        name = text(ws.cell(header_row, c).value)
        if not name:
            continue
        if is_lube_action(name):
            warnings.append(f"{where}: column '{name}' is not a card (lube is a separate add-on), ignored")
            continue
        cols[name] = c
    parts = []
    r = header_row + 1
    while r <= ws.max_row:
        label = text(ws.cell(r, 1).value)
        if not label:
            break
        low = label.lower()
        if MATRIX_TITLE.match(label) or low.startswith("short time") or low.startswith("long time") or low.startswith("square"):
            break
        who = text(ws.cell(r, 2).value).upper() or "MF"
        if who not in ("MF", "M", "F"):
            warnings.append(f"Actions!B{r}: unknown who '{who}' for {label}, treating as MF")
            who = "MF"
        copies = {}
        for name, c in cols.items():
            n = copy_count(ws.cell(r, c).value, f"Actions!{ws.cell(r, c).coordinate}", warnings)
            if n is not None:
                copies[name] = n
        parts.append({"name": label, "who": who, "copies": copies})
        r += 1
    return cols, parts


def canon_part(label, warnings, seen):
    # The Level Matrix spells this "Perenium". Keep that spelling.
    if label == "Perineum":
        if "Perineum" not in seen:
            warnings.append("Actions row 'Perineum' stored as 'Perenium' to match the Level Matrix spelling")
            seen.add("Perineum")
        return "Perenium"
    return label


def read_actions(wb, warnings):
    ws = wb["Actions"]
    lv = wb["Level Matrix"]
    blocks = matrix_blocks(ws)
    if len(blocks) < 2:
        warnings.append("Actions sheet has no 'Second Half Matrix' block; both halves use the first grid")
    grids = []
    for title, header in blocks:
        cols, parts = read_grid(ws, header, warnings, title)
        grids.append((title, cols, parts))
    action_cols = grids[0][1]
    for title, cols, _parts in grids[1:]:
        for name, col in cols.items():
            if name not in action_cols:
                action_cols[name] = col
                warnings.append(f"{title} has an action column '{name}' the first half does not")

    level_rows = {}
    for r in range(2, lv.max_row + 1):
        raw = text(lv.cell(r, 1).value)
        if not raw:
            continue
        cleaned = clean_part_label(raw)
        if cleaned != raw:
            warnings.append(f"Level Matrix row '{raw}' has trailing punctuation; matching it to '{cleaned}'")
        level_rows[raw] = r
        level_rows.setdefault(cleaned, r)
    by_lower = {k.lower(): k for k in level_rows}

    def level_row(label):
        if label in level_rows:
            return level_rows[label]
        if label.lower() in by_lower:
            return level_rows[by_lower[label.lower()]]
        # Swapped letters or a near-identical name; never "Left Ball" for "Right Ball".
        close = [k for k in by_lower if sorted(k) == sorted(label.lower())]
        close = close or difflib.get_close_matches(label.lower(), list(by_lower), n=1, cutoff=0.9)
        if close:
            name = by_lower[close[0]]
            warnings.append(f"Level Matrix row '{name}' used for Actions row '{label}' (spelled differently)")
            level_rows[label] = level_rows[name]
            return level_rows[name]
        return None

    level_cols = {}
    for header, col in header_cols(lv, 2).items():
        if header in action_cols:
            level_cols[header] = col
            continue
        if is_lube_action(header):
            warnings.append(f"Level Matrix column '{header}' ignored (lube is an add-on, not its own card)")
            continue
        level_cols[header] = col

    renamed_parts = set()

    def index_parts(parts):
        order, by_name = [], {}
        for part in parts:
            name = canon_part(part["name"], warnings, renamed_parts)
            part = {**part, "name": name}
            if name not in by_name:
                order.append(name)
            by_name[name] = part
        return order, by_name

    first_order, first_by = index_parts(grids[0][2])
    if len(grids) > 1:
        second_order, second_by = index_parts(grids[1][2])
    else:
        second_order, second_by = first_order, first_by
    order = first_order + [name for name in second_order if name not in first_by]
    for name in first_order:
        if name not in second_by:
            warnings.append(f"Second Half Matrix has no row for '{name}'; those cards drop out past halfway")
    for name in second_order:
        if name not in first_by:
            warnings.append(f"Second Half Matrix row '{name}' is not in the first half")

    body_parts = []
    for name in order:
        first = first_by.get(name)
        second = second_by.get(name)
        if first and second and first["who"] != second["who"]:
            warnings.append(
                f"Second Half Matrix row '{name}' is {second['who']} and the first half is {first['who']}; using the first"
            )
        who = (first or second)["who"]
        names = []
        for src in (first, second):
            if not src:
                continue
            for act in src["copies"]:
                if act not in names:
                    names.append(act)
        ordered = [act for act in action_cols if act in names] + [act for act in names if act not in action_cols]
        cells = {}
        diffs = []
        for act in ordered:
            if is_lube_action(act):
                warnings.append(f"'{act} {name}' ignored (lube is an add-on, not a card)")
                continue
            c1 = first["copies"].get(act) if first else None
            c2 = second["copies"].get(act) if second else None
            if c1 is None and c2 is None:
                continue
            if (c1 or 0) != (c2 or 0):
                diffs.append(f"{act} {c1 or 0}->{c2 or 0}")
            level = None
            row = level_row(name)
            if row is not None and act in level_cols:
                level = num(lv.cell(row, level_cols[act]).value)
            if level is None and ((c1 or 0) or (c2 or 0)):
                level = 1
                warnings.append(f"No level for '{act} {name}' in Level Matrix, defaulting to 1")
            cells[act] = {
                "level": clean_num(level if level is not None else 1),
                "copies": c1 or 0,
                "secondHalfCopies": c2 or 0,
            }
        if diffs:
            warnings.append(f"Second Half Matrix row '{name}' differs: " + ", ".join(diffs))
        if cells:
            body_parts.append({"name": name, "who": who, "actions": cells})

    mins, maxs, modifiers = {}, {}, []
    for r in range(2, ws.max_row + 1):
        label = text(ws.cell(r, 1).value)
        if not label:
            continue
        low = label.lower()
        if low.startswith("short time") or low.startswith("long time"):
            target = mins if low.startswith("short") else maxs
            for act, c in action_cols.items():
                target[act] = num(ws.cell(r, c).value)
            continue
        squares = SQUARES.match(label)
        if squares:
            mod = text(ws.cell(r, 2).value)
            if not mod:
                warnings.append(f"Actions!B{r}: modifier row '{label}' has no text, skipped")
                continue
            lo = int(squares.group(1))
            hi = None if squares.group(3) else int(squares.group(2))
            if hi is not None and hi < lo:
                lo, hi = hi, lo
            allowed = [act for act, c in action_cols.items() if text(ws.cell(r, c).value).upper() == "X"]
            if not allowed:
                warnings.append(f"Actions!{label}: modifier '{mod}' has no X under any action, so it never applies")
            modifiers.append({"text": mod, "minTile": lo, "maxTile": hi, "actions": allowed})
            continue
        if low.startswith("square"):
            warnings.append(f"Actions!A{r}: couldn't read the tile range in '{label}' (use e.g. 'Squares 10-20' or 'Squares 30+'), skipped")

    actions = []
    for act in action_cols:
        lo, hi = mins.get(act), maxs.get(act)
        if lo is None or hi is None:
            warnings.append(f"Missing time range for action '{act}', defaulting to 30-60s")
            lo, hi = lo or 30, hi or 60
        if lo > hi:
            lo, hi = hi, lo
        actions.append({"name": act, "minSeconds": clean_num(lo), "maxSeconds": clean_num(hi)})

    ranges = sorted({(m["minTile"], m["maxTile"]) for m in modifiers}, key=lambda pair: pair[0])
    for (lo1, hi1), (lo2, hi2) in zip(ranges, ranges[1:]):
        if hi1 is None or hi1 >= lo2:
            warnings.append(f"Actions: add-on rows for tiles {lo1}-{hi1 or '+'} and {lo2}-{hi2 or '+'} overlap")
    return actions, body_parts, modifiers


def read_column_a(ws):
    out = []
    for r in range(2, ws.max_row + 1):
        v = text(ws.cell(r, 1).value)
        if v:
            out.append(v)
    return out


def stakes_sheet(wb):
    for name in wb.sheetnames:
        if name.strip().lower() in ("stakes", "game stakes"):
            return wb[name]
    return None


def read_positions(wb, warnings):
    ws = wb["Positions"]
    cols = header_cols(ws, 2)
    chance_col = cols.pop("Chance", None)
    if chance_col is None:
        sys.exit("Positions tab needs a column headed 'Chance'")
    chance_row = None
    positions = []
    for r in range(2, ws.max_row + 1):
        label = text(ws.cell(r, 1).value)
        if not label:
            continue
        if label.lower() == "chance":
            chance_row = r
            continue
        w = num(ws.cell(r, chance_col).value)
        if w is None:
            warnings.append(f"Positions!{label}: no chance, defaulting to 0")
            w = 0
        positions.append({"name": label, "weight": clean_num(w)})
    if chance_row is None:
        sys.exit("Positions tab needs a row labelled 'Chance'")
    modifiers = []
    for name, c in cols.items():
        w = num(ws.cell(chance_row, c).value)
        modifiers.append({"name": name, "weight": clean_num(w or 0)})
    return {"positions": positions, "modifiers": modifiers}


def main():
    src = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "game data.xlsx"
    wb = openpyxl.load_workbook(src)
    existing = load_existing()
    warnings = []

    actions, body_parts, card_modifiers = read_actions(wb, warnings)
    sheet = stakes_sheet(wb)
    stakes = read_column_a(sheet) if sheet else existing.get("stakes", DEFAULT_STAKES)
    seen = set()
    for st in stakes:
        if st.lower() in seen:
            warnings.append(f"Stakes: '{st}' is listed twice, so it is twice as likely")
        seen.add(st.lower())
    until_orgasm = existing.get("untilOrgasm", DEFAULT_UNTIL_ORGASM)

    data = {
        "players": existing.get("players", DEFAULT_PLAYERS),
        "settings": {**DEFAULT_SETTINGS, **{k: v for k, v in existing.get("settings", {}).items() if k not in ("ladders", "chutes")}},
        "actions": actions,
        "bodyParts": body_parts,
        "cardModifiers": card_modifiers,
        "questions": read_column_a(wb["Questions"]),
        "drinks": existing.get("drinks", DEFAULT_DRINKS),
        "untilOrgasm": until_orgasm,
        "withLube": existing.get("withLube", DEFAULT_WITH_LUBE),
        "sharedCards": existing.get("sharedCards", DEFAULT_SHARED_CARDS),
        "sex": read_positions(wb, warnings),
        "stakes": stakes,
    }

    header = (
        "// Game data for the board game. Edit freely, or regenerate the\n"
        "// spreadsheet-derived parts with: python3 tools/xlsx_to_data.py\n"
        "// The part after the '=' must stay valid JSON (no comments inside it).\n"
    )
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(header + PREFIX + json.dumps(data, indent=2, ensure_ascii=False) + ";\n", encoding="utf-8")

    cells = sum(len(b["actions"]) for b in body_parts)
    copies = sum(v["copies"] for b in body_parts for v in b["actions"].values())
    print(f"Wrote {OUT.relative_to(ROOT)}: {len(body_parts)} body parts, {len(actions)} actions, "
          f"{cells} foreplay cards ({copies} copies), {len(data['questions'])} questions, "
          f"{len(data['sex']['positions'])} positions x {len(data['sex']['modifiers'])} modifiers, "
          f"{len(card_modifiers)} card modifiers, {len(stakes)} stakes, {len(data['drinks'])} drinking cards")
    for w in warnings:
        print("WARNING:", w)


if __name__ == "__main__":
    main()
