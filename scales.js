(function (root) {
  "use strict";

  const LETTERS = ["C", "D", "E", "F", "G", "A", "B"];
  const SOLFEGE = ["Do", "Re", "Mi", "Fa", "Sol", "La", "Si"];
  const NATURAL_PITCH_CLASS = [0, 2, 4, 5, 7, 9, 11];
  const ACCIDENTAL_GLYPHS = { "-2": "𝄫", "-1": "♭", "0": "", "1": "♯", "2": "𝄪" };
  const ACCIDENTAL_VALUES = { "♭": -1, "♯": 1 };

  // Keys whose spelling needs no double accidentals in the parent scale.
  const MAJOR_ROOTS = ["C", "G", "D", "A", "E", "B", "F♯", "F", "B♭", "E♭", "A♭", "D♭"];
  const MINOR_ROOTS = ["A", "E", "B", "F♯", "C♯", "G♯", "D", "G", "C", "F", "B♭", "E♭"];

  // Each degree is [letter steps above the root, semitones above the root],
  // so every note is spelled from its scale degree (C♯, not D♭, in A major).
  const SCALE_TYPES = {
    major: {
      name: "major",
      roots: MAJOR_ROOTS,
      degrees: [[0, 0], [1, 2], [2, 4], [3, 5], [4, 7], [5, 9], [6, 11]]
    },
    naturalMinor: {
      name: "natural minor",
      roots: MINOR_ROOTS,
      degrees: [[0, 0], [1, 2], [2, 3], [3, 5], [4, 7], [5, 8], [6, 10]]
    },
    harmonicMinor: {
      name: "harmonic minor",
      roots: MINOR_ROOTS,
      degrees: [[0, 0], [1, 2], [2, 3], [3, 5], [4, 7], [5, 8], [6, 11]]
    },
    melodicMinor: {
      name: "melodic minor",
      roots: MINOR_ROOTS,
      degrees: [[0, 0], [1, 2], [2, 3], [3, 5], [4, 7], [5, 9], [6, 11]]
    },
    majorPentatonic: {
      name: "major pentatonic",
      roots: MAJOR_ROOTS,
      degrees: [[0, 0], [1, 2], [2, 4], [4, 7], [5, 9]]
    },
    minorPentatonic: {
      name: "minor pentatonic",
      roots: MINOR_ROOTS,
      degrees: [[0, 0], [2, 3], [3, 5], [4, 7], [6, 10]]
    }
  };

  // The scale groups offered in the Play the scale setup.
  const SCALE_SETS = {
    all: Object.keys(SCALE_TYPES),
    "major-minor": ["major", "naturalMinor"],
    major: ["major"],
    "all-minor": ["naturalMinor", "harmonicMinor", "melodicMinor"],
    "natural-minor": ["naturalMinor"],
    "harmonic-minor": ["harmonicMinor"],
    "melodic-minor": ["melodicMinor"],
    pentatonic: ["majorPentatonic", "minorPentatonic"],
    "major-pentatonic": ["majorPentatonic"],
    "minor-pentatonic": ["minorPentatonic"]
  };

  function parseNoteName(name) {
    const letterIndex = LETTERS.indexOf(name[0]);
    if (letterIndex < 0) throw new RangeError(`Unknown note name: ${name}`);
    const accidental = [...name.slice(1)].reduce((sum, glyph) => {
      if (!(glyph in ACCIDENTAL_VALUES)) throw new RangeError(`Unknown accidental in ${name}`);
      return sum + ACCIDENTAL_VALUES[glyph];
    }, 0);
    return {
      letterIndex,
      accidental,
      pitchClass: (NATURAL_PITCH_CLASS[letterIndex] + accidental + 12) % 12
    };
  }

  // Name a letter + accidental in the chosen notation: "letters" (C♯) or
  // "solfege" (Do♯).
  function noteName(letterIndex, accidental, notation = "letters") {
    const base = notation === "solfege" ? SOLFEGE[letterIndex] : LETTERS[letterIndex];
    return base + ACCIDENTAL_GLYPHS[accidental];
  }

  // Spell a MIDI note with a given letter, e.g. (61, "C") -> "C♯4",
  // (59, "C") -> "C♭4". The octave follows the letter, as in scientific
  // pitch notation.
  function spellMidi(midi, letterIndex, notation = "letters") {
    const offset = (midi % 12) - NATURAL_PITCH_CLASS[letterIndex];
    const accidental = ((offset % 12) + 18) % 12 - 6;
    const name = noteName(letterIndex, accidental, notation);
    const octave = Math.floor((midi - accidental) / 12) - 1;
    return { midi, letterIndex, accidental, name, octave, label: `${name}${octave}` };
  }

  // Ascending one-octave scale starting at rootMidi, ending on the root an
  // octave higher. rootName is always a letter name (e.g. "F♯"); notation
  // only changes how the notes and the scale name are displayed.
  function buildScale(typeKey, rootName, rootMidi, notation = "letters") {
    const type = SCALE_TYPES[typeKey];
    if (!type) throw new RangeError(`Unknown scale type: ${typeKey}`);
    const root = parseNoteName(rootName);
    if (rootMidi % 12 !== root.pitchClass) {
      throw new RangeError(`MIDI ${rootMidi} is not a ${rootName}`);
    }
    const notes = type.degrees.map(([steps, semitones]) =>
      spellMidi(rootMidi + semitones, (root.letterIndex + steps) % 7, notation)
    );
    notes.push(spellMidi(rootMidi + 12, root.letterIndex, notation));
    const displayRoot = noteName(root.letterIndex, root.accidental, notation);
    return { typeKey, rootName, name: `${displayRoot} ${type.name}`, notes };
  }

  // MIDI notes for rootName whose whole octave fits within [lowMidi, highMidi].
  // With an open-string tuning, prefer roots within the first 12 frets of the
  // lowest string, so the scale starts in a familiar low position.
  // With a "first" or "other" starting-fret choice, only roots that can be
  // played within that fret range are kept.
  function rootMidiCandidates(rootName, lowMidi, highMidi, strings = null, position = "any") {
    const { pitchClass } = parseNoteName(rootName);
    const candidates = [];
    for (let midi = lowMidi; midi + 12 <= highMidi; midi++) {
      if (midi % 12 === pitchClass) candidates.push(midi);
    }
    if (strings && strings.length && position !== "any") {
      return candidates.filter(midi => startSpots(midi, strings, position).length > 0);
    }
    if (strings && strings.length) {
      const lowPosition = candidates.filter(midi => midi - strings[0] <= 12);
      if (lowPosition.length) return lowPosition;
    }
    return candidates;
  }

  function stringName(openMidi, notation = "letters") {
    return spellMidi(openMidi, naturalLetterFor(openMidi), notation).name;
  }

  function naturalLetterFor(midi) {
    const exact = NATURAL_PITCH_CLASS.indexOf(midi % 12);
    // Black-key open strings (e.g. E♭ tuning) are named with a flat.
    return exact >= 0 ? exact : NATURAL_PITCH_CLASS.indexOf((midi + 1) % 12);
  }

  // Suggested starting spots on the two lowest strings, e.g. A2 in E
  // standard -> fret 5 on the low E string, or the open A string. Only a
  // hint: any fingering that plays the right pitches counts.
  // Fret ranges for where the root may be played, by the "Starting fret"
  // setting: first positions (open strings to fret 4), other positions
  // (frets 5-12), or any position (frets 0-12).
  const START_POSITIONS = {
    any: { low: 0, high: 12 },
    first: { low: 0, high: 4 },
    other: { low: 5, high: 12 }
  };

  // Where the root can be played within the chosen fret range, lowest string
  // first. The two lowest strings are used; first positions may also use the
  // third string on 5+ string instruments, so every key (D and E♭ on guitar)
  // has a first-position start.
  function startSpots(rootMidi, strings, position = "any") {
    if (!strings || !strings.length) return [];
    const range = START_POSITIONS[position] || START_POSITIONS.any;
    const count = position === "first" && strings.length >= 5 ? 3 : 2;
    return strings.slice(0, count)
      .map((openMidi, string) => ({ string, fret: rootMidi - openMidi }))
      .filter(({ fret }) => fret >= range.low && fret <= range.high);
  }

  function startPositionHint(rootMidi, strings, notation = "letters", position = "any") {
    const spots = startSpots(rootMidi, strings, position).map(({ string, fret }) => {
      const name = `${string === 0 ? "low " : ""}${stringName(strings[string], notation)} string`;
      return fret === 0 ? `the open ${name}` : `fret ${fret} on the ${name}`;
    });
    if (!spots.length) return null;
    return `Hint: try starting from ${spots.join(", or ")}.`;
  }

  // The first suggested start within the chosen fret range, as named first
  // by startPositionHint.
  function startPosition(rootMidi, strings, position = "any") {
    return startSpots(rootMidi, strings, position)[0] || null;
  }

  // One way to finger the scale in a single position, starting from the
  // suggested string and fret. Each note stays on the current string while it
  // fits a box of about one finger per fret (one fret below the start up to
  // four above it), otherwise it moves up to the next string. strings lists
  // every open string from lowest to highest pitch.
  function fretboardPositions(notes, strings, position = "any") {
    const start = startPosition(notes[0].midi, strings, position);
    if (!start) return null;
    const lowFret = Math.max(0, start.fret - 1);
    const highFret = start.fret === 0 ? 4 : start.fret + 4;
    const rootPitchClass = notes[0].midi % 12;
    let string = start.string;

    const positions = notes.map(note => {
      let fret = note.midi - strings[string];
      while (fret > highFret && string < strings.length - 1 && note.midi >= strings[string + 1]) {
        string++;
        fret = note.midi - strings[string];
      }
      return {
        midi: note.midi,
        name: note.name,
        string,
        fret,
        isRoot: note.midi % 12 === rootPitchClass
      };
    });
    return { start, lowFret, highFret, positions };
  }

  // ---- Triads (Guess the triad) ----

  // Each chord tone is [letter steps above the root, semitones above the
  // root]. Roots are chosen so no tone needs a double accidental.
  const TRIAD_TYPES = {
    major: {
      name: "major",
      roots: MAJOR_ROOTS,
      tones: [[0, 0], [2, 4], [4, 7]]
    },
    minor: {
      name: "minor",
      roots: MINOR_ROOTS,
      tones: [[0, 0], [2, 3], [4, 7]]
    },
    diminished: {
      name: "diminished",
      roots: ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"],
      tones: [[0, 0], [2, 3], [4, 6]]
    },
    augmented: {
      name: "augmented",
      roots: ["C", "D♭", "D", "E♭", "E", "F", "G♭", "G", "A♭", "A", "B♭"],
      tones: [[0, 0], [2, 4], [4, 8]]
    }
  };

  // The string sets offered in the Guess the triad setup, as the index of
  // each set's lowest string on a six-string guitar (0 = strings 6-5-4).
  const TRIAD_STRING_SETS = {
    all: [0, 1, 2, 3],
    low: [0, 1],
    high: [2, 3],
    "6-5-4": [0],
    "5-4-3": [1],
    "4-3-2": [2],
    "3-2-1": [3]
  };

  // The triad groups offered in the Guess the triad setup.
  const TRIAD_SETS = {
    all: ["major", "minor", "diminished", "augmented"],
    "major-minor": ["major", "minor"],
    "major-minor-diminished": ["major", "minor", "diminished"],
    major: ["major"],
    minor: ["minor"],
    diminished: ["diminished"],
    augmented: ["augmented"]
  };

  // A triad in close root position from rootMidi: root, 3rd and 5th, each
  // spelled from its chord degree (C♯ E G♯ for C♯ minor).
  function buildTriad(typeKey, rootName, rootMidi, notation = "letters") {
    const type = TRIAD_TYPES[typeKey];
    if (!type) throw new RangeError(`Unknown triad type: ${typeKey}`);
    const root = parseNoteName(rootName);
    if (rootMidi % 12 !== root.pitchClass) {
      throw new RangeError(`MIDI ${rootMidi} is not a ${rootName}`);
    }
    const notes = type.tones.map(([steps, semitones]) =>
      spellMidi(rootMidi + semitones, (root.letterIndex + steps) % 7, notation)
    );
    const displayRoot = noteName(root.letterIndex, root.accidental, notation);
    return { typeKey, rootName, name: `${displayRoot} ${type.name}`, notes };
  }

  // Close triad shapes on three adjacent strings, lowest note first: root
  // position (root, 3rd, 5th), first inversion (3rd, 5th, root) and second
  // inversion (5th, root, 3rd). Offsets are semitones from the root.
  function inversionOffsets(type) {
    const [, third] = type.tones[1];
    const [, fifth] = type.tones[2];
    return [
      { inversion: 0, tones: [0, 1, 2], offsets: [0, third, fifth] },
      { inversion: 1, tones: [1, 2, 0], offsets: [third - 12, fifth - 12, 0] },
      { inversion: 2, tones: [2, 0, 1], offsets: [fifth - 12, 0, third] }
    ];
  }

  // Every way to play the triad on three adjacent strings with the root on
  // frets 0 to maxRootFret. The 3rd and 5th may sit on any fret up to maxFret
  // (so above fret 12 too), all within maxSpan frets of each other (open
  // strings don't count towards the span). With inversions false only root
  // position shapes are returned. stringSets limits the shapes to the string
  // sets starting at those indices (0 = lowest three strings); null allows
  // every set. strings lists the open strings from lowest to highest pitch.
  function triadVoicings(typeKey, rootName, strings,
    { inversions = true, stringSets = null, maxRootFret = 12, maxFret = 19, maxSpan = 4 } = {}) {
    const type = TRIAD_TYPES[typeKey];
    if (!type) throw new RangeError(`Unknown triad type: ${typeKey}`);
    const { pitchClass } = parseNoteName(rootName);
    const shapes = inversionOffsets(type).filter(shape => inversions || shape.inversion === 0);
    const voicings = [];
    for (let string = 0; string + 2 < strings.length; string++) {
      if (stringSets && !stringSets.includes(string)) continue;
      for (const { inversion, tones, offsets } of shapes) {
        const rootIndex = tones.indexOf(0);
        for (let rootFret = 0; rootFret <= maxRootFret; rootFret++) {
          const rootMidi = strings[string + rootIndex] + rootFret;
          if (rootMidi % 12 !== pitchClass) continue;
          const midis = offsets.map(offset => rootMidi + offset);
          const frets = midis.map((midi, index) => midi - strings[string + index]);
          if (frets.some(fret => fret < 0 || fret > maxFret)) continue;
          const fretted = frets.filter(fret => fret > 0);
          if (fretted.length && Math.max(...fretted) - Math.min(...fretted) > maxSpan) continue;
          voicings.push({ rootMidi, inversion, string, tones, midis, frets });
        }
      }
    }
    return voicings;
  }

  // Fretboard positions for one voicing (lowest string first), in the shape
  // the diagram draws. Note names come from the triad's spelling.
  function triadPositions(triad, voicing) {
    return voicing.midis.map((midi, index) => {
      const tone = voicing.tones[index];
      return {
        midi,
        name: triad.notes[tone].name,
        string: voicing.string + index,
        fret: voicing.frets[index],
        isRoot: tone === 0
      };
    });
  }

  const scales = {
    SCALE_TYPES,
    SCALE_SETS,
    parseNoteName,
    noteName,
    spellMidi,
    buildScale,
    rootMidiCandidates,
    startPositionHint,
    START_POSITIONS,
    startSpots,
    startPosition,
    fretboardPositions,
    stringName,
    TRIAD_TYPES,
    TRIAD_SETS,
    TRIAD_STRING_SETS,
    buildTriad,
    triadVoicings,
    triadPositions
  };

  if (typeof module === "object" && module.exports) {
    module.exports = scales;
  } else {
    root.scales = scales;
  }
})(globalThis);
