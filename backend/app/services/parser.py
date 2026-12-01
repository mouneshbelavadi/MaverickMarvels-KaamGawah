"""Keyless deterministic multilingual transcript parser for KaamGawah — Bolti Passbook.

Supports `hi-IN` (Hindi Devanagari + Romanized Hinglish), `ta-IN` (Tamil script
+ Romanized Tanglish, provisional per ADR-011), and `en-IN` (Indian English)
without external network calls, API keys, or ledger mutations.
"""

from __future__ import annotations

import re
from datetime import date, timedelta
from decimal import Decimal
from pathlib import Path
from typing import Any

from app.database import get_connection
from app.errors import ApiError
from app.schemas_ledger import (
    ClarificationOptionDTO,
    ConfirmedOperation,
    DeliveryClassifiedOp,
    DiscrepancyNotedOp,
    ExpenseRecordedOp,
    LocalizedTextDTO,
    OrderCreatedOp,
    OrderReconciliationSummary,
    PaymentReceivedOp,
    PaymentRefundedOp,
    ProgressAddedOp,
    QueryAnswerDTO,
    UNIT_SYNONYMS,
    VoiceParseRequest,
    VoiceParseResponse,
    WorkTimeRecordedOp,
)
from app.services.clarification import (
    build_read_back_facts,
    compute_draft_signature,
    detect_accepted_only_ambiguity,
    detect_ambiguous_initial_intent,
    resolve_clarification_reply,
)
from app.services.clock import Clock, resolve_weekday_ist
from app.services.money import (
    MAX_ORDER_TOTAL_PAISE,
    MAX_QUANTITY,
    MAX_RATE_PAISE,
    format_inr_paise,
    parse_rupees_to_paise,
)
from app.services.reconciliation import compute_order_reconciliation

# ---------------------------------------------------------------------------
# Digit & Spoken-Number Normalization Tables
# ---------------------------------------------------------------------------

_DIGIT_TRANSLATION = str.maketrans(
    "".join(chr(0x0966 + i) for i in range(10))  # Devanagari ०-९
    + "".join(chr(0x0BE6 + i) for i in range(10))  # Tamil ௦-௯
    + "".join(chr(0x0C66 + i) for i in range(10))  # Telugu ౦-౯
    + "".join(chr(0x0CE6 + i) for i in range(10))  # Kannada ೦-೯
    + "".join(chr(0x0D66 + i) for i in range(10)),  # Malayalam ൦-൯
    "0123456789" * 5,
)

# Script-aware boundaries: never rely on ASCII `\b` next to Devanagari/Tamil/Telugu/Kannada/Malayalam combining marks.
_BOUNDARY_LEFT = r"(?<![A-Za-z0-9\u0900-\u097F\u0B80-\u0BFF\u0C00-\u0C7F\u0C80-\u0CFF\u0D00-\u0D7F])"
_BOUNDARY_RIGHT = r"(?![A-Za-z0-9\u0900-\u097F\u0B80-\u0BFF\u0C00-\u0C7F\u0C80-\u0CFF\u0D00-\u0D7F])"


def _build_number_word_map() -> dict[str, int]:
    """Build deterministic spoken number word lookup across EN, HI/Hinglish, and TA/Tanglish."""
    words: dict[str, int] = {
        # English
        "zero": 0,
        "one": 1,
        "two": 2,
        "three": 3,
        "four": 4,
        "five": 5,
        "six": 6,
        "seven": 7,
        "eight": 8,
        "nine": 9,
        "ten": 10,
        "eleven": 11,
        "twelve": 12,
        "thirteen": 13,
        "fourteen": 14,
        "fifteen": 15,
        "sixteen": 16,
        "seventeen": 17,
        "eighteen": 18,
        "nineteen": 19,
        "twenty": 20,
        "thirty": 30,
        "forty": 40,
        "fourty": 40,
        "fifty": 50,
        "sixty": 60,
        "seventy": 70,
        "eighty": 80,
        "ninety": 90,
        "hundred": 100,
        "thousand": 1000,
        "lakh": 100000,
    }

    # Hindi/Hinglish + Devanagari 1..99 and multipliers
    hi_entries: dict[int, tuple[str, ...]] = {
        0: ("shunya", "शून्य"),
        1: ("ek", "एक"),
        2: ("do", "दो"),
        3: ("teen", "तीन"),
        4: ("char", "chaar", "चार"),
        5: ("paanch", "panch", "पांच", "पाँच"),
        6: ("chhe", "chhah", "che", "छह", "छे"),
        7: ("saat", "sat", "सात"),
        8: ("aath", "ath", "आठ"),
        9: ("nau", "नौ"),
        10: ("das", "दस"),
        11: ("gyarah", "ग्यारह"),
        12: ("barah", "baarah", "बारह"),
        13: ("terah", "तेरह"),
        14: ("chaudah", "चौदह"),
        15: ("pandrah", "पंद्रह", "पन्द्रह"),
        16: ("solah", "सोलह"),
        17: ("satrah", "सत्रह"),
        18: ("atharah", "attharah", "अठारह", "अट्ठारह"),
        19: ("unnis", "उन्नीस"),
        20: ("bees", "bis", "बीस"),
        21: ("ikkis", "इक्कीस"),
        22: ("bais", "baais", "बाईस"),
        23: ("teis", "तेईस"),
        24: ("chaubis", "चौबीस"),
        25: ("pachis", "pachchis", "पच्चीस"),
        26: ("chhabbis", "छब्बीस"),
        27: ("sattais", "सत्ताईस"),
        28: ("atthais", "अट्ठाईस"),
        29: ("untis", "उनतीस"),
        30: ("tees", "tis", "तीस"),
        31: ("iktis", "इकतीस"),
        32: ("battis", "बत्तीस"),
        33: ("taintis", "तैंतीस"),
        34: ("chautis", "chauntis", "चौंतीस"),
        35: ("paintis", "paintees", "पैंतीस", "पैतीस"),
        36: ("chhattis", "छत्तीस"),
        37: ("saintis", "सैंतीस"),
        38: ("adtis", "artis", "अड़तीस"),
        39: ("untalis", "उनतालीस"),
        40: ("chalis", "chaalis", "चालीस"),
        41: ("iktalis", "इकतालीस"),
        42: ("bayalis", "बयालीस"),
        43: ("taintalis", "तैंतालीस"),
        44: ("chauwalis", "चवालीस"),
        45: ("paintalis", "पैंतालीस"),
        46: ("chhiyalis", "छियालीस"),
        47: ("saintalis", "सैंतालीस"),
        48: ("adtalis", "अड़तालीस"),
        49: ("unchas", "उनचास"),
        50: ("pachas", "pachaas", "पचास"),
        51: ("ikyawan", "इक्यावन"),
        52: ("bawan", "बावन"),
        53: ("tirpan", "तिरेपन"),
        54: ("chauwan", "चौवन"),
        55: ("pachpan", "पचपन"),
        56: ("chhappan", "छप्पन"),
        57: ("sattawan", "सत्तावन"),
        58: ("atthawan", "अट्ठावन"),
        59: ("unsath", "उनसठ"),
        60: ("saath", "sath", "साठ"),
        61: ("iksath", "इकसठ"),
        62: ("basath", "बासठ"),
        63: ("tirsath", "तिरसठ"),
        64: ("chausath", "चौंसठ"),
        65: ("painsath", "painsat", "पैंसठ"),
        66: ("chhiyasath", "छियासठ"),
        67: ("sadsath", "sarsath", "सड़सठ"),
        68: ("adsath", "अड़सठ"),
        69: ("unhattar", "उनहत्तर"),
        70: ("sattar", "सत्तर"),
        71: ("ikhattar", "इकहत्तर"),
        72: ("bahattar", "बहत्तर"),
        73: ("tihattar", "तिहत्तर"),
        74: ("chauhattar", "चौहत्तर"),
        75: ("pachhattar", "पचहत्तर"),
        76: ("chihattar", "छहत्तर"),
        77: ("sathattar", "सतहत्तर"),
        78: ("athhattar", "अठहत्तर"),
        79: ("unasi", "उनासी"),
        80: ("assi", "अस्सी"),
        81: ("ikyasi", "इक्यासी"),
        82: ("bayasi", "बयासी"),
        83: ("tirasi", "तिरासी"),
        84: ("chaurasi", "चौरासी"),
        85: ("pachasi", "पचासी"),
        86: ("chhiyasi", "छियासी"),
        87: ("sattasi", "सत्तासी"),
        88: ("atthasi", "अट्ठासी"),
        89: ("nawasi", "नवासी"),
        90: ("nabbe", "नब्बे"),
        91: ("ikyanwe", "इक्यानवे"),
        92: ("banwe", "बानवे"),
        93: ("tiranwe", "तिरानवे"),
        94: ("chauranwe", "चौरानवे"),
        95: ("pachanwe", "पचानवे"),
        96: ("chhiyanwe", "छियानवे"),
        97: ("sattanwe", "सत्तानवे"),
        98: ("atthanwe", "अट्ठानवे"),
        99: ("ninyanwe", "निन्यानवे"),
        100: ("sau", "सौ"),
        1000: ("hazaar", "hazar", "हज़ार", "हजार"),
        100000: ("lakh", "लाख"),
    }
    for val, forms in hi_entries.items():
        for form in forms:
            words[form] = val

    # Tamil & Tanglish base numbers + compositional 21..99
    ta_entries: dict[int, tuple[str, ...]] = {
        0: ("poojiyam", "பூஜ்யம்"),
        1: ("onru", "onnu", "ஒன்று", "ஒண்ணு"),
        2: ("irandu", "rendu", "இரண்டு", "ரெண்டு"),
        3: ("moondru", "moonu", "மூன்று", "மூணு"),
        4: ("naangu", "naalu", "நான்கு", "நாலு"),
        5: ("ainthu", "anju", "ஐந்து", "அஞ்சு"),
        6: ("aaru", "ஆறு"),
        7: ("ezhu", "yelu", "ஏழு"),
        8: ("ettu", "எட்டு"),
        9: ("onbathu", "ombathu", "ஒன்பது"),
        10: ("pathu", "பத்து"),
        11: ("pathinonru", "padhinonru", "பதினொன்று", "பதினொண்ணு"),
        12: ("pannirendu", "pannendu", "பன்னிரண்டு", "பன்னெண்டு"),
        13: ("pathinmoondru", "pathimoonu", "பதிமூன்று", "பதிமூணு"),
        14: ("pathinaangu", "pathinalu", "பதிநான்கு", "பதினாலு"),
        15: ("pathinainthu", "pathinanju", "பதினைந்து", "பதினஞ்சு"),
        16: ("pathinaaru", "பதினாறு"),
        17: ("pathinezhu", "பதினேழு"),
        18: ("pathinettu", "பதினெட்டு"),
        19: ("pathonbathu", "பத்தொன்பது"),
        20: ("irupathu", "iruvathu", "இருபது"),
        30: ("muppathu", "முப்பது"),
        40: ("narpathu", "naapathu", "நாற்பது"),
        50: ("aimpathu", "ambathu", "ஐம்பது"),
        60: ("arupathu", "aruvathu", "அறுபது"),
        70: ("ezhupathu", "eluvathu", "எழுபது"),
        80: ("enpathu", "embathu", "எண்பது"),
        90: ("thonnooru", "தொண்ணூறு"),
        100: ("nooru", "noorru", "noothi", "நூறு", "நூற்று", "நூத்தி"),
        200: ("irunooru", "irunoorru", "இருநூறு", "இருநூற்று"),
        300: ("munnooru", "munnoorru", "முன்னூறு", "முன்னூற்று"),
        400: ("naanooru", "naanoorru", "நானூறு", "நானூற்று"),
        500: ("ainnooru", "ainnoorru", "ஐந்நூறு", "ஐந்நூற்று"),
        600: ("aranooru", "aranoorru", "அறுநூறு", "அறுநூற்று"),
        700: ("ezhunooru", "ezhunoorru", "எழுநூறு", "எழுநூற்று"),
        800: ("ennooru", "ennoorru", "எண்ணூறு", "எண்ணூற்று"),
        900: ("thollayiram", "thollayirathu", "தொள்ளாயிரம்", "தொள்ளாயிரத்து"),
        1000: ("aayiram", "aayirathu", "ஆயிரம்", "ஆயிரத்து"),
        2000: ("rendayiram", "irandayiram", "ரெண்டாயிரம்", "இரண்டாயிரம்"),
    }
    for val, forms in ta_entries.items():
        for form in forms:
            words[form] = val

    # Joined Tamil script & Tanglish compounds for 21..99 (e.g. முப்பத்தைந்து -> 35)
    ta_script_tens: dict[int, tuple[str, ...]] = {
        20: ("இருபத்த", "இருபத்தி", "இருபத்து"),
        30: ("முப்பத்த", "முப்பத்தி", "முப்பத்து"),
        40: ("நாற்பத்த", "நாற்பத்தி", "நாற்பத்து"),
        50: ("ஐம்பத்த", "ஐம்பத்தி", "ஐம்பத்து"),
        60: ("அறுபத்த", "அறுபத்தி", "அறுபத்து"),
        70: ("எழுபத்த", "எழுபத்தி", "எழுபத்து"),
        80: ("எண்பத்த", "எண்பத்தி", "எண்பத்து"),
        90: ("தொண்ணூற்ற", "தொண்ணூற்றி", "தொண்ணூற்று"),
    }
    ta_script_units_joined: dict[int, tuple[str, ...]] = {
        1: ("ொன்று", "ொண்ணு", "ஒன்று", "ஒண்ணு"),
        2: ("ிரண்டு", "ெண்டு", "இரண்டு", "ரெண்டு"),
        3: ("ுன்று", "ூன்று", "மூன்று", "மூணு"),
        4: ("ிநான்கு", "நான்கு", "நாலு"),
        5: ("ைந்து", "ஞ்சு", "ஐந்து", "அஞ்சு"),
        6: ("ாறு", "ஆறு"),
        7: ("ேழு", "ஏழு"),
        8: ("ெட்டு", "எட்டு"),
        9: ("ொன்பது", "ஒன்பது"),
    }
    for ten_val, ten_stems in ta_script_tens.items():
        for stem in ten_stems:
            for unit_val, u_suffixes in ta_script_units_joined.items():
                for suf in u_suffixes:
                    # Vowel-initial Tamil suffixes attach cleanly only to virama-elided stem
                    if suf[0] in ("ொ", "ி", "ு", "ூ", "ை", "ா", "ே", "ெ"):
                        if stem.endswith(("த்த", "ற்ற")):
                            words[stem[:-1] + "த்"[:-1] + suf] = ten_val + unit_val
                            words[stem + suf] = ten_val + unit_val
                    else:
                        words[stem + suf] = ten_val + unit_val

    # Explicit common Tamil script elided compounds for 100% reliability
    explicit_ta_compounds: dict[str, int] = {
        "இருபத்தொன்று": 21,
        "இருபத்திரண்டு": 22,
        "இருபத்துமூன்று": 23,
        "இருபத்திநான்கு": 24,
        "இருபத்தைந்து": 25,
        "இருபத்தாறு": 26,
        "இருபத்தேழு": 27,
        "இருபத்தெட்டு": 28,
        "இருபத்தொன்பது": 29,
        "முப்பத்தொன்று": 31,
        "முப்பத்திரண்டு": 32,
        "முப்பத்துமூன்று": 33,
        "முப்பத்திநான்கு": 34,
        "முப்பத்தைந்து": 35,
        "முப்பத்தாறு": 36,
        "முப்பத்தேழு": 37,
        "முப்பத்தெட்டு": 38,
        "முப்பத்தொன்பது": 39,
        "நாற்பத்தொன்று": 41,
        "நாற்பத்திரண்டு": 42,
        "நாற்பத்துமூன்று": 43,
        "நாற்பத்திநான்கு": 44,
        "நாற்பத்தைந்து": 45,
        "நாற்பத்தாறு": 46,
        "நாற்பத்தேழு": 47,
        "நாற்பத்தெட்டு": 48,
        "நாற்பத்தொன்பது": 49,
        "ஐம்பத்தொன்று": 51,
        "ஐம்பத்திரண்டு": 52,
        "ஐம்பத்துமூன்று": 53,
        "ஐம்பத்திநான்கு": 54,
        "ஐம்பத்தைந்து": 55,
        "ஐம்பத்தாறு": 56,
        "ஐம்பத்தேழு": 57,
        "ஐம்பத்தெட்டு": 58,
        "ஐம்பத்தொன்பது": 59,
        "அறுபத்தொன்று": 61,
        "அறுபத்திரண்டு": 62,
        "அறுபத்துமூன்று": 63,
        "அறுபத்திநான்கு": 64,
        "அறுபத்தைந்து": 65,
        "அறுபத்தாறு": 66,
        "அறுபத்தேழு": 67,
        "அறுபத்தெட்டு": 68,
        "அறுபத்தொன்பது": 69,
        "எழுபத்தொன்று": 71,
        "எழுபத்திரண்டு": 72,
        "எழுபத்துமூன்று": 73,
        "எழுபத்திநான்கு": 74,
        "எழுபத்தைந்து": 75,
        "எழுபத்தாறு": 76,
        "எழுபத்தேழு": 77,
        "எழுபத்தெட்டு": 78,
        "எழுபத்தொன்பது": 79,
        "எண்பத்தொன்று": 81,
        "எண்பத்திரண்டு": 82,
        "எண்பத்துமூன்று": 83,
        "எண்பத்திநான்கு": 84,
        "எண்பத்தைந்து": 85,
        "எண்பத்தாறு": 86,
        "எண்பத்தேழு": 87,
        "எண்பத்தெட்டு": 88,
        "எண்பத்தொன்பது": 89,
        "தொண்ணூற்றொன்று": 91,
        "தொண்ணூற்றிரண்டு": 92,
        "தொண்ணூற்றுமூன்று": 93,
        "தொண்ணூற்றிநான்கு": 94,
        "தொண்ணூற்றைந்து": 95,
        "தொண்ணூற்றாறு": 96,
        "தொண்ணூற்றேழு": 97,
        "தொண்ணூற்றெட்டு": 98,
        "தொண்ணூற்றொன்பது": 99,
        "நூற்றைம்பது": 150,
    }
    words.update(explicit_ta_compounds)

    tanglish_tens: dict[int, tuple[str, ...]] = {
        20: ("irupath", "irupathi", "irupathu", "iruvath", "iruvathi"),
        30: ("muppath", "muppathi", "muppathu"),
        40: ("narpath", "narpathi", "narpathu", "naapath", "naapathi"),
        50: ("aimpath", "aimpathi", "aimpathu", "ambath", "ambathi"),
        60: ("arupath", "arupathi", "arupathu", "aruvath", "aruvathi"),
        70: ("ezhupath", "ezhupathi", "ezhupathu", "elupath", "elupathi"),
        80: ("enpath", "enpathi", "enpathu", "embath", "embathi"),
        90: ("thonnoor", "thonnooru", "thonnoothi"),
    }
    tanglish_units: dict[int, tuple[str, ...]] = {
        1: ("onru", "onnu"),
        2: ("irandu", "rendu"),
        3: ("moondru", "moonu"),
        4: ("naangu", "naalu"),
        5: ("ainthu", "anju"),
        6: ("aaru",),
        7: ("ezhu", "yelu"),
        8: ("ettu",),
        9: ("onbathu", "ombathu"),
    }
    for ten_val, stems in tanglish_tens.items():
        for stem in stems:
            for unit_val, u_forms in tanglish_units.items():
                for uf in u_forms:
                    words[stem + uf] = ten_val + unit_val

    # Telugu numbers
    words.update({
        "సున్నా": 0, "ఒకటి": 1, "రెండు": 2, "మూడు": 3, "నాలుగు": 4, "ఐదు": 5,
        "ఆరు": 6, "ఏడు": 7, "ఎనిమిది": 8, "తొమ్మిది": 9, "పది": 10,
        "పదకొండు": 11, "పన్నెండు": 12, "పదమూడు": 13, "పద్నాలుగు": 14, "పదిహేను": 15,
        "పదహారు": 16, "పదిహేడు": 17, "పద్దెనిమిది": 18, "పంతొమ్మిది": 19, "ఇరవై": 20,
        "ముప్పై": 30, "నలభై": 40, "యాభై": 50, "అరవై": 60, "డెబ్బై": 70,
        "ఎనభై": 80, "తొంభై": 90, "వంద": 100, "నూరు": 100, "వెయ్యి": 1000,
        "okati": 1, "rendu": 2, "moodu": 3, "naalugu": 4, "aidu": 5,
        "aaru": 6, "yedu": 7, "enimidi": 8, "tommidi": 9, "padi": 10,
        "iravai": 20, "muppai": 30, "nalabhai": 40, "yaabhai": 50,
        "aravai": 60, "debbai": 70, "enabhai": 80, "tombhai": 90,
        "vanda": 100, "nooru": 100, "veyyi": 1000,
    })

    # Kannada numbers
    words.update({
        "ಸೊನ್ನೆ": 0, "ಒಂದು": 1, "ಎರಡು": 2, "ಮೂರು": 3, "ನಾಲ್ಕು": 4, "ಐದು": 5,
        "ಆರು": 6, "ಏಳು": 7, "ಎಂಟು": 8, "ಒಂಬತ್ತು": 9, "ಹತ್ತು": 10,
        "ಹನ್ನೊಂದು": 11, "ಹನ್ನೆರಡು": 12, "ಹದಿಮೂರು": 13, "ಹದಿನಾಲ್ಕು": 14, "ಹದಿನೈದು": 15,
        "ಹದಿನಾರು": 16, "ಹದಿನೇಳು": 17, "ಹದಿನೆಂಟು": 18, "ಹತ್ತೊಂಬತ್ತು": 19, "ಇಪ್ಪತ್ತು": 20,
        "ಇಪ್ಪತ್ತೊಂದು": 21, "ಇಪ್ಪತ್ತೆರಡು": 22, "ಇಪ್ಪತ್ತೈದು": 25, "ಮೂವತ್ತು": 30, "ಮೂವತ್ತೈದು": 35,
        "ನಲವತ್ತು": 40, "ನಲವತ್ತೈದು": 45, "ಐವತ್ತು": 50, "ಅರವತ್ತು": 60, "ಎಪ್ಪತ್ತು": 70,
        "ಎಂಬತ್ತು": 80, "ಎಂಬತ್ತೈದು": 85, "ತೊಂಬತ್ತು": 90,
        "ನೂರು": 100, "ನೂರ": 100, "ನೂರಾ": 100, "ನೂರೈವತ್ತು": 150,
        "ಇನ್ನೂರು": 200, "ಮುನ್ನೂರು": 300, "ಐನೂರು": 500, "ಸಾವಿರ": 1000,
        "ondu": 1, "eradu": 2, "mooru": 3, "naalku": 4, "aidu": 5,
        "aaru": 6, "elu": 7, "entu": 8, "ombattu": 9, "hattu": 10,
        "hadinaidu": 15, "hadinentu": 18, "ippattu": 20, "moovattu": 30,
        "nalavattu": 40, "aivattu": 50, "aravattu": 60, "eppattu": 70,
        "embattu": 80, "tombattu": 90, "nooru": 100, "noora": 100, "innooru": 200,
        "ainooru": 500, "saavira": 1000,
    })

    # Malayalam numbers
    words.update({
        "പൂജ്യം": 0, "ഒന്ന്": 1, "രണ്ട്": 2, "മൂന്ന്": 3, "നാല്": 4, "അഞ്ച്": 5,
        "ആറ്": 6, "ഏഴ്": 7, "എട്ട്": 8, "ഒമ്പത്": 9, "പത്ത്": 10,
        "പതിനൊന്ന്": 11, "പന്ത്രണ്ട്": 12, "പതിമൂന്ന്": 13, "പതിനാല്": 14, "പതിനഞ്ച്": 15,
        "പതിനാറ്": 16, "പതിനേഴ്": 17, "പതിനെട്ട്": 18, "പത്തൊമ്പത്": 19, "ഇരുപത്": 20,
        "മുപ്പത്": 30, "നാൽപ്പത്": 40, "അമ്പത്": 50, "അറുപത്": 60, "എഴുപത്": 70,
        "എൺപത്": 80, "തൊണ്ണൂറ്": 90, "നൂറ്": 100, "ആയിരം": 1000,
        "onnu": 1, "randu": 2, "moonnu": 3, "naalu": 4, "anchu": 5,
        "aaru": 6, "yezhu": 7, "ettu": 8, "ombathu": 9, "pathu": 10,
        "irupathu": 20, "muppathu": 30, "nalpathu": 40, "anpathu": 50,
        "arupathu": 60, "ezhupathu": 70, "enpathu": 80, "thonnooru": 90,
        "nooru": 100, "aayiram": 1000,
    })

    return words


