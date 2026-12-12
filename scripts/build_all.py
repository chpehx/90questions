# -*- coding: utf-8 -*-
"""
Master builder & memory-retention pipeline for all 30 tickets (90 questions).
- Validates all ticket scripts, [ПАУЗА]/[БУМ] cues, and map pins
- Preserves existing cached story scene MP3s when text is unchanged
- Generates spoken Question Intro scenes (every question read aloud)
- Generates spoken Active-Recall Check + Mnemonic Lock-Unlock scenes
- Extracts persistent on-stage Memory Pinboard chips, comic speech bubbles, and 3-question Blitz Quizzes

Usage:
  python scripts/build_all.py --dry-run
  python scripts/build_all.py
"""
import argparse
import asyncio
import copy
import json
import random
import re
import sys
from pathlib import Path

import edge_tts

SCRIPTS_DIR = Path(__file__).resolve().parent
BASE_DIR = SCRIPTS_DIR.parent
AUDIO_DIR = BASE_DIR / "audio"
DATA_DIR = BASE_DIR / "data"
CACHE_PATH = DATA_DIR / "timings_cache_v3.json"
MAP_JS_PATH = BASE_DIR / "js" / "map2d.js"

if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

from tickets.batch_01_10 import BATCH_01_10
from tickets.batch_11_20 import BATCH_11_20
from tickets.batch_21_30 import BATCH_21_30
from tickets.mnemonics import MNEMONICS

VOICE_MAP = {
    "brian": ("en-US-BrianMultilingualNeural", "-5%"),
    "svetlana": ("ru-RU-SvetlanaNeural", "-4%"),
    "dmitry": ("ru-RU-DmitryNeural", "-5%"),
}

ANY_BRACKET_RE = re.compile(r"\[[^\]]+\]")

ROMAN_MAP = {
    "I": "первый", "II": "второй", "III": "третий", "IV": "четвёртый",
    "V": "пятый", "VI": "шестой", "VII": "седьмой", "VIII": "восьмой",
    "IX": "девятый", "X": "десятый", "XI": "одиннадцатый", "XII": "двенадцатый",
    "XIII": "тринадцатый", "XIV": "четырнадцатый", "XV": "пятнадцатый",
    "XVI": "шестнадцатый", "XVII": "семнадцатый", "XVIII": "восемнадцатый",
    "XIX": "девятнадцатый", "XX": "двадцатый", "XXI": "двадцать первый",
}

ROMAN_PREP = {
    "I": "первом", "II": "втором", "III": "третьем", "IV": "четвёртом",
    "V": "пятом", "VI": "шестом", "VII": "седьмом", "VIII": "восьмом",
    "IX": "девятом", "X": "десятом", "XI": "одиннадцатом", "XII": "двенадцатом",
    "XIII": "тринадцатом", "XIV": "четырнадцатом", "XV": "пятнадцатом",
    "XVI": "шестнадцатом", "XVII": "семнадцатом", "XVIII": "восемнадцатом",
    "XIX": "девятнадцатом", "XX": "двадцатом", "XXI": "двадцать первом",
}

ORDINAL_MASC = {
    1: "первый", 2: "второй", 3: "третий", 4: "четвёртый", 5: "пятый",
    6: "шестой", 7: "седьмой", 8: "восьмой", 9: "девятый", 10: "десятый",
    11: "одиннадцатый", 12: "двенадцатый", 13: "тринадцатый", 14: "четырнадцатый", 15: "пятнадцатый",
    16: "шестнадцатый", 17: "семнадцатый", 18: "восемнадцатый", 19: "девятнадцатый", 20: "двадцатый",
    21: "двадцать первый", 22: "двадцать второй", 23: "двадцать третий", 24: "двадцать четвёртый",
    25: "двадцать пятый", 26: "двадцать шестой", 27: "двадцать седьмой", 28: "двадцать восьмой",
    29: "двадцать девятый", 30: "тридцатый",
}


