# The narrator's recordings

What the voice is, and how it follows the text: doc 05, "Voice". This page is how to record.

## With the generated voice

`speak.py` says the lines in the narrator's voice, with VoxCPM2 (Apache 2.0), and hears each back with Whisper (MIT) to check its words. Her voice is in `reference/`: a few lines in each language, made from a written description. Keep these files, as they are what makes every new line sound like her.

1. Once: Python 3.13, then `pip install "voxcpm==2.0.3" "torch==2.16.0" "torchaudio==2.11.1" "transformers==4.57.3" "huggingface-hub<1.0" "datasets<4" librosa soundfile`. The two models are fetched on the first run, about 7 GB. `VOICE_MODEL` and `VOICE_LISTENER` can name folders that hold them. It needs about 9 GB of memory and no graphics card.
2. `npm run -s voice -- list fr > lines.json`
3. `python tools/voice/speak.py fr lines.json recorded-fr` says each line, in about 15 seconds each on four cores. Stopped, it goes on where it was.
4. Read `recorded-fr/check.jsonl`: a `wrong` above 0 is a line heard otherwise than written. Listen to those.
5. `npm run voice -- add fr recorded-fr`, then the same for `en`.

To say one line again in another way, delete its file from the folder, change the number 7000 in `speak.py`, and run it again.

## Lines that wait

`waiting.json` holds the lines whose words are not settled, with the reason. They are not listed to record, and show as text alone. When a line is settled, take it out.

## With a microphone

1. `npm run voice -- list fr` prints the lines still to record in French, each with its take, which is the name its file must have, and what to say.
2. Record each line to its own file, `narr.c1.arrive.wav`, in one folder. WAV, FLAC, MP3, M4A and OGG are taken. Loudness and silence at the ends do not matter.
3. `npm run voice -- add fr <folder>` trims each file, brings it to the same loudness as the others, packs it, and writes it in `src/data/voice.json`. It needs ffmpeg.
4. Add or check the row of the folder in `CREDITS.md`.

A folder may hold one line or all of them. A new recording takes the place of the old.

## Numbers and names

`spoken.json` holds how each number is said in each language, how the companions' French names are said in English and Spanish, and that "ll" and "y" are "sh" in Buenos Aires. `npm run voice` names any line with a number that is not there.