_NUMBER_WORDS: dict[str, int] = _build_number_word_map()
_MULTIPLIER_WORDS: frozenset[str] = frozenset(
    {
        "sau",
        "सौ",
        "hundred",
        "nooru",
        "noorru",
        "noothi",
        "நூறு",
        "நூற்று",
        "நூத்தி",
        "hazaar",
        "hazar",
        "हज़ार",
        "हजार",
        "thousand",
        "aayiram",
        "aayirathu",
        "ஆயிரம்",
        "ஆயிரத்து",
        "వంద",
        "వెయ్యి",
        "ನೂರು",
        "ನೂರ",
        "ನೂರಾ",
        "ಇನ್ನೂರು",
        "ಐನೂರು",
        "ಸಾವಿರ",
        "saavira",
        "noora",
        "ನೂറ്",
        "ആയിരം",
        "lakh",
        "लाख",
    }
)
_DO_NEXT_UNITS: frozenset[str] = _MULTIPLIER_WORDS | frozenset(
    {
        "jodi",
        "jode",
        "pair",
        "pairs",
        "piece",
        "pieces",
        "pcs",
        "pc",
        "nag",
        "dozen",
        "dozens",
        "darjan",
        "bundle",
        "bundles",
        "rupaye",
        "rupaya",
        "rupee",
        "rupees",
        "rs",
        "rubai",
        "ghanta",
        "ghante",
        "hour",
        "hours",
        "minute",
        "minutes",
        "min",
        "din",
        "day",
        "days",
        "जोड़ी",
        "जोड़े",
        "पीस",
        "नग",
        "रुपये",
        "रुपया",
        "घंटे",
        "घंटा",
        "मिनट",
    }
)
_DO_PREV_BLOCKERS: frozenset[str] = frozenset(
    {
        "de",
        "kar",
        "bata",
        "save",
        "confirm",
        "likh",
        "bhej",
        "rakh",
        "chhod",
        "daal",
        "what",
        "how",
        "when",
        "where",
        "why",
        "you",
        "i",
        "we",
        "they",
        "to",
    }
)
_ONE_NEXT_UNITS: frozenset[str] = _MULTIPLIER_WORDS | frozenset(
    {
        "rupaye",
        "rupaya",
        "rupee",
        "rupees",
        "rs",
        "rubai",
        "ghanta",
        "ghante",
        "hour",
        "hours",
        "minute",
        "minutes",
        "रुपये",
        "रुपया",
        "घंटे",
        "घंटा",
        "मिनट",
    }
)


def _split_token_affixes(token: str) -> tuple[str, str, str]:
    """Separate leading/trailing punctuation from a whitespace-delimited token."""
    m = re.match(r'^([₹(\[{"\'“‘]*)(.*?)([,.;:!?)\]}"\'”’]*)$', token)
    if m is None:
        return "", token, ""
    return m.group(1), m.group(2), m.group(3)


def _expand_hyphenated_numbers(tokens: list[str]) -> list[str]:
    """Expand hyphenated compound number words such as `thirty-five` into `thirty`, `five`."""
    expanded: list[str] = []
    for tok in tokens:
        lead, core, trail = _split_token_affixes(tok)
        if "-" in core and not any(ch.isdigit() for ch in core):
            parts = [p for p in core.split("-") if p]
            if len(parts) >= 2 and all(p.lower() in _NUMBER_WORDS for p in parts):
                for idx, part in enumerate(parts):
                    p_lead = lead if idx == 0 else ""
                    p_trail = trail if idx == len(parts) - 1 else ""
                    expanded.append(f"{p_lead}{part}{p_trail}")
                continue
        expanded.append(tok)
    return expanded


def _is_contextual_number_word(
    core_low: str,
    prev_core: str | None,
    next_core: str | None,
    current_acc: int,
    has_active: bool,
) -> bool:
    """Guard ambiguous tokens `do`, `ek`, `एक`, `one` against non-numeric grammar uses."""
    if core_low not in _NUMBER_WORDS:
        return False
    if core_low == "do":
        if prev_core in _DO_PREV_BLOCKERS:
            return False
        return next_core in _DO_NEXT_UNITS
    if core_low in {"ek", "एक", "one"}:
        if has_active and (current_acc % 100) in {20, 30, 40, 50, 60, 70, 80, 90}:
            return True
        if next_core in _ONE_NEXT_UNITS:
            return prev_core not in {"per", "prati", "each"}
        return False
    return True


def _normalize_utterance(text: str) -> str:
    """Normalize Devanagari/Tamil digits and spoken number words across EN/HI/TA to ASCII digits."""
    if not text:
        return ""
    digit_norm = text.translate(_DIGIT_TRANSLATION)
    # Normalize space around ₹ when glued to a spoken word (e.g. `₹eighteen` -> `₹18` handled via prefix)
    raw_tokens = digit_norm.strip().split()
    tokens = _expand_hyphenated_numbers(raw_tokens)

    parsed_tokens: list[tuple[str, str, str, str]] = []
    for tok in tokens:
        lead, core, trail = _split_token_affixes(tok)
        parsed_tokens.append((lead, core, trail, core.lower()))

    out: list[str] = []
    has_active = False
    acc_total = 0
    acc_current = 0
    span_lead = ""
    span_trail = ""

    def _flush_span() -> None:
        nonlocal has_active, acc_total, acc_current, span_lead, span_trail
        if has_active:
            out.append(f"{span_lead}{acc_total + acc_current}{span_trail}")
            has_active = False
            acc_total = 0
            acc_current = 0
            span_lead = ""
            span_trail = ""

    idx = 0
    n = len(parsed_tokens)
    while idx < n:
        lead, core, trail, core_low = parsed_tokens[idx]
        prev_core = parsed_tokens[idx - 1][3] if idx > 0 else None
        next_core = parsed_tokens[idx + 1][3] if idx + 1 < n else None

        # Handle English `"and"` inside compound numbers (`one hundred and twenty`)
        if (
            has_active
            and core_low == "and"
            and not lead
            and not trail
            and idx + 1 < n
            and _is_contextual_number_word(
                next_core or "", core_low, parsed_tokens[idx + 2][3] if idx + 2 < n else None, acc_current, True
            )
            and _NUMBER_WORDS[next_core or ""] < 100
        ):
            idx += 1
            continue

        # Handle Hindi `"dedh sau"` (150) / `"dhai sau"` (250)
        if not has_active and core_low in {"dedh", "dhai", "डेढ़", "ढाई"} and next_core in {"sau", "सौ"}:
            val = 150 if core_low in {"dedh", "डेढ़"} else 250
            next_trail = parsed_tokens[idx + 1][2]
            out.append(f"{lead}{val}{next_trail}")
            idx += 2
            continue

        # Handle plain ASCII integer (<100) immediately followed by multiplier word (`5 hazaar`)
        if (
            not has_active
            and core.isdigit()
            and not trail
            and 1 <= int(core) <= 99
            and next_core in _MULTIPLIER_WORDS
        ):
            has_active = True
            acc_total = 0
            acc_current = int(core)
            span_lead = lead
            span_trail = ""
            idx += 1
            continue

        if _is_contextual_number_word(core_low, prev_core, next_core, acc_current, has_active):
            val = _NUMBER_WORDS[core_low]
            if not has_active:
                has_active = True
                acc_total = 0
                acc_current = 0
                span_lead = lead
                span_trail = ""

            if val < 100:
                if acc_current % 100 == 0 or (
                    acc_current % 100 in {20, 30, 40, 50, 60, 70, 80, 90} and 1 <= val <= 9
                ):
                    acc_current += val
                else:
                    _flush_span()
                    has_active = True
                    acc_current = val
                    span_lead = lead
            elif val in {200, 300, 400, 500, 600, 700, 800, 900}:
                if acc_current == 0:
                    acc_current = val
                else:
                    _flush_span()
                    has_active = True
                    acc_current = val
                    span_lead = lead
            elif val == 100:
                if acc_current == 0:
                    acc_current = 100
                elif 1 <= acc_current <= 99:
                    acc_current *= 100
                else:
                    _flush_span()
                    has_active = True
                    acc_current = 100
                    span_lead = lead
            elif val == 2000:
                if acc_current > 0:
                    _flush_span()
                    has_active = True
                    span_lead = lead
                acc_total += 2000
            elif val in {1000, 100000}:
                mult = acc_current if acc_current > 0 else 1
                acc_total += mult * val
                acc_current = 0

            if trail:
                span_trail = trail
                _flush_span()
            idx += 1
            continue

        _flush_span()
        out.append(f"{lead}{core}{trail}")
        idx += 1

    _flush_span()
    return " ".join(out)


# ---------------------------------------------------------------------------
# Multilingual Keyword Canonicalization (Devanagari & Tamil -> Uniform Tokens)
# ---------------------------------------------------------------------------

_SCRIPT_CANONICAL_MAP: tuple[tuple[str, str], ...] = tuple(
    sorted(
        (
            # Hindi multi-word phrases first
            ("के हिसाब से", "hisab se"),
            ("हिसाब से", "hisab se"),
            ("आने वाला कल", "tomorrow"),
            ("बीता कल", "yesterday"),
            ("पिछले कल", "yesterday"),
            ("अब तक", "ab tak"),
            ("ठीक है", "theek hai"),
            ("सही है", "sahi hai"),
            ("सेव करो", "save karo"),
            ("मत सेव करो", "mat save karo"),
            ("बंद करो", "band karo"),
            ("कैंसिल करो", "cancel karo"),
            ("वापस किया", "wapas diya"),
            ("वापस दिए", "wapas diya"),
            ("वापस दिया", "wapas diya"),
            ("दे दी", "de di"),
            ("दे दिए", "de di"),
            ("हो गई", "ho gayi"),
            ("हो गया", "ho gayi"),
            ("हिसाब नहीं", "unaccounted"),
            # Hindi single words
            ("जोड़ियाँ", "jodi"),
            ("जोड़ियां", "jodi"),
            ("जोड़ी", "jodi"),
            ("जोड़े", "jodi"),
            ("जोडी", "jodi"),
            ("जोडे", "jodi"),
            ("पीसेस", "pieces"),
            ("पीस", "piece"),
            ("नग", "nag"),
            ("दर्जन", "dozen"),
            ("बंडल", "bundle"),
            ("रुपये", "rupaye"),
            ("रुपए", "rupaye"),
            ("रुपया", "rupaye"),
            ("पैसे", "paisa"),
            ("पैसा", "paisa"),
            ("प्रति", "prati"),
            ("कुल", "kul"),
            ("नहीं", "nahi"),
            ("हाँ", "haan"),
            ("हां", "haan"),
            ("छोड़ो", "chhodo"),
            ("हटाओ", "hatao"),
            ("रुको", "ruko"),
            ("आज", "aaj"),
            ("कल", "kal"),
            ("सोमवार", "somwar"),
            ("मंगलवार", "mangalwar"),
            ("बुधवार", "budhwar"),
            ("गुरुवार", "guruwar"),
            ("शुक्रवार", "shukrawar"),
            ("शनिवार", "shaniwar"),
            ("रविवार", "ravivar"),
            ("घंटों", "ghante"),
            ("घंटे", "ghante"),
            ("घंटा", "ghanta"),
            ("मिनट", "minute"),
            ("सिलाई", "silai"),
            ("सिलने", "silai"),
            ("कढ़ाई", "kadhai"),
            ("कढाई", "kadhai"),
            ("ज़री", "zari"),
            ("जरी", "zari"),
            ("आरी", "aari"),
            ("तुरपाई", "turpai"),
            ("पैकिंग", "packing"),
            ("बीडिंग", "beading"),
            ("मोती", "beading"),
            ("अगरबत्ती", "agarbatti"),
            ("धूपबत्ती", "agarbatti"),
            ("फूल माला", "phool mala"),
            ("फूल", "phool"),
            ("माला", "mala"),
            ("गजरा", "gajra"),
            ("पापड़", "papad"),
            ("पापड", "papad"),
            ("अचार", "achaar"),
            ("चूड़ियाँ", "choodi"),
            ("चूड़ियां", "choodi"),
            ("चूड़ी", "choodi"),
            ("चूडी", "choodi"),
            ("बुनाई", "bunai"),
            ("टोकरी", "tokri"),
            ("चटाई", "chatai"),
            ("टेलरिंग", "tailoring"),
            ("ब्लाउज", "blouse"),
            ("ब्लाउज़", "blouse"),
            ("फॉल", "fall"),
            ("पिको", "pico"),
            ("पीको", "pico"),
            ("बीड़ी", "bidi"),
            ("बीडी", "bidi"),
            ("असेंबली", "assembly"),
            ("जोड़ना", "jodna"),
            ("जोड़ने", "jodna"),
            ("फिटिंग", "fitting"),
            ("वायरिंग", "wiring"),
            ("काम", "kaam"),
            ("मिली", "mili"),
            ("मिला", "mila"),
            ("मिले", "mile"),
            ("ऑर्डर", "order"),
            ("ठेकेदार", "thekedar"),
            ("कंपलीट", "complete"),
            ("पूरा", "complete"),
            ("तैयार", "taiyar"),
            ("बनाई", "banayi"),
            ("बनाया", "banayi"),
            ("किया", "kiya"),
            ("और", "aur"),
            ("बाकी", "baaki"),
            ("बाक़ी", "baaki"),
            ("धागे", "dhage"),
            ("धागा", "dhaga"),
            ("सुई", "sui"),
            ("खर्चा", "kharcha"),
            ("खर्च", "kharch"),
            ("हुए", "hue"),
            ("एडवांस", "advance"),
            ("अडवांस", "advance"),
            ("पेशगी", "advance"),
            ("पेमेंट", "payment"),
            ("फाइनल", "final"),
            ("रिफंड", "refund"),
            ("वापस", "wapas"),
            ("डिलीवरी", "delivered"),
            ("भेजी", "delivered"),
            ("स्वीकृत", "accepted"),
            ("एक्सेप्ट", "accepted"),
            ("सही", "sahi"),
            ("पास", "pass"),
            ("सुधार", "sudhar"),
            ("रीवर्क", "rework"),
            ("करेक्शन", "correction"),
            ("रिजेक्ट", "reject"),
            ("खराब", "kharab"),
            ("कम", "kam"),
            ("कितना", "kitna"),
            ("कमाया", "kamaya"),
            ("कमाई", "kamayi"),
            ("बकाया", "baaki"),
            ("लेना", "lena"),
            ("महीने", "mahine"),
            ("नया", "new"),
            ("नई", "new"),
            ("शायद", "shayed"),
            ("अच्छा", "accha"),
            ("मौसम", "mausam"),
            ("बारिश", "baarish"),
            ("दर", "rate"),
            ("बदल", "badal"),
            # Tamil multi-word phrases first
            ("மணி நேரம்", "hours"),
            ("கணக்கு இல்லை", "unaccounted"),
            ("மணி வேலை", "beading"),
            ("நூல் செலவு", "nool selavu"),
            ("நூலுக்கு செலவு", "nool selavu"),
            ("கன்ஃபர்ம் பண்ணு", "confirm pannu"),
            ("சேவ் பண்ணு", "save pannu"),
            # Tamil single words
            ("ஜோடிகள்", "jodi"),
            ("ஜோடிக்கு", "jodi"),
            ("ஜோடி", "jodi"),
            ("பீஸ்கள்", "pieces"),
            ("பீஸ்", "piece"),
            ("உருப்படி", "piece"),
            ("டஜன்", "dozen"),
            ("பண்டல்", "bundle"),
            ("ரூபாய்க்கு", "rubai"),
            ("ரூபாய்", "rubai"),
            ("ரூபா", "rubai"),
            ("ரூ", "rubai"),
            ("ஒரு", "oru"),
            ("வீதம்", "per"),
            ("விகிதம்", "per"),
            ("மொத்தம்", "motham"),
            ("இல்லை", "illa"),
            ("இல்ல", "illa"),
            ("ஆமாம்", "aamam"),
            ("ஆமா", "aamam"),
            ("சரி", "sari"),
            ("கன்ஃபர்ம்", "confirm"),
            ("சேவ்", "save"),
            ("பண்ணு", "pannu"),
            ("வேண்டாம்", "vendam"),
            ("ரத்து", "cancel"),
            ("நிறுத்து", "niruthu"),
            ("இன்று", "indru"),
            ("இன்னைக்கு", "indru"),
            ("நாளைக்கு", "naalai"),
            ("நாளை", "naalai"),
            ("நேத்து", "nethu"),
            ("நேற்று", "nethu"),
            ("திங்கள்", "monday"),
            ("செவ்வாய்", "tuesday"),
            ("புதன்", "wednesday"),
            ("வியாழன்", "thursday"),
            ("வெள்ளி", "friday"),
            ("சனி", "saturday"),
            ("ஞாயிறு", "sunday"),
            ("மணி", "hour"),
            ("நிமிடம்", "minute"),
            ("நிமிஷம்", "minute"),
            ("தையல்", "thaiyal"),
            ("தைக்க", "thaiyal"),
            ("எம்பிராய்டரி", "embroidery"),
            ("ஜரிகை", "zari"),
            ("பேக்கிங்", "packing"),
            ("பீடிங்", "beading"),
            ("ஊதுபத்தி", "agarbatti"),
            ("பூ மாலை", "garland"),
            ("மாலை", "mala"),
            ("பூ", "phool"),
            ("அப்பளம்", "appalam"),
            ("ஊறுகாய்", "pickle"),
            ("வளையல்", "valayal"),
            ("நெசவு", "weaving"),
            ("கூடை", "basket"),
            ("பாய்", "mat"),
            ("டெய்லரிங்", "tailoring"),
            ("பிளவுஸ்", "blouse"),
            ("பீடி", "beedi"),
            ("அசெம்பிளி", "assembly"),
            ("வயரிங்", "wiring"),
            ("வேலை", "velai"),
            ("ஆர்டர்", "order"),
            ("கிடைத்தது", "vandhadhu"),
            ("கிடைச்சது", "vandhadhu"),
            ("வந்தது", "vandhadhu"),
            ("வந்திருக்கு", "vandhadhu"),
            ("முடித்தேன்", "mudichiten"),
            ("முடிச்சிட்டேன்", "mudichiten"),
            ("முடிந்தது", "mudichiten"),
            ("முடிச்சேன்", "mudichiten"),
            ("தயார்", "mudichiten"),
            ("கொடுத்தேன்", "koduthen"),
            ("கொடுத்தாச்சு", "koduthen"),
            ("அனுப்பினேன்", "koduthen"),
            ("டெலிவரி", "delivered"),
            ("வாங்கினேன்", "vaanginen"),
            ("வாங்கியாச்சு", "vaanginen"),
            ("பெற்றேன்", "vaanginen"),
            ("செலவானது", "selavu"),
            ("செலவாச்சு", "selavu"),
            ("செலவு", "selavu"),
            ("நூலுக்கு", "nool"),
            ("நூல்", "nool"),
            ("ஊசி", "needle"),
            ("பாக்கி", "baaki"),
            ("மீதி", "meethi"),
            ("மேலும்", "more"),
            ("இன்னும்", "more"),
            ("அட்வான்ஸ்", "advance"),
            ("முன்பணம்", "advance"),
            ("பேமெண்ட்", "payment"),
            ("பணம்", "payment"),
            ("திருப்பி", "refund"),
            ("ஓகே", "ok"),
            ("பாஸ்", "pass"),
            ("ஏற்றுக்கொண்டது", "accepted"),
            ("அக்செப்ட்", "accepted"),
            ("திருத்தம்", "thirutham"),
            ("ரீவர்க்", "rework"),
            ("ரிஜெக்ட்", "reject"),
            ("நிராகரிப்பு", "reject"),
            ("பழுது", "reject"),
            ("குறைவு", "unaccounted"),
            ("காணவில்லை", "unaccounted"),
            ("எவ்வளவு", "evvalavu"),
            ("சம்பாதித்தேன்", "earnings"),
            ("வருமானம்", "earnings"),
            ("கணக்கு", "summary"),
            ("சம்மரி", "summary"),
            ("மாதம்", "month"),
            ("மாசம்", "month"),
            ("புதிய", "new"),
            ("புது", "new"),
            ("மற்றும்", "and"),
            ("மழை", "mazhai"),
            ("வெயில்", "weather"),
            ("தெரியல", "theriyala"),
            ("பரவாயில்லை", "paravala"),
            # Kannada multi-word & single words (script + Kanglish)
            ("ತಿರುಗಿ ಕೊಟ್ಟೆ", "wapas diya"),
            ("ವಾಪಸ್ ಕೊಟ್ಟೆ", "wapas diya"),
            ("ಲೆಕ್ಕವಿಲ್ಲದ", "unaccounted"),
            ("ಮಣಿ ಕೆಲಸ", "beading"),
            ("ಸೇವ್ ಮಾಡಿ", "save karo"),
            ("ಕನ್ಫರ್ಮ್ ಮಾಡಿ", "confirm karo"),
            ("ದಾರಕ್ಕೆ ಖರ್ಚು", "dhage kharch"),
            ("ಜೋಡಿಗಳು", "jodi"),
            ("ಜೋಡಿ", "jodi"),
            ("ಜೊತೆ", "jodi"),
            ("ಜತೆ", "jodi"),
            ("ಪೀಸುಗಳು", "pieces"),
            ("ಪೀಸ್", "piece"),
            ("ಡಜನ್", "dozen"),
            ("ಬಂಡಲ್", "bundle"),
            ("ರೂಪಾಯಿಗೆ", "rupaye"),
            ("ರೂಪಾಯಿ", "rupaye"),
            ("ದುಡ್ಡು", "paisa"),
            ("ಹಣ", "payment"),
            ("ಅಡ್ವಾನ್ಸ್", "advance"),
            ("ಮುಂಗಡ", "advance"),
            ("ಬಂತು", "got"),
            ("ಸಿಕ್ಕಿತು", "got"),
            ("ಬಂದಿದೆ", "got"),
            ("ಸಿಕ್ಕಿದೆ", "got"),
            ("ಕೊಟ್ಟರು", "got"),
            ("ಕೊಟ್ಟೆ", "delivered"),
            ("ಕಳುಹಿಸಿದೆ", "delivered"),
            ("ಡೆಲಿವರಿ", "delivered"),
            ("ಒಪ್ಪಿಕೊಂಡ", "accepted"),
            ("ಸ್ವೀಕರಿಸಿದ", "accepted"),
            ("ಸರಿಯಾಗಿದೆ", "accepted"),
            ("ತಿದ್ದುಪಡಿ", "rework"),
            ("ಮರುಕೆಲಸ", "rework"),
            ("ತಿರಸ್ಕರಿಸಿದ", "reject"),
            ("ಕಾಣೆಯಾಗಿದೆ", "unaccounted"),
            ("ಖರ್ಚಾಗಿದೆ", "kharch"),
            ("ಖರ್ಚು", "kharch"),
            ("ದಾರಕ್ಕೆ", "dhage"),
            ("ದಾರ", "dhage"),
            ("ಸೂಜಿ", "needle"),
            ("ಹೊಸ", "new"),
            ("ಹೊಲಿಗೆ", "silai"),
            ("ಎಂಬ್ರಾಯ್ಡರಿ", "embroidery"),
            ("ಕಸೂತಿ", "embroidery"),
            ("ಪ್ಯಾಕಿಂಗ್", "packing"),
            ("ಬೀಡಿಂಗ್", "beading"),
            ("ಅಗರಬತ್ತಿ", "agarbatti"),
            ("ಊದುಬತ್ತಿ", "agarbatti"),
            ("ಹೂವಿನ ಹಾರ", "garland"),
            ("ಹೂಮಾಲೆ", "garland"),
            ("ಹೂವು", "hoovu"),
            ("ಹಪ್ಪಳ", "happala"),
            ("ಉಪ್ಪಿನಕಾಯಿ", "pickle"),
            ("ಬಳೆಗಳು", "bale"),
            ("ಬಳೆ", "bale"),
            ("ನೇಯ್ಗೆ", "weaving"),
            ("ಬುಟ್ಟಿ", "basket"),
            ("ಚಾಪೆ", "mat"),
            ("ಟೈಲರಿಂಗ್", "tailoring"),
            ("ಬ್ಲೌಸ್", "blouse"),
            ("ಬೀಡಿ", "beedi"),
            ("ಅಸೆಂಬ್ಲಿ", "assembly"),
            ("ಜೋಡಣೆ", "assembly"),
            ("ಫಿಟ್ಟಿಂಗ್", "fitting"),
            ("ವೈರಿಂಗ್", "wiring"),
            ("ಕೆಲಸ", "kaam"),
            ("ಆರ್ಡರ್", "order"),
            ("ಗುತ್ತಿಗೆದಾರ", "thekedar"),
            ("ಮುಗಿಸಿದೆ", "complete"),
            ("ಪೂರ್ಣಗೊಳಿಸಿದೆ", "complete"),
            ("ತಯಾರಾಗಿದೆ", "taiyar"),
            ("ಮತ್ತು", "and"),
            ("ಬಾಕಿ", "baaki"),
            ("ಎಷ್ಟು", "kitna"),
            ("ಇಂದು", "aaj"),
            ("ನಾಳೆ", "tomorrow"),
            ("ನಿನ್ನೆ", "yesterday"),
            ("ಸೋಮವಾರ", "somwar"),
            ("ಮಂಗಳವಾರ", "mangalwar"),
            ("ಬುಧವಾರ", "budhwar"),
            ("ಗುರುವಾರ", "guruwar"),
            ("ಶುಕ್ರವಾರ", "shukrawar"),
            ("ಶನಿವಾರ", "shaniwar"),
            ("ಭಾನುವಾರ", "ravivar"),
            ("ಗಂಟೆ", "ghante"),
            ("ನಿಮಿಷ", "minute"),
            ("ದರ", "rate"),
            ("ಬದಲಾಯಿಸಿ", "badal"),
            ("ಪ್ರತಿ", "prati"),
            ("ಒಟ್ಟು", "kul"),
            ("ಅಲ್ಲ", "nahi"),
            ("ಇಲ್ಲ", "nahi"),
            ("ಬೇಡ", "vendam"),
            ("ರದ್ದುಮಾಡಿ", "cancel"),
            ("ರದ್ದು", "cancel"),
            ("ನಿಲ್ಲಿಸಿ", "stop"),
            ("ಹೌದು", "haan"),
            ("ದೃಢೀಕರಿಸಿ", "confirm"),
            ("ಉಳಿಸಿ", "save"),
            ("ಗಳಿಕೆ", "earnings"),
            ("ಸಂಪಾದನೆ", "earnings"),
            ("ಲೆಕ್ಕ", "summary"),
            ("ಗೊತ್ತಿಲ್ಲ", "pata nahi"),
            ("ನೋಡೋಣ", "shayed"),
            ("jote", "jodi"),
            ("roopayige", "rupaye"),
            ("roopayi", "rupaye"),
            ("roopai", "rupaye"),
            ("holige", "silai"),
            ("mugiside", "complete"),
            ("kharchu", "kharch"),
            ("daara", "dhage"),
            ("bantu", "got"),
            ("sikkithu", "got"),
            ("bandide", "got"),
            ("galike", "earnings"),
            ("lekka", "summary"),
            ("naale", "tomorrow"),
            ("ninne", "yesterday"),
            ("indu", "aaj"),
            # Telugu script common passbook & craft words
            ("కొత్త", "new"),
            ("ఆర్డర్", "order"),
            ("పని", "kaam"),
            ("పీసులు", "pieces"),
            ("పీసుల", "pieces"),
            ("పీసు", "piece"),
            ("పీస్", "piece"),
            ("జతలు", "jodi"),
            ("జత", "jodi"),
            ("డజను", "dozen"),
            ("బండిల్", "bundle"),
            ("రూపాయలు", "rupaye"),
            ("రూపాయల", "rupaye"),
            ("రూపాయలకు", "rupaye"),
            ("రూపాయి", "rupaye"),
            ("ప్రతి", "prati"),
            ("ఒక్కో", "per"),
            ("మొత్తం", "motham"),
            ("ఈరోజు", "aaj"),
            ("రేపు", "tomorrow"),
            ("నిన్న", "yesterday"),
            ("పూర్తయింది", "complete"),
            ("ఖర్చు", "kharch"),
            ("వచ్చాయి", "got"),
            ("బకాయి", "baaki"),
            ("కుట్టు పని", "stitching"),
            ("కుట్టు", "stitching"),
            ("ఎంబ్రాయిడరీ", "embroidery"),
            ("మగ్గం", "embroidery"),
            ("పూసల పని", "beading"),
            ("అగరబత్తి", "agarbatti"),
            ("అగర్బత్తి", "agarbatti"),
            ("ఊదుబత్తి", "agarbatti"),
            ("పూల మాల", "garland"),
            ("పూలు", "garland"),
            ("అప్పడం", "papad"),
            ("అప్పడాలు", "papad"),
            ("ఊరగాయ", "pickle"),
            ("గాజులు", "bangles"),
            ("గాజు", "bangles"),
            ("నేత", "weaving"),
            ("బుట్ట", "basket"),
            ("చాప", "mat"),
            ("టైలరింగ్", "tailoring"),
            ("బ్లౌజ్", "blouse"),
            ("బీడీ", "beedi"),
            ("ప్యాకింగ్", "packing"),
            ("అసెంబ్లీ", "assembly"),
            ("ఫిట్టింగ్", "fitting"),
            ("వైరింగ్", "wiring"),
            # Malayalam script common passbook & craft words
            ("പുതിയ", "new"),
            ("ഓർഡർ", "order"),
            ("ജോലി", "kaam"),
            ("പീസുകൾ", "pieces"),
            ("പീസുകളുടെ", "pieces"),
            ("പീസ്", "piece"),
            ("ജോഡി", "jodi"),
            ("ഡസൻ", "dozen"),
            ("ബണ്ടിൽ", "bundle"),
            ("രൂപയ്ക്ക്", "rupaye"),
            ("രൂപ", "rupaye"),
            ("പ്രതി", "prati"),
            ("ആകെ", "kul"),
            ("ഇന്ന്", "aaj"),
            ("നാളെ", "tomorrow"),
            ("ഇന്നലെ", "yesterday"),
            ("പൂർത്തിയായി", "complete"),
            ("ചെലവ്", "kharch"),
            ("കിട്ടി", "got"),
            ("ബാക്കി", "baaki"),
            ("തയ്യൽ", "stitching"),
            ("തുന്നൽ", "stitching"),
            ("എംബ്രോയ്ഡറി", "embroidery"),
            ("കസവ്", "embroidery"),
            ("മുത്ത് പണി", "beading"),
            ("ബീഡിംഗ്", "beading"),
            ("ചന്ദനത്തിരി", "agarbatti"),
            ("അഗർബത്തി", "agarbatti"),
            ("പൂമാല", "garland"),
            ("മാല", "mala"),
            ("പൂവ്", "garland"),
            ("പപ്പടം", "papad"),
            ("അച്ചാർ", "achaar"),
            ("വളകൾ", "bangles"),
            ("വള", "bangles"),
            ("നെയ്ത്ത്", "weaving"),
            ("കുട്ട", "weaving"),
            ("പായ", "weaving"),
            ("ടെയിലറിംഗ്", "tailoring"),
            ("ബ്ലൗസ്", "blouse"),
            ("ബീഡി", "beedi"),
            ("പാക്കിംഗ്", "packing"),
            ("അസംബ്ലി", "assembly"),
            ("ഫിറ്റിംഗ്", "fitting"),
            ("വയറിംഗ്", "wiring"),
        ),
        key=lambda item: len(item[0]),
        reverse=True,
    )
)

