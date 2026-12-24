"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const scales = require("../scales.js");

const labels = scale => scale.notes.map(note => note.label);

test("spells A major from A2 with sharps", () => {
  assert.deepEqual(labels(scales.buildScale("major", "A", 45)),
    ["A2", "B2", "C♯3", "D3", "E3", "F♯3", "G♯3", "A3"]);
});

test("spells flat keys with flats, including C♭ in the right octave", () => {
  assert.deepEqual(labels(scales.buildScale("naturalMinor", "E♭", 51)),
    ["E♭3", "F3", "G♭3", "A♭3", "B♭3", "C♭4", "D♭4", "E♭4"]);
});

test("raises the seventh with a double sharp in G♯ harmonic minor", () => {
  const notes = scales.buildScale("harmonicMinor", "G♯", 56).notes;
  assert.equal(notes[6].label, "F𝄪4");
  assert.equal(notes[6].midi, 67);
});

test("spells pentatonic scales from their scale degrees", () => {
  assert.deepEqual(labels(scales.buildScale("minorPentatonic", "A", 45)),
    ["A2", "C3", "D3", "E3", "G3", "A3"]);
  assert.deepEqual(labels(scales.buildScale("majorPentatonic", "D♭", 49)),
    ["D♭3", "E♭3", "F3", "A♭3", "B♭3", "D♭4"]);
});

test("every heptatonic scale uses each letter exactly once and ascends", () => {
  for (const [typeKey, type] of Object.entries(scales.SCALE_TYPES)) {
    for (const rootName of type.roots) {
      const root = scales.parseNoteName(rootName);
      const scale = scales.buildScale(typeKey, rootName, 48 + root.pitchClass);
      const midis = scale.notes.map(note => note.midi);
      midis.slice(1).forEach((midi, index) => assert.ok(midi > midis[index], scale.name));
      assert.equal(midis.at(-1) - midis[0], 12, scale.name);
      if (type.degrees.length === 7) {
        const letters = new Set(scale.notes.slice(0, 7).map(note => note.name[0]));
        assert.equal(letters.size, 7, `${scale.name} should use every letter once`);
      }
    }
  }
});

test("picks roots whose whole octave fits in the range, low on the neck", () => {
  // E standard guitar: E2 (40) to B5 (83), lowest strings E2 and A2.
  assert.deepEqual(scales.rootMidiCandidates("A", 40, 83, [40, 45]), [45]);
  assert.deepEqual(scales.rootMidiCandidates("E", 40, 83, [40, 45]), [40, 52]);
  // Without a tuning every fitting octave is allowed.
  assert.deepEqual(scales.rootMidiCandidates("A", 40, 83), [45, 57, 69]);
  // B5 cannot fit an octave above it inside the range.
  assert.deepEqual(scales.rootMidiCandidates("B", 80, 83), []);
});

test("suggests starting frets on the two lowest strings", () => {
  assert.equal(scales.startPositionHint(45, [40, 45]),
    "Hint: try starting from fret 5 on the low E string, or the open A string.");
  assert.equal(scales.startPositionHint(52, [40, 45]),
    "Hint: try starting from fret 12 on the low E string, or fret 7 on the A string.");
  assert.equal(scales.startPositionHint(45, null), null);
});

test("spells scales and hints in solfège when asked", () => {
  const scale = scales.buildScale("major", "A", 45, "solfege");
  assert.equal(scale.name, "La major");
  assert.deepEqual(labels(scale),
    ["La2", "Si2", "Do♯3", "Re3", "Mi3", "Fa♯3", "Sol♯3", "La3"]);
  assert.equal(scales.buildScale("major", "B♭", 46, "solfege").name, "Si♭ major");
  assert.equal(scales.startPositionHint(45, [40, 45], "solfege"),
    "Hint: try starting from fret 5 on the low Mi string, or the open La string.");
});

const E_STANDARD = [40, 45, 50, 55, 59, 64];
const frets = board => board.positions.map(({ string, fret }) => `${string}:${fret}`);

test("fingers A major from fret 5 on the low E string", () => {
  const board = scales.fretboardPositions(scales.buildScale("major", "A", 45).notes, E_STANDARD);
  assert.deepEqual(board.start, { string: 0, fret: 5 });
  assert.deepEqual(frets(board), ["0:5", "0:7", "0:9", "1:5", "1:7", "1:9", "2:6", "2:7"]);
  assert.deepEqual(board.positions.map(p => p.isRoot), [true, false, false, false, false, false, false, true]);
});

test("fingers E major in open position", () => {
  const board = scales.fretboardPositions(scales.buildScale("major", "E", 40).notes, E_STANDARD);
  assert.deepEqual(frets(board), ["0:0", "0:2", "0:4", "1:0", "1:2", "1:4", "2:1", "2:2"]);
});

