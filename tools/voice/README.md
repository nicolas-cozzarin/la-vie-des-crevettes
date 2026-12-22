# The narrator's recordings

What the voice is, and how it follows the text: doc 05, "Voice". This page is how to record.

## With a microphone

1. `npm run voice -- list fr` prints the lines still to record in French, each with its take, which is the name its file must have, and what to say.
2. Record each line to its own file, `narr.c1.arrive.wav`, in one folder. WAV, FLAC, MP3, M4A and OGG are taken. Loudness and silence at the ends do not matter.
3. `npm run voice -- add fr <folder>` trims each file, brings it to the same loudness as the others, packs it, and writes it in `src/data/voice.json`. It needs ffmpeg.
4. Add or check the row of the folder in `CREDITS.md`.

A folder may hold one line or all of them. A new recording takes the place of the old.

## Numbers

`spoken.json` holds how each number is said in each language. `npm run voice` names any line with a number that is not there.