def clean_for_tts(text: str) -> str:
    """Convert historical abbreviations, Roman numerals, and symbols into fluent Russian TTS."""
    s = text.strip()
    # Clean special symbols first
    s = s.replace("→", ", затем ").replace("•", ", ").replace("«", "").replace("»", "")
    s = s.replace(">", "больше ").replace("<", "меньше ").replace("≠", " это не ").replace("+", " и ")
    s = s.replace("—", ", ").replace("–", " — ").replace("=", " это ")

    # Abbreviations
    s = re.sub(r"\bгг\.", "годы", s)
    s = re.sub(r"\bг\.", "год", s)
    s = re.sub(r"\bвв\.", "века", s)
    s = re.sub(r"\bв\.", "век", s)
    s = re.sub(r"\bтыс\.", "тысяч", s)
    s = re.sub(r"\bмлн\b", "миллионов", s)
    s = re.sub(r"\bчел\.", "человек", s)
    s = re.sub(r"\bст\.", "статей", s)
    s = re.sub(r"\bп\.", "пунктов", s)
    s = re.sub(r"\bобл\.", "область", s)
    s = re.sub(r"\bнач\.", "начало", s)
    s = re.sub(r"\bсер\.", "середина", s)
    s = re.sub(r"\bкон\.", "конец", s)
    s = re.sub(r"\bдо н\.э\.", "до нашей эры", s)
    s = re.sub(r"\bн\.э\.", "нашей эры", s)
    s = re.sub(r"\bКЗ\b", "Казахстан", s)
    s = re.sub(r"\bРК\b", "Республики Казахстан", s)
    s = re.sub(r"\bКХ\b", "Казахское ханство", s)
    s = re.sub(r"\bИК\b", "истории Казахстана", s)
    s = re.sub(r"\bВОВ\b", "Великой Отечественной войны", s)
    s = re.sub(r"\bОМП\b", "оружия массового поражения", s)
    s = re.sub(r"\bЦД\b|\bЦА\b", "Центральная Азия", s)
    s = re.sub(r"\bАН\b", "Академия наук", s)
    s = re.sub(r"\bГЭК\b", "государственной комиссии", s)
    s = re.sub(r"\bСНК\b", "Совнаркома", s)

    # Roman numerals in locative ("в XVI–XVII вв.") vs nominative ("II Всеказахский")
    s = re.sub(
        r"\b([вВ])\s+(XXI|XVIII|XVII|XVI|XV|XIV|XIII|XII|XI|XIX|IX|VIII|VII|VI|IV|III|II|I|V|X)(?:\s*[–—-]\s*(XXI|XVIII|XVII|XVI|XV|XIV|XIII|XII|XI|XIX|IX|VIII|VII|VI|IV|III|II|I|V|X))?",
        lambda m: f"{m.group(1)} {ROMAN_PREP.get(m.group(2), m.group(2))}" + (f" — {ROMAN_PREP.get(m.group(3), m.group(3))}" if m.group(3) else ""),
        s,
    )

    def _replace_roman(m):
        tok = m.group(0)
        return ROMAN_MAP.get(tok, tok)

    s = re.sub(r"\b(XXI|XVIII|XVII|XVI|XV|XIV|XIII|XII|XI|XIX|IX|VIII|VII|VI|IV|III|II|I|V|X)\b", _replace_roman, s)

    # Kazakh letters tricky for Russian/multilingual voices -> Cyrillic phonetic approximations
    kz_repl = {
        "қ": "к", "Қ": "К", "ғ": "г", "Ғ": "Г", "ң": "н", "Ң": "Н",
        "ү": "у", "Ү": "У", "ұ": "у", "Ұ": "У", "ә": "а", "Ә": "А",
        "ө": "о", "Ө": "О", "һ": "х", "Һ": "Х", "і": "и", "І": "И",
    }
    for k, v in kz_repl.items():
        s = s.replace(k, v)

    s = re.sub(r"\s+", " ", s).strip()
    return s


def load_valid_places() -> set[str]:
    text = MAP_JS_PATH.read_text(encoding="utf-8")
    m = re.search(r"const\s+PLACES\s*=\s*\{(.*?)\};", text, re.S)
    if not m:
        return set()
    return set(re.findall(r"'([^']+)'\s*:", m.group(1)))


def parse_voice_and_tags(raw_voice: str) -> tuple[str, list[tuple[str, int]]]:
    marked = re.sub(r"\s*\[ПАУЗА[^\]]*\]", " __TAG_PAUSE__ ", raw_voice)
    marked = re.sub(r"\s*\[БУМ[^\]]*\]", " __TAG_BOOM__ ", marked)
    parts = re.findall(r"\S+", marked)

    clean_tokens: list[str] = []
    tags: list[tuple[str, int]] = []
    for tok in parts:
        if tok == "__TAG_PAUSE__":
            tags.append(("pause", len(clean_tokens) - 1))
        elif tok == "__TAG_BOOM__":
            tags.append(("boom", len(clean_tokens) - 1))
        else:
            clean_tokens.append(tok)

    clean_text = " ".join(clean_tokens)
    clean_text = re.sub(r"\s+([.,!?;:…»\)])", r"\1", clean_text)
    return clean_text, tags