test("every guitar scale fingering stays on the neck and matches its pitches", () => {
  for (const [typeKey, type] of Object.entries(scales.SCALE_TYPES)) {
    for (const rootName of type.roots) {
      const rootMidi = scales.rootMidiCandidates(rootName, 40, 83, E_STANDARD)[0];
      const board = scales.fretboardPositions(
        scales.buildScale(typeKey, rootName, rootMidi).notes, E_STANDARD);
      for (const { midi, string, fret } of board.positions) {
        assert.ok(fret >= 0 && fret <= 19, `${rootName} ${typeKey}: fret ${fret}`);
        assert.equal(E_STANDARD[string] + fret, midi);
      }
    }
  }
});

test("has no fingering without a tuning", () => {
  assert.equal(scales.fretboardPositions(scales.buildScale("major", "A", 45).notes, null), null);
});

test("every scale group in the setup lists known scale types", () => {
  const html = require("node:fs").readFileSync(require("node:path").join(__dirname, "..", "index.html"), "utf8");
  const select = html.slice(html.indexOf('id="scale-set-select"'), html.indexOf("</select>", html.indexOf('id="scale-set-select"')));
  const values = [...select.matchAll(/<option value="([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(values.sort(), Object.keys(scales.SCALE_SETS).sort());
  for (const typeKeys of Object.values(scales.SCALE_SETS)) {
    assert.ok(typeKeys.length > 0);
    typeKeys.forEach(typeKey => assert.ok(scales.SCALE_TYPES[typeKey], typeKey));
  }
});

test("limits starting spots to the chosen fret range", () => {
  // A2: fret 5 on the low E string, or the open A string.
  assert.deepEqual(scales.startSpots(45, E_STANDARD, "any"), [{ string: 0, fret: 5 }, { string: 1, fret: 0 }]);
  assert.deepEqual(scales.startSpots(45, E_STANDARD, "first"), [{ string: 1, fret: 0 }]);
  assert.deepEqual(scales.startSpots(45, E_STANDARD, "other"), [{ string: 0, fret: 5 }]);
  assert.equal(scales.startPositionHint(45, E_STANDARD, "letters", "first"),
    "Hint: try starting from the open A string.");
  // D3 has a first-position start on the open D string.
  assert.deepEqual(scales.startSpots(50, E_STANDARD, "first"), [{ string: 2, fret: 0 }]);
  // A 4-string bass has no third-string starts.
  assert.deepEqual(scales.startSpots(38, [28, 33, 38, 43], "first"), []);
});

test("every key has a guitar start in each fret range", () => {
  for (const position of Object.keys(scales.START_POSITIONS)) {
    for (const rootName of scales.SCALE_TYPES.major.roots) {
      const found = scales.rootMidiCandidates(rootName, 40, 83, E_STANDARD, position)
        .some(rootMidi => scales.startSpots(rootMidi, E_STANDARD, position).length > 0);
      assert.ok(found, `${rootName} in ${position} positions`);
    }
  }
});

test("fingers first-position D major from the open D string", () => {
  const board = scales.fretboardPositions(scales.buildScale("major", "D", 50).notes, E_STANDARD, "first");
  assert.deepEqual(frets(board), ["2:0", "2:2", "2:4", "3:0", "3:2", "3:4", "4:2", "4:3"]);
});

test("other positions pick roots higher up the neck", () => {
  // F2 is at fret 1; F3 can start at fret 8 on the A string.
  assert.deepEqual(scales.rootMidiCandidates("F", 40, 83, E_STANDARD, "other"), [53]);
  assert.deepEqual(scales.startSpots(53, E_STANDARD, "other"), [{ string: 1, fret: 8 }]);
});

test("every scale starts inside the chosen fret range and stays on the neck", () => {
  for (const [position, range] of Object.entries(scales.START_POSITIONS)) {
    for (const [typeKey, type] of Object.entries(scales.SCALE_TYPES)) {
      for (const rootName of type.roots) {
        for (const rootMidi of scales.rootMidiCandidates(rootName, 40, 83, E_STANDARD, position)) {
          const board = scales.fretboardPositions(
            scales.buildScale(typeKey, rootName, rootMidi).notes, E_STANDARD, position);
          const where = `${rootName} ${typeKey} from ${rootMidi} (${position})`;
          assert.ok(board.start.fret >= range.low && board.start.fret <= range.high, where);
          for (const { midi, string, fret } of board.positions) {
            assert.ok(fret >= 0 && fret <= 19, `${where}: fret ${fret}`);
            assert.equal(E_STANDARD[string] + fret, midi, where);
          }
        }
      }
    }
  }
});