_SCRIPT_CANONICAL_DICT: dict[str, str] = dict(_SCRIPT_CANONICAL_MAP)
_SCRIPT_CANONICAL_RE = re.compile(
    _BOUNDARY_LEFT
    + "("
    + "|".join(re.escape(src) for src, _ in _SCRIPT_CANONICAL_MAP)
    + ")"
    + _BOUNDARY_RIGHT,
    re.IGNORECASE,
)

# ---------------------------------------------------------------------------
# Intent / Slot Patterns
# ---------------------------------------------------------------------------

_UNIT_KEYS_PATTERN = "|".join(sorted(UNIT_SYNONYMS.keys(), key=len, reverse=True))
_UNIT_TOKEN_RE = re.compile(rf"\b({_UNIT_KEYS_PATTERN})\b", re.IGNORECASE)

_WEEKDAY_PATTERN = re.compile(
    r"\b("
    r"monday|mon|somwar|somvaar|"
    r"tuesday|tue|tues|mangalwar|mangalvaar|"
    r"wednesday|wed|budhwar|budhvaar|"
    r"thursday|thu|thur|thurs|guruwar|guruvaar|brihaspatiwar|virwar|"
    r"friday|fri|shukrawar|shukravaar|"
    r"saturday|sat|shaniwar|shanivaar|"
    r"sunday|sun|ravivar|ravivaar|itwar|itvaar"
    r")\b",
    re.IGNORECASE,
)

_SELF_CORRECTION_PAIR_RE = re.compile(
    r"(\d[\d,]*(?:\.\d+)?)\s*(?:nahi|nahin|na|not|alla|illa|illai|wrong|galat|instead|badal)\s*,?\s*"
    r"(?:₹|rs\.?|inr)?\s*(\d[\d,]*(?:\.\d+)?)"
    r"(?:\s*([A-Za-z]+))?",
    re.IGNORECASE,
)
_SELF_CORRECTION_HEAD_RE = re.compile(
    r"^(?:nahi|nahin|na|no|not|alla|illa|illai|wrong|galat|change\s+to|make\s+it|badlo)\s*,?\s*"
    r"(?:₹|rs\.?|inr)?\s*(\d[\d,]*(?:\.\d+)?)"
    r"(?:\s*([A-Za-z]+))?",
    re.IGNORECASE,
)

_CONFIRM_PHRASES: frozenset[str] = frozenset(
    {
        "yes",
        "yes confirm",
        "yes save",
        "confirm",
        "confirm it",
        "confirm karo",
        "confirm pannu",
        "confirm maadi",
        "save",
        "save it",
        "save karo",
        "save pannu",
        "save maadi",
        "haan",
        "ha",
        "haan ji",
        "haanji",
        "haan sahi hai",
        "sahi hai",
        "haan save karo",
        "haan confirm",
        "haan confirm karo",
        "aamam",
        "aama",
        "aamam confirm",
        "aamam save pannu",
        "aamam confirm pannu",
        "houdu",
        "howdu",
        "houdu confirm",
        "houdu save maadi",
        "howdu save maadi",
        "sari save maadi",
        "dhrudikarisi",
    }
)
_CANCEL_PHRASES: frozenset[str] = frozenset(
    {
        "cancel",
        "cancel karo",
        "cancel pannu",
        "cancel maadi",
        "no",
        "nahi",
        "nahin",
        "mat save karo",
        "band karo",
        "chhodo",
        "hatao",
        "ruko",
        "stop",
        "abort",
        "discard",
        "dont save",
        "don't save",
        "vendam",
        "vendaam",
        "niruthu",
        "rattu",
        "illa vendam",
        "beda",
        "raddumaadi",
        "nillisi",
    }
)
_UNCERTAIN_ASSENT_PHRASES: frozenset[str] = frozenset(
    {
        "theek hai",
        "thik hai",
        "ok",
        "okay",
        "hmm",
        "hm",
        "hmmm",
        "accha",
        "achha",
        "acha",
        "maybe",
        "shayed",
        "shayad",
        "pata nahi",
        "dekh lo",
        "sari",
        "theriyala",
        "paravala",
        "paravaillai",
        "gothilla",
        "nodona",
        "dont know",
        "don't know",
        "not sure",
    }
)

_CURRENCY_CUES: tuple[str, ...] = (
    "₹",
    "rs",
    "inr",
    "rupaye",
    "rupaya",
    "rupees",
    "rupee",
    "rubai",
    "rate",
    "per",
    "prati",
)
_NON_CONTRACTOR_WORDS: frozenset[str] = frozenset(
    {
        "aaj",
        "kal",
        "parso",
        "ab",
        "kab",
        "jab",
        "tab",
        "today",
        "tomorrow",
        "yesterday",
        "indru",
        "naalai",
        "nethu",
        "monday",
        "tuesday",
        "wednesday",
        "thursday",
        "friday",
        "saturday",
        "sunday",
        "somwar",
        "mangalwar",
        "budhwar",
        "guruwar",
        "shukrawar",
        "shaniwar",
        "ravivar",
        "rupaye",
        "rupees",
        "rubai",
        "paisa",
        "hisab",
        "kaam",
        "silai",
        "beading",
        "stitching",
        "packing",
        "packaging",
        "embroidery",
        "hemming",
        "turpai",
        "kadhai",
        "kadhayi",
        "zari",
        "aari",
        "agarbatti",
        "incense",
        "batti",
        "garland",
        "phool",
        "flower",
        "gajra",
        "hoovu",
        "papad",
        "appalam",
        "happala",
        "pickle",
        "achaar",
        "bangles",
        "bangle",
        "choodi",
        "chudi",
        "valayal",
        "bale",
        "weaving",
        "bunai",
        "tokri",
        "basket",
        "chatai",
        "mat",
        "tailoring",
        "blouse",
        "fall",
        "pico",
        "bidi",
        "beedi",
        "assembly",
        "jodna",
        "fitting",
        "wiring",
        "piecework",
        "work",
        "velai",
        "pani",
        "joli",
        "jodi",
        "pair",
        "pairs",
        "piece",
        "pieces",
        "pcs",
        "pc",
        "nag",
        "dozen",
        "dozens",
        "darjan",
        "bundle",
        "bundles",
        "new",
        "order",
        "batch",
        "home",
        "total",
        "unse",
        "mujhe",
        "mere",
        "roopayi",
        "roopai",
        "jote",
        "kelasa",
        "holige",
        "duddu",
        "eshtu",
        "baaki",
        "indu",
        "naale",
        "ninne",
        "houdu",
        "howdu",
        "beda",
        "alla",
    }
)

_OFF_TOPIC_TOKENS: tuple[str, ...] = (
    "weather",
    "mausam",
    "baarish",
    "rain",
    "mazhai",
    "temperature",
    "cricket",
    "song",
    "gaana",
    "paattu",
    "joke",
    "news",
)


def _to_canonical_matching_text(normalized_text: str) -> str:
    """Replace regional script & colloquial keywords with canonical ASCII tokens for matching."""
    if not normalized_text:
        return ""
    return _SCRIPT_CANONICAL_RE.sub(
        lambda m: _SCRIPT_CANONICAL_DICT[m.group(1).lower()],
        normalized_text,
    )


def _localized_text(
    locale: str,
    en_text: str,
    hi_text: str,
    ta_text: str | None = None,
    *,
    kn_text: str | None = None,
    te_text: str | None = None,
    ml_text: str | None = None,
) -> LocalizedTextDTO:
    """Return a LocalizedTextDTO keeping the requested reply locale stable (`ADR-011`)."""
    low = locale.lower()
    if low.startswith("hi"):
        text = hi_text
    elif low.startswith("ta"):
        text = ta_text or en_text
    elif low.startswith("kn"):
        text = kn_text or en_text
    elif low.startswith("te"):
        text = te_text or en_text
    elif low.startswith("ml"):
        text = ml_text or en_text
    else:
        text = en_text
    return LocalizedTextDTO(locale=locale, text=text, speech_text=text)


def _localized_text_6(
    locale: str,
    *,
    en: str,
    hi: str,
    ta: str,
    te: str,
    kn: str,
    ml: str,
) -> LocalizedTextDTO:
    """Return localized reply text across all 6 supported Indian passbook languages."""
    low = locale.lower()
    if low.startswith("hi"):
        text = hi
    elif low.startswith("ta"):
        text = ta
    elif low.startswith("te"):
        text = te
    elif low.startswith("kn"):
        text = kn
    elif low.startswith("ml"):
        text = ml
    else:
        text = en
    return LocalizedTextDTO(locale=locale, text=text, speech_text=text)


def _quick_confirm_chips(locale: str, *, include_rate_chips: bool = False) -> list[str]:
    if include_rate_chips:
        return ["₹10", "₹15", "₹18", "₹20", "₹25"]
    low = locale.lower()
    if low.startswith("hi"):
        return ["हाँ, पक्का करें", "बदलें", "रद्द करें"]
    if low.startswith("ta"):
        return ["ஆம், உறுதி செய்", "மாற்று", "ரத்து"]
    if low.startswith("te"):
        return ["అవును, నిర్ధారించండి", "మార్చండి", "రద్దు"]
    if low.startswith("kn"):
        return ["ಹೌದು, ದೃಢೀಕರಿಸಿ", "ಬದಲಾಯಿಸಿ", "ರದ್ದುಮಾಡಿ"]
    if low.startswith("ml"):
        return ["അതെ, സ്ഥിരീകരിക്കുക", "മാറ്റുക", "റദ്ദാക്കുക"]
    return ["Yes, confirm", "Change", "Cancel"]


def _detect_navigation_command(
    lowered: str, original_text: str, locale: str
) -> VoiceParseResponse | None:
    """Detect simple spoken page-navigation and language-switch commands."""
    orig_low = original_text.lower()
    # Explicit spoken language switch
    lang_map: list[tuple[tuple[str, ...], str, dict[str, str]]] = [
        (
            ("switch to hindi", "hindi me", "hindi mein", "hindi karo", "bhasha hindi", "हिन्दी", "हिंदी"),
            "hi-IN",
            {
                "en": "Switched language to Hindi. Tell me your work or tap any button.",
                "hi": "भाषा हिन्दी चुन ली गई है। अब आप अपना काम बोल सकते हैं।",
                "ta": "மொழி ஹிந்திக்கு மாற்றப்பட்டது.",
                "te": "భాష హిందీకి మార్చబడింది.",
                "kn": "ಭಾಷೆಯನ್ನು ಹಿಂದಿಗೆ ಬದಲಾಯಿಸಲಾಗಿದೆ.",
                "ml": "ഭാഷ ഹിന്ദിയിലേക്ക് മാറ്റി.",
            },
        ),
        (
            ("switch to tamil", "tamil karo", "tamil la", "தமிழ்", "tamil"),
            "ta-IN",
            {
                "en": "Switched language to Tamil.",
                "hi": "भाषा तमिल चुन ली गई है।",
                "ta": "மொழி தமிழுக்கு மாற்றப்பட்டது. இப்போது உங்கள் வேலையைச் சொல்லுங்கள்.",
                "te": "భాష తమిళానికి మార్చబడింది.",
                "kn": "ಭಾಷೆಯನ್ನು ತಮಿಳಿಗೆ ಬದಲಾಯಿಸಲಾಗಿದೆ.",
                "ml": "ഭാഷ തമിഴിലേക്ക് മാറ്റി.",
            },
        ),
        (
            ("switch to telugu", "telugu lo", "telugu karo", "తెలుగు", "telugu"),
            "te-IN",
            {
                "en": "Switched language to Telugu.",
                "hi": "भाषा तेलुगु चुन ली गई है।",
                "ta": "மொழி தெலுங்கிற்கு மாற்றப்பட்டது.",
                "te": "భాష తెలుగుకు మార్చబడింది. ఇప్పుడు మీ పనిని చెప్పండి.",
                "kn": "ಭಾಷೆಯನ್ನು ತೆಲುಗಿಗೆ ಬದಲಾಯಿಸಲಾಗಿದೆ.",
                "ml": "ഭാഷ തെലുങ്കിലേക്ക് മാറ്റി.",
            },
        ),
        (
            ("switch to kannada", "kannada dalli", "kannada karo", "ಕನ್ನಡ", "kannada"),
            "kn-IN",
            {
                "en": "Switched language to Kannada.",
                "hi": "भाषा कन्नड़ चुन ली गई है।",
                "ta": "மொழி கன்னடத்திற்கு மாற்றப்பட்டது.",
                "te": "భాష కన్నడకు మార్చబడింది.",
                "kn": "ಭಾಷೆಯನ್ನು ಕನ್ನಡಕ್ಕೆ ಬದಲಾಯಿಸಲಾಗಿದೆ. ಈಗ ನಿಮ್ಮ ಕೆಲಸವನ್ನು ಹೇಳಿ.",
                "ml": "ഭാഷ കന്നഡയിലേക്ക് മാറ്റി.",
            },
        ),
        (
            ("switch to malayalam", "malayalam", "മലയാളം"),
            "ml-IN",
            {
                "en": "Switched language to Malayalam.",
                "hi": "भाषा मलयालम चुन ली गई है।",
                "ta": "மொழி மலையாளத்திற்கு மாற்றப்பட்டது.",
                "te": "భాష మలయాళానికి మార్చబడింది.",
                "kn": "ಭಾಷೆಯನ್ನು ಮಲಯಾಳಂಗೆ ಬದಲಾಯಿಸಲಾಗಿದೆ.",
                "ml": "ഭാഷ മലയാളത്തിലേക്ക് മാറ്റി. ഇനി നിങ്ങളുടെ ജോലി പറയൂ.",
            },
        ),
        (
            ("switch to english", "english karo", "in english"),
            "en-IN",
            {
                "en": "Switched language to English. Tell me what work you did today.",
                "hi": "भाषा English चुन ली गई है।",
                "ta": "ஆங்கிலத்திற்கு மாற்றப்பட்டது.",
                "te": "ఇంగ్లీష్‌కు మార్చబడింది.",
                "kn": "ಇಂಗ್ಲಿಷ್‌ಗೆ ಬದಲಾಯಿಸಲಾಗಿದೆ.",
                "ml": "ഇംഗ്ലീഷിലേക്ക് മാറ്റി.",
            },
        ),
    ]
    cmd_low = _strip_command_punct(orig_low)
    explicit_lang_phrases = {
        "hindi", "हिन्दी", "हिंदी",
        "tamil", "தமிழ்",
        "telugu", "తెలుగు",
        "kannada", "ಕನ್ನಡ",
        "malayalam", "മലയാളം",
        "english",
    }
    if (
        cmd_low in explicit_lang_phrases
        or any(
            cue in lowered or cue in orig_low
            for cue in (
                "language", "bhasha", "bhashe", "mozhi", "switch to", "karo",
                "change to", "dalli", "mein", "hindi me", "tamil la", "telugu lo",
                "in english", "maadi", "pannu",
            )
        )
    ) and not re.search(r"\d", original_text):
        for keywords, target_loc, msgs in lang_map:
            if any(k in lowered or k in orig_low for k in keywords):
                return VoiceParseResponse(
                    intent="navigate",
                    locale=target_loc,
                    target_locale=target_loc,
                    clarification_prompt=_localized_text_6(target_loc, **msgs),
                    requires_confirmation=False,
                )

    if re.search(r"\d", original_text):
        return None

    nav_rules: list[tuple[tuple[str, ...], str, dict[str, str]]] = [
        (
            (
                "open work", "open my work", "show work", "show my work", "go to work",
                "work page", "my work", "my batches", "show batches", "open batches",
                "open passbook", "show passbook",
                "kaam dikhao", "kaam dekho", "passbook kholo", "kaam page", "kaam kholo",
                "काम का पेज", "काम दिखाओ", "काम देखो", "काम खोलो", "पासबुक खोलो",
                "velai kaattu", "velai pakkam", "வேலை பக்கம்", "வேலை காட்டு", "பணி பக்கம்",
                "pani chupinchu", "పని చూపించు", "పని తెరువు",
                "kelasa torisu", "ಕೆಲಸ ತೋರಿಸಿ", "ಕೆಲಸ ತೆರೆಯಿರಿ",
                "joli kanikku", "ജോലി കാണിക്കൂ", "വർക്ക് പാസ്ബുക്ക്",
            ),
            "work",
            {
                "en": "Opening your Work Passbook.",
                "hi": "आपकी काम की पासबुक खोल रहे हैं।",
                "ta": "உங்கள் வேலைப் பாஸ்புக்கைத் திறக்கிறேன்.",
                "te": "మీ పని పాస్‌బుక్ తెరుస్తున్నాము.",
                "kn": "ನಿಮ್ಮ ಕೆಲಸದ ಪಾಸ್‌ಬುಕ್ ತೆರೆಯಲಾಗುತ್ತಿದೆ.",
                "ml": "നിങ്ങളുടെ വർക്ക് പാസ്ബുക്ക് തുറക്കുന്നു.",
            },
        ),
        (
            (
                "open earnings", "open my earnings", "show earnings", "show my earnings",
                "go to earnings", "my earnings", "earnings page",
                "show money", "show my money", "my income",
                "kamai dikhao", "kamai dekho", "meri kamai", "paisa page", "hisab dikhao",
                "मेरी कमाई दिखाओ", "कमाई दिखाओ", "कमाई देखो", "हिसाब दिखाओ", "पैसा दिखाओ",
                "varumanam kaattu", "வருமானம் காட்டு", "வருமான பக்கம்",
                "sampadana chupinchu", "నా సంపాదన చూపించు", "సంపాదన చూపించు",
                "galike torisu", "ಗಳಿಕೆ ತೋರಿಸಿ", "ನನ್ನ ಗಳಿಕೆ",
                "varumanam kanikku", "വരുമാനം കാണിക്കൂ", "എന്റെ വരുമാനം",
            ),
            "earnings",
            {
                "en": "Opening your Earnings page.",
                "hi": "आपकी कमाई का पेज खोल रहे हैं।",
                "ta": "உங்கள் வருமானப் பக்கத்தைத் திறக்கிறேன்.",
                "te": "మీ సంపాదన పేజీని తెరుస్తున్నాము.",
                "kn": "ನಿಮ್ಮ ಗಳಿಕೆ ಪುಟವನ್ನು ತೆರೆಯಲಾಗುತ್ತಿದೆ.",
                "ml": "നിങ്ങളുടെ വരുമാന പേജ് തുറക്കുന്നു.",
            },
        ),
        (
            (
                "open settings", "open my settings", "show settings", "go to settings",
                "settings kholo", "settings page",
                "amaippu", "setings", "bhasha badlo", "profile page",
                "सेटिंग्स खोलो", "सेटिंग्स", "भाषा बदलो",
                "அமைப்புகள் திற", "அமைப்புகள்", "செட்டிங்ஸ்",
                "సెట్టింగ్స్", "ಸೆಟ್ಟಿಂಗ್ಸ್", "ക്രമീകരണങ്ങൾ",
            ),
            "settings",
            {
                "en": "Opening Settings.",
                "hi": "सेटिंग्स खोल रहे हैं।",
                "ta": "அமைப்புகளைத் திறக்கிறேன்.",
                "te": "సెట్టింగ్స్ తెరుస్తున్నాము.",
                "kn": "ಸೆಟ್ಟಿಂಗ್ಸ್ ತೆರೆಯಲಾಗುತ್ತಿದೆ.",
                "ml": "ക്രമീകരണങ്ങൾ തുറക്കുന്നു.",
            },
        ),
        (
            (
                "go home", "go to home", "open home", "open my home", "back home",
                "open speak", "home jao", "wapas home", "speak page",
                "होम पेज", "होम खोलो", "बोलो पेज",
                "முகப்பு பக்கம்", "ஹோம்",
                "హోమ్ పేజీ", "ముఖ్య పేజీ",
                "ಮುಖಪುಟ", "ಹೋಮ್",
                "ഹോം പേജ്",
            ),
            "speak",
            {
                "en": "Taking you to Speak home.",
                "hi": "होम स्क्रीन पर ले जा रहे हैं।",
                "ta": "முகப்புப் பக்கத்திற்குச் செல்கிறேன்.",
                "te": "హోమ్ పేజీకి వెళ్తున్నాము.",
                "kn": "ಮುಖಪುಟಕ್ಕೆ ಹೋಗಲಾಗುತ್ತಿದೆ.",
                "ml": "ഹോം പേജിലേക്ക് പോകുന്നു.",
            },
        ),
    ]
    for keywords, target_tab, msgs in nav_rules:
        if any(k in lowered or k in orig_low for k in keywords):
            return VoiceParseResponse(
                intent="navigate",
                locale=locale,
                navigation_target=target_tab,  # type: ignore[arg-type]
                clarification_prompt=_localized_text_6(locale, **msgs),
                requires_confirmation=False,
            )
    return None