def align_punctuation_and_spans(clean_text: str, wb_words: list[dict]) -> tuple[list[dict], list[int]]:
    if not wb_words:
        return [], []

    orig_tokens = re.findall(r"\S+", clean_text)
    cleaned_orig = [re.sub(r"[^\wа-яА-ЯёЁ0-9]+", "", tok).lower() for tok in orig_tokens]

    aligned: list[dict] = []
    end_indices: list[int] = []
    oi = 0

    for idx, item in enumerate(wb_words):
        w_text = item["w"]
        w_clean = re.sub(r"[^\wа-яА-ЯёЁ0-9]+", "", w_text).lower()
        display_w = w_text
        matched_end = max(0, oi - 1)

        search_limit = min(len(orig_tokens), oi + 6)
        found = False
        for look in range(oi, search_limit):
            cand = cleaned_orig[look]
            if cand and (cand == w_clean or w_clean.startswith(cand) or cand.startswith(w_clean)):
                if " " not in w_text:
                    display_w = orig_tokens[look]
                    matched_end = look
                else:
                    parts = w_text.split()
                    matched_end = min(len(orig_tokens) - 1, look + len(parts) - 1)
                    trailing = re.search(r"([.,!?;:…»\)]+)$", orig_tokens[matched_end])
                    if trailing:
                        display_w = w_text + trailing.group(1)
                oi = matched_end + 1
                found = True
                break

        if not found and orig_tokens:
            est = int(round((idx / max(1, len(wb_words) - 1)) * (len(orig_tokens) - 1)))
            matched_end = max(matched_end, min(len(orig_tokens) - 1, est))

        aligned.append({"t": item["t"], "d": item["d"], "w": display_w})
        end_indices.append(matched_end)

    return aligned, end_indices


def build_cues(tags: list[tuple[str, int]], cue_beats: list[dict], aligned: list[dict], end_indices: list[int]) -> list[dict]:
    cues: list[dict] = []
    if not cue_beats and not tags:
        return cues

    last_time = 0.0
    for i, beat_cfg in enumerate(cue_beats):
        if i < len(tags):
            tag_type, target_tok_idx = tags[i]
        else:
            tag_type = beat_cfg.get("type", "boom")
            target_tok_idx = max(0, int((end_indices[-1] if end_indices else 0) * (i + 1) / (len(cue_beats) + 1)))

        kind = beat_cfg.get("type", tag_type)
        if not aligned:
            at_time = round(1.5 + i * 2.0, 3)
        elif target_tok_idx < 0:
            at_time = 0.08
        else:
            wb_idx = 0
            for wi, e_idx in enumerate(end_indices):
                if e_idx <= target_tok_idx:
                    wb_idx = wi
                else:
                    break
            end_t = aligned[wb_idx]["t"] + aligned[wb_idx]["d"]
            next_t = aligned[wb_idx + 1]["t"] if wb_idx + 1 < len(aligned) else end_t + 0.25
            gap = max(0.0, next_t - end_t)
            at_time = round(end_t + min(0.08, max(0.02, gap * 0.35)), 3)

        if at_time <= last_time:
            at_time = round(last_time + 0.06, 3)
        last_time = at_time

        cue_obj: dict = {"atTime": at_time, "kind": kind}
        if kind == "pause":
            cue_obj["dur"] = beat_cfg.get("dur", 1.35)
            for opt in ("beat", "afterSfx", "afterBadge", "afterBeat", "caption"):
                if opt in beat_cfg:
                    cue_obj[opt] = beat_cfg[opt]
        else:
            cue_obj["sfx"] = beat_cfg.get("sfx", "boom")
            for opt in ("badge", "caption", "beat"):
                if opt in beat_cfg:
                    cue_obj[opt] = beat_cfg[opt]

        cues.append(cue_obj)

    return cues


