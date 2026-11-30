import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  BAR_COUNT,
  MAX_MELODY_TICKS,
  canTweakRhythm,
  createDefaultMelody,
  getMelodyDurationSeconds,
  getNoteName,
  tweakMelody,
  tweakRhythm,
} from '../../src/jingle-tweaker/domain';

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
      return randomCalls === 18 ? 0.99 : 0;
    });
    const changedNote = changed.find((note, index) => note.midi !== melody[index].midi);

    assert.ok(changedNote);
    assert.equal(Math.abs(changedNote.midi - melody[changed.indexOf(changedNote)].midi), 12);
  });

  it('changes rhythm in adjacent, non-overlapping pairs while preserving total time', () => {
    const melody = createDefaultMelody(() => 0);
    const changed = tweakRhythm(melody, () => 0);
    const changedIndices = changed.flatMap((note, index) =>
      note.durationTicks === melody[index].durationTicks ? [] : [index],
    );

    assert.ok(changedIndices.length >= 2 && changedIndices.length <= 8);
    for (let index = 1; index < changedIndices.length; index += 2) {
      assert.ok(changedIndices[index] - changedIndices[index - 1] <= 1);
      if (index + 1 < changedIndices.length) {
        assert.ok(changedIndices[index + 1] - changedIndices[index] > 1);
      }
    }
    assert.equal(
      changed.reduce((total, note) => total + note.durationTicks, 0),
      MAX_MELODY_TICKS,
    );
    assert.equal(getMelodyDurationSeconds(changed), 8);
  });

  it('does not offer rhythm changes when every adjacent pair is thirty-second notes', () => {
    const melody = Array.from({ length: MAX_MELODY_TICKS }, (_, index) => ({
      id: `short-${index}`,
      midi: 60,
      durationTicks: 1,
      tieToNext: false,
    }));

    assert.equal(canTweakRhythm(melody), false);
    assert.deepEqual(tweakRhythm(melody), melody);
  });

  it('can extend a shortest note by borrowing from its longer neighbor', () => {
    const melody = [
      { id: 'short', midi: 60, durationTicks: 1, tieToNext: false },
      { id: 'long', midi: 62, durationTicks: 8, tieToNext: false },
    ];
    const randomValues = [0, 0, 0.9, 0];
    let randomIndex = 0;

    const changed = tweakRhythm(melody, () => randomValues[randomIndex++] ?? 0);

    assert.ok(changed[0].durationTicks > melody[0].durationTicks);
    assert.ok(changed[1].durationTicks < melody[1].durationTicks);
    assert.equal(
      changed[0].durationTicks + changed[1].durationTicks,
      melody[0].durationTicks + melody[1].durationTicks,
    );
  });
});
