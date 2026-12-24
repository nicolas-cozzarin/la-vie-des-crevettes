"""Says the narrator's lines in her voice (doc 05, "Voice"; T177).

    npm run voice -- list fr > lines.json
    python tools/voice/speak.py fr lines.json <folder>
    npm run voice -- add fr <folder>

Each line is heard back by a transcriber. One that is not heard as it is
written is said again, up to four times, and the closest is kept: `check.jsonl`
in the folder has what was heard. Lines already in the folder are left alone,
so a stopped run goes on where it was. `README.md` says what to install.
"""

import json
import os
import re
import sys
import zlib
from pathlib import Path

import librosa
import numpy as np
import soundfile
import torch

if not hasattr(torch.jit, "script"):  # Gone from PyTorch 2.16; the model only decorates with it.
    torch.jit.script = lambda function=None, *_, **__: function or (lambda given: given)

from transformers import WhisperForConditionalGeneration, WhisperProcessor
from voxcpm import VoxCPM

HERE = Path(__file__).parent
SPEAKER = os.environ.get("VOICE_MODEL", "openbmb/VoxCPM2")
LISTENER = os.environ.get("VOICE_LISTENER", "openai/whisper-large-v3-turbo")
TRIES = 4
# The model looks over its whole memory at each step: enough for one long line is much faster.
MEMORY = 704
LONGEST = 300
# What the voice says in `reference/<lang>.flac`, by which the model knows her.
REFERENCE = {
    "fr": "La marée te porte. Tu es toute petite. L'ombre est partie. Tes pattes se relâchent. "
    "Ils montent de toi comme une poussière dans la lumière.",
    "en": "The tide carries you. You are very small. The shadow is gone. Your legs loosen. "
    "They rise from you like dust in light.",
    # Written as it is said in Buenos Aires, as `spoken.json` writes every Spanish line.
    "es": "La marea te sheva. Sos muy chiquita. Ashá arriba sha no shueve, y la sombra se fue. "
    "Tus patas se aflojan. Vos podés quedarte acá, escondida entre las raíces.",
}
SPOKEN = json.loads((HERE / "spoken.json").read_text("utf8"))


def words(text: str, lang: str) -> list[str]:
    """The words of a text as they sound: numbers in words, French endings that are not heard left out."""
    text = re.sub("[\u00a0\u202f]", " ", text.lower().replace("’", "'"))
    for written, said in sorted(SPOKEN[lang].items(), key=lambda pair: -len(pair[0])):
        found = re.escape(written.lower())
        number = rf"(?<!\d){found}(?!\d)"
        text = re.sub(number if written[0].isdigit() else found, said.lower(), text)
    split = re.findall(r"[a-zà-ÿœ0-9]+", text.replace("-", " "))
    if lang == "es":
        # The listener puts accents where Spain has them, "quédate" for "quedate", whichever it hears.
        return [word.translate(str.maketrans("áéíóú", "aeiou")) for word in split]
    if lang != "fr":
        return split
    # "Un" and "une" are told apart by ear, so neither loses its ending.
    return [
        word
        if word in ("un", "une")
        else re.sub("(ent|es|e|s|x|t|d)$", "", re.sub("(ent|s)$", "", word)) or word
        for word in split
    ]


def share_wrong(wanted: list[str], heard: list[str]) -> float:
    row = np.arange(len(heard) + 1)
    for i, want in enumerate(wanted, 1):
        before = row.copy()
        row[0] = i
        for j, got in enumerate(heard, 1):
            row[j] = min(before[j] + 1, row[j - 1] + 1, before[j - 1] + (want != got))
    return float(row[-1]) / max(1, len(wanted))


class Narrator:
    def __init__(self, lang: str) -> None:
        self.lang = lang
        self.speaker = VoxCPM.from_pretrained(SPEAKER, load_denoiser=False)
        model = self.speaker.tts_model
        self.rate = model.sample_rate
        for part in (model.base_lm, model.residual_lm):
            part.to(torch.bfloat16)
            part.setup_cache(1, MEMORY, str(model.device), torch.bfloat16)
        # Her voice is read once, not for each line.
        build, known = model.build_prompt_cache, {}

        def once(**asked):
            key = tuple(sorted((name, str(value)) for name, value in asked.items()))
            if key not in known:
                known[key] = build(**asked)
            return known[key]

        model.build_prompt_cache = once
        self.processor = WhisperProcessor.from_pretrained(LISTENER)
        self.listener = WhisperForConditionalGeneration.from_pretrained(
            LISTENER, dtype=torch.bfloat16
        ).eval()

    def say(self, text: str, seed: int) -> np.ndarray:
        torch.manual_seed(seed)
        reference = str(HERE / "reference" / f"{self.lang}.flac")
        return self.speaker.generate(
            text=text,
            prompt_wav_path=reference,
            prompt_text=REFERENCE[self.lang],
            reference_wav_path=reference,
            cfg_value=2.0,
            inference_timesteps=10,
            max_len=LONGEST,
        )

    @torch.inference_mode()
    def hear(self, sound: np.ndarray) -> str:
        sound = librosa.resample(sound.astype(np.float32), orig_sr=self.rate, target_sr=16000)
        heard = self.processor(sound, sampling_rate=16000, return_tensors="pt").input_features
        ids = self.listener.generate(
            heard.to(torch.bfloat16), language=self.lang, task="transcribe", max_new_tokens=160
        )
        return self.processor.batch_decode(ids, skip_special_tokens=True)[0].strip()


def main() -> None:
    lang, lines, folder = sys.argv[1], json.loads(Path(sys.argv[2]).read_text("utf8")), Path(sys.argv[3])
    folder.mkdir(parents=True, exist_ok=True)
    narrator = Narrator(lang)
    for line in lines:
        take, say = line["take"], line["say"]
        file = folder / f"{take}.wav"
        if file.exists():
            continue
        best, before = None, set()
        for attempt in range(TRIES):
            sound = narrator.say(say, 7000 + attempt * 1000 + zlib.crc32(take.encode()) % 997)
            heard = narrator.hear(sound)
            wrong = share_wrong(words(say, lang), words(heard, lang))
            if best is None or wrong < best[0]:
                best = (wrong, sound, heard)
            # Heard twice the same way: a name, or two words that sound alike.
            if wrong == 0 or heard in before:
                break
            before.add(heard)
        wrong, sound, heard = best
        soundfile.write(file, sound, narrator.rate)
        with (folder / "check.jsonl").open("a", encoding="utf8") as check:
            row = {"take": take, "wrong": round(wrong, 2), "say": say, "heard": heard}
            check.write(json.dumps(row, ensure_ascii=False) + "\n")
        print(f"{take}  {len(sound) / narrator.rate:.1f} s  {'ok' if wrong == 0 else heard}", flush=True)


if __name__ == "__main__":
    main()