def extract_scene_chips(sc: dict, cue_beats: list[dict]) -> list[str]:
    """Ensure every story scene has 2-3 punchy sticky Memory Pinboard badges."""
    existing = sc.get("memoryChips")
    if existing and isinstance(existing, list):
        return existing[:4]

    chips: list[str] = []
    badge = (sc.get("badge") or "").strip()
    if badge:
        chips.append("📌 " + badge[:34])

    cap = sc.get("caption") or ""
    parts = [p.strip() for p in re.split(r"[•→]", cap) if len(p.strip()) >= 5]
    for p in parts:
        clean_p = p if len(p) <= 42 else p[:39].rstrip() + "..."
        icon = "📅 " if re.search(r"\d{3,4}", clean_p) else "🔑 "
        candidate = icon + clean_p
        if len(chips) < 3 and not any(clean_p.lower()[:12] in c.lower() for c in chips):
            chips.append(candidate)

    for b in cue_beats:
        for k in ("badge", "afterBadge"):
            val = (b.get(k) or "").strip()
            if val and len(chips) < 3 and not any(val.lower()[:10] in c.lower() for c in chips):
                chips.append("💥 " + val[:34])

    return chips[:3]


def enrich_actor_speech(sc: dict) -> None:
    """Attach comic Roblox speech bubbles to actors that lack explicit speech."""
    actors = sc.get("actors")
    if not isinstance(actors, list) or not actors:
        return
    cap_parts = [p.strip() for p in re.split(r"[•→]", sc.get("caption") or "") if len(p.strip()) >= 4]
    badge = (sc.get("badge") or "").strip()
    for idx, act in enumerate(actors):
        if not isinstance(act, dict) or act.get("speech"):
            continue
        if act.get("role") == "loser":
            act["speech"] = "Это конец..." if sc.get("action") == "oof" else "Как остановить их?!"
        elif idx == 0 and badge:
            act["speech"] = badge[:30]
        elif idx < len(cap_parts):
            p = cap_parts[idx]
            act["speech"] = p[:32] + ("…" if len(p) > 32 else "")


def create_intro_and_recap(ticket: dict, q: dict, story_scenes: list[dict], all_chips: list[str]) -> tuple[dict, dict]:
    """Create Scene 0 (Spoken Question Intro Slate) and Final Scene (Spoken Active Recall Check)."""
    t_id = ticket["id"]
    q_num = q["num"]
    prog = q["progNum"]
    t_ord = ORDINAL_MASC.get(t_id, str(t_id))
    q_ord = ORDINAL_MASC.get(q_num, str(q_num))

    first = story_scenes[0]
    first_actors = copy.deepcopy(first.get("actors") or [])
    if not first_actors:
        first_actors = [{"name": f"Вопрос №{prog}", "gold": True, "torso": "#0284c7", "hat": "scholar", "outfit": "suit", "face": "cool", "item": "scroll", "speech": f"Билет №{t_id}, Вопрос {q_num}!"}]
    elif not first_actors[0].get("speech"):
        first_actors[0]["speech"] = f"Билет {t_id} • Вопрос №{prog}!"

    intro_voice = f"Билет {t_ord}, вопрос {q_ord}: {clean_for_tts(q['title'])}."
    intro_scene = {
        "idSuffix": "intro",
        "kind": "intro",
        "voice": intro_voice,
        "caption": f"🎯 Суть ответа: {q['study']['essence']}",
        "badge": f"БИЛЕТ {t_id} • ВОПРОС №{prog}",
        "sfx": "whoosh",
        "biome": first.get("biome") or "steppe",
        "action": "idle_talk",
        "cam": "aerial",
        "props": copy.deepcopy(first.get("props") or ["flag_kz"]),
        "actors": first_actors,
        "titleCard": {
            "ticket": ticket["title"],
            "qNum": q_num,
            "progNum": prog,
            "era": q["era"],
            "title": q["title"],
            "essence": q["study"]["essence"],
        },
        "cueBeats": [],
    }

    mnemonic_raw = q["study"].get("mnemonic") or q["study"]["essence"]
    mnemonic_tts = clean_for_tts(mnemonic_raw)
    result_tts = clean_for_tts(q["study"]["result"])

    # Keep recap sharp & rhythmic (12-18s): prompt -> 2.4s recall pause -> answer + outcome
    recap_voice = (
        f"Стоп! Проверь память по вопросу номер {prog}: назови ключевые даты, имена и итог!... "
        f"[ПАУЗА] Ключ: {mnemonic_tts}. Главный итог: {result_tts}"
    )

    last = story_scenes[-1]
    hero_actor = copy.deepcopy((last.get("actors") or first_actors)[:1])
    if hero_actor:
        hero_actor[0]["gold"] = True
        hero_actor[0]["speech"] = "Назови даты за 3 секунды!"
    else:
        hero_actor = [{"name": "Проверка памяти", "gold": True, "torso": "#0284c7", "hat": "scholar", "outfit": "suit", "face": "tense", "item": "book", "speech": "Вспомни ключевые факты!"}]

    recap_scene = {
        "idSuffix": "recap",
        "kind": "recap",
        "voice": recap_voice,
        "caption": f"⚡ Закрепи: {mnemonic_raw}",
        "badge": f"⚡ ПРОВЕРКА • ВОПРОС №{prog}",
        "sfx": "pop",
        "biome": "parliament" if last.get("biome") == "gulag" else (last.get("biome") or "steppe"),
        "action": "tense",
        "cam": "closeup",
        "props": copy.deepcopy(last.get("props") or ["scales", "flag_kz"]),
        "actors": hero_actor,
        "recallPrompt": f"Вопрос №{prog}: Назови ключевые даты, имена и итог!",
        "memoryChips": all_chips[:4],
        "cueBeats": [
            {
                "type": "pause",
                "dur": 2.4,
                "beat": {"cam": "slow_zoom", "dim": 1, "letterbox": True, "recallMask": True, "actors": [{"face": "tense", "speech": "3... 2... 1... Вспомнил?"}]},
                "afterSfx": "ding",
                "afterBadge": f"ЗАКРЕПЛЕНО • ВОПРОС №{prog}",
                "afterBeat": {"cam": "orbit", "dim": 0, "letterbox": False, "recallMask": False, "action": "flex", "pop": "ОТВЕТ ПРОВЕРЕН!", "actors": [{"face": "cool", "speech": "Красавчик! Идём дальше!"}]},
            }
        ],
    }

    return intro_scene, recap_scene