def _build_confirm_prompt(
    locale: str,
    summary_en: str,
    summary_hi: str,
    summary_ta: str,
    *,
    saved_pref_note: bool = False,
) -> LocalizedTextDTO:
    if saved_pref_note:
        return _localized_text_6(
            locale,
            en=f"You mentioned {summary_en} (using your saved preference). May I confirm and save?",
            hi=f"आपने {summary_hi} बताया (आपकी सेव पसंद के अनुसार)। क्या मैं इसे पक्का करूँ?",
            ta=f"நீங்கள் {summary_ta} கூறினீர்கள் (உங்கள் சேமித்த விருப்பப்படி). உறுதி செய்யலாமா?",
            te=f"మీరు {summary_en} చెప్పారు (మీ సేవ్ చేసిన ప్రాధాన్యత ప్రకారం). నిర్ధారించమంటారా?",
            kn=f"ನೀವು {summary_en} ಹೇಳಿದ್ದೀರಿ (ನಿಮ್ಮ ಉಳಿಸಿದ ಆದ್ಯತೆಯ ಪ್ರಕಾರ). ದೃಢೀಕರಿಸಲೇ?",
            ml=f"നിങ്ങൾ {summary_en} പറഞ്ഞു (സേവ് ചെയ്ത വിവരങ്ങൾ അനുസരിച്ച്). സ്ഥിരീകരിക്കട്ടെ?",
        )
    return _localized_text_6(
        locale,
        en=f"You mentioned {summary_en}. May I confirm and save?",
        hi=f"आपने {summary_hi} बताया। क्या मैं इसे पक्का करूँ?",
        ta=f"நீங்கள் {summary_ta} கூறினீர்கள். உறுதி செய்யலாமா?",
        te=f"మీరు {summary_en} చెప్పారు. నిర్ధారించమంటారా?",
        kn=f"ನೀವು {summary_en} ಹೇಳಿದ್ದೀರಿ. ದೃಢೀಕರಿಸಲೇ?",
        ml=f"നിങ്ങൾ {summary_en} പറഞ്ഞു. സ്ഥിരീകരിക്കട്ടെ?",
    )


def _parse_int_token(token: str) -> int:
    """Parse an integer token within MAX_QUANTITY, raising 422 on decimals or out-of-range."""
    from app.services.ledger import _validation_error

    cleaned = token.replace(",", "").strip()
    if "." in cleaned:
        raise _validation_error(
            f"Quantity '{token}' must be a whole integer.",
            field="transcript",
            subcode="NON_INTEGER_QUANTITY",
        )
    value = int(cleaned)
    if value < 1 or value > MAX_QUANTITY:
        raise _validation_error(
            f"Quantity '{value}' must be between 1 and {MAX_QUANTITY}.",
            field="transcript",
            subcode="OUT_OF_RANGE_QUANTITY",
        )
    return value


def _parse_paise_token(token: str) -> int:
    """Parse a rupee string token into integer paise via Decimal, raising 422 on invalid."""
    from app.services.ledger import _validation_error

    try:
        return parse_rupees_to_paise(token)
    except ValueError as exc:
        raise _validation_error(
            str(exc),
            field="transcript",
            subcode="INVALID_RUPEE_AMOUNT",
        ) from exc


def _extract_unit(text: str) -> str | None:
    """Extract canonical piecework unit from canonicalized text."""
    match = _UNIT_TOKEN_RE.search(text)
    if match is None:
        return None
    return UNIT_SYNONYMS[match.group(1).lower()]


_WORK_PRESET_PATTERNS: tuple[tuple[str, re.Pattern[str]], ...] = tuple(
    (
        work_key,
        re.compile(
            rf"{_BOUNDARY_LEFT}(?:{pattern}){_BOUNDARY_RIGHT}",
            re.IGNORECASE,
        ),
    )
    for work_key, pattern in (
        (
            "embroidery",
            r"embroider(?:y|ed|ing)|kadhay?i|kadhayee|zari|aari|zardozi|chikankari|"
            r"jarigai|kasuthi|maggam|kasavu|"
            r"कढ़ाई|कढाई|ज़री|जरी|आरी|जरदोजी|एम्ब्रॉयडरी|"
            r"எம்பிராய்டரி|ஜரிகை|ಎಂಬ್ರಾಯ್ಡರಿ|ಕಸೂತಿ|ఎంబ్రాయిడరీ|మగ్గం|എംബ്രോയ്ഡറി|കസവ്",
        ),
        (
            "agarbatti",
            r"agarbatt?h?i|incense(?:\s+sticks?)?|batti|dhoopbatti|"
            r"oodhuvathi|oodhubathi|udubathi|oodubathi|chandhanathiri|"
            r"अगरबत्ती|धूपबत्ती|बत्ती|ஊதுபத்தி|ಅಗರಬತ್ತಿ|ಊದುಬತ್ತಿ|"
            r"అగరబత్తి|అగర్బత్తి|ఊదుబత్తి|ചന്ദനത്തിരി|അഗർബത്തി",
        ),
        (
            "garland",
            r"garlands?|phool\s+mala|phool|mala|flowers?|gajra|veni|"
            r"hoovina\s+haara|hoomale|hoovu|haara|poo\s+malai|malai|"
            r"poola\s+mala|poolu|danda|poomala|poovu|"
            r"फूल\s+माला|फूल|माला|गजरा|பூ\s+மாலை|மாலை|பூ|"
            r"ಹೂವಿನ\s+ಹಾರ|ಹೂಮಾಲೆ|ಹೂವು|ಹಾರ|పూల\s+మాల|పూలు|దండ|പൂമാല|പൂവ്",
        ),
        (
            "papad",
            r"papads?|pappad|appalam|happala|appadam|appadalu|pappadam|"
            r"pickles?|achaar|achar|oorugai|uppinakayi|ooragaya|"
            r"पापड़|पापड|अचार|அப்பளம்|ஊறுகாய்|ಹಪ್ಪಳ|ಉಪ್ಪಿನಕಾಯಿ|"
            r"అప్పడం|అప్పడాలు|ఊరగాయ|പപ്പടം|അച്ചാർ",
        ),
        (
            "bangles",
            r"bangles?|choodiya|chudiya|chooriyan|choodi|chudi|"
            r"valayal|bale|gaajulu|gajulu|vala|"
            r"चूड़ियाँ|चूड़ियां|चूड़ी|चूडी|வளையல்|ಬಳೆಗಳು|ಬಳೆ|గాజులు|గాజు|വളകൾ|വള",
        ),
        (
            "weaving",
            r"weaving|weave|woven|bunai|tokri|baskets?|chatai|daliya|"
            r"mats|mat(?!\s+(?:karo|save|likh|likho|bhej|bhejo|rakh|rakho|daal|daalo|karna|hona))|"
            r"nesavu|koodai|paai|neyge|butti|chaape|netha|butta|chaapa|neythu|kutta|paaya|"
            r"बुनाई|टोकरी|चटाई|நெசவு|கூடை|பாய்|ನೇಯ್ಗೆ|ಬುಟ್ಟಿ|ಚಾಪೆ|"
            r"నేత|బుట్ట|చాప|നെയ്ത്ത്|കുട്ട|പായ",
        ),
        (
            "tailoring",
            r"tailor(?:ing)?|blouses?|fall(?!\s+(?:back|down|in|out))|pico|"
            r"टेलरिंग|ब्लाउज|ब्लाउज़|फॉल|पिको|पीको|"
            r"டெய்லரிங்|பிளவுஸ்|பால்ஸ்|பிகோ|ಟೈಲರಿಂಗ್|ಬ್ಲೌಸ್|ಫಾಲ್|ಪಿಕೋ|"
            r"టైలరింగ్|బ్లౌజ్|ఫాల్|పికో|ടെയിലറിംഗ്|ബ്ലൗസ്",
        ),
        (
            "bidi",
            r"bidi|beedi|biri|बीड़ी|बीडी|பீடி|ಬೀಡಿ|బీడీ|ബീഡി",
        ),
        (
            "assembly",
            r"assembl(?:y|e|ing)|jodna|jodne|jodane|fitting|wiring|poruthuthal|"
            r"असेंबली|जोड़ना|जोड़ने|फिटिंग|वायरिंग|அசெம்பிளி|வயரிங்|"
            r"ಜೋಡಣೆ|ಫಿಟ್ಟಿಂಗ್|ವೈರಿಂಗ್|ಅಸೆಂಬ್ಲಿ|అసెంబ్లీ|ఫిట్టింగ్|వైరింగ్|അസംബ്ലി|ഫിറ്റിംഗ്|വയറിംഗ്",
        ),
        (
            "beading",
            r"beading|beads?|moti|mani\s+velai|mani\s+kelasa|poosala\s+pani|muthu\s+pani|"
            r"मोती|बीडिंग|மணி\s+வேலை|பீடிங்|ಮಣಿ\s+ಕೆಲಸ|ಬೀಡಿಂಗ್|పూసల\s+పని|പൂസలు|മുത്ത്\s+പണി|ബീഡിംഗ്",
        ),
        (
            "hemming",
            r"hemming|hem|turpai|तुरपाई|हेमिंग|ஹெம்மிங்|ಹೆಮ್ಮಿಂಗ್|హెమ్మింగ్|ഹെമ്മിంగ్",
        ),
        (
            "packing",
            r"packaging|packing|packed|packs?|पैकिंग|பேக்கிங்|ಪ್ಯಾಕಿಂಗ್|ప్యాకింగ్|പാക്കിംഗ്",
        ),
        (
            "stitching",
            r"stitch(?:ing|ed)?|sew(?:ing)?|silai|silne|thaiyal|thaikka|holige|"
            r"kuttu|kuttadam|thayyal|thunnal|"
            r"सिलाई|सिलने|தையல்|தைக்க|ಹೊಲಿಗೆ|కుట్టు|కుట్టడం|തയ്യൽ|തുന്നൽ",
        ),
    )
)

_WORK_CONNECTORS: frozenset[str] = frozenset({"ke", "ka", "ki", "of", "and"})
_WORK_ORDER_HEADER_CUES: frozenset[str] = frozenset(
    {"new", "order", "orders", "work", "craft", "kaam", "velai", "kelasa", "pani", "joli"}
)
_CUSTOM_WORK_HARD_STOPS: frozenset[str] = (
    frozenset(UNIT_SYNONYMS.keys())
    | _NON_CONTRACTOR_WORDS
    | _CONFIRM_PHRASES
    | _CANCEL_PHRASES
    | _UNCERTAIN_ASSENT_PHRASES
    | frozenset(_OFF_TOPIC_TOKENS)
    | frozenset(_CURRENCY_CUES)
    | frozenset(
        {
            "unit", "units", "item", "items", "box", "boxes", "packet", "packets",
            "kg", "kgs", "meter", "meters", "metre", "metres", "ltr", "liter", "liters",
            "orders", "batches", "craft", "type", "piecework", "kam",
            "got", "received", "receive", "mila", "mili", "mile", "kidaichathu",
            "vandhadhu", "bantu", "sikkithu", "bandide", "complete", "completed",
            "finish", "finished", "done", "ready", "taiyar", "tayyar", "banayi",
            "bana", "kiya", "mugiside", "mudichiten", "ho", "gayi", "gaya",
            "deliver", "delivered", "delivery", "de", "di", "diye", "bheji", "sent",
            "koduthen", "anuppinen", "kotte", "accept", "accepted", "pass", "sahi",
            "ok", "okay", "rework", "sudhar", "correction", "thirutham", "reject",
            "rejected", "kharab", "return", "returned", "unaccounted", "missing",
            "payment", "advance", "peshgi", "munpanam", "final", "partial", "refund",
            "wapas", "tiruppi", "paid", "pay", "paise", "hana", "kaasu",
            "expense", "expenses", "kharch", "kharcha", "spent", "cost", "selavu",
            "dhaga", "dhage", "thread", "needle", "needles", "sui", "nool",
            "travel", "auto", "fare", "kiraya", "price", "kul", "motham", "ottu",
            "balance", "paaki", "pending", "due", "summary", "earnings", "kamaya",
            "kamayi", "kamai", "galike", "lekka", "discrepancy", "shortfall", "fark",
            "farak", "mismatch", "cut", "kaat", "hour", "hours", "hr", "hrs",
            "ghanta", "ghante", "minute", "minutes", "min", "mins", "confirm",
            "save", "cancel", "change", "make", "edit", "update", "recalculate",
            "yes", "no", "haan", "nahi", "nahin", "illa", "illai", "vendam",
            "aamam", "sari", "karo", "maadi", "pannu", "dena", "lena", "hue",
            "hai", "hain", "tha", "the", "thi", "chalo", "peete", "liye",
            "bhaav", "each", "oru", "ek", "at", "by", "for", "from", "to",
            "with", "in", "on", "or", "aur", "ya", "ko", "se", "mein", "me",
            "par", "pe", "kitta", "avara", "hatthira", "la", "lo", "dalli",
            "i", "my", "mine", "we", "us", "our", "you", "your", "he", "him", "his",
            "she", "her", "hers", "they", "them", "their", "theirs", "it", "its",
            "this", "that", "these", "those", "a", "an", "the",
            "some", "any", "many", "much", "all", "both", "few", "several", "another",
            "other", "same", "only", "just", "still", "already", "also", "about",
            "over", "under", "nearly", "almost", "exact", "exactly", "please", "plz", "pls",
            "give", "gave", "given", "need", "want", "take", "took", "taken", "bring",
            "brought", "send", "keep", "kept", "add", "added", "record", "log", "enter",
            "write", "have", "had", "has", "do", "did", "does", "get", "getting", "put",
            "set", "tell", "told", "ask", "asked", "dedo", "dijiye", "banao",
            "banana", "banane", "karna", "karni", "karne", "likho", "likh", "bhejo",
            "bhej", "rakho", "daalo", "unhe", "unko", "usko", "usse", "inko", "isse",
            "tumhe", "aapko", "hame", "humko", "mujhko", "sab", "kitne", "kitni",
            "itne", "utne", "kuch", "zyada", "jyada", "kodu", "kodunga", "pannunga",
            "vaangi", "avangalukku", "enaku", "unaku", "ethana", "konjam", "ellam",
            "kodi", "togo", "avarige", "swalpa", "ella",
            "mera", "meri", "hum", "aap", "enakku", "nanna", "nanage", "naanu",
            "nenu", "naaku", "enikku", "njan", "contractor", "thekedar", "naam",
            "name", "hesaru", "person", "mon", "tue", "tues", "wed", "thu",
            "thur", "thurs", "fri", "sat", "sun", "somvaar", "mangalvaar",
            "budhvaar", "guruvaar", "brihaspatiwar", "virwar", "shukravaar",
            "shanivaar", "ravivaar", "itwar", "itvaar", "indhu", "tak", "day",
            "days", "din", "month", "mahine", "mahina", "lagbhag", "kareeb",
            "karib", "approx", "approximately", "around", "roughly", "sumar",
            "kittathatta", "additional", "more", "extra", "bhi", "shayed",
            "shayad", "maybe", "theek", "thik", "accha", "achha", "acha",
            "gothilla", "nodona", "theriyala", "paravala", "chai", "is", "was",
            "were", "are", "be", "been", "being", "will", "would", "can",
            "could", "should", "what", "when", "where", "which", "who", "how",
            "मुझे", "मेरा", "मेरे", "के", "का", "की", "को", "से", "में", "पर",
            "देना", "लेना", "है", "हैं", "था", "थी", "थे", "चाहिए",
            "ಎಂದು", "ಗೆ", "ಯಲ್ಲಿ", "ನಾನು", "ನನಗೆ", "எனக்கு", "நான்",
            "కు", "లో", "నాకు", "నేను", "ക്ക്", "ൽ", "എനിക്ക്", "ഞാൻ",
        }
    )
)


def _strip_contractor_spans_for_work(text: str) -> str:
    """Remove explicit contractor phrases so names like `from Mala` never hijack work types."""
    stripped = re.sub(
        r"\b(?:from|contractor|thekedar)\s+[A-Za-z][A-Za-z0-9_-]*",
        " ",
        text,
        flags=re.IGNORECASE,
    )
    return re.sub(
        r"\b(?!hisab\b)[A-Za-z][A-Za-z0-9_-]{1,30}\s+(?:se|kitta|avara|hatthira)\b",
        " ",
        stripped,
        flags=re.IGNORECASE,
    )


def _clean_custom_craft_tokens(
    raw_slice: str,
    excluded_tokens: frozenset[str],
    *,
    reverse: bool = False,
    allow_leading_of: bool = False,
) -> str | None:
    """Extract a clean 1-4 word custom craft phrase from an utterance slice."""
    hard_stops = _CUSTOM_WORK_HARD_STOPS | excluded_tokens
    if reverse:
        segment = re.split(r"[,.;:!?।/@₹\d()]+", raw_slice)[-1]
    else:
        segment = re.split(r"[,.;:!?।/@₹\d()]+", raw_slice)[0]
    raw_tokens = [tok.strip("\"'“”‘’-_") for tok in segment.split()]
    raw_tokens = [tok for tok in raw_tokens if tok]
    if not raw_tokens:
        return None

    if not reverse and allow_leading_of and raw_tokens[0].lower() == "of":
        raw_tokens = raw_tokens[1:]
        if not raw_tokens:
            return None

    collected: list[str] = []
    if not reverse:
        for idx, tok in enumerate(raw_tokens):
            low = tok.lower()
            if any(ch.isdigit() for ch in tok):
                break
            if low in _WORK_CONNECTORS:
                if (
                    collected
                    and idx + 1 < len(raw_tokens)
                    and raw_tokens[idx + 1].lower() not in hard_stops
                    and raw_tokens[idx + 1].lower() not in _WORK_CONNECTORS
                    and not any(ch.isdigit() for ch in raw_tokens[idx + 1])
                ):
                    collected.append(tok)
                    if len(collected) >= 4:
                        break
                    continue
                break
            if low in hard_stops:
                break
            collected.append(tok)
            if len(collected) >= 4:
                break
    else:
        rev_collected: list[str] = []
        stop_idx = -1
        for idx in range(len(raw_tokens) - 1, -1, -1):
            tok = raw_tokens[idx]
            low = tok.lower()
            if any(ch.isdigit() for ch in tok):
                stop_idx = idx
                break
            if low in _WORK_CONNECTORS:
                if (
                    rev_collected
                    and idx - 1 >= 0
                    and raw_tokens[idx - 1].lower() not in hard_stops
                    and raw_tokens[idx - 1].lower() not in _WORK_CONNECTORS
                    and not any(ch.isdigit() for ch in raw_tokens[idx - 1])
                ):
                    rev_collected.append(tok)
                    if len(rev_collected) >= 4:
                        stop_idx = idx - 1
                        break
                    continue
                stop_idx = idx
                break
            if low in hard_stops:
                stop_idx = idx
                break
            rev_collected.append(tok)
            if len(rev_collected) >= 4:
                stop_idx = idx - 1
                break
        collected = list(reversed(rev_collected))
        # Guard against mistaking a single capitalized proper noun (`Ramesh 100 pairs`) for a craft
        if (
            len(collected) == 1
            and collected[0][0].isupper()
            and not any(t.lower() in _WORK_ORDER_HEADER_CUES for t in raw_tokens[: max(stop_idx + 1, 0)])
        ):
            return None

    while collected and collected[0].lower() in _WORK_CONNECTORS:
        collected.pop(0)
    while collected and collected[-1].lower() in _WORK_CONNECTORS:
        collected.pop()

    if not collected or all(tok.lower() in hard_stops for tok in collected):
        return None
    phrase = " ".join(collected)
    if len(phrase) < 2 or len(phrase) > 80:
        return None
    if re.fullmatch(r"[\W_]+", phrase):
        return None
    return phrase.lower() if phrase.isascii() else phrase


def _extract_work_type(
    text: str,
    *,
    excluded_tokens: frozenset[str] = frozenset(),
) -> str:
    """Infer canonical craft preset across 6 Indian languages or extract spoken custom craft."""
    cleaned_text = _strip_contractor_spans_for_work(text)
    for work_key, pattern in _WORK_PRESET_PATTERNS:
        if pattern.search(cleaned_text) is not None:
            return work_key

    # 1. Explicit work-type label (`work: bamboo lamp 50 pieces @ 40`, `kaam: ...`)
    label_m = re.search(
        rf"{_BOUNDARY_LEFT}"
        r"(?:(?:work(?:\s+type)?|craft|kaam|velai|kelasa|pani|joli)\s*:\s*|"
        r"(?:change\s+work(?:\s+type)?\s+to|work\s+type(?:\s+is)?|craft(?:\s+is)?)\s+)"
        r"(.+)",
        cleaned_text,
        re.IGNORECASE,
    )
    if label_m is not None:
        labeled = _clean_custom_craft_tokens(label_m.group(1), excluded_tokens)
        if labeled:
            return labeled

    # 2. Positional custom craft near `<qty> <unit>` (`New order 100 pieces clay pot at 20`)
    qty_m = re.search(
        rf"(?<!\d\.)(?<!per\s)(?<!prati\s)(?<!oru\s)(?<!ek\s)"
        rf"(\d[\d,]*(?:\.\d+)?)\s*({_UNIT_KEYS_PATTERN})\b",
        cleaned_text,
        re.IGNORECASE,
    )
    if qty_m is not None:
        after_phrase = _clean_custom_craft_tokens(
            cleaned_text[qty_m.end() :],
            excluded_tokens,
            allow_leading_of=True,
        )
        if after_phrase:
            return after_phrase
        before_phrase = _clean_custom_craft_tokens(
            cleaned_text[: qty_m.start()],
            excluded_tokens,
            reverse=True,
        )
        if before_phrase:
            return before_phrase

    return "piecework"


