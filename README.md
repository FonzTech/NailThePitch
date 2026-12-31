# Nail The Pitch

## Live web app

Try it online: **[https://fonztech.github.io/NailThePitch/](https://fonztech.github.io/NailThePitch/)**

## Know the note. Own the sound.

Nail The Pitch is a small web app for training your **absolute pitch**, one note at a time. Listen closely, trust your instinct, and watch your ear get sharper - no scores to chase, just progress to make.

## Features

- **Seven training modes:**
  1. **Find the octave** - hear the pitch and pinpoint its place.
  2. **Name the note** - recognize the note, whatever the octave.
  3. **Note & octave** - the full picture: identify note and octave in one go.
  4. **Live note detection** - play a note on your guitar and let the
     microphone hear it and score your pitch against a target.
  5. **Read the staff** - a treble staff with a G clef shows a random note
     (natural, sharp, or flat) and you name it by sight; the note is also
     played so you can link the written note to its sound. The setup chooses
     the range: with ledger lines (B♭3 to B♭5), without ledger lines (notes on
     the staff only, D4 to G5), or only ledger lines (below and above it).
  6. **Play the scale** - a random scale (e.g. A major) is listed note by
     note, and you play it ascending on your guitar. The next note unlocks
     only once the current one is detected correctly, or you skip it. A hint
     suggests where to start on the neck (e.g. fret 5 on the low E string),
     but any fingering that plays the right pitches counts.
     The setup lets you practise all scales, major and natural minor, or a
     single family: major, minor (natural, harmonic, melodic - together or
     one at a time), or pentatonic (major, minor, or both).
     On guitar and bass, **Starting fret** picks where the hint and diagram
     start the scale: first positions (open strings to fret 4), other
     positions (frets 5-12), or any position.
  7. **Guess the triad** - a three-note chord shape is drawn on a guitar
     fretboard and strummed; name it from six choices (e.g. A minor). After
     you answer, the note names appear and the root is highlighted. The setup
     picks the triads (all, major & minor, major/minor/diminished, or one
     kind: major, minor, diminished or augmented), the shapes (root position
     and inversions, or root position only), the strings (all sets, low or
     high strings, or one set such as 3-2-1), and the note names. The root is
     always on frets 0-12; the 3rd and 5th may sit higher.
     When the scale is complete, a fretboard diagram shows one way to play
     it, starting from the suggested string and fret, until you continue with
     **Next scale** - or hands-free, by playing the instrument's lowest or
     highest open string (E2 or E4 on a standard guitar). Guitar and bass
     ranges only.

- **Configurable sessions** - choose the octave, the number of answer options,
  and letter (C D E) or solfège (Do Re Mi) note names. The live-play modes
  (Live note detection, Play the scale) also offer the note-name choice,
  alongside the instrument range.

- **Recorded piano samples** played and pitch-shifted with the Web Audio API.
- **Live session statistics** - time, correct answers, incorrect answers, and question count.
- **Instant feedback** with random distractors for every question.
- **Responsive, accessible interface** (ARIA, keyboard navigation).
- **Switchable dark theme** - toggle button on the game selector screen.
- **Zero dependencies**: just HTML, CSS, and vanilla JavaScript.

## Stack

| Technology | Role |
|------------|------|
| HTML5 | Page structure |
| CSS3 | Styling and responsive layout |
| JavaScript (vanilla) | Game logic and piano sample playback |
| Web Audio API | Sample playback and pitch shifting (MIDI 36-95) |
| getUserMedia + autocorrelation | Live microphone pitch detection (`get-pitch.js`) |
| Scale theory | Scale and triad spelling, root choice, fret hints and chord shapes (`scales.js`) |
| Node.js test runner | Automated pitch-detection tests (no packages) |

## Installation

No build step or packages required. Over a real web server the app plays
recorded piano WAVs; opened directly from disk it automatically falls back to a
built-in synthesized tone. The two paths are described below.

### Option A - over a web server (recorded piano samples)

The browser must be able to fetch the WAV files, which requires serving the
folder (plain `file://` won't work). The six piano samples are already in the
repository, so any static file server will do. For example, with Node.js
(`npx` runs `serve` on the fly - nothing is installed into the project):

```bash
git clone <repository-url>
cd <repo-directory>
npx serve -l tcp://0.0.0.0:8000
# then open http://localhost:8000
```

Or, with Python, `python3 -m http.server 8000`.

Binding to `0.0.0.0` also lets other devices on your network open the app at
`http://<your-computer-ip>:8000`. Note that browsers only allow microphone
access on `localhost` or over HTTPS, so **Live note detection** won't work from
another device over plain HTTP; the other modes work fine.

The samples are `C2.wav`, `C3.wav`, `C4.wav`, `C5.wav`, `C6.wav`, and
`C7.wav`, recorded from the same piano. C7 provides a nearby anchor for the
game's highest notes (up to B6).

### Option B - direct from disk (no server)

Just open `index.html` in a browser. Because WAV fetching is blocked under
`file://`, the app detects this and uses a built-in Web Audio synthesizer
instead, so the game still works with no files or server.

The detected engine is also announced in the browser console on load, e.g.
`Nail The Pitch: using recorded piano WAV samples (pitch-shifted).` or
`Nail The Pitch: using the built-in synthesizer engine.`

**Tip:** for the best experience, use **headphones**.

## Usage

1. On the home screen, choose one of the training modes.
2. Tap (or click) the sound orb to play the note again as often as you like.
3. Pick your answer from the options shown.
4. Get instant feedback and move on to the next note.
5. Use **Back to menu** to return to the mode selection.

## Project structure

```
repo root/
├── index.html          # Home, game, detect, and staff screens plus setup modals
├── styles.css          # Styling, layout, animations, and dark theme
├── script.js           # Game logic, sample playback, mic and staff rendering
├── get-pitch.js        # Autocorrelation pitch detector (browser and Node)
├── scales.js           # Scale and triad theory, fret hints and shapes (browser and Node)
├── C2.wav-C7.wav       # Piano samples
├── favicon.png         # Site favicon
├── .github/workflows/  # GitHub Action that runs the tests and deploys
├── tests/
│   ├── get-pitch.test.js  # Pitch-detection tests (node --test)
│   ├── scales.test.js     # Scale spelling and hint tests
│   ├── triads.test.js     # Triad spelling and shape tests
│   └── *.wav              # Guitar pluck fixtures, e.g. E2.wav, Fsharp4.wav
├── LICENSE.md          # LGPL-3.0 license text
├── README.md           # Project documentation
└── .gitignore
```

## Deployment

Every push to `master` triggers the **Deploy to GitHub Pages** GitHub Action
(`.github/workflows/deploy-pages.yml`). It runs the tests and, if they pass,
collects the app files and piano samples into a Pages artifact and deploys it
directly - no `gh-pages` branch involved. It can also be run manually from the
Actions tab.

This requires **Settings -> Pages -> Build and deployment -> Source** set to
**GitHub Actions**.

## Pitch detection tests

The automated guitar pitch-detection tests use pluck recordings from the
[Guitar Notes Dataset on Kaggle](https://www.kaggle.com/datasets/mohammedalkooheji/guitar-notes-dataset).
The dataset is licensed under
[Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)](https://creativecommons.org/licenses/by-sa/4.0/).
The fixture filenames were adapted to simple note names with octave numbers,
such as `D2.wav` and `Fsharp4.wav` (uppercase letter, `sharp` for ♯, optional
`-2` suffix for a second take), for test discovery and expected-pitch matching.

Run the tests with `node --test`. `tests/scales.test.js` covers scale
spelling, root choice, and fret hints. The pitch-detection tests check that:

- every chromatic pitch from E2 through E4 is detected,
- a plucked note is held steadily for at least one second,
- the fundamental wins when a G2's second harmonic is stronger,
- silence returns `null`.

## How the sound works

The app serves two playback paths and picks one automatically:

- **Web server (http/https):** the six piano WAVs are fetched and decoded on
  first playback. For each target MIDI pitch, the closest C-note sample is
  chosen and its `AudioBufferSourceNode` playback rate set to the matching
  semitone interval. This preserves the recorded attack and decay while
  covering C2-B6 without a sample for every key.
- **Direct from disk (file://):** `fetch` of local files is blocked, so the app
  falls back to a built-in synthesizer that builds each note from a fundamental
  plus harmonics with an amplitude envelope.

The check is `location.protocol` - a real server means samples, otherwise synth.
The choice is logged to the browser console on startup.

## How live detection works

Live note detection reads the microphone through `getUserMedia` and passes
each audio chunk to `get-pitch.js`. The detector downsamples high sample rates,
ignores near-silence, finds the strongest autocorrelation peak, guards against
subharmonic (octave) errors, and refines the result with peak interpolation.
In the game, a reading is smoothed and must stay on the target note for 500 ms
before it counts as a hit. Detection covers C0-B8 (MIDI 12-119).

**Play the scale** uses the same detector. Notes are spelled from their scale
degrees (C♯ rather than D♭ in A major), and the scale's octave is picked so
the whole scale fits your instrument's range. On guitar and bass, the root is
also kept within the first 12 frets of the lowest string. The fretboard diagram
keeps each note on the current string while it fits a box of about one
finger per fret (one fret below the start to four above), then moves up to
the next string. After each correct
note, the note you just played is ignored while it keeps ringing, so it is
not counted as a wrong note for the next target.

## License

GNU Lesser General Public License v3.0 (LGPL-3.0). See [LICENSE.md](LICENSE.md) for details.