def build_question_quizzes(all_tickets: list[dict]) -> None:
    """Attach 3 factually accurate multiple-choice blitz questions to each exam question."""
    pool = []
    for t in all_tickets:
        for q in t["questions"]:
            pool.append(q)

    for q in pool:
        rng = random.Random(q["id"])
        others = [o for o in pool if abs(o["progNum"] - q["progNum"]) >= 2 and o["era"] != q["era"]]
        if len(others) < 4:
            others = [o for o in pool if o["id"] != q["id"]]

        quizzes = []
        # 1. Core Fact check
        if q["study"]["facts"]:
            correct_fact = rng.choice(q["study"]["facts"])
            d_sample = rng.sample(others, min(2, len(others)))
            wrong_facts = [rng.choice(d["study"]["facts"]) if d["study"]["facts"] else d["study"]["essence"] for d in d_sample]
            opts = [correct_fact] + wrong_facts
            paired = list(enumerate(opts))
            rng.shuffle(paired)
            c_idx = next(i for i, (orig_i, _) in enumerate(paired) if orig_i == 0)
            quizzes.append({
                "prompt": f"Выбери точный факт к вопросу «{q['title']}»:",
                "options": [txt for _, txt in paired],
                "correctIdx": c_idx,
                "mnemonic": q["study"].get("mnemonic", ""),
            })

        # 2. Essence check
        d_sample2 = rng.sample(others, min(2, len(others)))
        opts2 = [q["study"]["essence"]] + [d["study"]["essence"] for d in d_sample2]
        paired2 = list(enumerate(opts2))
        rng.shuffle(paired2)
        c_idx2 = next(i for i, (orig_i, _) in enumerate(paired2) if orig_i == 0)
        quizzes.append({
            "prompt": f"В чём главная суть вопроса №{q['progNum']}?",
            "options": [txt for _, txt in paired2],
            "correctIdx": c_idx2,
            "mnemonic": q["study"].get("mnemonic", ""),
        })

        # 3. Historical Outcome / Result check
        d_sample3 = rng.sample(others, min(2, len(others)))
        opts3 = [q["study"]["result"]] + [d["study"]["result"] for d in d_sample3]
        paired3 = list(enumerate(opts3))
        rng.shuffle(paired3)
        c_idx3 = next(i for i, (orig_i, _) in enumerate(paired3) if orig_i == 0)
        quizzes.append({
            "prompt": f"Каков главный исторический итог по теме «{q['title']}»?",
            "options": [txt for _, txt in paired3],
            "correctIdx": c_idx3,
            "mnemonic": q["study"].get("mnemonic", ""),
        })

        q["quiz"] = quizzes


