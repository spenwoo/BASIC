// Game data for the board game. Edit freely, or regenerate the
// spreadsheet-derived parts with: python3 tools/xlsx_to_data.py
// The part after the '=' must stay valid JSON (no comments inside it).
window.GAME_DATA = {
  "players": [
    {
      "id": "spencer",
      "name": "Spencer",
      "gender": "M",
      "color": "#1ea7ff"
    },
    {
      "id": "becca",
      "name": "Becca",
      "gender": "F",
      "color": "#ff2a6d"
    }
  ],
  "settings": {
    "questionChance": 0.1,
    "questionMove": 2,
    "skipsPerGame": 3,
    "cardModifierChance": 0.2,
    "drinkingModeOdds": {
      "drink": 0.35,
      "question": 0.06,
      "action": 0.59
    },
    "minTiles": 30,
    "maxTiles": 40,
    "minLadders": 2,
    "maxLadders": 4,
    "minChutes": 2,
    "maxChutes": 4,
    "timeRoundTo": 10,
    "countdownSeconds": 3,
    "cameTooSoonWinner": "becca",
    "moveRanges": {
      "1": [
        1,
        2
      ],
      "2": [
        2,
        3
      ],
      "3": [
        2,
        4
      ],
      "4": [
        3,
        5
      ],
      "5": [
        4,
        5
      ],
      "6": [
        4,
        6
      ],
      "7": [
        4,
        6
      ],
      "8": [
        5,
        6
      ],
      "9": [
        5,
        6
      ]
    }
  },
  "actions": [
    {
      "name": "Massage",
      "minSeconds": 30,
      "maxSeconds": 90
    },
    {
      "name": "Massage With Lube",
      "minSeconds": 30,
      "maxSeconds": 90
    },
    {
      "name": "Tickle",
      "minSeconds": 10,
      "maxSeconds": 40
    },
    {
      "name": "Rub",
      "minSeconds": 30,
      "maxSeconds": 90
    },
    {
      "name": "Stroke",
      "minSeconds": 30,
      "maxSeconds": 60
    },
    {
      "name": "Stroke With Lube",
      "minSeconds": 30,
      "maxSeconds": 60
    },
    {
      "name": "Finger",
      "minSeconds": 20,
      "maxSeconds": 60
    },
    {
      "name": "Kiss",
      "minSeconds": 10,
      "maxSeconds": 10
    },
    {
      "name": "Suck",
      "minSeconds": 10,
      "maxSeconds": 60
    },
    {
      "name": "Lick",
      "minSeconds": 10,
      "maxSeconds": 30
    },
    {
      "name": "Bite",
      "minSeconds": 10,
      "maxSeconds": 10
    },
    {
      "name": "Slap",
      "minSeconds": 10,
      "maxSeconds": 10
    },
    {
      "name": "Pinch",
      "minSeconds": 10,
      "maxSeconds": 10
    },
    {
      "name": "Raspberry",
      "minSeconds": 10,
      "maxSeconds": 10
    },
    {
      "name": "Use Vibrator",
      "minSeconds": 30,
      "maxSeconds": 90
    },
    {
      "name": "Give Hickey",
      "minSeconds": 30,
      "maxSeconds": 60
    }
  ],
  "bodyParts": [
    {
      "name": "Scalp",
      "who": "MF",
      "actions": {
        "Massage": {
          "level": 1,
          "copies": 2
        },
        "Rub": {
          "level": 1,
          "copies": 2
        },
        "Stroke": {
          "level": 1,
          "copies": 1
        },
        "Kiss": {
          "level": 1,
          "copies": 1
        }
      }
    },
    {
      "name": "Ear",
      "who": "MF",
      "actions": {
        "Massage": {
          "level": 1,
          "copies": 1
        },
        "Tickle": {
          "level": 1,
          "copies": 1
        },
        "Rub": {
          "level": 1,
          "copies": 1
        },
        "Kiss": {
          "level": 1,
          "copies": 1
        },
        "Lick": {
          "level": 2,
          "copies": 1
        },
        "Bite": {
          "level": 2,
          "copies": 1
        }
      }
    },
    {
      "name": "Neck (front)",
      "who": "MF",
      "actions": {
        "Tickle": {
          "level": 1,
          "copies": 1
        },
        "Rub": {
          "level": 1,
          "copies": 1
        },
        "Kiss": {
          "level": 1,
          "copies": 1
        },
        "Lick": {
          "level": 2,
          "copies": 1
        },
        "Raspberry": {
          "level": 2,
          "copies": 1
        }
      }
    },
    {
      "name": "Neck (back)",
      "who": "MF",
      "actions": {
        "Massage": {
          "level": 1,
          "copies": 1
        },
        "Tickle": {
          "level": 1,
          "copies": 1
        },
        "Rub": {
          "level": 1,
          "copies": 1
        },
        "Kiss": {
          "level": 1,
          "copies": 1
        },
        "Lick": {
          "level": 2,
          "copies": 1
        },
        "Raspberry": {
          "level": 2,
          "copies": 1
        }
      }
    },
    {
      "name": "Mouth",
      "who": "MF",
      "actions": {
        "Tickle": {
          "level": 2,
          "copies": 1
        },
        "Rub": {
          "level": 2,
          "copies": 1
        },
        "Finger": {
          "level": 6,
          "copies": 1
        },
        "Kiss": {
          "level": 2,
          "copies": 2
        },
        "Lick": {
          "level": 4,
          "copies": 1
        }
      }
    },
    {
      "name": "Right Breast",
      "who": "MF",
      "actions": {
        "Massage": {
          "level": 2,
          "copies": 2
        },
        "Massage With Lube": {
          "level": 4,
          "copies": 2
        },
        "Tickle": {
          "level": 2,
          "copies": 1
        },
        "Rub": {
          "level": 2,
          "copies": 1
        },
        "Kiss": {
          "level": 2,
          "copies": 1
        },
        "Suck": {
          "level": 6,
          "copies": 1
        },
        "Lick": {
          "level": 4,
          "copies": 1
        },
        "Bite": {
          "level": 4,
          "copies": 1
        },
        "Slap": {
          "level": 4,
          "copies": 1
        },
        "Pinch": {
          "level": 4,
          "copies": 1
        },
        "Raspberry": {
          "level": 4,
          "copies": 1
        },
        "Give Hickey": {
          "level": 4,
          "copies": 1
        }
      }
    },
    {
      "name": "Left Breast",
      "who": "MF",
      "actions": {
        "Massage": {
          "level": 2,
          "copies": 2
        },
        "Massage With Lube": {
          "level": 4,
          "copies": 2
        },
        "Tickle": {
          "level": 2,
          "copies": 1
        },
        "Rub": {
          "level": 2,
          "copies": 1
        },
        "Kiss": {
          "level": 2,
          "copies": 1
        },
        "Suck": {
          "level": 6,
          "copies": 1
        },
        "Lick": {
          "level": 4,
          "copies": 1
        },
        "Bite": {
          "level": 4,
          "copies": 1
        },
        "Slap": {
          "level": 4,
          "copies": 1
        },
        "Pinch": {
          "level": 4,
          "copies": 1
        },
        "Raspberry": {
          "level": 4,
          "copies": 1
        },
        "Give Hickey": {
          "level": 4,
          "copies": 1
        }
      }
    },
    {
      "name": "Right Nipple",
      "who": "MF",
      "actions": {
        "Massage": {
          "level": 2,
          "copies": 1
        },
        "Massage With Lube": {
          "level": 4,
          "copies": 1
        },
        "Tickle": {
          "level": 2,
          "copies": 1
        },
        "Rub": {
          "level": 2,
          "copies": 1
        },
        "Kiss": {
          "level": 2,
          "copies": 2
        },
        "Suck": {
          "level": 6,
          "copies": 2
        },
        "Lick": {
          "level": 4,
          "copies": 2
        },
        "Bite": {
          "level": 4,
          "copies": 1
        },
        "Pinch": {
          "level": 4,
          "copies": 1
        },
        "Raspberry": {
          "level": 4,
          "copies": 1
        },
        "Use Vibrator": {
          "level": 6,
          "copies": 2
        },
        "Give Hickey": {
          "level": 4,
          "copies": 1
        }
      }
    },
    {
      "name": "Left Nipple",
      "who": "MF",
      "actions": {
        "Massage": {
          "level": 2,
          "copies": 1
        },
        "Massage With Lube": {
          "level": 4,
          "copies": 1
        },
        "Tickle": {
          "level": 2,
          "copies": 1
        },
        "Rub": {
          "level": 2,
          "copies": 1
        },
        "Kiss": {
          "level": 2,
          "copies": 2
        },
        "Suck": {
          "level": 6,
          "copies": 2
        },
        "Lick": {
          "level": 4,
          "copies": 2
        },
        "Bite": {
          "level": 4,
          "copies": 1
        },
        "Pinch": {
          "level": 4,
          "copies": 1
        },
        "Raspberry": {
          "level": 4,
          "copies": 1
        },
        "Use Vibrator": {
          "level": 6,
          "copies": 2
        },
        "Give Hickey": {
          "level": 4,
          "copies": 1
        }
      }
    },
    {
      "name": "Stomach",
      "who": "MF",
      "actions": {
        "Massage": {
          "level": 1,
          "copies": 1
        },
        "Massage With Lube": {
          "level": 1,
          "copies": 1
        },
        "Tickle": {
          "level": 1,
          "copies": 1
        },
        "Rub": {
          "level": 1,
          "copies": 1
        },
        "Kiss": {
          "level": 1,
          "copies": 1
        },
        "Lick": {
          "level": 2,
          "copies": 1
        },
        "Slap": {
          "level": 2,
          "copies": 1
        },
        "Pinch": {
          "level": 2,
          "copies": 1
        },
        "Raspberry": {
          "level": 2,
          "copies": 1
        },
        "Give Hickey": {
          "level": 2,
          "copies": 2
        }
      }
    },
    {
      "name": "Lower Back",
      "who": "MF",
      "actions": {
        "Massage": {
          "level": 1,
          "copies": 1
        },
        "Massage With Lube": {
          "level": 1,
          "copies": 1
        },
        "Tickle": {
          "level": 1,
          "copies": 1
        },
        "Rub": {
          "level": 1,
          "copies": 1
        },
        "Kiss": {
          "level": 1,
          "copies": 1
        },
        "Raspberry": {
          "level": 2,
          "copies": 1
        },
        "Give Hickey": {
          "level": 2,
          "copies": 2
        }
      }
    },
    {
      "name": "Inner Right Thigh",
      "who": "MF",
      "actions": {
        "Massage": {
          "level": 1,
          "copies": 2
        },
        "Tickle": {
          "level": 1,
          "copies": 1
        },
        "Rub": {
          "level": 1,
          "copies": 1
        },
        "Kiss": {
          "level": 1,
          "copies": 1
        },
        "Lick": {
          "level": 2,
          "copies": 2
        },
        "Bite": {
          "level": 2,
          "copies": 1
        },
        "Slap": {
          "level": 2,
          "copies": 1
        },
        "Pinch": {
          "level": 2,
          "copies": 1
        },
        "Raspberry": {
          "level": 2,
          "copies": 1
        },
        "Give Hickey": {
          "level": 2,
          "copies": 2
        }
      }
    },
    {
      "name": "Inner Left Thigh",
      "who": "MF",
      "actions": {
        "Massage": {
          "level": 1,
          "copies": 2
        },
        "Tickle": {
          "level": 1,
          "copies": 1
        },
        "Rub": {
          "level": 1,
          "copies": 1
        },
        "Kiss": {
          "level": 1,
          "copies": 1
        },
        "Lick": {
          "level": 2,
          "copies": 2
        },
        "Bite": {
          "level": 2,
          "copies": 1
        },
        "Slap": {
          "level": 2,
          "copies": 1
        },
        "Pinch": {
          "level": 2,
          "copies": 1
        },
        "Raspberry": {
          "level": 2,
          "copies": 1
        },
        "Give Hickey": {
          "level": 2,
          "copies": 2
        }
      }
    },
    {
      "name": "Right Foot",
      "who": "MF",
      "actions": {
        "Massage": {
          "level": 1,
          "copies": 2
        },
        "Massage With Lube": {
          "level": 2,
          "copies": 1
        },
        "Tickle": {
          "level": 1,
          "copies": 1
        },
        "Rub": {
          "level": 1,
          "copies": 1
        },
        "Kiss": {
          "level": 1,
          "copies": 1
        },
        "Suck": {
          "level": 3,
          "copies": 1
        },
        "Lick": {
          "level": 2,
          "copies": 1
        },
        "Pinch": {
          "level": 2,
          "copies": 1
        },
        "Give Hickey": {
          "level": 2,
          "copies": 1
        }
      }
    },
    {
      "name": "Left Foot",
      "who": "MF",
      "actions": {
        "Massage": {
          "level": 1,
          "copies": 2
        },
        "Massage With Lube": {
          "level": 2,
          "copies": 1
        },
        "Tickle": {
          "level": 1,
          "copies": 1
        },
        "Rub": {
          "level": 1,
          "copies": 1
        },
        "Kiss": {
          "level": 1,
          "copies": 1
        },
        "Suck": {
          "level": 3,
          "copies": 1
        },
        "Lick": {
          "level": 2,
          "copies": 1
        },
        "Pinch": {
          "level": 2,
          "copies": 1
        },
        "Give Hickey": {
          "level": 2,
          "copies": 1
        }
      }
    },
    {
      "name": "Left Butt Cheek",
      "who": "MF",
      "actions": {
        "Massage": {
          "level": 2,
          "copies": 2
        },
        "Massage With Lube": {
          "level": 4,
          "copies": 2
        },
        "Tickle": {
          "level": 2,
          "copies": 1
        },
        "Rub": {
          "level": 2,
          "copies": 1
        },
        "Kiss": {
          "level": 2,
          "copies": 1
        },
        "Lick": {
          "level": 4,
          "copies": 1
        },
        "Slap": {
          "level": 4,
          "copies": 2
        },
        "Pinch": {
          "level": 4,
          "copies": 1
        },
        "Raspberry": {
          "level": 4,
          "copies": 1
        },
        "Use Vibrator": {
          "level": 6,
          "copies": 1
        },
        "Give Hickey": {
          "level": 4,
          "copies": 2
        }
      }
    },
    {
      "name": "Right Butt Cheek",
      "who": "MF",
      "actions": {
        "Massage": {
          "level": 2,
          "copies": 2
        },
        "Massage With Lube": {
          "level": 4,
          "copies": 2
        },
        "Tickle": {
          "level": 2,
          "copies": 1
        },
        "Rub": {
          "level": 2,
          "copies": 1
        },
        "Kiss": {
          "level": 2,
          "copies": 1
        },
        "Lick": {
          "level": 4,
          "copies": 1
        },
        "Slap": {
          "level": 4,
          "copies": 2
        },
        "Pinch": {
          "level": 4,
          "copies": 1
        },
        "Raspberry": {
          "level": 4,
          "copies": 1
        },
        "Use Vibrator": {
          "level": 6,
          "copies": 1
        },
        "Give Hickey": {
          "level": 4,
          "copies": 2
        }
      }
    },
    {
      "name": "Clit",
      "who": "F",
      "actions": {
        "Massage": {
          "level": 3,
          "copies": 1
        },
        "Massage With Lube": {
          "level": 6,
          "copies": 1
        },
        "Tickle": {
          "level": 3,
          "copies": 1
        },
        "Rub": {
          "level": 3,
          "copies": 1
        },
        "Stroke": {
          "level": 3,
          "copies": 1
        },
        "Finger": {
          "level": 9,
          "copies": 1
        },
        "Kiss": {
          "level": 3,
          "copies": 2
        },
        "Suck": {
          "level": 9,
          "copies": 2
        },
        "Lick": {
          "level": 6,
          "copies": 2
        },
        "Use Vibrator": {
          "level": 9,
          "copies": 2
        }
      }
    },
    {
      "name": "Outer Labia",
      "who": "F",
      "actions": {
        "Massage": {
          "level": 3,
          "copies": 2
        },
        "Massage With Lube": {
          "level": 6,
          "copies": 1
        },
        "Tickle": {
          "level": 3,
          "copies": 1
        },
        "Rub": {
          "level": 3,
          "copies": 1
        },
        "Stroke": {
          "level": 3,
          "copies": 1
        },
        "Finger": {
          "level": 9,
          "copies": 1
        },
        "Kiss": {
          "level": 3,
          "copies": 2
        },
        "Suck": {
          "level": 9,
          "copies": 1
        },
        "Lick": {
          "level": 6,
          "copies": 2
        },
        "Bite": {
          "level": 6,
          "copies": 1
        },
        "Pinch": {
          "level": 6,
          "copies": 1
        },
        "Use Vibrator": {
          "level": 9,
          "copies": 1
        },
        "Give Hickey": {
          "level": 6,
          "copies": 1
        }
      }
    },
    {
      "name": "Vagina",
      "who": "F",
      "actions": {
        "Massage": {
          "level": 3,
          "copies": 1
        },
        "Massage With Lube": {
          "level": 6,
          "copies": 1
        },
        "Tickle": {
          "level": 3,
          "copies": 1
        },
        "Rub": {
          "level": 3,
          "copies": 1
        },
        "Stroke": {
          "level": 3,
          "copies": 1
        },
        "Finger": {
          "level": 9,
          "copies": 2
        },
        "Kiss": {
          "level": 3,
          "copies": 2
        },
        "Lick": {
          "level": 6,
          "copies": 2
        },
        "Use Vibrator": {
          "level": 9,
          "copies": 1
        }
      }
    },
    {
      "name": "Perenium",
      "who": "MF",
      "actions": {
        "Massage": {
          "level": 3,
          "copies": 1
        },
        "Massage With Lube": {
          "level": 6,
          "copies": 1
        },
        "Tickle": {
          "level": 3,
          "copies": 1
        },
        "Rub": {
          "level": 3,
          "copies": 1
        },
        "Stroke": {
          "level": 3,
          "copies": 1
        },
        "Stroke With Lube": {
          "level": 3,
          "copies": 1
        },
        "Kiss": {
          "level": 3,
          "copies": 1
        },
        "Pinch": {
          "level": 1,
          "copies": 1
        },
        "Use Vibrator": {
          "level": 9,
          "copies": 2
        }
      }
    },
    {
      "name": "Asshole",
      "who": "MF",
      "actions": {
        "Massage": {
          "level": 3,
          "copies": 1
        },
        "Massage With Lube": {
          "level": 6,
          "copies": 1
        },
        "Tickle": {
          "level": 3,
          "copies": 1
        },
        "Rub": {
          "level": 3,
          "copies": 1
        },
        "Finger": {
          "level": 9,
          "copies": 1
        },
        "Kiss": {
          "level": 3,
          "copies": 1
        },
        "Lick": {
          "level": 6,
          "copies": 1
        },
        "Use Vibrator": {
          "level": 9,
          "copies": 1
        }
      }
    },
    {
      "name": "Balls",
      "who": "M",
      "actions": {
        "Massage": {
          "level": 3,
          "copies": 2
        },
        "Massage With Lube": {
          "level": 6,
          "copies": 2
        },
        "Tickle": {
          "level": 3,
          "copies": 1
        },
        "Rub": {
          "level": 3,
          "copies": 1
        },
        "Stroke": {
          "level": 3,
          "copies": 1
        },
        "Stroke With Lube": {
          "level": 6,
          "copies": 1
        },
        "Kiss": {
          "level": 3,
          "copies": 2
        },
        "Suck": {
          "level": 9,
          "copies": 2
        },
        "Lick": {
          "level": 6,
          "copies": 2
        },
        "Bite": {
          "level": 6,
          "copies": 1
        },
        "Pinch": {
          "level": 6,
          "copies": 1
        },
        "Use Vibrator": {
          "level": 9,
          "copies": 1
        },
        "Give Hickey": {
          "level": 6,
          "copies": 1
        }
      }
    },
    {
      "name": "Penis Shaft",
      "who": "M",
      "actions": {
        "Massage": {
          "level": 3,
          "copies": 2
        },
        "Massage With Lube": {
          "level": 6,
          "copies": 2
        },
        "Tickle": {
          "level": 3,
          "copies": 1
        },
        "Rub": {
          "level": 3,
          "copies": 2
        },
        "Stroke": {
          "level": 3,
          "copies": 2
        },
        "Stroke With Lube": {
          "level": 6,
          "copies": 2
        },
        "Kiss": {
          "level": 3,
          "copies": 2
        },
        "Suck": {
          "level": 9,
          "copies": 2
        },
        "Lick": {
          "level": 6,
          "copies": 2
        },
        "Bite": {
          "level": 6,
          "copies": 1
        },
        "Pinch": {
          "level": 6,
          "copies": 1
        },
        "Use Vibrator": {
          "level": 9,
          "copies": 1
        },
        "Give Hickey": {
          "level": 6,
          "copies": 1
        }
      }
    },
    {
      "name": "Penis Tip",
      "who": "M",
      "actions": {
        "Massage": {
          "level": 3,
          "copies": 2
        },
        "Massage With Lube": {
          "level": 6,
          "copies": 2
        },
        "Tickle": {
          "level": 3,
          "copies": 1
        },
        "Rub": {
          "level": 3,
          "copies": 1
        },
        "Stroke": {
          "level": 3,
          "copies": 1
        },
        "Stroke With Lube": {
          "level": 6,
          "copies": 1
        },
        "Kiss": {
          "level": 3,
          "copies": 2
        },
        "Suck": {
          "level": 9,
          "copies": 2
        },
        "Lick": {
          "level": 6,
          "copies": 2
        },
        "Bite": {
          "level": 6,
          "copies": 1
        },
        "Pinch": {
          "level": 6,
          "copies": 1
        },
        "Use Vibrator": {
          "level": 9,
          "copies": 2
        }
      }
    }
  ],
  "cardModifiers": [
    {
      "text": "Do this while making eye contact",
      "minTile": 1,
      "maxTile": 10,
      "actions": [
        "Massage",
        "Massage With Lube",
        "Tickle",
        "Rub",
        "Stroke",
        "Stroke With Lube",
        "Finger",
        "Slap",
        "Pinch",
        "Use Vibrator"
      ]
    },
    {
      "text": "Do this while kissing their neck",
      "minTile": 1,
      "maxTile": 10,
      "actions": [
        "Massage",
        "Massage With Lube",
        "Tickle",
        "Rub",
        "Stroke",
        "Stroke With Lube",
        "Finger",
        "Slap",
        "Pinch",
        "Use Vibrator"
      ]
    },
    {
      "text": "Do this while touching yourself",
      "minTile": 11,
      "maxTile": 25,
      "actions": [
        "Massage",
        "Massage With Lube",
        "Tickle",
        "Rub",
        "Stroke",
        "Stroke With Lube",
        "Finger",
        "Kiss",
        "Suck",
        "Lick",
        "Bite",
        "Slap",
        "Pinch",
        "Use Vibrator",
        "Give Hickey"
      ]
    },
    {
      "text": "Do this while making out",
      "minTile": 11,
      "maxTile": 25,
      "actions": [
        "Massage",
        "Massage With Lube",
        "Tickle",
        "Rub",
        "Stroke",
        "Stroke With Lube",
        "Finger",
        "Slap",
        "Pinch",
        "Use Vibrator"
      ]
    },
    {
      "text": "Do this while dry humping",
      "minTile": 26,
      "maxTile": null,
      "actions": [
        "Massage",
        "Massage With Lube",
        "Tickle",
        "Rub",
        "Stroke",
        "Stroke With Lube",
        "Kiss",
        "Slap",
        "Pinch",
        "Use Vibrator",
        "Give Hickey"
      ]
    },
    {
      "text": "Do this while putting a finger inside them",
      "minTile": 26,
      "maxTile": null,
      "actions": [
        "Massage",
        "Massage With Lube",
        "Tickle",
        "Rub",
        "Stroke",
        "Stroke With Lube",
        "Kiss",
        "Suck",
        "Lick",
        "Bite",
        "Slap",
        "Pinch",
        "Use Vibrator",
        "Give Hickey"
      ]
    }
  ],
  "questions": [
    "What place outside of the house would you want to have sex the most?",
    "What sex position does it the most for you right now?",
    "What non-sex thing turns you on the most right now?",
    "What non-sex related thing that your partner does turns you on the most?",
    "What is a small tweak you would make to improve current sex life?",
    "Which outfit of your partners turns you on the most?",
    "Whats your favorite sexual memory that you have with your partner?",
    "What is your least favorite sex position?",
    "What is an attainable sexual fantasy that you have?",
    "Do you have anywhere on your body that you think is more sensitive than the average person?",
    "When do you typically feel the horniest in a random day or week?",
    "Whats the most outlandish sexual fantasy that interests you, if even just a little bit?",
    "Are there any toys or objects that you have never tried that you would like to?",
    "When do you typically feel the most attractive?",
    "What is a small thing your partner does that really does it for you?",
    "What is something your partner does that doesn’t really do it for you?",
    "How would you describe your current sex life right now?"
  ],
  "drinks": [
    "Take one drink",
    "Take two drinks",
    "Give one drink",
    "Give two drinks",
    "Everyone drinks",
    "Everyone drinks twice"
  ],
  "untilOrgasm": {
    "chance": 0.5,
    "cards": [
      {
        "part": "Clit",
        "action": "Suck"
      },
      {
        "part": "Clit",
        "action": "Lick"
      },
      {
        "part": "Clit",
        "action": "Use Vibrator"
      },
      {
        "part": "Vagina",
        "action": "Suck"
      },
      {
        "part": "Vagina",
        "action": "Lick"
      },
      {
        "part": "Vagina",
        "action": "Use Vibrator"
      }
    ]
  },
  "sharedCards": [
    {
      "action": "69",
      "part": "Together",
      "minSeconds": 30,
      "maxSeconds": 90,
      "move": 0,
      "copies": 3
    }
  ],
  "sex": {
    "positions": [
      {
        "name": "Missionary",
        "weight": 0.15
      },
      {
        "name": "Oral Only",
        "weight": 0.05
      },
      {
        "name": "Cowgirl",
        "weight": 0.14
      },
      {
        "name": "Reverse Cowgirl",
        "weight": 0.12
      },
      {
        "name": "Doggy",
        "weight": 0.13
      },
      {
        "name": "Sideways",
        "weight": 0.11
      },
      {
        "name": "Standing Up",
        "weight": 0.05
      },
      {
        "name": "Anal",
        "weight": 0.01
      },
      {
        "name": "Handjobs Only",
        "weight": 0.03
      },
      {
        "name": "In the Shower",
        "weight": 0.03
      },
      {
        "name": "On the Couch (any position)",
        "weight": 0.03
      },
      {
        "name": "Try a brand new position",
        "weight": 0.05
      },
      {
        "name": "Prone",
        "weight": 0.1
      }
    ],
    "modifiers": [
      {
        "name": "Regular",
        "weight": 0.46
      },
      {
        "name": "Rough",
        "weight": 0.04
      },
      {
        "name": "Extra Slow",
        "weight": 0.09
      },
      {
        "name": "Handcuffs On",
        "weight": 0.09
      },
      {
        "name": "Blindfold On",
        "weight": 0.09
      },
      {
        "name": "Handcuffs + Blindfolds on",
        "weight": 0.1
      },
      {
        "name": "Music On",
        "weight": 0.07
      },
      {
        "name": "Using a vibrator",
        "weight": 0.05
      },
      {
        "name": "Being Filmed",
        "weight": 0.01
      }
    ]
  },
  "stakes": [
    "The loser takes Alonzo walking duties for the next walk",
    "The loser must go out and get a sweet treat for both partners",
    "The winner gets one 10 minute scalp massage anytime over the next week",
    "The loser has laundry duty for the next week",
    "The winner gets to choose the restaurant for the next dinner out or order in",
    "The loser goes and picks out a bottle of wine for both players to share",
    "The loser is on trash duty for the next week",
    "The winner picks the next movie that the players watch",
    "The winner gets one 15 minute foot rub anytime over the next week",
    "The winner gets to choose the next restaurant we eat out at",
    "The loser has to go out and buy a bubbly water, or other fun drink, of the winners choice",
    "The loser must unload and load the next dishwasher round",
    "The loser must plan a fun date night anytime in the next three weeks",
    "The loser is put on Zozo barking appeasement duty for the next week",
    "The loser buys coffee for the winner on the next weekend morning"
  ]
};