def _strip_command_punct(text: str) -> str:
    """Collapse whitespace and trim sentence punctuation for exact command matching."""
    cleaned = re.sub(r"[,.;:!?।]+", " ", text.lower())
    return " ".join(cleaned.split())


def _extract_contractor_alias(text: str) -> str | None:
    """Extract contractor alias from EN/HI/TA/KN patterns while rejecting temporal/unit words."""
    patterns = (
        r"\b(?:from|contractor|thekedar)\s+([A-Za-z][A-Za-z0-9_ -]{0,40}?)(?=\s*(?:,|at|@|for|due|on|se|ka|ki|ke|ko|avara|\d|$))",
        r"\b([A-Za-z][A-Za-z0-9_-]{1,30})\s+(?:se|kitta|ke\s+order|avara|hatthira)\b",
    )
    for pat in patterns:
        match = re.search(pat, text, re.IGNORECASE)
        if match is not None:
            candidate = match.group(1).strip(" ,.-")
            if candidate and candidate.lower() not in _NON_CONTRACTOR_WORDS:
                return candidate
    return None


def _resolve_target_order(
    conn: Any,
    req: VoiceParseRequest,
    active_orders: list[dict[str, Any]],
    canonical_text: str,
    original_text: str,
) -> tuple[dict[str, Any] | None, list[dict[str, Any]]]:
    """Resolve target active order by explicit disambiguation, contractor/work-type filter, or active default."""
    from app.services.ledger import _fetch_order

    if req.active_order_id is not None and (req.conversation_context or {}).get(
        "order_disambiguated"
    ):
        return _fetch_order(conn, req.workspace_id, req.active_order_id), []

    combined_low = f"{original_text} {canonical_text}".lower()
    by_contractor = [
        o
        for o in active_orders
        if o.get("contractor_alias_snap")
        and re.search(
            rf"\b{re.escape(str(o['contractor_alias_snap']).strip().lower())}\b",
            combined_low,
        )
    ]
    known_contractors = frozenset(
        str(o["contractor_alias_snap"]).strip().lower()
        for o in active_orders
        if o.get("contractor_alias_snap")
    )
    inferred_work_type = _extract_work_type(canonical_text, excluded_tokens=known_contractors)
    if inferred_work_type == "piecework":
        for o in active_orders:
            wt = str(o.get("work_type") or "").strip().lower()
            if wt and wt != "piecework" and re.search(rf"{_BOUNDARY_LEFT}{re.escape(wt)}{_BOUNDARY_RIGHT}", combined_low):
                inferred_work_type = wt
                break
    has_explicit_work_type = inferred_work_type != "piecework"

    # Explicit contractor or explicit work_type in speech takes priority over passive active_order_id:
    # if it narrows to 1 batch, route there; if >=2 batches match the spoken filter, require disambiguation (F14).
    if by_contractor:
        if len(by_contractor) == 1:
            return by_contractor[0], []
        if has_explicit_work_type:
            by_work = [o for o in by_contractor if str(o["work_type"]).lower() == inferred_work_type]
            if len(by_work) == 1:
                return by_work[0], []
            if by_work:
                return None, by_work
        return None, by_contractor

    if has_explicit_work_type:
        by_work = [o for o in active_orders if str(o["work_type"]).lower() == inferred_work_type]
        if len(by_work) == 1:
            return by_work[0], []
        if len(by_work) >= 2:
            return None, by_work

    if req.active_order_id is not None:
        return _fetch_order(conn, req.workspace_id, req.active_order_id), []
    if not active_orders:
        return None, []
    if len(active_orders) == 1:
        return active_orders[0], []

    return None, active_orders


def _resolve_delivery_date(
    canonical_text: str, today_ist: date, locale: str
) -> tuple[str | None, list[str], LocalizedTextDTO | None]:
    """Resolve due date in IST or return localized `kal` ambiguity prompt with exact YYYY-MM-DD."""
    weekday_match = _WEEKDAY_PATTERN.search(canonical_text)
    if weekday_match is not None:
        return resolve_weekday_ist(weekday_match.group(1), today_ist).isoformat(), [], None

    lowered = canonical_text.lower()
    if re.search(r"\b(aaj|today|indru|indhu|indu)\b", lowered):
        return today_ist.isoformat(), [], None
    if re.search(r"\b(tomorrow|naalai|naale)\b", lowered):
        return (today_ist + timedelta(days=1)).isoformat(), [], None
    if re.search(r"\b(yesterday|nethu|ninne)\b", lowered):
        return (today_ist - timedelta(days=1)).isoformat(), [], None
    if re.search(r"\bkal\b", lowered):
        yesterday_str = (today_ist - timedelta(days=1)).isoformat()
        tomorrow_str = (today_ist + timedelta(days=1)).isoformat()
        prompt = _localized_text(
            locale,
            f"Did 'kal' mean yesterday ({yesterday_str}) or tomorrow ({tomorrow_str})?",
            f"'कल' से आपका मतलब बीता हुआ कल ({yesterday_str}) है या आने वाला कल ({tomorrow_str})?",
            f"நீங்கள் குறிப்பிட்ட தேதி நேற்றா ({yesterday_str}) அல்லது நாளையா ({tomorrow_str})?",
        )
        return None, ["delivery_due_date_ist"], prompt
    return None, [], None


def _build_create_order_summary(
    quantity: int,
    unit_rate_paise: int,
    unit: str,
    payment_due_date_ist: str | None,
    today_ist: date,
) -> OrderReconciliationSummary:
    """Compute synthetic OrderReconciliationSummary for an unconfirmed order draft."""
    from app.services.ledger import _build_order_summary_dto

    synthetic_order = {
        "assigned_qty": quantity,
        "agreed_rate_paise": unit_rate_paise,
        "unit": unit,
        "status": "active",
        "payment_due_date_ist": payment_due_date_ist,
    }
    sum_dict, _ = compute_order_reconciliation(synthetic_order, [], today_ist)
    preview_summary, _ = _build_order_summary_dto(synthetic_order, sum_dict, [])
    return preview_summary


def _handle_draft_followup_or_correction(
    conn: Any,
    req: VoiceParseRequest,
    canonical_text: str,
    today_ist: date,
) -> VoiceParseResponse | None:
    """Handle `correct_draft` (F11 slot replacement) or pending clarification replies."""
    from app.services.ledger import (
        _fetch_order,
        _fetch_order_events,
        _preview_projected_summary,
        _validation_error,
    )

    current_draft = req.current_draft
    if not current_draft or not isinstance(current_draft.get("operations"), list):
        return None
    raw_ops = current_draft["operations"]
    if not raw_ops:
        return None

    locale = req.locale
    draft_ops = [dict(op) for op in raw_ops if isinstance(op, dict)]
    if not draft_ops:
        return None

    # 0. Non-mutating recalculation when target batch changed after read-back
    req_ctx = req.conversation_context or {}
    if req_ctx.get("recalculate_draft") is True and req.active_order_id is not None:
        order_dict = _fetch_order(conn, req.workspace_id, req.active_order_id)
        expected_version = int(order_dict["version"])
        eff_events = _fetch_order_events(conn, str(order_dict["id"]), effective_only=True)
        validated_ops = [
            OrderCreatedOp.model_validate(op)
            if op.get("kind") == "order_created"
            else _validate_non_create_op_dict(op)
            for op in draft_ops
        ]
        if any(op is None for op in validated_ops):
            return None
        try:
            projected_summary, warns, unsupported_msg = _preview_projected_summary(
                order_dict,
                eff_events,
                validated_ops,  # type: ignore[arg-type]
                ClockWrapper(today_ist),
            )
        except ApiError as val_exc:
            return VoiceParseResponse(
                intent="clarify",
                locale=locale,
                workflow_stage="validation_failed",
                resolved_order_id=str(order_dict["id"]),
                expected_order_version=expected_version,
                operations=[],
                uncertain_fields=["conflicting_quantities"],
                clarification_prompt=_localized_text(
                    locale, val_exc.message, val_exc.message, val_exc.message
                ),
                requires_confirmation=True,
            )
        if unsupported_msg is not None:
            return VoiceParseResponse(
                intent="clarify",
                locale=locale,
                workflow_stage="validation_failed",
                resolved_order_id=str(order_dict["id"]),
                expected_order_version=expected_version,
                operations=[],
                clarification_prompt=_localized_text(
                    locale, unsupported_msg, unsupported_msg, unsupported_msg
                ),
                requires_confirmation=True,
            )
        sig = compute_draft_signature(draft_ops, str(order_dict["id"]), expected_version)
        facts = build_read_back_facts(
            locale=locale,
            operations=draft_ops,
            target_order=order_dict,
            projected_summary=projected_summary,
            draft_signature=sig,
        )
        return VoiceParseResponse(
            intent="bundle" if len(draft_ops) > 1 else "correct_draft",
            locale=locale,
            workflow_stage="ready_for_read_back",
            resolved_order_id=str(order_dict["id"]),
            expected_order_version=expected_version,
            operations=draft_ops,
            projected_summary=projected_summary,
            clarification_prompt=_localized_text(
                locale,
                f"Batch changed (v{expected_version}). Recalculated balance: {facts['resulting_balance_display']}. Review and confirm.",
                f"बैच बदल गया (v{expected_version})। नया हिसाब: {facts['resulting_balance_display']}। जांचकर पक्का करें।",
                f"தொகுதி மாறியது (v{expected_version}). புதிய மீதி: {facts['resulting_balance_display']}. சரிபார்த்து உறுதிசெய்யவும்.",
            ),
            read_back_facts=facts,
            draft_signature=sig,
            warnings=warns,
            requires_confirmation=True,
            suggested_quick_replies=_quick_confirm_chips(locale),
        )

    # 1. Explicit self-correction (`100 nahi, 120 jodi`, `100 alla, 120 jodi`, `Ramesh nahi, Suresh`, `rate 20 karo`)
    pair_m = _SELF_CORRECTION_PAIR_RE.search(canonical_text)
    head_m = _SELF_CORRECTION_HEAD_RE.search(canonical_text) if pair_m is None else None
    corr_match = pair_m or head_m

    field_updated = False
    target_idx = 0
    if corr_match is not None:
        if pair_m is not None:
            old_raw: str | None = pair_m.group(1)
            new_raw = pair_m.group(2)
            tail_word = (pair_m.group(3) or "").lower()
        else:
            assert head_m is not None
            old_raw = None
            new_raw = head_m.group(1)
            tail_word = (head_m.group(2) or "").lower()

        matched_slice = corr_match.group(0).lower()
        has_currency_cue = tail_word in _CURRENCY_CUES or any(
            cue in matched_slice for cue in ("₹", "rs", "inr", "rupaye", "rupees", "rubai", "rate", "roopayi")
        )
        has_unit_cue = tail_word in UNIT_SYNONYMS

        if len(draft_ops) > 1:
            if has_currency_cue:
                for i, op in enumerate(draft_ops):
                    if op.get("kind") in {
                        "expense_recorded",
                        "payment_received",
                        "payment_refunded",
                    }:
                        target_idx = i
                        break
            elif has_unit_cue:
                for i, op in enumerate(draft_ops):
                    if op.get("kind") in {"progress_added", "order_created", "delivery_classified"}:
                        target_idx = i
                        break

        target_op = dict(draft_ops[target_idx])
        kind = target_op.get("kind")

        if kind == "order_created":
            old_int = int(old_raw.replace(",", "")) if old_raw and "." not in old_raw else None
            old_paise = _parse_paise_token(old_raw) if old_raw else None
            target_rate = False
            if has_currency_cue:
                target_rate = True
            elif has_unit_cue:
                target_rate = False
            elif old_paise is not None and target_op.get("unit_rate_paise") == old_paise:
                target_rate = True
            elif old_int is not None and target_op.get("quantity") == old_int:
                target_rate = False
            elif target_op.get("quantity") is not None and target_op.get("unit_rate_paise") is None:
                target_rate = True

            if target_rate:
                new_rate = _parse_paise_token(new_raw)
                if new_rate > MAX_RATE_PAISE:
                    raise _validation_error(
                        f"Unit rate exceeds maximum {MAX_RATE_PAISE} paise.",
                        field="transcript",
                        subcode="OUT_OF_RANGE_RATE",
                    )
                target_op["unit_rate_paise"] = new_rate
            else:
                target_op["quantity"] = _parse_int_token(new_raw)
            field_updated = True
        elif kind == "progress_added":
            target_op["quantity"] = _parse_int_token(new_raw)
            field_updated = True
        elif kind in {"payment_received", "payment_refunded", "expense_recorded", "discrepancy_noted"}:
            target_op["amount_paise"] = _parse_paise_token(new_raw)
            field_updated = True
        elif kind == "delivery_classified":
            new_qty = _parse_int_token(new_raw)
            lowered_corr = canonical_text.lower()
            if any(t in lowered_corr for t in ("rework", "sudhar", "correction", "thirutham")):
                target_op["rework_qty"] = new_qty
            elif any(t in lowered_corr for t in ("accept", "accepted", "ok", "pass", "sahi")):
                target_op["accepted_qty"] = new_qty
            elif any(t in lowered_corr for t in ("reject", "rejected", "kharab")):
                target_op["rejected_qty"] = new_qty
            else:
                target_op["delivered_qty"] = new_qty
            rem = (
                int(target_op.get("delivered_qty", 0))
                - int(target_op.get("accepted_qty", 0))
                - int(target_op.get("rework_qty", 0))
                - int(target_op.get("rejected_qty", 0))
            )
            if rem < 0:
                return VoiceParseResponse(
                    intent="clarify",
                    locale=locale,
                    resolved_order_id=req.active_order_id,
                    operations=draft_ops,
                    uncertain_fields=["delivery_quantities"],
                    clarification_prompt=_localized_text(
                        locale,
                        "Accepted + rework + rejected exceeds delivered quantity. Please verify the counts.",
                        "स्वीकृत + सुधार + रिजेक्ट कुल डिलीवर संख्या से ज़्यादा है। कृपया संख्या जाँचें।",
                        "ஏற்றுக்கொண்ட + திருத்தம் + நிராகரிக்கப்பட்ட எண்ணிக்கை டெலிவரியை விட அதிகம். தயவுசெய்து சரிபார்க்கவும்.",
                        kn_text="ಸ್ವೀಕರಿಸಿದ + ತಿದ್ದುಪಡಿ + ತಿರಸ್ಕರಿಸಿದ ಸಂಖ್ಯೆ ತಲುಪಿಸಿದ ಪ್ರಮಾಣಕ್ಕಿಂತ ಹೆಚ್ಚಾಗಿದೆ. ದಯವಿಟ್ಟು ಪರಿಶೀಲಿಸಿ.",
                    ),
                    requires_confirmation=True,
                )
            target_op["unaccounted_qty"] = rem
            field_updated = True
        elif kind == "work_time_recorded":
            if tail_word in {"hour", "hours", "hr", "hrs", "ghanta", "ghante"}:
                target_op["duration_minutes"] = _parse_int_token(new_raw) * 60
            else:
                target_op["duration_minutes"] = _parse_int_token(new_raw)
            field_updated = True

        if field_updated:
            draft_ops[target_idx] = target_op
    else:
        # 1b. Non-numeric & named-slot draft corrections (`Ramesh nahi, Suresh`, `rate 20 karo`, `unit pair`, `change work to beading`)
        first_op = dict(draft_ops[0])
        first_kind = first_op.get("kind")
        lowered_c = canonical_text.lower()
        non_num_pair = re.search(
            r"\b([A-Za-z][A-Za-z0-9_-]{1,30})\s+(?:nahi|nahin|not|alla|illa|illai|wrong|galat|instead|badal)\s*,?\s*([A-Za-z][A-Za-z0-9_-]{1,30})\b",
            canonical_text,
            re.IGNORECASE,
        )
        named_rate = re.search(
            r"\b(?:change\s+rate\s+to|make\s+rate|rate)\s*(?:₹|rs\.?|inr)?\s*(\d[\d,]*(?:\.\d+)?)\b",
            canonical_text,
            re.IGNORECASE,
        )
        named_qty = re.search(
            rf"\b(?:change\s+(?:quantity|qty|count|{_UNIT_KEYS_PATTERN})\s+to|make\s+(?:quantity|qty)|quantity|qty)\s*(\d[\d,]*)\b",
            canonical_text,
            re.IGNORECASE,
        )
        named_name = re.search(
            r"\b(?:change\s+(?:name|person|contractor|thekedar)\s+to|contractor|thekedar|naam|hesaru|name)\s+([A-Za-z][A-Za-z0-9_-]{1,30})\b",
            canonical_text,
            re.IGNORECASE,
        )
        named_unit = re.search(
            rf"\b(?:change\s+unit\s+to|unit)\s+({_UNIT_KEYS_PATTERN})\b",
            canonical_text,
            re.IGNORECASE,
        )
        named_work = re.search(
            r"\b(?:change\s+work(?:\s+type)?\s+to|work(?:\s+type)?)\s*:?\s*([^\d,;.\n।]+)",
            canonical_text,
            re.IGNORECASE,
        )

        if first_kind == "order_created" and named_rate is not None:
            new_rate = _parse_paise_token(named_rate.group(1))
            if new_rate > MAX_RATE_PAISE:
                raise _validation_error(
                    f"Unit rate exceeds maximum {MAX_RATE_PAISE} paise.",
                    field="transcript",
                    subcode="OUT_OF_RANGE_RATE",
                )
            first_op["unit_rate_paise"] = new_rate
            draft_ops[0] = first_op
            field_updated = True
        elif first_kind in {"order_created", "progress_added"} and named_qty is not None:
            first_op["quantity"] = _parse_int_token(named_qty.group(1))
            draft_ops[0] = first_op
            field_updated = True
        elif first_kind == "order_created" and named_unit is not None:
            first_op["unit"] = UNIT_SYNONYMS[named_unit.group(1).lower()]
            draft_ops[0] = first_op
            field_updated = True
        elif first_kind == "order_created" and named_work is not None:
            raw_w = named_work.group(1).strip()
            wtype = _extract_work_type(f"work: {raw_w}")
            if wtype != "piecework":
                first_op["work_type"] = wtype
                draft_ops[0] = first_op
                field_updated = True
        elif first_kind == "order_created" and named_name is not None:
            cand = named_name.group(1).strip(" ,.-")
            if cand.lower() not in _NON_CONTRACTOR_WORDS and cand.lower() not in {"karo", "maadi", "pannu"}:
                first_op["contractor_alias"] = cand.capitalize() if cand.islower() else cand
                draft_ops[0] = first_op
                field_updated = True
        elif first_kind == "order_created" and non_num_pair is not None:
            old_tok = non_num_pair.group(1).strip().lower()
            new_tok = non_num_pair.group(2).strip()
            new_low = new_tok.lower()
            if old_tok in UNIT_SYNONYMS and new_low in UNIT_SYNONYMS:
                first_op["unit"] = UNIT_SYNONYMS[new_low]
                draft_ops[0] = first_op
                field_updated = True
            elif _extract_work_type(new_low) != "piecework":
                first_op["work_type"] = _extract_work_type(new_low)
                draft_ops[0] = first_op
                field_updated = True
            elif (
                new_low not in _NON_CONTRACTOR_WORDS
                and new_low not in _CONFIRM_PHRASES
                and new_low not in _CANCEL_PHRASES
                and new_low not in {"batch", "rate", "unit", "work"}
                and new_low not in UNIT_SYNONYMS
            ):
                first_op["contractor_alias"] = new_tok.capitalize() if new_tok.islower() else new_tok
                draft_ops[0] = first_op
                field_updated = True
        elif first_kind == "delivery_classified":
            slot_m = re.search(
                r"\b(accepted|accept|rework|sudhar|rejected|reject)\s+(\d[\d,]*)\b",
                lowered_c,
            )
            if slot_m is not None:
                val = _parse_int_token(slot_m.group(2))
                slot_k = slot_m.group(1)
                if slot_k in {"accepted", "accept"}:
                    first_op["accepted_qty"] = val
                elif slot_k in {"rework", "sudhar"}:
                    first_op["rework_qty"] = val
                else:
                    first_op["rejected_qty"] = val
                rem = (
                    int(first_op.get("delivered_qty", 0))
                    - int(first_op.get("accepted_qty", 0))
                    - int(first_op.get("rework_qty", 0))
                    - int(first_op.get("rejected_qty", 0))
                )
                if rem >= 0:
                    first_op["unaccounted_qty"] = rem
                    draft_ops[0] = first_op
                    field_updated = True

    if field_updated:
        target_op = draft_ops[target_idx]
        kind = target_op.get("kind")
        projected_summary: OrderReconciliationSummary | dict[str, Any] | None = None
        expected_version: int | None = None

        target_order_dict: dict[str, Any] | None = None
        if kind == "order_created" and target_op.get("quantity") and target_op.get("unit_rate_paise"):
            qty = int(target_op["quantity"])
            rate = int(target_op["unit_rate_paise"])
            if qty * rate > MAX_ORDER_TOTAL_PAISE:
                raise _validation_error(
                    f"Order expected total exceeds maximum {MAX_ORDER_TOTAL_PAISE} paise.",
                    field="transcript",
                    subcode="ORDER_TOTAL_EXCEEDS_MAX",
                )
            projected_summary = _build_create_order_summary(
                qty,
                rate,
                str(target_op.get("unit") or "piece"),
                target_op.get("payment_due_date_ist"),
                today_ist,
            )
        elif req.active_order_id is not None:
            order_dict = _fetch_order(conn, req.workspace_id, req.active_order_id)
            target_order_dict = order_dict
            expected_version = int(order_dict["version"])
            eff_events = _fetch_order_events(conn, str(order_dict["id"]), effective_only=True)
            validated_ops = [
                OrderCreatedOp.model_validate(op)
                if op.get("kind") == "order_created"
                else _validate_non_create_op_dict(op)
                for op in draft_ops
            ]
            if all(op is not None for op in validated_ops):
                try:
                    projected_summary, _, unsupported_msg = _preview_projected_summary(
                        order_dict,
                        eff_events,
                        validated_ops,  # type: ignore[arg-type]
                        ClockWrapper(today_ist),
                    )
                except ApiError as val_exc:
                    return VoiceParseResponse(
                        intent="clarify",
                        locale=locale,
                        workflow_stage="validation_failed",
                        resolved_order_id=req.active_order_id,
                        operations=[],
                        uncertain_fields=["conflicting_quantities"],
                        clarification_prompt=_localized_text(
                            locale, val_exc.message, val_exc.message, val_exc.message
                        ),
                        requires_confirmation=True,
                    )
                if unsupported_msg is not None:
                    return VoiceParseResponse(
                        intent="clarify",
                        locale=locale,
                        workflow_stage="validation_failed",
                        resolved_order_id=req.active_order_id,
                        operations=[],
                        clarification_prompt=_localized_text(
                            locale, unsupported_msg, unsupported_msg, unsupported_msg
                        ),
                        requires_confirmation=True,
                    )

        sig = compute_draft_signature(draft_ops, req.active_order_id, expected_version)
        facts = build_read_back_facts(
            locale=locale,
            operations=draft_ops,
            target_order=target_order_dict,
            projected_summary=projected_summary,
            draft_signature=sig,
        )
        return VoiceParseResponse(
            intent="correct_draft",
            locale=locale,
            workflow_stage="ready_for_read_back",
            resolved_order_id=req.active_order_id,
            expected_order_version=expected_version,
            operations=draft_ops,
            projected_summary=projected_summary,
            clarification_prompt=_localized_text(
                locale,
                f"Draft updated ({facts['resulting_balance_display']}). Please complete fresh read-back and confirm.",
                f"ड्राफ़्ट बदल गया ({facts['resulting_balance_display']})। कृपया फिर से सुनकर/जांचकर पक्का करें।",
                f"வரைவு மாற்றப்பட்டது ({facts['resulting_balance_display']}). மீண்டும் சரிபார்த்து உறுதிப்படுத்தவும்.",
                kn_text=f"ಡ್ರಾಫ್ಟ್ ಬದಲಾಗಿದೆ ({facts['resulting_balance_display']}). ದಯವಿಟ್ಟು ಮತ್ತೆ ಪರಿಶೀಲಿಸಿ ದೃಢೀಕರಿಸಿ.",
            ),
            read_back_facts=facts,
            draft_signature=sig,
            requires_confirmation=True,
            suggested_quick_replies=_quick_confirm_chips(locale),
        )

    # 2. Clarification follow-up for pending `"kal"` date or incomplete `order_created`
    ctx = req.conversation_context or {}
    pending_field = ctx.get("pending_clarification_field")
    first_op = dict(draft_ops[0])
    lowered = canonical_text.lower()

    if first_op.get("kind") == "order_created" and (
        pending_field == "delivery_due_date_ist"
        or re.fullmatch(r"\s*(?:yesterday|tomorrow|nethu|naalai|today|aaj|indru)\s*", lowered)
    ):
        resolved_date, _, _ = _resolve_delivery_date(canonical_text, today_ist, locale)
        if resolved_date is not None:
            first_op["delivery_due_date_ist"] = resolved_date
            draft_ops[0] = first_op
            if first_op.get("quantity") and first_op.get("unit_rate_paise"):
                qty = int(first_op["quantity"])
                rate = int(first_op["unit_rate_paise"])
                missing: list[str] = []
                if first_op.get("payment_due_date_ist") is None:
                    missing.append("payment_due_date_ist")
                if first_op.get("contractor_alias") is None:
                    missing.append("contractor_alias")
                op_obj = OrderCreatedOp.model_validate(first_op)
                proj = _build_create_order_summary(
                    qty,
                    rate,
                    str(first_op.get("unit") or "piece"),
                    first_op.get("payment_due_date_ist"),
                    today_ist,
                )
                sig = compute_draft_signature([op_obj], None, None)
                facts = build_read_back_facts(
                    locale=locale,
                    operations=[op_obj],
                    target_order=None,
                    projected_summary=proj,
                    draft_signature=sig,
                )
                return VoiceParseResponse(
                    intent="create_order",
                    locale=locale,
                    workflow_stage="ready_for_read_back",
                    operations=[op_obj],
                    projected_summary=proj,
                    clarification_prompt=LocalizedTextDTO(
                        locale=locale,
                        text=facts["read_back_text"],
                        speech_text=facts["read_back_speech_text"],
                    ),
                    read_back_facts=facts,
                    draft_signature=sig,
                    missing_fields=missing,
                    requires_confirmation=True,
                    suggested_quick_replies=_quick_confirm_chips(locale),
                )

    if first_op.get("kind") == "order_created" and first_op.get("unit_rate_paise") is None:
        rate_only = re.search(
            r"(?:₹|rs\.?|inr)?\s*(\d[\d,]*(?:\.\d+)?)\s*(?:rupaye|rupees|rs\.?|rubai)?\s*"
            r"(?:prati|per|/|each|oru|ek)?\s*(?:" + _UNIT_KEYS_PATTERN + r")?",
            canonical_text,
            re.IGNORECASE,
        )
        if rate_only and first_op.get("quantity") and not _UNIT_TOKEN_RE.match(canonical_text.strip()):
            qty = int(first_op["quantity"])
            candidate_paise = _parse_paise_token(rate_only.group(1))
            if any(tok in lowered for tok in ("total", "kul", "motham")) and candidate_paise % qty == 0:
                unit_rate = candidate_paise // qty
            elif any(tok in lowered for tok in ("prati", "per", "rate", "each", "oru", "ek", "@")):
                unit_rate = candidate_paise
            elif candidate_paise <= MAX_RATE_PAISE and candidate_paise < qty * 100:
                unit_rate = candidate_paise
            else:
                unit_rate = None

            if unit_rate is not None and 1 <= unit_rate <= MAX_RATE_PAISE:
                first_op["unit_rate_paise"] = unit_rate
                missing = []
                if first_op.get("payment_due_date_ist") is None:
                    missing.append("payment_due_date_ist")
                if first_op.get("contractor_alias") is None:
                    missing.append("contractor_alias")
                op_obj = OrderCreatedOp.model_validate(first_op)
                proj = _build_create_order_summary(
                    qty,
                    unit_rate,
                    str(first_op.get("unit") or "piece"),
                    first_op.get("payment_due_date_ist"),
                    today_ist,
                )
                sig = compute_draft_signature([op_obj], None, None)
                facts = build_read_back_facts(
                    locale=locale,
                    operations=[op_obj],
                    target_order=None,
                    projected_summary=proj,
                    draft_signature=sig,
                )
                return VoiceParseResponse(
                    intent="create_order",
                    locale=locale,
                    workflow_stage="ready_for_read_back",
                    operations=[op_obj],
                    projected_summary=proj,
                    clarification_prompt=LocalizedTextDTO(
                        locale=locale,
                        text=facts["read_back_text"],
                        speech_text=facts["read_back_speech_text"],
                    ),
                    read_back_facts=facts,
                    draft_signature=sig,
                    missing_fields=missing,
                    requires_confirmation=True,
                    suggested_quick_replies=_quick_confirm_chips(locale),
                )

    return None