def validate_tickets(all_tickets: list[dict]) -> list[str]:
    errors: list[str] = []
    valid_places = load_valid_places()

    if len(all_tickets) != 30:
        errors.append(f"Expected 30 tickets, found {len(all_tickets)}")

    total_q = 0
    total_scenes = 0
    total_tags = 0

    for t_idx, ticket in enumerate(all_tickets, start=1):
        if ticket.get("id") != t_idx:
            errors.append(f"Ticket index {t_idx} has id={ticket.get('id')}")
        qs = ticket.get("questions", [])
        if len(qs) != 3:
            errors.append(f"Ticket {ticket.get('id')} has {len(qs)} questions (expected 3)")

        for q in qs:
            total_q += 1
            if q["id"] not in MNEMONICS:
                errors.append(f"{q['id']} missing entry in MNEMONICS")
            scenes = q.get("scenes", [])
            if len(scenes) < 2:
                errors.append(f"{q['id']} only has {len(scenes)} story scenes (expected >= 2)")
            for s_idx, sc in enumerate(scenes, start=1):
                total_scenes += 1
                sid = f"{q['id']}_s{s_idx}"
                clean_text, tags = parse_voice_and_tags(sc.get("voice", ""))
                total_tags += len(tags)

                leftover = ANY_BRACKET_RE.findall(clean_text)
                if leftover:
                    errors.append(f"{sid}: unrecognized bracket tags {leftover}")

                cue_beats = sc.get("cueBeats", [])
                if len(tags) != len(cue_beats):
                    errors.append(
                        f"{sid}: {len(tags)} tags {[t[0] for t in tags]} != {len(cue_beats)} cueBeats {[b.get('type') for b in cue_beats]}"
                    )
                else:
                    for bi, ((t_kind, _), b_cfg) in enumerate(zip(tags, cue_beats)):
                        if b_cfg.get("type") != t_kind:
                            errors.append(f"{sid} beat {bi}: tag={t_kind} != cueBeat.type={b_cfg.get('type')}")

                maps_to_check = []
                if isinstance(sc.get("map"), dict):
                    maps_to_check.append(("scene.map", sc["map"]))
                for bi, b_cfg in enumerate(cue_beats):
                    for key in ("beat", "afterBeat"):
                        sub = b_cfg.get(key)
                        if isinstance(sub, dict) and isinstance(sub.get("map"), dict):
                            maps_to_check.append((f"cue[{bi}].{key}.map", sub["map"]))

                for m_label, m_cfg in maps_to_check:
                    for p in m_cfg.get("pins", []):
                        if isinstance(p, str) and p not in valid_places:
                            errors.append(f"{sid} {m_label}: unknown pin '{p}'")
                        elif isinstance(p, dict) and not p.get("pos") and p.get("name") not in valid_places:
                            errors.append(f"{sid} {m_label}: unknown pin '{p.get('name')}'")
                    for fp in m_cfg.get("firePins", []):
                        if isinstance(fp, str) and fp not in valid_places:
                            errors.append(f"{sid} {m_label}: unknown firePin '{fp}'")
                        elif isinstance(fp, dict) and not fp.get("pos") and fp.get("name") not in valid_places:
                            errors.append(f"{sid} {m_label}: unknown firePin '{fp.get('name')}'")
                    for rt in m_cfg.get("routes", []):
                        if isinstance(rt, dict):
                            for end_k in ("from", "to"):
                                val = rt.get(end_k)
                                if isinstance(val, str) and val not in valid_places:
                                    errors.append(f"{sid} {m_label}: unknown route.{end_k} '{val}'")
                        elif isinstance(rt, (list, tuple)) and len(rt) >= 2:
                            for idx_end in (0, 1):
                                if isinstance(rt[idx_end], str) and rt[idx_end] not in valid_places:
                                    errors.append(f"{sid} {m_label}: unknown route[{idx_end}] '{rt[idx_end]}'")

    print(
        f"Validation summary: {len(all_tickets)} tickets, {total_q} questions, "
        f"{total_scenes} story scenes (+90 intros +90 recaps), {total_tags} story cues, {len(errors)} errors.",
        flush=True,
    )
    return errors


