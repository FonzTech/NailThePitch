"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const scales = require("../scales.js");

const E_STANDARD = [40, 45, 50, 55, 59, 64];
const labels = triad => triad.notes.map(note => note.label);

test("spells triads from their chord degrees", () => {
  assert.deepEqual(labels(scales.buildTriad("major", "C", 48)), ["C3", "E3", "G3"]);
  assert.deepEqual(labels(scales.buildTriad("minor", "C♯", 49)), ["C♯3", "E3", "G♯3"]);
  assert.deepEqual(labels(scales.buildTriad("diminished", "F", 53)), ["F3", "A♭3", "C♭4"]);
  assert.deepEqual(labels(scales.buildTriad("augmented", "E", 52)), ["E3", "G♯3", "B♯3"]);
  assert.equal(scales.buildTriad("minor", "A", 45, "solfege").name, "La minor");
});

test("no triad root needs a double accidental", () => {
  for (const [typeKey, type] of Object.entries(scales.TRIAD_TYPES)) {
    for (const rootName of type.roots) {
      const { pitchClass } = scales.parseNoteName(rootName);
      for (const note of scales.buildTriad(typeKey, rootName, 48 + pitchClass).notes) {
        assert.ok(!/[𝄪𝄫]/u.test(note.name), `${rootName} ${typeKey}: ${note.name}`);
      }
    }
  }
});

test("finds C major shapes on adjacent strings", () => {
  const shapes = scales.triadVoicings("major", "C", E_STANDARD)
    .map(v => `${v.inversion}@${v.string}:${v.frets.join("-")}`);
  assert.ok(shapes.includes("0@0:8-7-5"), shapes.join(" "));   // root on the low E string
  assert.ok(shapes.includes("0@1:3-2-0"), shapes.join(" "));   // open-position C
  assert.ok(shapes.includes("1@3:9-8-8"), shapes.join(" "));   // E G C on the top strings
  assert.ok(shapes.includes("2@2:5-5-5"), shapes.join(" "));   // G C E on D G B
});

test("root position only leaves out the inversions", () => {
  const voicings = scales.triadVoicings("major", "C", E_STANDARD, { inversions: false });
  assert.ok(voicings.length > 0);
  assert.ok(voicings.every(v => v.inversion === 0));
});

test("every triad voicing has its root on frets 0-12 and matches its pitches", () => {
  for (const [typeKey, type] of Object.entries(scales.TRIAD_TYPES)) {
    for (const rootName of type.roots) {
      for (const inversions of [true, false]) {
        const voicings = scales.triadVoicings(typeKey, rootName, E_STANDARD, { inversions });
        assert.ok(voicings.length > 0, `${rootName} ${typeKey}`);
        for (const voicing of voicings) {
          const triad = scales.buildTriad(typeKey, rootName, voicing.rootMidi);
          const positions = scales.triadPositions(triad, voicing);
          const root = positions.find(p => p.isRoot);
          assert.ok(root.fret >= 0 && root.fret <= 12, `${rootName} ${typeKey} root fret ${root.fret}`);
          for (const { midi, string, fret, name } of positions) {
            assert.ok(fret >= 0 && fret <= 19);
            assert.equal(E_STANDARD[string] + fret, midi, `${rootName} ${typeKey}`);
            assert.equal(scales.parseNoteName(name.replace(/[^A-G♯♭]/gu, "")).pitchClass, midi % 12);
          }
        }
      }
    }
  }
});

test("lets the 3rd and 5th sit above fret 12", () => {
  // First inversion on D G B with the root at fret 12 on the B string:
  // B major is D♯ F♯ B at frets 13-11-12.
  const voicing = scales.triadVoicings("major", "B", E_STANDARD)
    .find(v => v.inversion === 1 && v.string === 2 && v.frets[2] === 12);
  assert.ok(voicing);
  assert.deepEqual(voicing.frets, [13, 11, 12]);
});

test("every triad group lists known triad types", () => {
  for (const typeKeys of Object.values(scales.TRIAD_SETS)) {
    assert.ok(typeKeys.length > 0);
    typeKeys.forEach(typeKey => assert.ok(scales.TRIAD_TYPES[typeKey], typeKey));
  }
});

test("limits shapes to the chosen string sets", () => {
  for (const [key, sets] of Object.entries(scales.TRIAD_STRING_SETS)) {
    const voicings = scales.triadVoicings("minor", "A", E_STANDARD, { stringSets: sets });
    assert.ok(voicings.length > 0, key);
    assert.ok(voicings.every(v => sets.includes(v.string)), key);
  }
});

test("with inversions, every triad fits every single string set", () => {
  for (const [typeKey, type] of Object.entries(scales.TRIAD_TYPES)) {
    for (const rootName of type.roots) {
      for (const set of [0, 1, 2, 3]) {
        const voicings = scales.triadVoicings(typeKey, rootName, E_STANDARD, { stringSets: [set] });
        assert.ok(voicings.length > 0, `${rootName} ${typeKey} on set ${set}`);
      }
    }
  }
});
