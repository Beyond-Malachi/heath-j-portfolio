export const TICKS_PER_BAR = 32;
export const BAR_COUNT = 4;
export const MAX_MELODY_TICKS = TICKS_PER_BAR * BAR_COUNT;
export const MIN_PITCH_MIDI = 57;
export const MAX_PITCH_MIDI = 84;
export const MAX_PITCH_INTERVAL = 12;

export const noteDurations = [
  { label: 'Whole', ticks: 32 },
  { label: 'Half', ticks: 16 },
  { label: 'Quarter', ticks: 8 },
  { label: 'Eighth', ticks: 4 },
  { label: 'Sixteenth', ticks: 2 },
] as const;

export const rhythmDurationChoices = {
  whole: [32, 48, 56],
  half: [16, 24, 28],
  quarter: [8, 12],
  eighth: [4, 6],
  sixteenth: [2],
} as const;

export interface MusicalNote {
  id: string;
  midi: number;
  durationTicks: number;
  tieToNext: boolean;
}

export type VariationKind = 'melody' | 'rhythm';

export interface MelodyVariation {
  notes: MusicalNote[];
  kind: VariationKind;
  number: number;
}

const scalePitches = [60, 62, 64, 65, 67, 69, 71, 72, 74];
const semitoneWeights = [
  18, 15, 12, 10, 9, 8, 7, 6, 5, 4, 3, 2,
];

export function createDefaultMelody(random = Math.random): MusicalNote[] {
  let previousPitch: number | undefined;
  return Array.from({ length: 16 }, (_, index) => {
    const previous = previousPitch;
    const availablePitches =
      previous === undefined
        ? scalePitches
        : scalePitches.filter(
            (pitch) => Math.abs(pitch - previous) <= MAX_PITCH_INTERVAL,
          );
    const midi =
      availablePitches[Math.floor(random() * availablePitches.length)];
    previousPitch = midi;
    return {
      id: `note-${index + 1}`,
      midi,
      durationTicks: 8,
      tieToNext: false,
    };
  });
}

export function getPitchBounds(
  notes: MusicalNote[],
  index: number,
): { min: number; max: number } {
  const minNeighbors = [notes[index - 1], notes[index + 1]].filter(
    (note): note is MusicalNote => note !== undefined,
  );
  return {
    min: Math.max(
      MIN_PITCH_MIDI,
      ...minNeighbors.map((note) => note.midi - MAX_PITCH_INTERVAL),
    ),
    max: Math.min(
      MAX_PITCH_MIDI,
      ...minNeighbors.map((note) => note.midi + MAX_PITCH_INTERVAL),
    ),
  };
}

export function getNoteName(midi: number): string {
  const pitchNames = [
    'C',
    'C#',
    'D',
    'D#',
    'E',
    'F',
    'F#',
    'G',
    'G#',
    'A',
    'A#',
    'B',
  ];
  const pitchClass = ((midi % 12) + 12) % 12;
  const octave = Math.floor(midi / 12) - 1;
  return `${pitchNames[pitchClass]}${octave}`;
}

function chooseSemitoneShift(random: () => number): number {
  const weightedTotal = semitoneWeights.reduce((sum, weight) => sum + weight, 0);
  let choice = Math.min(Math.floor(random() * weightedTotal), weightedTotal - 1);
  for (let index = 0; index < semitoneWeights.length; index += 1) {
    choice -= semitoneWeights[index];
    if (choice < 0) return index + 1;
  }
  return semitoneWeights.length;
}

function chooseDistinctIndices(
  count: number,
  length: number,
  random: () => number,
): number[] {
  const indices = Array.from({ length }, (_, index) => index);
  for (let index = indices.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [indices[index], indices[swapIndex]] = [indices[swapIndex], indices[index]];
  }
  return indices.slice(0, count);
}

export function formatVariantNumber(number: number): string {
  return `Variant ${String(number).padStart(3, '0')}`;
}

export function getNextVariantNumber(number: number): number {
  return number >= 999 ? 1 : number + 1;
}