async def synth_with_retry(text: str, voice: str, rate: str) -> tuple[bytes, list[dict]]:
    last_err = None
    for attempt in range(4):
        try:
            comm = edge_tts.Communicate(
                text=text,
                voice=voice,
                rate=rate,
                boundary="WordBoundary",
            )
            audio_bytes = bytearray()
            words: list[dict] = []

            async def _collect():
                async for chunk in comm.stream():
                    if chunk["type"] == "audio":
                        audio_bytes.extend(chunk["data"])
                    elif chunk["type"] == "WordBoundary":
                        t_sec = round(chunk["offset"] / 10_000_000, 3)
                        d_sec = round(chunk["duration"] / 10_000_000, 3)
                        words.append({"t": t_sec, "d": d_sec, "w": chunk["text"]})

            await asyncio.wait_for(_collect(), timeout=35)
            if len(audio_bytes) > 800 and words:
                return bytes(audio_bytes), words
            last_err = RuntimeError("Empty audio/words stream")
        except Exception as exc:
            last_err = exc
            await asyncio.sleep(1.0 + attempt * 1.2)

    raise RuntimeError(f"Failed TTS for voice={voice}: {last_err}")


def save_cache(cache: dict) -> None:
    CACHE_PATH.write_text(json.dumps(cache, ensure_ascii=False, indent=2), encoding="utf-8")


async def synth_scene(
    sem: asyncio.Semaphore,
    scene_id: str,
    raw_voice: str,
    speaker_key: str,
    cache: dict,
    progress: dict,
) -> dict:
    clean_text, _ = parse_voice_and_tags(raw_voice)
    voice, rate = VOICE_MAP.get(speaker_key, VOICE_MAP["brian"])
    mp3_path = AUDIO_DIR / f"{scene_id}_v3.mp3"

    if mp3_path.exists() and mp3_path.stat().st_size > 1000 and scene_id in cache:
        cached = cache[scene_id]
        if cached.get("clean_text") == clean_text and cached.get("voice") == voice:
            progress["cached"] += 1
            return cached

    async with sem:
        used_voice = voice
        try:
            audio_data, raw_words = await synth_with_retry(clean_text, voice, rate)
        except Exception as first_err:
            if voice != VOICE_MAP["brian"][0]:
                print(f"  WARN {scene_id} {voice} failed ({first_err}); falling back to brian", flush=True)
                used_voice, brian_rate = VOICE_MAP["brian"]
                audio_data, raw_words = await synth_with_retry(clean_text, used_voice, brian_rate)
            else:
                raise

        mp3_path.write_bytes(audio_data)
        aligned, end_indices = align_punctuation_and_spans(clean_text, raw_words)

        last_end = round(aligned[-1]["t"] + aligned[-1]["d"], 3) if aligned else 4.0
        cut_at = round(last_end + 0.58, 3)

        entry = {
            "clean_text": clean_text,
            "voice": used_voice,
            "file": f"audio/{scene_id}_v3.mp3",
            "words": aligned,
            "end_indices": end_indices,
            "cutAt": cut_at,
        }
        cache[scene_id] = entry
        progress["done"] += 1
        if progress["done"] % 15 == 0:
            save_cache(cache)
        print(
            f"  OK [{progress['done']}/{progress['needed']}] {scene_id} ({cut_at:.1f}s, {len(aligned)}w)",
            flush=True,
        )
        return entry