class ClockWrapper:
    """Lightweight Clock adapter wrapping a resolved IST date for draft projection previews."""

    def __init__(self, today_ist: date) -> None:
        self._today_ist = today_ist

    def now_utc(self) -> Any:
        from datetime import datetime, timezone

        return datetime(
            self._today_ist.year,
            self._today_ist.month,
            self._today_ist.day,
            6,
            30,
            tzinfo=timezone.utc,
        )

    def today_ist(self) -> date:
        return self._today_ist


def _validate_non_create_op_dict(op_dict: dict[str, Any]) -> ConfirmedOperation | None:
    """Validate a serialized non-create operation dictionary against Pydantic union."""
    from pydantic import TypeAdapter

    adapter = TypeAdapter(ConfirmedOperation)
    try:
        return adapter.validate_python(op_dict)
    except Exception:
        return None


def _parse_order_created_op(
    canonical_text: str,
    original_text: str,
    today_ist: date,
    locale: str,
    active_profile: Any | None = None,
) -> tuple[
    OrderCreatedOp | dict[str, Any] | None,
    list[str],
    list[str],
    LocalizedTextDTO | None,
    bool,
]:
    """Parse an order creation utterance into OrderCreatedOp (or partial dict) + clarification."""
    from app.services.ledger import _validation_error

    lowered = canonical_text.lower()

    # 1. Extract quantity paired with a piecework unit (never matching `per pair` / `oru jodi`)
    qty_match = re.search(
        rf"(?<!\d\.)(?<!per\s)(?<!prati\s)(?<!oru\s)(?<!ek\s)"
        rf"(\d[\d,]*(?:\.\d+)?)\s*({_UNIT_KEYS_PATTERN})\b",
        canonical_text,
        re.IGNORECASE,
    )
    quantity = _parse_int_token(qty_match.group(1)) if qty_match else None
    unit = UNIT_SYNONYMS[qty_match.group(2).lower()] if qty_match else (_extract_unit(canonical_text) or "piece")

    # 2. Extract explicit per-unit rate
    rate_match = re.search(
        rf"(?:₹|rs\.?|inr)?\s*(\d[\d,]*(?:\.\d+)?)\s*"
        rf"(?:rupaye|rupees|rupee|rs\.?|rubai)?\s*(?:prati|per|/|each|ek|oru)\s*({_UNIT_KEYS_PATTERN})\b",
        canonical_text,
        re.IGNORECASE,
    )
    if rate_match is None:
        rate_match = re.search(
            r"(?:@|(?<!\w)at(?!\w)\s*(?!\d+\s*(?:am|pm|ghante|hours?|minutes?))|rate\s*(?:is|hai)?)\s*"
            r"(?:₹|rs\.?|inr)?\s*(\d[\d,]*(?:\.\d+)?)",
            canonical_text,
            re.IGNORECASE,
        )
    if rate_match is None:
        rate_match = re.search(
            r"(\d[\d,]*(?:\.\d+)?)\s*(?:rupaye|rupees|rupee|rs\.?|rubai)\s*"
            r"(?:ke\s*hisab(?:\s*se)?|ke\s*bhaav(?:\s*se)?|rate(?:\s*se)?)",
            canonical_text,
            re.IGNORECASE,
        )
    if rate_match is None:
        rate_match = re.search(
            rf"(?:prati|per)\s*(?:{_UNIT_KEYS_PATTERN})\s*(?:₹|rs\.?|inr)?\s*(\d[\d,]*(?:\.\d+)?)",
            canonical_text,
            re.IGNORECASE,
        )

    # 3. Extract explicit order total (`for total 1800`, `kul 1800`, `motham 1800`)
    total_match = re.search(
        r"(?:for\s*)?(?:total|kul|motham)\s*(?:₹|rs\.?|inr)?\s*(\d[\d,]*(?:\.\d+)?)\s*(?:rupaye|rupees|rupee|rs\.?|rubai)?|"
        r"(?:₹|rs\.?|inr)?\s*(\d[\d,]*(?:\.\d+)?)\s*(?:rupaye|rupees|rupee|rs\.?|rubai)?\s*(?:total|kul|motham)\b",
        canonical_text,
        re.IGNORECASE,
    )

    unit_rate_paise: int | None = None
    uncertain: list[str] = []
    clarify_prompt: LocalizedTextDTO | None = None

    if rate_match is not None:
        unit_rate_paise = _parse_paise_token(rate_match.group(1))
    elif total_match is not None:
        raw_total = total_match.group(1) or total_match.group(2)
        total_paise = _parse_paise_token(raw_total)
        if quantity is not None:
            if total_paise % quantity == 0:
                computed_rate = total_paise // quantity
                if 1 <= computed_rate <= MAX_RATE_PAISE:
                    unit_rate_paise = computed_rate
                else:
                    uncertain.append("unit_rate_paise")
                    clarify_prompt = _localized_text(
                        locale,
                        f"Computed rate from total {format_inr_paise(total_paise)} is out of bounds. Please state the rate per {unit}.",
                        f"कुल {format_inr_paise(total_paise)} से निकली दर सीमा से बाहर है। कृपया प्रति {unit} दर बताएँ।",
                        f"மொத்த தொகை {format_inr_paise(total_paise)}-லிருந்து கணக்கிட்ட விலை வரம்பிற்கு மேல் உள்ளது. ஒரு {unit} விலையைச் சொல்லவும்.",
                    )
            else:
                uncertain.append("unit_rate_paise")
                clarify_prompt = _localized_text(
                    locale,
                    f"Total {format_inr_paise(total_paise)} does not divide evenly across {quantity} {unit}s into exact paise. Please specify the per-{unit} rate.",
                    f"कुल {format_inr_paise(total_paise)} राशि {quantity} {unit} में बराबर पैसों में नहीं बँटती। कृपया प्रति {unit} दर बताएँ।",
                    f"மொத்த தொகை {format_inr_paise(total_paise)} என்பது {quantity} {unit}-க்கு சரியாகப் பிரிக்க முடியாது. ஒரு {unit} விலையைச் சொல்லவும்.",
                )
    else:
        # Check for ambiguous unlabelled rupee amount (`100 jodi, 1800 rupaye` vs `100 jodi 18 rupaye`)
        ambig_match = re.search(
            r"(?:₹|rs\.?|inr)\s*(\d[\d,]*(?:\.\d+)?)|(\d[\d,]*(?:\.\d+)?)\s*(?:rupaye|rupees|rupee|rs\.?|rubai)\b",
            canonical_text,
            re.IGNORECASE,
        )
        if ambig_match is not None:
            raw_amt = ambig_match.group(1) or ambig_match.group(2)
            ambig_paise = _parse_paise_token(raw_amt)
            # If amount looks like a batch total (>= qty * Re 1 or > MAX_RATE_PAISE), ask narrowly!
            if quantity is not None and quantity >= 2 and (ambig_paise >= quantity * 100 or ambig_paise > MAX_RATE_PAISE):
                uncertain.append("unit_rate_paise")
                total_str = format_inr_paise(ambig_paise)
                if ambig_paise % quantity == 0:
                    per_str = format_inr_paise(ambig_paise // quantity)
                    clarify_prompt = _localized_text(
                        locale,
                        f"Was {total_str} the total for {quantity} {unit}s ({per_str} per {unit}), or something else?",
                        f"क्या {quantity} {unit} के लिए कुल {total_str} ({per_str} प्रति {unit}) तय हुए, या दर कुछ और है?",
                        f"{quantity} {unit}-க்கு மொத்தம் {total_str} (ஒரு {unit} {per_str}) எனவா, அல்லது வேறு விலையா?",
                    )
                else:
                    clarify_prompt = _localized_text(
                        locale,
                        f"You mentioned {total_str} for {quantity} {unit}s. Please clarify the exact rate per {unit}.",
                        f"आपने {quantity} {unit} के लिए {total_str} बताया। कृपया प्रति {unit} सही दर स्पष्ट करें।",
                        f"{quantity} {unit}-க்கு {total_str} என்று கூறினீர்கள். ஒரு {unit} விலையைத் தெளிவுபடுத்தவும்.",
                    )
            elif ambig_paise <= MAX_RATE_PAISE:
                unit_rate_paise = ambig_paise

    work_type = _extract_work_type(canonical_text)
    contractor_alias = _extract_contractor_alias(original_text) or _extract_contractor_alias(canonical_text)
    if contractor_alias and work_type != "piecework" and contractor_alias.lower() in work_type.lower().split():
        contractor_alias = None
    preference_applied = False

    if active_profile is not None:
        if work_type == "piecework" and getattr(active_profile, "default_work_type", None):
            work_type = str(active_profile.default_work_type)
            preference_applied = True
        if unit_rate_paise is None and "unit_rate_paise" not in uncertain and getattr(active_profile, "default_rate_paise", None):
            unit_rate_paise = int(active_profile.default_rate_paise)
            preference_applied = True
        if contractor_alias is None and getattr(active_profile, "default_contractor", None):
            contractor_alias = str(active_profile.default_contractor)
            preference_applied = True
        if qty_match is None and getattr(active_profile, "default_unit", None) and _extract_unit(canonical_text) is None:
            unit = str(active_profile.default_unit)

    # Unknown payment due date explicit cues stay None (`ADR-005`)
    payment_due_date_ist: str | None = None
    delivery_due_date_ist, date_uncertain, kal_prompt = _resolve_delivery_date(
        canonical_text, today_ist, locale
    )
    uncertain.extend(date_uncertain)
    if clarify_prompt is None and kal_prompt is not None:
        clarify_prompt = kal_prompt

    missing_fields: list[str] = []
    if quantity is None:
        missing_fields.append("quantity")
    if unit_rate_paise is None and "unit_rate_paise" not in uncertain:
        missing_fields.append("unit_rate_paise")
    if payment_due_date_ist is None and not any(
        tok in lowered for tok in ("jab paise", "when paid", "kaasu varum")
    ):
        missing_fields.append("payment_due_date_ist")
    else:
        missing_fields.append("payment_due_date_ist")
    if contractor_alias is None:
        missing_fields.append("contractor_alias")

    if quantity is None or unit_rate_paise is None:
        partial_draft: dict[str, Any] = {
            "kind": "order_created",
            "work_type": work_type,
            "unit": unit,
            "quantity": quantity,
            "unit_rate_paise": unit_rate_paise,
            "contractor_alias": contractor_alias,
            "delivery_due_date_ist": delivery_due_date_ist,
            "payment_due_date_ist": payment_due_date_ist,
        }
        if clarify_prompt is None:
            if quantity is not None and unit_rate_paise is None:
                clarify_prompt = _localized_text_6(
                    locale,
                    en=f"You mentioned {quantity} {unit}s ({work_type}). What is the rate per {unit}?",
                    hi=f"आपने {quantity} {unit} ({work_type}) बताया। प्रति {unit} दर कितनी है?",
                    ta=f"{quantity} {unit} ({work_type}) கூறினீர்கள். ஒரு {unit} விலை எவ்வளவு?",
                    te=f"మీరు {quantity} {unit}లు ({work_type}) చెప్పారు. ఒక్కో {unit} రేటు ఎంత?",
                    kn=f"ನೀವು {quantity} {unit}ಗಳು ({work_type}) ಹೇಳಿದ್ದೀರಿ. ಪ್ರತಿ {unit} ದರ ಎಷ್ಟು?",
                    ml=f"നിങ്ങൾ {quantity} {unit} ({work_type}) പറഞ്ഞു. ഒരു {unit} നിരക്ക് എത്രയാണ്?",
                )
            elif unit_rate_paise is not None and quantity is None:
                clarify_prompt = _localized_text_6(
                    locale,
                    en=f"You mentioned {format_inr_paise(unit_rate_paise)} per {unit}. How many {unit}s is the batch for?",
                    hi=f"आपने {format_inr_paise(unit_rate_paise)} प्रति {unit} बताया। कुल कितने {unit} का काम है?",
                    ta=f"ஒரு {unit} விலை {format_inr_paise(unit_rate_paise)} கூறினீர்கள். மொத்தம் எத்தனை {unit}?",
                    te=f"ఒక్కో {unit} రేటు {format_inr_paise(unit_rate_paise)} చెప్పారు. మొత్తం ఎన్ని {unit}లు?",
                    kn=f"ಪ್ರತಿ {unit} ದರ {format_inr_paise(unit_rate_paise)} ಹೇಳಿದ್ದೀರಿ. ಒಟ್ಟು ಎಷ್ಟು {unit}ಗಳು?",
                    ml=f"ഒരു {unit} നിരക്ക് {format_inr_paise(unit_rate_paise)} പറഞ്ഞു. ആകെ എത്ര {unit} ഉണ്ട്?",
                )
            else:
                clarify_prompt = _localized_text(
                    locale,
                    "Please say the piece quantity and rate per unit for the new batch.",
                    "कृपया नए काम की मात्रा और प्रति पीस दर बताएँ।",
                    "புதிய வேலைக்கான எண்ணிக்கை மற்றும் விலையைக் கூறவும்.",
                )
        return partial_draft, missing_fields, uncertain, clarify_prompt, preference_applied

    if unit_rate_paise > MAX_RATE_PAISE:
        raise _validation_error(
            f"Unit rate exceeds maximum {MAX_RATE_PAISE} paise.",
            field="transcript",
            subcode="OUT_OF_RANGE_RATE",
        )
    if quantity * unit_rate_paise > MAX_ORDER_TOTAL_PAISE:
        raise _validation_error(
            f"Order expected total exceeds maximum {MAX_ORDER_TOTAL_PAISE} paise.",
            field="transcript",
            subcode="ORDER_TOTAL_EXCEEDS_MAX",
        )

    op = OrderCreatedOp(
        contractor_alias=contractor_alias,
        work_type=work_type,
        unit=unit,
        quantity=quantity,
        unit_rate_paise=unit_rate_paise,
        delivery_due_date_ist=delivery_due_date_ist,
        payment_due_date_ist=payment_due_date_ist,
    )
    return op, missing_fields, uncertain, clarify_prompt, preference_applied


def _extract_payment_received_op(
    search_text: str, full_lowered: str
) -> tuple[bool, PaymentReceivedOp | None]:
    """Scan a slice of text for an explicit payment receipt without false pending-only triggers."""
    payment_cues = (
        "advance",
        "peshgi",
        "munpanam",
        "mile",
        "mila",
        "mili",
        "got",
        "received",
        "paid",
        "vaanginen",
        "vandhadhu",
        "payment",
    )
    slice_lowered = search_text.lower()
    has_pending_only = (
        any(tok in slice_lowered for tok in ("pending", "baaki"))
        and not any(
            tok in slice_lowered
            for tok in ("mile", "mila", "mili", "got", "received", "paid", "vaanginen", "vandhadhu")
        )
    )
    if not any(tok in slice_lowered for tok in payment_cues) or has_pending_only:
        return False, None

    amt_match = re.search(
        r"(?:₹|rs\.?|inr)\s*(\d[\d,]*(?:\.\d+)?)|"
        r"(\d[\d,]*(?:\.\d+)?)\s*(?:rupaye|rupees|rupee|rs\.?|rubai)\b",
        search_text,
        re.IGNORECASE,
    )
    if amt_match is None:
        amt_match = re.search(
            r"(?:advance|payment|received|paid|got|mile|mila|mili|vaanginen)\D{0,10}(\d[\d,]*(?:\.\d+)?)|"
            r"(\d[\d,]*(?:\.\d+)?)\D{0,10}(?:advance|payment|received|paid|got|mile|mila|mili|vaanginen)",
            search_text,
            re.IGNORECASE,
        )
    if amt_match is None:
        return True, None

    raw_amt = amt_match.group(1) or amt_match.group(2)
    if "advance" in full_lowered or "peshgi" in full_lowered or "munpanam" in full_lowered:
        payment_kind = "advance"
    elif any(tok in full_lowered for tok in ("final", "poora", "full")):
        payment_kind = "final"
    else:
        payment_kind = "partial"
    return True, PaymentReceivedOp(
        amount_paise=_parse_paise_token(raw_amt),
        payment_kind=payment_kind,  # type: ignore[arg-type]
    )


def _strip_matched_spans(text: str, matches: list[re.Match[str] | None]) -> str:
    """Replace matched delivery clauses with spaces so payment scanning never steals piece counts."""
    chars = list(text)
    for m in matches:
        if m is None:
            continue
        for idx in range(m.start(), m.end()):
            chars[idx] = " "
    return "".join(chars)


def _parse_existing_order_ops(
    canonical_text: str,
    original_text: str,
    locale: str,
) -> tuple[str, list[ConfirmedOperation], list[str], list[str], LocalizedTextDTO | None]:
    """Parse existing-order operations across EN/HI/TA including atomic bundles."""
    lowered = canonical_text.lower()
    operations: list[ConfirmedOperation] = []
    missing_fields: list[str] = []
    uncertain_fields: list[str] = []
    clarify_prompt: LocalizedTextDTO | None = None

    # 1. Refund
    if any(
        tok in lowered
        for tok in ("refund", "wapas kiye", "wapas diya", "return kiya", "paise wapas", "tiruppi")
    ):
        amt_match = re.search(
            r"(?:₹|rs\.?|inr)?\s*(\d[\d,]*(?:\.\d+)?)\s*(?:rupaye|rupees|rupee|rs\.?|rubai)?",
            canonical_text,
            re.IGNORECASE,
        )
        if amt_match:
            return (
                "record_refund",
                [PaymentRefundedOp(amount_paise=_parse_paise_token(amt_match.group(1)))],
                [],
                [],
                None,
            )
        return (
            "clarify",
            [],
            ["amount_paise"],
            [],
            _localized_text(
                locale,
                "How many rupees were refunded?",
                "कितने रुपये वापस किए गए?",
                "எத்தனை ரூபாய் திருப்பி கொடுக்கப்பட்டது?",
            ),
        )

    # 2. Delivery classification (`record_delivery`, optionally bundled atomically with payment/expense)
    delivery_op: DeliveryClassifiedOp | None = None
    non_delivery_text = canonical_text
    delivery_cues = (
        "accept",
        "accepted",
        "delivered",
        "de di",
        "de diye",
        "delivery",
        "rework",
        "wapas mili",
        "koduthen",
        "anuppinen",
        "thirutham",
        "sudhar",
    )
    if any(tok in lowered for tok in delivery_cues):
        deliv_m = re.search(
            rf"(\d[\d,]*(?:\.\d+)?)\s*(?:{_UNIT_KEYS_PATTERN})?\s*(?:de\s*di|de\s*diye|delivered|bheji|sent|koduthen|anuppinen)\b",
            canonical_text,
            re.IGNORECASE,
        )
        if deliv_m is None:
            deliv_m = re.search(
                r"(?:delivered|delivery)\s*:?\s*(\d[\d,]*(?:\.\d+)?)",
                canonical_text,
                re.IGNORECASE,
            )

        acc_m = re.search(
            r"(\d[\d,]*(?:\.\d+)?)\s*(?:accept(?:ed)?|pass|sahi|ok)\b",
            canonical_text,
            re.IGNORECASE,
        )
        if acc_m is None:
            acc_m = re.search(r"accept(?:ed)?\s*(\d[\d,]*(?:\.\d+)?)", canonical_text, re.IGNORECASE)

        rew_m = re.search(
            r"(\d[\d,]*(?:\.\d+)?)\s*(?:returned\s+(?:for\s+)?|for\s+)?(?:rework|correction|sudhar|thirutham)\b",
            canonical_text,
            re.IGNORECASE,
        )
        if rew_m is None:
            rew_m = re.search(
                r"(?:rework|correction|sudhar|thirutham)\s*(\d[\d,]*(?:\.\d+)?)",
                canonical_text,
                re.IGNORECASE,
            )

        rej_m = re.search(
            r"(\d[\d,]*(?:\.\d+)?)\s*(?:returned\s+as\s+)?(?:reject(?:ed)?|kharab|cancel)\b",
            canonical_text,
            re.IGNORECASE,
        )
        if rej_m is None:
            rej_m = re.search(r"reject(?:ed)?\s*(\d[\d,]*(?:\.\d+)?)", canonical_text, re.IGNORECASE)

        unacc_m = re.search(
            r"(\d[\d,]*(?:\.\d+)?)\s*(?:unaccounted|missing|kam)\b",
            canonical_text,
            re.IGNORECASE,
        )
        if unacc_m is None:
            unacc_m = re.search(
                r"(?:unaccounted|missing)\s*(\d[\d,]*(?:\.\d+)?)",
                canonical_text,
                re.IGNORECASE,
            )

        has_explicit_split_buckets = any(m is not None for m in (rew_m, rej_m, unacc_m))
        if acc_m and (deliv_m is not None or has_explicit_split_buckets):
            accepted_qty = _parse_int_token(acc_m.group(1))
            rework_qty = _parse_int_token(rew_m.group(1)) if rew_m else 0
            rejected_qty = _parse_int_token(rej_m.group(1)) if rej_m else 0
            explicit_unacc = _parse_int_token(unacc_m.group(1)) if unacc_m else None
            if deliv_m is not None:
                delivered_qty = _parse_int_token(deliv_m.group(1))
                remainder = delivered_qty - accepted_qty - rework_qty - rejected_qty
            else:
                remainder = explicit_unacc if explicit_unacc is not None else 0
                delivered_qty = accepted_qty + rework_qty + rejected_qty + remainder

            if remainder < 0:
                return (
                    "clarify",
                    [],
                    [],
                    ["delivery_quantities"],
                    _localized_text(
                        locale,
                        (
                            f"Accepted ({accepted_qty}) + rework ({rework_qty}) + rejected ({rejected_qty}) "
                            f"exceeds delivered ({delivered_qty}). Please check the counts."
                        ),
                        (
                            f"स्वीकृत ({accepted_qty}) + सुधार ({rework_qty}) + रिजेक्ट ({rejected_qty}) "
                            f"कुल डिलीवर ({delivered_qty}) से ज़्यादा है। कृपया संख्या दोबारा बताएँ।"
                        ),
                        (
                            f"ஏற்றுக்கொண்டது ({accepted_qty}) + திருத்தம் ({rework_qty}) + நிராகரிப்பு ({rejected_qty}) "
                            f"டெலிவரியை ({delivered_qty}) விட அதிகம். எண்ணிக்கையைச் சரிபார்க்கவும்."
                        ),
                    ),
                )
            if explicit_unacc is not None and explicit_unacc != remainder:
                return (
                    "clarify",
                    [],
                    [],
                    ["delivery_quantities"],
                    _localized_text(
                        locale,
                        (
                            f"Counts ({accepted_qty} accepted + {rework_qty} rework + {rejected_qty} rejected + "
                            f"{explicit_unacc} unaccounted) do not add up to delivered ({delivered_qty})."
                        ),
                        (
                            f"संख्या ({accepted_qty} सही + {rework_qty} सुधार + {rejected_qty} रिजेक्ट + "
                            f"{explicit_unacc} कम) कुल डिलीवर ({delivered_qty}) से मेल नहीं खाती।"
                        ),
                        (
                            f"எண்ணிக்கைகள் ({accepted_qty} ஓகே + {rework_qty} திருத்தம் + {rejected_qty} நிராகரிப்பு + "
                            f"{explicit_unacc} குறைவு) மொத்த டெலிவரி ({delivered_qty}) உடன் பொருந்தவில்லை."
                        ),
                    ),
                )
            delivery_op = DeliveryClassifiedOp(
                delivered_qty=delivered_qty,
                accepted_qty=accepted_qty,
                rework_qty=rework_qty,
                rejected_qty=rejected_qty,
                unaccounted_qty=remainder,
            )
            non_delivery_text = _strip_matched_spans(
                canonical_text, [deliv_m, acc_m, rew_m, rej_m, unacc_m]
            )
        elif deliv_m and not acc_m:
            return (
                "clarify",
                [],
                ["accepted_qty"],
                [],
                _localized_text(
                    locale,
                    "How many pieces were accepted, rework, or rejected out of the delivered batch?",
                    "डिलीवर किए गए काम में कितने पीस सही (स्वीकृत), सुधार या रिजेक्ट हुए?",
                    "டெலிவரி செய்ததில் எத்தனை ஓகே, திருத்தம் அல்லது நிராகரிப்பு ஆனது?",
                ),
            )
        elif acc_m and not deliv_m:
            acc_only_qty = _parse_int_token(acc_m.group(1))
            if any(tok in lowered for tok in ("additional", "more", "extra", "aur")):
                return (
                    "clarify",
                    [],
                    ["delivered_qty"],
                    ["accepted_mode"],
                    _localized_text(
                        locale,
                        (
                            f"You mentioned {acc_only_qty} additional accepted. Confirm total delivered & "
                            "accepted counts or use the delivery Correct flow so pieces are not double-counted."
                        ),
                        (
                            f"आपने {acc_only_qty} अतिरिक्त स्वीकृत बताए। दोबारा गिनती से बचने के लिए कुल "
                            "डिलीवरी व स्वीकृत संख्या की पुष्टि करें।"
                        ),
                        (
                            f"கூடுதலாக {acc_only_qty} ஏற்றுக்கொள்ளப்பட்டதைச் சொன்னீர்கள். இரட்டைப் பதிவு "
                            "தவிர்க்க மொத்த டெலிவரி மற்றும் ஏற்ற எண்ணிக்கையை உறுதிப்படுத்தவும்."
                        ),
                    ),
                )
            return (
                "clarify",
                [],
                ["delivered_qty"],
                ["accepted_mode"],
                _localized_text(
                    locale,
                    f"Does {acc_only_qty} accepted mean the total accepted out of a delivery, or {acc_only_qty} additional accepted?",
                    f"क्या {acc_only_qty} स्वीकार होने का मतलब डिलीवरी में से कुल स्वीकार संख्या है, या {acc_only_qty} और अतिरिक्त स्वीकार हुए हैं?",
                    f"{acc_only_qty} ஏற்றுக்கொண்டது என்பது டெலிவரியில் மொத்த ஏற்ற எண்ணிக்கையா, அல்லது கூடுதலாக {acc_only_qty} ஏற்றுக்கொள்ளப்பட்டதா?",
                ),
            )

    # 3. Progress and/or Expense (supports atomic `bundle`)
    progress_op: ProgressAddedOp | None = None
    expense_op: ExpenseRecordedOp | None = None

    progress_cues = (
        "complete",
        "completed",
        "bana",
        "banayi",
        "taiyar",
        "tayyar",
        "ho gayi",
        "mudichiten",
        "finished",
        "done",
        "ready",
        "kaam kiya",
    )
    if any(tok in lowered for tok in progress_cues):
        prog_match = re.search(
            rf"(\d[\d,]*(?:\.\d+)?)\s*(?:{_UNIT_KEYS_PATTERN})?\s*(?:bhi\s*)?"
            r"(?:complete|completed|ho\s*gayi|taiyar|tayyar|banayi|mudichiten|finished|done|ready|kaam\s*kiya)",
            canonical_text,
            re.IGNORECASE,
        )
        if prog_match is None:
            prog_match = re.search(
                r"(?:completed?|taiyar|tayyar|mudichiten|finished)\s*(\d[\d,]*(?:\.\d+)?)",
                canonical_text,
                re.IGNORECASE,
            )
        if prog_match is None:
            prog_match = re.search(
                rf"(\d[\d,]*(?:\.\d+)?)\s*(?:{_UNIT_KEYS_PATTERN})\b",
                canonical_text,
                re.IGNORECASE,
            )
        if prog_match:
            qty = _parse_int_token(prog_match.group(1))
            is_cumulative = any(
                re.search(rf"\b{re.escape(cue)}\b", lowered)
                for cue in ("total", "so far", "ab tak", "kul", "motham", "till now", "overall")
            )
            is_delta = any(
                re.search(rf"\b{re.escape(cue)}\b", lowered)
                for cue in ("aaj", "today", "baaki", "remaining", "aur", "more", "bhi", "indru", "meethi")
            )
            if (not is_cumulative and not is_delta) or (is_cumulative and is_delta):
                uncertain_fields.append("progress_mode")
                clarify_prompt = _localized_text(
                    locale,
                    f"Are {qty} newly completed today or your total completed so far?",
                    f"क्या {qty} आज का नया काम है या अब तक का कुल पूरा काम है?",
                    f"{qty} என்பது இன்று முடித்ததா அல்லது இதுவரை முடித்த மொத்த எண்ணிக்கையா?",
                )
            progress_op = ProgressAddedOp(
                mode="cumulative_snapshot" if (is_cumulative and not is_delta) else "delta",
                quantity=qty,
            )

    expense_cues = (
        "kharch",
        "kharcha",
        "spent",
        "expense",
        "cost",
        "dhaga",
        "dhage",
        "thread",
        "needle",
        "needles",
        "sui",
        "nool",
        "selavu",
        "travel",
        "auto",
        "fare",
        "kiraya",
    )
    if any(tok in lowered for tok in expense_cues):
        # Match amount tied to currency or expense keywords (never stealing progress quantity)
        exp_specific = re.search(
            r"(?:spent|kharch(?:a)?\s*(?:hue|kiya)?|selavu|for\s*thread|dhage\s*(?:par|ke\s*liye)|nool)\D{0,15}(\d[\d,]*(?:\.\d+)?)|"
            r"(?:₹|rs\.?|inr)\s*(\d[\d,]*(?:\.\d+)?)|"
            r"(\d[\d,]*(?:\.\d+)?)\s*(?:rupaye|rupees|rupee|rs\.?|rubai)\b",
            canonical_text,
            re.IGNORECASE,
        )
        raw_exp: str | None = None
        if exp_specific:
            raw_exp = exp_specific.group(1) or exp_specific.group(2) or exp_specific.group(3)
        elif progress_op is None:
            fallback_exp = re.search(r"(\d[\d,]*(?:\.\d+)?)", canonical_text)
            if fallback_exp:
                raw_exp = fallback_exp.group(1)

        if raw_exp:
            if any(t in lowered for t in ("dhag", "thread", "nool")):
                exp_note: str | None = "dhaga/thread"
            elif any(t in lowered for t in ("sui", "needle")):
                exp_note = "needles"
            elif any(t in lowered for t in ("travel", "auto", "fare", "kiraya")):
                exp_note = "travel"
            else:
                exp_note = None
            expense_op = ExpenseRecordedOp(
                amount_paise=_parse_paise_token(raw_exp),
                note=exp_note,
            )
        elif progress_op is None:
            return (
                "clarify",
                [],
                ["amount_paise"],
                [],
                _localized_text(
                    locale,
                    "How many rupees were spent on this expense?",
                    "इस खर्च में कितने रुपये लगे?",
                    "இந்தச் செலவு எத்தனை ரூபாய்?",
                ),
            )

    # 4. Payment received (`record_payment`, standalone or bundled with delivery/progress/expense)
    saw_payment_cue, payment_op = _extract_payment_received_op(non_delivery_text, lowered)

    combined_ops: list[ConfirmedOperation] = [
        op for op in (progress_op, delivery_op, payment_op, expense_op) if op is not None
    ]
    if len(combined_ops) > 1:
        return "bundle", combined_ops, [], uncertain_fields, clarify_prompt
    if delivery_op is not None:
        return "record_delivery", [delivery_op], [], [], None
    if progress_op is not None:
        return "update_progress", [progress_op], [], uncertain_fields, clarify_prompt
    if expense_op is not None:
        return "record_expense", [expense_op], [], [], None
    if payment_op is not None:
        return "record_payment", [payment_op], [], [], None
    if saw_payment_cue:
        return (
            "clarify",
            [],
            ["amount_paise"],
            [],
            _localized_text(
                locale,
                "How many rupees did you receive?",
                "आपको कितने रुपये मिले?",
                "உங்களுக்கு எத்தனை ரூபாய் கிடைத்தது?",
            ),
        )

    # 5. Work time recorded
    if any(
        tok in lowered
        for tok in ("hour", "hours", "hr", "hrs", "ghanta", "ghante", "minute", "minutes", "min", "mins")
    ):
        hr_m = re.search(
            r"(\d[\d,]*(?:\.\d+)?)\s*(?:hours?|hrs?|ghanta|ghante)\b",
            canonical_text,
            re.IGNORECASE,
        )
        min_m = re.search(
            r"(\d[\d,]*)\s*(?:minutes?|mins?|min)\b",
            canonical_text,
            re.IGNORECASE,
        )
        mins = 0
        if hr_m:
            hours_dec = Decimal(hr_m.group(1).replace(",", ""))
            mins += int((hours_dec * 60).to_integral_value())
        if min_m:
            mins += _parse_int_token(min_m.group(1))
        if mins >= 1:
            return "record_work_time", [WorkTimeRecordedOp(duration_minutes=mins)], [], [], None

    # 6. Discrepancy noted
    if any(
        tok in lowered
        for tok in (
            "discrepancy",
            "cut",
            "kaat",
            "shortfall",
            "kam diye",
            "kam diya",
            "kam lag",
            "fark",
            "farak",
            "mismatch",
        )
    ):
        amt_m = re.search(
            r"(?:₹|rs\.?|inr)\s*(\d[\d,]*(?:\.\d+)?)|"
            r"(\d[\d,]*(?:\.\d+)?)\s*(?:rupaye|rupees|rupee|rs\.?|rubai)?",
            canonical_text,
            re.IGNORECASE,
        )
        amt = None
        if amt_m:
            raw_disc = amt_m.group(1) or amt_m.group(2)
            if raw_disc:
                amt = _parse_paise_token(raw_disc)
        return (
            "note_discrepancy",
            [DiscrepancyNotedOp(amount_paise=amt, note=original_text.strip())],
            [],
            [],
            None,
        )

    return (
        "clarify",
        [],
        missing_fields,
        [],
        _localized_text(
            locale,
            "Could not understand the work or payment details. Please rephrase or use touch entry.",
            "काम या पैसे की जानकारी स्पष्ट समझ नहीं आई। कृपया दोबारा बोलें या टच फॉर्म का उपयोग करें।",
            "வேலை அல்லது பண விவரம் தெளிவாகப் புரியவில்லை. தயவுசெய்து மீண்டும் சொல்லவும் அல்லது டச் படிவத்தைப் பயன்படுத்தவும்.",
        ),
    )


def _format_summary_answer(
    locale: str, ws_summary: Any
) -> LocalizedTextDTO:
    """Format server workspace period summary strictly in the requested locale."""
    ps = ws_summary.period_summary
    outstanding = ws_summary.as_of_standing.total_outstanding_paise

    if ps.effective_hourly_paise is not None:
        hourly_en = f"Effective hourly: {format_inr_paise(ps.effective_hourly_paise)}/hr."
        hourly_hi = f"प्रति घंटा कमाई: {format_inr_paise(ps.effective_hourly_paise)}/घंटा।"
        hourly_ta = f"மணி நேர வருமானம்: {format_inr_paise(ps.effective_hourly_paise)}/மணி."
        hourly_kn = f"ಪ್ರತಿ ಗಂಟೆ ಗಳಿಕೆ: {format_inr_paise(ps.effective_hourly_paise)}/ಗಂಟೆ."
    else:
        hourly_en = "Working hours not recorded."
        hourly_hi = "काम के घंटे दर्ज नहीं हैं।"
        hourly_ta = "வேலை நேரம் பதிவு செய்யப்படவில்லை."
        hourly_kn = "ಕೆಲಸದ ಗಂಟೆಗಳು ದಾಖಲಾಗಿಲ್ಲ."

    en_text = (
        f"Accepted gross: {format_inr_paise(ps.accepted_gross_paise)}, "
        f"Expenses: {format_inr_paise(ps.expenses_paise)}, "
        f"Net earned: {format_inr_paise(ps.net_earned_paise)}, "
        f"Net cash: {format_inr_paise(ps.net_cash_paise)}. "
        f"Total outstanding: {format_inr_paise(outstanding)}. {hourly_en}"
    )
    hi_text = (
        f"स्वीकृत काम: {format_inr_paise(ps.accepted_gross_paise)}, "
        f"खर्च: {format_inr_paise(ps.expenses_paise)}, "
        f"शुद्ध कमाई: {format_inr_paise(ps.net_earned_paise)}, "
        f"शुद्ध नकद: {format_inr_paise(ps.net_cash_paise)}। "
        f"कुल बकाया: {format_inr_paise(outstanding)}। {hourly_hi}"
    )
    ta_text = (
        f"ஏற்றுக்கொண்ட வேலை: {format_inr_paise(ps.accepted_gross_paise)}, "
        f"செலவு: {format_inr_paise(ps.expenses_paise)}, "
        f"நிகர வருமானம்: {format_inr_paise(ps.net_earned_paise)}, "
        f"நிகர பணம்: {format_inr_paise(ps.net_cash_paise)}. "
        f"மொத்த பாக்கி: {format_inr_paise(outstanding)}. {hourly_ta}"
    )
    kn_text = (
        f"ಸ್ವೀಕರಿಸಿದ ಕೆಲಸ: {format_inr_paise(ps.accepted_gross_paise)}, "
        f"ಖರ್ಚು: {format_inr_paise(ps.expenses_paise)}, "
        f"ನಿವ್ವಳ ಗಳಿಕೆ: {format_inr_paise(ps.net_earned_paise)}, "
        f"ನಿವ್ವಳ ನಗದು: {format_inr_paise(ps.net_cash_paise)}. "
        f"ಒಟ್ಟು ಬಾಕಿ: {format_inr_paise(outstanding)}. {hourly_kn}"
    )
    return _localized_text(locale, en_text, hi_text, ta_text, kn_text=kn_text)


def _format_balance_answer(locale: str, summary_dto: OrderReconciliationSummary) -> LocalizedTextDTO:
    """Format server order pending work and pending payment reconciliation in the requested locale."""
    en_text = (
        f"According to your records: {summary_dto.completed_qty} of {summary_dto.assigned_qty} completed "
        f"({summary_dto.remaining_to_complete_qty} pending work; {summary_dto.rework_qty} rework); "
        f"accepted gross {format_inr_paise(summary_dto.accepted_gross_paise)}, "
        f"received {format_inr_paise(summary_dto.net_received_paise)}, "
        f"outstanding balance {format_inr_paise(summary_dto.outstanding_paise)}."
    )
    hi_text = (
        f"आपके रिकॉर्ड के अनुसार: {summary_dto.assigned_qty} में से {summary_dto.completed_qty} पूरा "
        f"({summary_dto.remaining_to_complete_qty} काम बाकी; {summary_dto.rework_qty} सुधार); "
        f"स्वीकृत काम {format_inr_paise(summary_dto.accepted_gross_paise)}, "
        f"प्राप्त {format_inr_paise(summary_dto.net_received_paise)}, "
        f"बकाया {format_inr_paise(summary_dto.outstanding_paise)}।"
    )
    ta_text = (
        f"உங்கள் பதிவின்படி: {summary_dto.assigned_qty}-ல் {summary_dto.completed_qty} முடிந்தது "
        f"({summary_dto.remaining_to_complete_qty} மீதி வேலை; {summary_dto.rework_qty} திருத்தம்); "
        f"ஏற்றுக்கொண்ட வேலை {format_inr_paise(summary_dto.accepted_gross_paise)}, "
        f"பெற்ற தொகை {format_inr_paise(summary_dto.net_received_paise)}, "
        f"பாக்கி தொகை {format_inr_paise(summary_dto.outstanding_paise)}."
    )
    kn_text = (
        f"ನಿಮ್ಮ ದಾಖಲೆಯ ಪ್ರಕಾರ: {summary_dto.assigned_qty} ರಲ್ಲಿ {summary_dto.completed_qty} ಪೂರ್ಣವಾಗಿದೆ "
        f"({summary_dto.remaining_to_complete_qty} ಬಾಕಿ ಕೆಲಸ; {summary_dto.rework_qty} ತಿದ್ದುಪಡಿ); "
        f"ಸ್ವೀಕರಿಸಿದ ಕೆಲಸ {format_inr_paise(summary_dto.accepted_gross_paise)}, "
        f"ಪಡೆದದ್ದು {format_inr_paise(summary_dto.net_received_paise)}, "
        f"ಬಾಕಿ ಹಣ {format_inr_paise(summary_dto.outstanding_paise)}."
    )
    return _localized_text(locale, en_text, hi_text, ta_text, kn_text=kn_text)


def parse_voice_draft(
    db_path: str | Path,
    req: VoiceParseRequest,
    clock: Clock,
) -> VoiceParseResponse:
    """Parse an EN/HI/TA transcript into a non-mutating draft or live ledger query answer."""
    from app.services.ledger import (
        _build_candidate_orders,
        _build_order_summary_dto,
        _compute_workspace_summary_with_conn,
        _fetch_order_events,
        _load_active_orders,
        _preview_projected_summary,
        _require_workspace,
    )

    original_text = req.transcript.strip()
    locale = req.locale
    normalized_text = _normalize_utterance(original_text)
    canonical_text = _to_canonical_matching_text(normalized_text)
    cmd_text = _strip_command_punct(canonical_text)

    from app.services.profiles import get_active_profile_with_conn

    conn = get_connection(db_path)
    try:
        _require_workspace(conn, req.workspace_id)
        today_ist = clock.today_ist()
        active_orders = _load_active_orders(conn, req.workspace_id)
        active_profile = get_active_profile_with_conn(conn, req.workspace_id)

        # 1. Explicit cancel / confirm / strict uncertainty-safe assent
        if not cmd_text or cmd_text in _UNCERTAIN_ASSENT_PHRASES:
            preserved_ops = (
                list(req.current_draft.get("operations", []))
                if isinstance(req.current_draft, dict)
                and isinstance(req.current_draft.get("operations"), list)
                else []
            )
            return VoiceParseResponse(
                intent="clarify",
                locale=locale,
                resolved_order_id=req.active_order_id,
                operations=preserved_ops,
                clarification_prompt=_localized_text(
                    locale,
                    "Please say 'Yes, confirm' or tap Confirm to save.",
                    "कृपया पक्का करने के लिए 'हाँ, सेव करो' बोलें या Confirm दबाएँ।",
                    "சேமிக்க 'ஆமாம், கன்ஃபர்ம்' எனச் சொல்லவும் அல்லது Confirm தட்டவும்.",
                ),
                requires_confirmation=True,
            )

        if cmd_text in _CANCEL_PHRASES:
            return VoiceParseResponse(
                intent="cancel",
                locale=locale,
                workflow_stage="cancelled",
                resolved_order_id=req.active_order_id,
                requires_confirmation=False,
            )

        if cmd_text in _CONFIRM_PHRASES:
            return VoiceParseResponse(
                intent="confirm",
                locale=locale,
                workflow_stage="confirmed",
                resolved_order_id=req.active_order_id,
                requires_confirmation=False,
            )

        # 1b. Pending structured clarification follow-up from `conversation_context`
        req_ctx = req.conversation_context or {}
        pending_clarif_ctx = req_ctx.get("clarification_context")
        if isinstance(pending_clarif_ctx, dict) and pending_clarif_ctx.get("ambiguity_kind"):
            clarif_resp = resolve_clarification_reply(
                conn=conn,
                workspace_id=req.workspace_id,
                clarification_ctx=pending_clarif_ctx,
                reply_text=canonical_text,
                locale=locale,
                active_orders=active_orders,
                active_order_id=req.active_order_id,
                today_ist=today_ist,
                preview_fn=_preview_projected_summary,
                build_order_summary_fn=_build_create_order_summary,
                build_candidates_fn=_build_candidate_orders,
                clock_wrapper=ClockWrapper(today_ist),
                fetch_order_events_fn=_fetch_order_events,
            )
            if clarif_resp is not None:
                return clarif_resp
            if (
                pending_clarif_ctx.get("ambiguity_kind") == "unclear_unit"
                and pending_clarif_ctx.get("original_text")
            ):
                orig_clarif = str(pending_clarif_ctx["original_text"])
                unk_u = str(pending_clarif_ctx.get("unknown_unit") or "")
                chosen_u = canonical_text.strip().lower()
                replaced = (
                    re.sub(rf"\b{re.escape(unk_u)}\b", chosen_u, orig_clarif, flags=re.IGNORECASE)
                    if unk_u
                    else f"{orig_clarif} {chosen_u}"
                )
                original_text = replaced
                normalized_text = _normalize_utterance(original_text)
                canonical_text = _to_canonical_matching_text(normalized_text)

        # 2. Active draft self-correction (F11) or pending clarification follow-up
        draft_followup = _handle_draft_followup_or_correction(
            conn, req, canonical_text, today_ist
        )
        if draft_followup is not None:
            return draft_followup

        # Collapse mid-sentence self-correction when no prior draft is open (`100 nahi, 120 jodi`)
        work_text = _SELF_CORRECTION_PAIR_RE.sub(
            lambda m: f"{m.group(2)}{(' ' + m.group(3)) if m.group(3) else ''}",
            canonical_text,
        )
        lowered = work_text.lower()

        nav_resp = _detect_navigation_command(lowered, original_text, locale)
        if nav_resp is not None:
            return nav_resp

        # 2b. Required semantic ambiguity detection (e.g. "I got 30,000 for 10 pairs", "15 returned", mixed/unclear units)
        if not any(tok in lowered for tok in ("balance", "baaki", "summary", "kamaya", "earnings")):
            ambig_resp = detect_ambiguous_initial_intent(
                canonical_text=work_text,
                original_text=original_text,
                locale=locale,
                extract_unit_fn=_extract_unit,
                extract_contractor_fn=_extract_contractor_alias,
                extract_work_type_fn=_extract_work_type,
                active_orders=active_orders,
            )
            if ambig_resp is not None:
                return ambig_resp

        # 3. Unsupported explicit split-rate / rate amendment
        if any(
            tok in lowered
            for tok in (
                "rate change",
                "new rate",
                "alag rate",
                "rate badal",
                "change rate",
                "split rate",
                "different rate",
                "puthu rate",
            )
        ):
            return VoiceParseResponse(
                intent="unsupported",
                locale=locale,
                clarification_prompt=_localized_text(
                    locale,
                    "Mid-order rate splits are not supported; please create a new batch order for a new rate.",
                    "चलते ऑर्डर में दर बदलना समर्थित नहीं है; नई दर के लिए नया ऑर्डर बनाएँ।",
                    "நடப்பில் உள்ள ஆர்டரில் விலையை மாற்ற முடியாது; புதிய விலைக்கு புதிய ஆர்டர் உருவாக்கவும்.",
                ),
                requires_confirmation=False,
            )

        # 4. Query summary (`query_summary`)
        if any(
            phrase in lowered
            for phrase in (
                "kitna kamaya",
                "kamayi",
                "kamai",
                "how much did i earn",
                "how much earned",
                "total earnings",
                "earnings",
                "summary",
                "mera hisab",
                "eshtu galiside",
                "nanna galike",
                "indina lekka",
            )
        ):
            if any(re.search(rf"\b{t}\b", lowered) for t in ("aaj", "today", "indru", "indu")):
                period = "today"
            elif any(re.search(rf"\b{t}\b", lowered) for t in ("mahine", "mahina", "month", "tingalu")):
                period = "this_month"
            else:
                period = "all"
            ws_summary = _compute_workspace_summary_with_conn(
                conn, req.workspace_id, period, None, None, clock
            )
            return VoiceParseResponse(
                intent="query_summary",
                locale=locale,
                query_answer=QueryAnswerDTO(
                    query_kind="query_summary",
                    localized_text=_format_summary_answer(locale, ws_summary),
                    workspace_summary=ws_summary,
                ),
                requires_confirmation=False,
            )

        # 5. Query balance (`query_balance`) — covers both pending work and pending payment
        balance_phrases = (
            "paisa baaki",
            "kaam baaki",
            "kitna baaki",
            "kitna kaam baaki",
            "pending work",
            "work pending",
            "kelasa baaki",
            "duddu baaki",
            "eshtu baaki",
            "baaki evvalavu",
            "evvalavu baaki",
            "evvalavu paaki",
            "evvalavu velai baaki",
            "paaki ullathu",
            "baaki ullathu",
            "balance",
            "kitna lena",
            "how much due",
            "how much pending",
            "baaki paisa",
            "kaasu baaki",
            "kaasu paaki",
        )
        is_balance_query = (
            any(phrase in lowered for phrase in balance_phrases)
            or (
                ("baaki" in lowered or "paaki" in lowered)
                and "pending" not in lowered
                and not _UNIT_TOKEN_RE.search(lowered)
                and not any(tok in lowered for tok in ("complete", "ho gayi", "mudichiten", "taiyar"))
            )
            or (
                "pending" in lowered
                and not any(
                    tok in lowered
                    for tok in ("complete", "completed", "ho gayi", "mudichiten", "taiyar", "banayi")
                )
            )
        )
        if is_balance_query and not any(
            tok in lowered for tok in ("complete", "completed", "ho gayi", "mudichiten")
        ):
            target_order, candidates = _resolve_target_order(
                conn, req, active_orders, work_text, original_text
            )
            if target_order is None:
                if candidates:
                    return VoiceParseResponse(
                        intent="clarify",
                        locale=locale,
                        candidate_orders=_build_candidate_orders(candidates),
                        missing_fields=["order_id"],
                        clarification_prompt=_localized_text(
                            locale,
                            "Multiple active orders exist. Which order do you want to check?",
                            "एक से ज़्यादा चालू ऑर्डर हैं। आप किस ऑर्डर का हिसाब देखना चाहते हैं?",
                            "ஒன்றுக்கு மேற்பட்ட ஆர்டர்கள் உள்ளன. எந்த ஆர்டரின் கணக்கைப் பார்க்க வேண்டும்?",
                            kn_text="ಒಂದಕ್ಕಿಂತ ಹೆಚ್ಚು ಕೆಲಸದ ಬ್ಯಾಚ್‌ಗಳಿವೆ. ನೀವು ಯಾವ ಬ್ಯಾಚ್ ವಿವರ ನೋಡಬೇಕು?",
                        ),
                        requires_confirmation=False,
                    )
                return VoiceParseResponse(
                    intent="clarify",
                    locale=locale,
                    missing_fields=["order_id"],
                    clarification_prompt=_localized_text(
                        locale,
                        "No active order found in this passbook yet.",
                        "इस पासबुक में अभी कोई चालू ऑर्डर नहीं है।",
                        "இந்த பாஸ்புக்கில் இன்னும் செயலில் உள்ள ஆர்டர் இல்லை.",
                        kn_text="ಈ ಪಾಸ್‌ಬುಕ್‌ನಲ್ಲಿ ಇನ್ನೂ ಯಾವುದೇ ಸಕ್ರಿಯ ಬ್ಯಾಚ್ ಇಲ್ಲ.",
                    ),
                    requires_confirmation=False,
                )

            eff_events = _fetch_order_events(conn, str(target_order["id"]), effective_only=True)
            summary_dict, flag_dicts = compute_order_reconciliation(
                target_order, eff_events, today_ist
            )
            summary_dto, flag_dtos = _build_order_summary_dto(
                target_order, summary_dict, flag_dicts
            )
            return VoiceParseResponse(
                intent="query_balance",
                locale=locale,
                resolved_order_id=str(target_order["id"]),
                expected_order_version=int(target_order["version"]),
                query_answer=QueryAnswerDTO(
                    query_kind="query_balance",
                    order_id=str(target_order["id"]),
                    localized_text=_format_balance_answer(locale, summary_dto),
                    order_summary=summary_dto,
                    flags=flag_dtos,
                ),
                requires_confirmation=False,
            )

        # 6. Order creation detection (`create_order`)
        is_existing_action = any(
            tok in lowered
            for tok in (
                "complete",
                "completed",
                "taiyar",
                "mudichiten",
                "delivered",
                "de di",
                "de diye",
                "koduthen",
                "accepted",
                "rework",
                "sudhar",
                "thirutham",
                "kharch",
                "kharcha",
                "spent",
                "expense",
                "selavu",
                "dhaga",
                "dhage",
                "nool",
                "refund",
                "wapas diya",
                "wapas kiye",
                "advance",
                "payment",
            )
        )
        has_create_cue = (
            any(
                tok in lowered
                for tok in (
                    "new order",
                    "puthu order",
                    "order",
                    "kaam mila",
                    "kaam mili",
                    "velai vandhadhu",
                    "mili",
                    "mila",
                    "prati",
                    "per pair",
                    "per piece",
                    "per dozen",
                    "per bundle",
                    "oru jodi",
                    "ek jodi",
                    "for total",
                    "kul ",
                    "motham ",
                )
            )
            or _UNIT_TOKEN_RE.search(lowered) is not None
        )
        if has_create_cue and not is_existing_action:
            parsed_op, missing_fields, uncertain_fields, clarify_prompt, preference_applied = _parse_order_created_op(
                work_text, original_text, today_ist, locale, active_profile=active_profile
            )
            if isinstance(parsed_op, dict):
                include_rate = "unit_rate_paise" in missing_fields and parsed_op.get("quantity") is not None
                return VoiceParseResponse(
                    intent="clarify",
                    locale=locale,
                    workflow_stage="needs_clarification",
                    operations=[parsed_op],
                    missing_fields=missing_fields,
                    uncertain_fields=uncertain_fields,
                    clarification_prompt=clarify_prompt,
                    clarification_context={
                        "ambiguity_kind": "missing_order_fields",
                        "missing_fields": missing_fields,
                        "partial_op": parsed_op,
                    },
                    requires_confirmation=True,
                    preference_applied=preference_applied,
                    suggested_quick_replies=_quick_confirm_chips(locale, include_rate_chips=include_rate),
                )
            assert isinstance(parsed_op, OrderCreatedOp)
            if re.search(
                r"\b(?:lagbhag|kareeb|karib|approx(?:imately)?|around|roughly|sumar|kittathatta)\b",
                lowered,
                re.IGNORECASE,
            ):
                uncertain_fields = list(dict.fromkeys([*uncertain_fields, "quantity_or_amount"]))
                clarify_prompt = clarify_prompt or _localized_text(
                    locale,
                    "You mentioned an approximate number. Please confirm the exact piece count and rate.",
                    "आपने लगभग संख्या बोली है। कृपया सटीक पीस गिनती और दर की पुष्टि करें।",
                    "நீங்கள் தோராயமான எண்ணைச் சொன்னீர்கள். சரியான எண்ணிக்கை மற்றும் விலையை உறுதிப்படுத்தவும்.",
                )
            preview_summary = _build_create_order_summary(
                parsed_op.quantity,
                parsed_op.unit_rate_paise,
                parsed_op.unit,
                parsed_op.payment_due_date_ist,
                today_ist,
            )
            sig = compute_draft_signature([parsed_op], None, None)
            facts = build_read_back_facts(
                locale=locale,
                operations=[parsed_op],
                target_order=None,
                projected_summary=preview_summary,
                draft_signature=sig,
            )
            if clarify_prompt is None:
                rate_fmt = format_inr_paise(parsed_op.unit_rate_paise)
                ctr_suffix = f" ({parsed_op.contractor_alias})" if parsed_op.contractor_alias else ""
                bal_txt = facts["resulting_balance_display"]
                clarify_prompt = _build_confirm_prompt(
                    locale,
                    f"{parsed_op.quantity} {parsed_op.unit}s {parsed_op.work_type} at {rate_fmt}/{parsed_op.unit}{ctr_suffix} — {bal_txt}",
                    f"{parsed_op.quantity} {parsed_op.unit} {parsed_op.work_type} {rate_fmt}/{parsed_op.unit}{ctr_suffix} — {bal_txt}",
                    f"{parsed_op.quantity} {parsed_op.unit} {parsed_op.work_type} {rate_fmt}/{parsed_op.unit}{ctr_suffix} — {bal_txt}",
                    saved_pref_note=preference_applied,
                )
            return VoiceParseResponse(
                intent="clarify" if uncertain_fields else "create_order",
                locale=locale,
                workflow_stage="needs_clarification" if uncertain_fields else "ready_for_read_back",
                resolved_order_id=None,
                expected_order_version=None,
                operations=[parsed_op],
                projected_summary=preview_summary,
                missing_fields=missing_fields,
                uncertain_fields=uncertain_fields,
                clarification_prompt=clarify_prompt,
                read_back_facts=facts if not uncertain_fields else None,
                draft_signature=sig if not uncertain_fields else None,
                requires_confirmation=True,
                preference_applied=preference_applied,
                suggested_quick_replies=[] if uncertain_fields else _quick_confirm_chips(locale),
            )

        # 7. Off-topic / non-passbook chat check before generic clarify
        has_open_draft = isinstance(req.current_draft, dict) and bool(
            req.current_draft.get("operations")
        )
        preserved_open_ops = (
            list(req.current_draft.get("operations", []))
            if has_open_draft and isinstance(req.current_draft, dict)
            else []
        )

        if any(tok in lowered for tok in _OFF_TOPIC_TOKENS) and not re.search(r"\d", work_text):
            if has_open_draft:
                return VoiceParseResponse(
                    intent="clarify",
                    locale=locale,
                    resolved_order_id=req.active_order_id,
                    operations=preserved_open_ops,
                    clarification_prompt=_localized_text(
                        locale,
                        "That sounds unrelated to your open draft. Tap Confirm to save it, Correct to edit, or Cancel.",
                        "यह बात आपके खुले ड्राफ़्ट से अलग लगती है। सेव करने के लिए Confirm, बदलने के लिए Correct, या रद्द करने के लिए Cancel दबाएँ।",
                        "இது திறந்த வரைவுடன் தொடர்பில்லாததாகத் தெரிகிறது. சேமிக்க Confirm அல்லது மாற்ற Correct தட்டவும்.",
                    ),
                    requires_confirmation=True,
                )
            return VoiceParseResponse(
                intent="unsupported",
                locale=locale,
                clarification_prompt=_localized_text(
                    locale,
                    "This passbook only records piecework orders, progress, deliveries, payments, and expenses.",
                    "यह पासबुक केवल काम के ऑर्डर, प्रगति, डिलीवरी, भुगतान और खर्च दर्ज करती है।",
                    "இந்த பாஸ்புக் வேலை ஆர்டர், முன்னேற்றம், டெலிவரி, பணம் மற்றும் செலவுகளை மட்டுமே பதிவு செய்யும்.",
                ),
                requires_confirmation=False,
            )

        # 8. Existing-order operations (supports atomic bundles)
        intent, operations, missing_fields, uncertain_fields, clarify_prompt = _parse_existing_order_ops(
            work_text, original_text, locale
        )
        if not operations:
            if "accepted_mode" in uncertain_fields:
                acc_m = re.search(r"(\d[\d,]*)", work_text)
                acc_val = int(acc_m.group(1).replace(",", "")) if acc_m else 0
                inferred_wt = _extract_work_type(work_text)
                inferred_ctr = _extract_contractor_alias(original_text) or _extract_contractor_alias(work_text)
                cand_order = None
                if len(active_orders) == 1:
                    cand_order = active_orders[0]
                elif req.active_order_id:
                    cand_order = next((o for o in active_orders if str(o["id"]) == req.active_order_id), None)
                return detect_accepted_only_ambiguity(
                    canonical_text=work_text,
                    original_text=original_text,
                    locale=locale,
                    accepted_qty=acc_val,
                    unit=_extract_unit(work_text),
                    contractor_alias=inferred_ctr,
                    work_type=inferred_wt,
                    resolved_order=cand_order,
                )

            return VoiceParseResponse(
                intent="clarify",
                locale=locale,
                workflow_stage="needs_clarification",
                resolved_order_id=req.active_order_id if has_open_draft else None,
                operations=preserved_open_ops if has_open_draft else [],
                missing_fields=missing_fields,
                uncertain_fields=uncertain_fields,
                clarification_prompt=clarify_prompt,
                requires_confirmation=True,
            )

        # Hedge words (`lagbhag`, `kareeb`, `approx`, `around`) prevent blind numeric confirmation
        if re.search(
            r"\b(?:lagbhag|kareeb|karib|approx(?:imately)?|around|roughly|sumar|kittathatta)\b",
            lowered,
            re.IGNORECASE,
        ):
            return VoiceParseResponse(
                intent="clarify",
                locale=locale,
                workflow_stage="needs_clarification",
                resolved_order_id=req.active_order_id,
                operations=operations,
                uncertain_fields=["quantity_or_amount"],
                clarification_prompt=_localized_text(
                    locale,
                    "You mentioned an approximate number. Please confirm the exact piece count or rupee amount.",
                    "आपने लगभग संख्या बोली है। कृपया सटीक पीस गिनती या रुपये की पुष्टि करें।",
                    "நீங்கள் தோராயமான எண்ணைச் சொன்னீர்கள். சரியான எண்ணிக்கை அல்லது ரூபாயை உறுதிப்படுத்தவும்.",
                ),
                requires_confirmation=True,
            )

        # For unlabelled payments ("Got 1000") across multiple batches without explicit batch name, always disambiguate
        has_named_filter = (
            any(
                o.get("contractor_alias_snap")
                and re.search(rf"\b{re.escape(str(o['contractor_alias_snap']).strip().lower())}\b", lowered)
                for o in active_orders
            )
            or any(
                o.get("work_type")
                and str(o["work_type"]).strip().lower() != "piecework"
                and re.search(
                    rf"{_BOUNDARY_LEFT}{re.escape(str(o['work_type']).strip().lower())}{_BOUNDARY_RIGHT}",
                    lowered,
                )
                for o in active_orders
            )
            or (_extract_work_type(work_text) != "piecework")
        )
        if (
            intent == "record_payment"
            and len(active_orders) >= 2
            and not has_named_filter
            and not (req.conversation_context or {}).get("order_disambiguated")
        ):
            amt_txt = format_inr_paise(operations[0].amount_paise)  # type: ignore[union-attr]
            return VoiceParseResponse(
                intent="clarify",
                locale=locale,
                workflow_stage="needs_clarification",
                resolved_order_id=None,
                expected_order_version=None,
                candidate_orders=_build_candidate_orders(active_orders),
                operations=operations,
                missing_fields=["order_id"],
                uncertain_fields=["batch_allocation"],
                clarification_prompt=_localized_text(
                    locale,
                    f"Got {amt_txt} — which batch is this payment for, or is it a split / payment allocation?",
                    f"{amt_txt} मिले — यह भुगतान किस बैच के लिए है, या अलग-अलग बैच में बँटवारा है?",
                    f"{amt_txt} கிடைத்தது — இது எந்தத் தொகுதிக்கான பணம், அல்லது பிரித்துப் பகிர வேண்டுமா?",
                ),
                clarification_context={
                    "ambiguity_kind": "batch_selection",
                    "pending_operation": operations[0].model_dump(mode="json"),
                },
                clarification_options=[
                    ClarificationOptionDTO(
                        id="split_allocation",
                        label="Payment allocation across batches",
                        reply_text="Split allocation",
                    )
                ],
                requires_confirmation=True,
            )

        # Resolve target active order (`F14` preserves extracted `operations` when ambiguous)
        target_order, candidates = _resolve_target_order(
            conn, req, active_orders, work_text, original_text
        )
        if target_order is None:
            if candidates:
                return VoiceParseResponse(
                    intent="clarify",
                    locale=locale,
                    workflow_stage="needs_clarification",
                    resolved_order_id=None,
                    expected_order_version=None,
                    candidate_orders=_build_candidate_orders(candidates),
                    operations=operations,
                    missing_fields=["order_id"],
                    clarification_prompt=_localized_text(
                        locale,
                        "Multiple active orders match. Please choose which order to update.",
                        "एक से ज़्यादा चालू ऑर्डर हैं। कृपया चुनें कि किस ऑर्डर में जोड़ना है।",
                        "ஒன்றுக்கு மேற்பட்ட செயலில் உள்ள ஆர்டர்கள் உள்ளன. எந்த ஆர்டரைப் புதுப்பிக்க வேண்டும் எனத் தேர்ந்தெடுக்கவும்.",
                    ),
                    clarification_context={
                        "ambiguity_kind": "batch_selection",
                        "pending_operation": operations[0].model_dump(mode="json"),
                    },
                    requires_confirmation=True,
                )
            return VoiceParseResponse(
                intent="clarify",
                locale=locale,
                workflow_stage="needs_clarification",
                operations=operations,
                missing_fields=["order_id"],
                clarification_prompt=_localized_text(
                    locale,
                    "No active order exists yet. Please create an order first.",
                    "अभी कोई चालू ऑर्डर नहीं है। कृपया पहले नया ऑर्डर बनाएँ।",
                    "இன்னும் செயலில் உள்ள ஆர்டர் இல்லை. முதலில் புதிய ஆர்டர் உருவாக்கவும்.",
                ),
                requires_confirmation=True,
            )

        # Guard explicit unit mismatch without silent conversion (`ADR-004`)
        spoken_unit = _extract_unit(work_text)
        order_unit = str(target_order["unit"])
        if spoken_unit is not None and spoken_unit != order_unit:
            return VoiceParseResponse(
                intent="unsupported",
                locale=locale,
                workflow_stage="validation_failed",
                resolved_order_id=str(target_order["id"]),
                expected_order_version=int(target_order["version"]),
                operations=operations,
                clarification_prompt=_localized_text(
                    locale,
                    (
                        f"Unit mismatch: order uses '{order_unit}' but utterance used "
                        f"'{spoken_unit}'. Automatic conversion is disabled."
                    ),
                    (
                        f"इकाई अलग है: ऑर्डर '{order_unit}' में है, आपने '{spoken_unit}' बोला। "
                        "अपने आप बदलाव नहीं किया जाएगा।"
                    ),
                    (
                        f"அலகு பொருந்தவில்லை: ஆர்டர் '{order_unit}'-இல் உள்ளது, ஆனால் நீங்கள் '{spoken_unit}' என்றீர்கள். "
                        "தானியங்கி மாற்றம் செய்யப்படாது."
                    ),
                ),
                clarification_options=[
                    ClarificationOptionDTO(
                        id=order_unit,
                        label=f"Use order unit ({order_unit})",
                        reply_text=order_unit,
                    )
                ],
                requires_confirmation=False,
            )

        eff_events = _fetch_order_events(conn, str(target_order["id"]), effective_only=True)
        if uncertain_fields:
            return VoiceParseResponse(
                intent="clarify",
                locale=locale,
                workflow_stage="needs_clarification",
                resolved_order_id=str(target_order["id"]),
                expected_order_version=int(target_order["version"]),
                operations=operations,
                uncertain_fields=uncertain_fields,
                clarification_prompt=clarify_prompt
                or _localized_text(
                    locale,
                    "Please clarify whether this is today's delta or cumulative total.",
                    "कृपया स्पष्ट करें कि यह आज का काम है या अब तक का कुल काम।",
                    "இது இன்று செய்த வேலையா அல்லது இதுவரை செய்த மொத்த வேலையா எனத் தெளிவுபடுத்தவும்.",
                ),
                requires_confirmation=True,
            )

        try:
            projected_summary, warnings, unsupported_msg = _preview_projected_summary(
                target_order, eff_events, operations, clock
            )
        except ApiError as validation_exc:
            return VoiceParseResponse(
                intent="clarify",
                locale=locale,
                workflow_stage="validation_failed",
                resolved_order_id=str(target_order["id"]),
                expected_order_version=int(target_order["version"]),
                operations=[],
                uncertain_fields=["conflicting_quantities"],
                clarification_prompt=_localized_text(
                    locale,
                    validation_exc.message,
                    validation_exc.message,
                    validation_exc.message,
                ),
                requires_confirmation=True,
            )
        if unsupported_msg is not None:
            return VoiceParseResponse(
                intent="unsupported",
                locale=locale,
                workflow_stage="validation_failed",
                resolved_order_id=str(target_order["id"]),
                expected_order_version=int(target_order["version"]),
                operations=operations,
                warnings=warnings,
                clarification_prompt=_localized_text(
                    locale,
                    unsupported_msg,
                    "इस ऑर्डर में डिलीवरी पहले से दर्ज है; नया डिलीवरी इवेंट जोड़ने के बजाय सुधार (correct) फ्लो का उपयोग करें।",
                    "இந்த ஆர்டரில் ஏற்கனவே டெலிவரி பதிவு செய்யப்பட்டுள்ளது; திருத்தம் (correct) வழியைப் பயன்படுத்தவும்.",
                ),
                requires_confirmation=False,
            )

        sig = compute_draft_signature(
            operations,
            str(target_order["id"]),
            int(target_order["version"]),
        )
        facts = build_read_back_facts(
            locale=locale,
            operations=operations,
            target_order=target_order,
            projected_summary=projected_summary,
            draft_signature=sig,
        )
        summary_text = facts["read_back_text"]
        ready_prompt = _build_confirm_prompt(locale, summary_text, summary_text, summary_text)

        return VoiceParseResponse(
            intent=intent,  # type: ignore[arg-type]
            locale=locale,
            workflow_stage="ready_for_read_back",
            resolved_order_id=str(target_order["id"]),
            expected_order_version=int(target_order["version"]),
            operations=operations,
            projected_summary=projected_summary,
            clarification_prompt=ready_prompt,
            read_back_facts=facts,
            draft_signature=sig,
            warnings=warnings,
            requires_confirmation=True,
            suggested_quick_replies=_quick_confirm_chips(locale),
        )
    finally:
        conn.close()


__all__ = [
    "_normalize_utterance",
    "parse_voice_draft",
]