export function tweakMelody(
  notes: MusicalNote[],
  random = Math.random,
): MusicalNote[] {
  if (notes.length === 0) return notes;

  const changedNotes = notes.map((note) => ({ ...note }));
  const eligibleIndices = notes.flatMap((_, index) => {
    const bounds = getPitchBounds(notes, index);
    return bounds.min < bounds.max ? [index] : [];
  });
  if (eligibleIndices.length === 0) return changedNotes;

  const selectedCount = 1 + Math.floor(random() * Math.min(4, eligibleIndices.length));
  const selectedIndices = chooseDistinctIndices(
    selectedCount,
    eligibleIndices.length,
    random,
  ).map((index) => eligibleIndices[index]);

  for (const index of selectedIndices) {
    const bounds = getPitchBounds(changedNotes, index);
    const note = changedNotes[index];
    const maxDown = note.midi - bounds.min;
    const maxUp = bounds.max - note.midi;
    const shift = chooseSemitoneShift(random);
    let direction = random() < 0.5 ? -1 : 1;
    if ((direction < 0 ? maxDown : maxUp) === 0) {
      direction *= -1;
    }
    const availableShift = direction < 0 ? maxDown : maxUp;
    if (availableShift > 0) {
      note.midi += direction * Math.min(shift, availableShift);
    }
  }

  changedNotes.forEach((note, index) => {
    if (note.tieToNext && changedNotes[index + 1]?.midi !== note.midi) {
      note.tieToNext = false;
    }
  });

  return changedNotes;
}

const allowedRhythmDurations = new Set<number>(
  Object.values(rhythmDurationChoices).flat(),
);

function getPairDurationAlternatives(
  firstTicks: number,
  secondTicks: number,
): Array<{ first: number; second: number }> {
  const pairTotal = firstTicks + secondTicks;
  const alternatives: Array<{ first: number; second: number }> = [];
  for (const nextFirst of allowedRhythmDurations) {
    const nextSecond = pairTotal - nextFirst;
    if (
      allowedRhythmDurations.has(nextSecond) &&
      nextFirst !== firstTicks &&
      nextSecond !== secondTicks
    ) {
      alternatives.push({ first: nextFirst, second: nextSecond });
    }
  }
  return alternatives;
}

function getNoteStartBars(notes: MusicalNote[]): number[] {
  let cursor = 0;
  return notes.map((note) => {
    const bar = Math.floor(cursor / TICKS_PER_BAR);
    cursor += note.durationTicks;
    return bar;
  });
}

function getEligibleRhythmPairStarts(
  notes: MusicalNote[],
  bar: number,
): number[] {
  const noteStartBars = getNoteStartBars(notes);
  return Array.from({ length: Math.max(notes.length - 1, 0) }, (_, index) =>
    noteStartBars[index] === bar &&
    noteStartBars[index + 1] === bar &&
    getPairDurationAlternatives(
      notes[index].durationTicks,
      notes[index + 1].durationTicks,
    ).length > 0
      ? index
      : -1,
  ).filter((index) => index >= 0);
}

type RhythmFramePairs = Array<{ bar: number; pairStarts: number[] }>;

const rhythmBarPatterns = [
  [0, 2],
  [1, 3],
] as const;

function getAvailableRhythmPatterns(notes: MusicalNote[]): RhythmFramePairs[] {
  return rhythmBarPatterns
    .map((bars) =>
      bars.map((bar) => ({
        bar,
        pairStarts: getEligibleRhythmPairStarts(notes, bar),
      })),
    )
    .filter((frames) => frames.some((frame) => frame.pairStarts.length > 0));
}

export function canTweakRhythm(notes: MusicalNote[]): boolean {
  return getAvailableRhythmPatterns(notes).length > 0;
}

export function tweakRhythm(
  notes: MusicalNote[],
  random = Math.random,
): MusicalNote[] {
  const availablePatterns = getAvailableRhythmPatterns(notes);
  if (availablePatterns.length === 0) return notes;
  const changedNotes = notes.map((note) => ({ ...note }));
  const pattern =
    availablePatterns[Math.floor(random() * availablePatterns.length)];

  for (const { pairStarts } of pattern) {
    if (pairStarts.length === 0) continue;
    const start = pairStarts[Math.floor(random() * pairStarts.length)];
    const first = changedNotes[start];
    const second = changedNotes[start + 1];
    const alternatives = getPairDurationAlternatives(
      first.durationTicks,
      second.durationTicks,
    );
    const alternative = alternatives[Math.floor(random() * alternatives.length)];
    first.durationTicks = alternative.first;
    second.durationTicks = alternative.second;
  }

  return changedNotes;
}

export function getMelodyDurationSeconds(
  notes: MusicalNote[],
  beatsPerMinute = 120,
): number {
  return (
    notes.reduce((total, note) => total + note.durationTicks, 0) *
    (60 / beatsPerMinute / 8)
  );
}