async def build_all(dry_run: bool = False) -> int:
    all_tickets = copy.deepcopy(BATCH_01_10 + BATCH_11_20 + BATCH_21_30)
    all_tickets.sort(key=lambda t: t["id"])

    errors = validate_tickets(all_tickets)
    if errors:
        print("\nValidation errors found:", flush=True)
        for err in errors[:60]:
            print(f"  - {err}", flush=True)
        if len(errors) > 60:
            print(f"  ... and {len(errors) - 60} more.", flush=True)
        if dry_run:
            return 1
        raise SystemExit(1)

    # Enrich mnemonics, memory chips, speech bubbles, intro + recap scenes
    for ticket in all_tickets:
        for q in ticket["questions"]:
            q["study"]["mnemonic"] = MNEMONICS.get(q["id"], q["study"]["essence"])
            story_scenes = q["scenes"]
            all_chips: list[str] = []

            for sc in story_scenes:
                sc.setdefault("kind", "story")
                chips = extract_scene_chips(sc, sc.get("cueBeats", []))
                sc["memoryChips"] = chips
                for c in chips:
                    if c not in all_chips:
                        all_chips.append(c)
                enrich_actor_speech(sc)

            q["allMemoryChips"] = all_chips[:5]
            intro_sc, recap_sc = create_intro_and_recap(ticket, q, story_scenes, all_chips)
            q["scenes"] = [intro_sc] + story_scenes + [recap_sc]

    build_question_quizzes(all_tickets)

    if dry_run:
        total_all = sum(len(q["scenes"]) for t in all_tickets for q in t["questions"])
        print(f"Dry-run passed with 0 errors! Total timeline scenes (intro+story+recap): {total_all}", flush=True)
        return 0

    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    DATA_DIR.mkdir(parents=True, exist_ok=True)

    cache: dict = {}
    if CACHE_PATH.exists():
        try:
            cache = json.loads(CACHE_PATH.read_text(encoding="utf-8"))
        except Exception:
            cache = {}

    sem = asyncio.Semaphore(8)
    work_items: list[tuple[dict, str, str, list[tuple[str, int]]]] = []
    to_synth = 0

    for ticket in all_tickets:
        for q in ticket["questions"]:
            story_counter = 0
            for sc in q["scenes"]:
                suffix = sc.get("idSuffix")
                if not suffix:
                    story_counter += 1
                    suffix = f"s{story_counter}"
                sid = f"{q['id']}_{suffix}"
                clean_text, tags = parse_voice_and_tags(sc["voice"])
                speaker = sc.get("speaker", "brian")
                voice, _ = VOICE_MAP.get(speaker, VOICE_MAP["brian"])
                mp3_path = AUDIO_DIR / f"{sid}_v3.mp3"
                cached = cache.get(sid)
                if not (
                    mp3_path.exists()
                    and mp3_path.stat().st_size > 1000
                    and cached
                    and cached.get("clean_text") == clean_text
                    and cached.get("voice") == voice
                ):
                    to_synth += 1
                work_items.append((sc, sid, clean_text, tags))

    progress = {"done": 0, "cached": 0, "needed": to_synth}
    print(f"Starting build_all: {len(work_items)} total clips ({to_synth} need TTS synthesis, {len(work_items)-to_synth} cached)...", flush=True)

    tasks = [
        synth_scene(sem, sid, sc["voice"], sc.get("speaker", "brian"), cache, progress)
        for (sc, sid, _, _) in work_items
    ]
    results = await asyncio.gather(*tasks)

    save_cache(cache)

    for (sc, sid, clean_text, tags), timing in zip(work_items, results):
        cue_beats = sc.pop("cueBeats", [])
        aligned = timing["words"]
        end_indices = timing.get("end_indices")
        if end_indices is None:
            _, end_indices = align_punctuation_and_spans(clean_text, aligned)

        sc.pop("idSuffix", None)
        sc["voice"] = clean_text
        sc["audio"] = timing["file"]
        sc["words"] = aligned
        sc["cues"] = build_cues(tags, cue_beats, aligned, end_indices)

        extra_pause_sec = sum(c.get("dur", 1.35) for c in sc["cues"] if c.get("kind") == "pause")
        sc["cutAt"] = timing["cutAt"]
        sc["totalSec"] = round(timing["cutAt"] + extra_pause_sec, 2)

    grand_sec = 0.0
    q_durs = []
    for ticket in all_tickets:
        t_dur = 0.0
        for q in ticket["questions"]:
            q_dur = sum(sc["totalSec"] for sc in q["scenes"])
            q["durationSec"] = round(q_dur)
            q_durs.append(q["durationSec"])
            t_dur += q_dur
        ticket["durationSec"] = round(t_dur)
        grand_sec += t_dur
        print(
            f"  Ticket {ticket['id']:2d}: {len(ticket['questions'])} questions, "
            f"{int(t_dur // 60)}:{int(t_dur % 60):02d} total",
            flush=True,
        )

    js_payload = "window.HISTORY_DATA = " + json.dumps(all_tickets, ensure_ascii=False, indent=2) + ";\n"
    (DATA_DIR / "tickets.js").write_text(js_payload, encoding="utf-8")
    print(
        f"\nDONE! {len(all_tickets)} tickets, {len(work_items)} clips "
        f"(synthesized={progress['done']}, cached={progress['cached']}), "
        f"question duration avg={round(sum(q_durs)/len(q_durs),1)}s (min={min(q_durs)}s, max={max(q_durs)}s), "
        f"total ~{int(grand_sec // 60)}m {int(grand_sec % 60):02d}s -> data/tickets.js",
        flush=True,
    )
    return 0


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--dry-run", action="store_true", help="Validate scripts, cues, and map pins only")
    args = parser.parse_args()
    rc = asyncio.run(build_all(dry_run=args.dry_run))
    raise SystemExit(rc)


if __name__ == "__main__":
    main()
