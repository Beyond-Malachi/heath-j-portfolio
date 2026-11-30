import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  BAR_COUNT,
  MAX_PITCH_MIDI,
  MAX_PITCH_INTERVAL,
  MAX_MELODY_TICKS,
  MIN_PITCH_MIDI,
  canTweakRhythm,
  createDefaultMelody,
  formatVariantNumber,
  getMelodyDurationSeconds,
  getNextVariantNumber,
  getNoteName,
  getPitchBounds,
  noteDurations,
  rhythmDurationChoices,
  tweakMelody,
  tweakRhythm,
} from '../../src/jingle-tweaker/domain';

function sequenceRandom(values: number[]): () => number {
  let index = 0;
  return () => values[index++] ?? 0;
}

describe('Jingle Tweaker melody domain', () => {
  it('creates a four-bar melody in 4/4 with quarter notes', () => {
    const melody = createDefaultMelody(() => 0);

    assert.equal(BAR_COUNT, 4);
    assert.equal(melody.length, 16);
    assert.equal(
      melody.reduce((total, note) => total + note.durationTicks, 0),
      MAX_MELODY_TICKS,
    );
    assert.ok(melody.every((note) => note.durationTicks === 8));
  });

  it('keeps generated pitches in range and adjacent intervals within an octave', () => {
    let randomCalls = 0;
    const melody = createDefaultMelody(
      () => ((randomCalls++ * 37) % 97) / 97,
    );

    assert.ok(
      melody.every(
        (note) => note.midi >= MIN_PITCH_MIDI && note.midi <= MAX_PITCH_MIDI,
      ),
    );
    assert.ok(
      melody.every(
        (note, index) =>
          index === 0 ||
          Math.abs(note.midi - melody[index - 1].midi) <= MAX_PITCH_INTERVAL,
      ),
    );
  });

  it('applies one to four weighted semitone shifts without changing rhythm', () => {
    const melody = createDefaultMelody(() => 0);
    const changed = tweakMelody(melody, () => 0);
    const changedNotes = changed.filter(
      (note, index) => note.midi !== melody[index].midi,
    );

    assert.ok(changedNotes.length >= 1 && changedNotes.length <= 4);
    assert.ok(
      changed.every(
        (note, index) => note.durationTicks === melody[index].durationTicks,
      ),
    );
    assert.ok(
      changedNotes.every(
        (note) => Math.abs(note.midi - melody[changed.indexOf(note)].midi) === 1,
      ),
    );
    assert.equal(getNoteName(61), 'C#4');
  });

  it('can select the twelve-semitone shift at the upper weighted boundary', () => {
    const melody = createDefaultMelody(() => 0);
    let randomCalls = 0;
    const changed = tweakMelody(melody, () => {
      randomCalls += 1;
      return randomCalls >= 17 ? 0.99 : 0;
    });
    const changedNote = changed.find((note, index) => note.midi !== melody[index].midi);

    assert.ok(changedNote);
    assert.equal(Math.abs(changedNote.midi - melody[changed.indexOf(changedNote)].midi), 12);
  });

  it('limits pitch shifts to neighboring intervals and the A3-C6 range', () => {
    const tenSemitoneGap = [
      { id: 'lower', midi: 60, durationTicks: 8, tieToNext: false },
      { id: 'upper', midi: 70, durationTicks: 8, tieToNext: false },
    ];
    const shiftedDown = tweakMelody(
      tenSemitoneGap,
      sequenceRandom([0, 0.9, 0.99, 0]),
    );
    const shiftedUp = tweakMelody(
      tenSemitoneGap,
      sequenceRandom([0, 0.9, 0.99, 0.99]),
    );
    const octaveGap = [
      { ...tenSemitoneGap[0], midi: 60 },
      { ...tenSemitoneGap[1], midi: 72 },
    ];
    const octaveAdjusted = tweakMelody(
      octaveGap,
      sequenceRandom([0, 0.9, 0.99, 0]),
    );
    const lowerBoundary = tweakMelody(
      [{ id: 'low', midi: MIN_PITCH_MIDI, durationTicks: 8, tieToNext: false }],
      sequenceRandom([0, 0.99, 0]),
    );
    const upperBoundary = tweakMelody(
      [{ id: 'high', midi: MAX_PITCH_MIDI, durationTicks: 8, tieToNext: false }],
      sequenceRandom([0, 0.99, 0.99]),
    );

    assert.equal(shiftedDown[0].midi, 58);
    assert.equal(shiftedUp[0].midi, 72);
    assert.equal(octaveAdjusted[0].midi, 72);
    assert.equal(lowerBoundary[0].midi, MIN_PITCH_MIDI + 12);
    assert.equal(upperBoundary[0].midi, MAX_PITCH_MIDI - 12);
    assert.deepEqual(getPitchBounds(tenSemitoneGap, 0), { min: 58, max: 82 });
    for (const melody of [
      shiftedDown,
      shiftedUp,
      octaveAdjusted,
      lowerBoundary,
      upperBoundary,
    ]) {
      assert.ok(
        melody.every(
          (note) => note.midi >= MIN_PITCH_MIDI && note.midi <= MAX_PITCH_MIDI,
        ),
      );
      assert.ok(
        melody.every(
          (note, index) =>
            index === 0 ||
            Math.abs(note.midi - melody[index - 1].midi) <= MAX_PITCH_INTERVAL,
        ),
      );
    }
  });

  it('keeps note entry to sixteenth notes and caps tied duration choices', () => {
    assert.deepEqual(
      noteDurations.map((duration) => duration.ticks),
      [32, 16, 8, 4, 2],
    );
    assert.deepEqual(rhythmDurationChoices, {
      whole: [32, 48, 56],
      half: [16, 24, 28],
      quarter: [8, 12],
      eighth: [4, 6],
      sixteenth: [2],
    });
  });

  it('labels variants with three digits and wraps after 999', () => {
    assert.equal(formatVariantNumber(1), 'Variant 001');
    assert.equal(formatVariantNumber(999), 'Variant 999');
    assert.equal(getNextVariantNumber(998), 999);
    assert.equal(getNextVariantNumber(999), 1);
  });

  it('changes one pair in bars one and three while preserving total time', () => {
    const melody = createDefaultMelody(() => 0);
    const changed = tweakRhythm(melody, () => 0.2);
    const changedIndices = changed.flatMap((note, index) =>
      note.durationTicks === melody[index].durationTicks ? [] : [index],
    );

    assert.deepEqual(changedIndices, [0, 1, 8, 9]);
    assert.ok(changed.every((note) => note.durationTicks !== 1));
    assert.equal(
      changed.reduce((total, note) => total + note.durationTicks, 0),
      MAX_MELODY_TICKS,
    );
    assert.equal(getMelodyDurationSeconds(changed), 8);
  });

  it('skips an empty fourth bar when bars two and four are selected', () => {
    const melody = createDefaultMelody(() => 0).slice(0, 12);
    const randomValues = [0.9, 0, 0];
    let randomIndex = 0;
    const changed = tweakRhythm(
      melody,
      () => randomValues[randomIndex++] ?? 0,
    );
    const changedIndices = changed.flatMap((note, index) =>
      note.durationTicks === melody[index].durationTicks ? [] : [index],
    );

    assert.deepEqual(changedIndices, [4, 5]);
  });

  it('uses the available alternating-bar pattern when the other pattern is empty', () => {
    const melody = createDefaultMelody(() => 0).slice(0, 4);
    const changed = tweakRhythm(melody, () => 0.9);
    const changedIndices = changed.flatMap((note, index) =>
      note.durationTicks === melody[index].durationTicks ? [] : [index],
    );

    assert.deepEqual(changedIndices, [2, 3]);
  });

  it('uses the next note symbol instead of a tied thirty-second when lengthening a sixteenth', () => {
    const melody = [
      { id: 'short', midi: 60, durationTicks: 2, tieToNext: false },
      { id: 'long', midi: 62, durationTicks: 4, tieToNext: false },
    ];
    const changed = tweakRhythm(melody, () => 0);

    assert.deepEqual(
      changed.map((note) => note.durationTicks),
      [4, 2],
    );
    assert.ok(changed.every((note) => note.durationTicks !== 1));
  });

  it('does not offer rhythm changes when sixteenth-note pairs cannot redistribute cleanly', () => {
    const melody = Array.from({ length: MAX_MELODY_TICKS / 2 }, (_, index) => ({
      id: `short-${index}`,
      midi: 60,
      durationTicks: 2,
      tieToNext: false,
    }));

    assert.equal(canTweakRhythm(melody), false);
    assert.deepEqual(tweakRhythm(melody), melody);
  });
});
