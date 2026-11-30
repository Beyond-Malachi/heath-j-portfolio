export const TICKS_PER_BAR = 32;
export const BAR_COUNT = 4;
export const MAX_MELODY_TICKS = TICKS_PER_BAR * BAR_COUNT;

export const noteDurations = [
  { label: 'Whole', ticks: 32 },
  { label: 'Half', ticks: 16 },
  { label: 'Quarter', ticks: 8 },
  { label: 'Eighth', ticks: 4 },
  { label: 'Sixteenth', ticks: 2 },
  { label: 'Thirty-second', ticks: 1 },
] as const;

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
}

const scalePitches = [60, 62, 64, 65, 67, 69, 71, 72, 74];
const semitoneWeights = [
  18, 15, 12, 10, 9, 8, 7, 6, 5, 4, 3, 2,
];

export function createDefaultMelody(random = Math.random): MusicalNote[] {
  return Array.from({ length: 16 }, (_, index) => ({
    id: `note-${index + 1}`,
    midi: scalePitches[Math.floor(random() * scalePitches.length)],
    durationTicks: 8,
    tieToNext: false,
  }));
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

export function tweakMelody(
  notes: MusicalNote[],
  random = Math.random,
): MusicalNote[] {
  if (notes.length === 0) return notes;

  const selectedCount = 1 + Math.floor(random() * Math.min(4, notes.length));
  const selectedIndices = chooseDistinctIndices(
    selectedCount,
    notes.length,
    random,
  );
  const changedNotes = notes.map((note) => ({ ...note }));

  for (const index of selectedIndices) {
    const direction = random() < 0.5 ? -1 : 1;
    changedNotes[index].midi += direction * chooseSemitoneShift(random);
  }

  changedNotes.forEach((note, index) => {
    if (note.tieToNext && changedNotes[index + 1]?.midi !== note.midi) {
      note.tieToNext = false;
    }
  });

  return changedNotes;
}

function getEligibleRhythmPairStarts(notes: MusicalNote[]): number[] {
  return Array.from({ length: Math.max(notes.length - 1, 0) }, (_, index) =>
    notes[index].durationTicks > 1 || notes[index + 1].durationTicks > 1
      ? index
      : -1,
  ).filter((index) => index >= 0);
}

function getMaximumDisjointPairCount(pairStarts: number[]): number {
  let count = 0;
  let lastPairEnd = -2;
  for (const start of pairStarts) {
    if (start > lastPairEnd) {
      count += 1;
      lastPairEnd = start + 1;
    }
  }
  return count;
}

export function canTweakRhythm(notes: MusicalNote[]): boolean {
  return getMaximumDisjointPairCount(getEligibleRhythmPairStarts(notes)) > 0;
}

function chooseRhythmPairs(
  eligibleStarts: number[],
  count: number,
  random: () => number,
): number[] {
  const availableStarts = [...eligibleStarts];
  const selectedStarts: number[] = [];

  while (selectedStarts.length < count && availableStarts.length > 0) {
    const choiceIndex = Math.floor(random() * availableStarts.length);
    const start = availableStarts[choiceIndex];
    selectedStarts.push(start);
    for (let index = availableStarts.length - 1; index >= 0; index -= 1) {
      if (Math.abs(availableStarts[index] - start) <= 1) {
        availableStarts.splice(index, 1);
      }
    }
  }

  return selectedStarts;
}

export function tweakRhythm(
  notes: MusicalNote[],
  random = Math.random,
): MusicalNote[] {
  const eligibleStarts = getEligibleRhythmPairStarts(notes);
  const maxPairs = Math.min(
    4,
    getMaximumDisjointPairCount(eligibleStarts),
  );
  if (maxPairs === 0) return notes;

  const pairCount = 1 + Math.floor(random() * maxPairs);
  const pairStarts = chooseRhythmPairs(eligibleStarts, pairCount, random);
  const changedNotes = notes.map((note) => ({ ...note }));
  const adjustmentValues = [16, 8, 4, 2, 1];

  for (const start of pairStarts) {
    const first = changedNotes[start];
    const second = changedNotes[start + 1];
    const canFirstGain = second.durationTicks > 1;
    const canSecondGain = first.durationTicks > 1;
    if (!canFirstGain && !canSecondGain) continue;
    const firstGains =
      canFirstGain && canSecondGain
        ? random() < 0.5
        : canFirstGain;
    const donor = firstGains ? second : first;
    const possibleAdjustments = adjustmentValues.filter(
      (ticks) => ticks < donor.durationTicks,
    );
    if (possibleAdjustments.length === 0) continue;

    const adjustment =
      possibleAdjustments[Math.floor(random() * possibleAdjustments.length)];
    if (firstGains) {
      first.durationTicks += adjustment;
      second.durationTicks -= adjustment;
    } else {
      first.durationTicks -= adjustment;
      second.durationTicks += adjustment;
    }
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
