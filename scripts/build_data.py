# -*- coding: utf-8 -*-
"""
Генератор озвучки edge-tts (en-US-BrianMultilingualNeural + ru-RU-SvetlanaNeural)
с сохранением пунктуации, естественными паузами (2+ мин на вопрос) и семплами голосов.
"""
import asyncio
import json
import re
from pathlib import Path
import edge_tts

from tickets_13_15_deep import TICKETS

BASE_DIR = Path(__file__).resolve().parent.parent
AUDIO_DIR = BASE_DIR / "audio"
SAMPLES_DIR = AUDIO_DIR / "samples"
DATA_DIR = BASE_DIR / "data"
CACHE_PATH = DATA_DIR / "timings_cache_v2.json"

VOICE_MAP = {
    "brian": ("en-US-BrianMultilingualNeural", "-2%"),
    "svetlana": ("ru-RU-SvetlanaNeural", "-2%"),
    "dmitry": ("ru-RU-DmitryNeural", "-4%"),
}


def align_punctuation(raw_text: str, wb_words: list) -> list:
    """Attach trailing punctuation from raw_text back onto WordBoundary tokens."""
    if not wb_words:
        return []
    # Split original text into word+punct tokens
    orig_tokens = re.findall(r"\S+", raw_text)
    cleaned_orig = [re.sub(r"[^\wа-яА-ЯёЁ0-9]+", "", tok).lower() for tok in orig_tokens]

    aligned = []
    oi = 0
    for item in wb_words:
        w_text = item["w"]
        w_clean = re.sub(r"[^\wа-яА-ЯёЁ0-9]+", "", w_text).lower()
        display_w = w_text

        # Search forward a small window in orig_tokens for a match
        for look in range(oi, min(len(orig_tokens), oi + 4)):
            if cleaned_orig[look] and (
                cleaned_orig[look] == w_clean
                or w_clean.startswith(cleaned_orig[look])
                or cleaned_orig[look].startswith(w_clean)
            ):
                # Keep original punctuation if it's a single-word match
                if " " not in w_text:
                    display_w = orig_tokens[look]
                else:
                    # Multi-word token (e.g. "530 году") -> grab trailing punct of last matched token
                    parts = w_text.split()
                    end_idx = min(len(orig_tokens) - 1, look + len(parts) - 1)
                    trailing = re.search(r"([.,!?;:»\)]+)$", orig_tokens[end_idx])
                    if trailing:
                        display_w = w_text + trailing.group(1)
                oi = look + 1
                break

        aligned.append({"t": item["t"], "d": item["d"], "w": display_w})
    return aligned


async def synth_with_retry(text: str, voice: str, rate: str) -> tuple[bytes, list]:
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
            words = []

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
        except Exception as exc:
            last_err = exc
            await asyncio.sleep(1.0 + attempt * 1.2)

    raise RuntimeError(f"Failed TTS for voice={voice}: {last_err}")


async def synth_scene(sem: asyncio.Semaphore, scene_id: str, text: str, speaker_key: str, cache: dict) -> dict:
    voice, rate = VOICE_MAP.get(speaker_key, VOICE_MAP["brian"])
    mp3_path = AUDIO_DIR / f"{scene_id}_v2.mp3"

    if mp3_path.exists() and mp3_path.stat().st_size > 1000 and scene_id in cache:
        cached = cache[scene_id]
        if cached.get("text") == text and cached.get("voice") == voice:
            return cached

    async with sem:
        try:
            audio_data, raw_words = await synth_with_retry(text, voice, rate)
        except Exception:
            # Fallback to primary reliable voice if speaker voice failed
            voice, rate = VOICE_MAP["brian"]
            audio_data, raw_words = await synth_with_retry(text, voice, rate)

        mp3_path.write_bytes(audio_data)
        words = align_punctuation(text, raw_words)

        last_end = 4.0
        if words:
            last_end = round(words[-1]["t"] + words[-1]["d"], 3)

        cut_at = round(last_end + 0.72, 3)
        entry = {
            "text": text,
            "voice": voice,
            "file": f"audio/{scene_id}_v2.mp3",
            "words": words,
            "cutAt": cut_at,
        }
        cache[scene_id] = entry
        print(f"  OK {scene_id} ({cut_at:.1f}s, {len(words)} words)", flush=True)
        return entry


async def synth_samples():
    SAMPLES_DIR.mkdir(parents=True, exist_ok=True)
    sample_text = (
        "Пятьсот тридцатый год до нашей эры. Могущественная Персия кажется непобедимой, "
        "но в этой степи их уже ждёт царица Томирис."
    )
    for key, (voice, rate) in VOICE_MAP.items():
        p = SAMPLES_DIR / f"sample_{key}.mp3"
        if p.exists() and p.stat().st_size > 5000:
            continue
        try:
            data, _ = await synth_with_retry(sample_text, voice, rate)
            p.write_bytes(data)
            print(f"Sample OK: {key} ({len(data)} bytes)")
        except Exception as e:
            print(f"Sample WARN {key}: {e}")


async def main():
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    DATA_DIR.mkdir(parents=True, exist_ok=True)

    cache = {}
    if CACHE_PATH.exists():
        try:
            cache = json.loads(CACHE_PATH.read_text(encoding="utf-8"))
        except Exception:
            cache = {}

    await synth_samples()

    sem = asyncio.Semaphore(6)
    tasks = []
    meta_refs = []

    for ticket in TICKETS:
        for q in ticket["questions"]:
            for idx, sc in enumerate(q["scenes"], start=1):
                scene_id = f"{q['id']}_s{idx}"
                speaker = sc.get("speaker", "brian")
                tasks.append(synth_scene(sem, scene_id, sc["voice"], speaker, cache))
                meta_refs.append((sc, scene_id))

    print(f"Synthesizing {len(tasks)} deep scenes (BrianMultilingual + Svetlana quotes)...")
    results = await asyncio.gather(*tasks)

    for (sc, _), timing in zip(meta_refs, results):
        sc["audio"] = timing["file"]
        sc["words"] = timing["words"]
        sc["cutAt"] = timing["cutAt"]

    # Compute exact question and ticket durations
    for ticket in TICKETS:
        t_dur = 0.0
        for q in ticket["questions"]:
            q_dur = sum(sc["cutAt"] for sc in q["scenes"])
            q["durationSec"] = round(q_dur)
            t_dur += q_dur
            print(f"  {q['id']} ({q['title'][:38]}): {int(q_dur // 60)}:{int(q_dur % 60):02d} ({len(q['scenes'])} scenes)")
        ticket["durationSec"] = round(t_dur)

    CACHE_PATH.write_text(json.dumps(cache, ensure_ascii=False, indent=2), encoding="utf-8")
    js_payload = "window.HISTORY_DATA = " + json.dumps(TICKETS, ensure_ascii=False, indent=2) + ";\n"
    (DATA_DIR / "tickets.js").write_text(js_payload, encoding="utf-8")
    print(f"Done! Generated {len(results)} clips and updated data/tickets.js")


if __name__ == "__main__":
    asyncio.run(main())
