import { useEffect, useMemo, useState } from 'react';
import {
  BAR_COUNT,
  MAX_PITCH_MIDI,
  MIN_PITCH_MIDI,
  MAX_MELODY_TICKS,
  canTweakRhythm,
  createDefaultMelody,
  formatVariantNumber,
  getNextVariantNumber,
  getNoteName,
  getPitchBounds,
  noteDurations,
  tweakMelody,
  tweakRhythm,
} from './domain';
import type { MelodyVariation, MusicalNote, VariationKind } from './domain';
import { MelodyTrack } from './MelodyTrack';
import './JingleTweaker.css';

function VariationToolbox({
  onTweak,
  notes,
  variationCount,
}: {
  onTweak: (kind: VariationKind) => void;
  notes: MusicalNote[];
  variationCount: number;
}) {
  return (
    <aside className="jingle-toolbox" aria-labelledby="variation-tools-heading">
      <p className="jingle-eyebrow">Explore a change</p>
      <h2 id="variation-tools-heading">Variations</h2>
      <p>
        Each tweak starts from the most recent version. Your original stays
        untouched, and the three newest variants stay visible.
      </p>
      <div className="jingle-tool-buttons">
        <button
          type="button"
          onClick={() => onTweak('melody')}
          disabled={notes.length === 0}
        >
          <span>Tweak melody</span>
          <small>Shift a few pitches by weighted semitone steps</small>
        </button>
        <button
          type="button"
          onClick={() => onTweak('rhythm')}
          disabled={!canTweakRhythm(notes)}
        >
          <span>Tweak rhythm</span>
          <small>
            Change one note pair in bars 1 and 3, or bars 2 and 4
          </small>
        </button>
      </div>
      <p className="jingle-slot-status" aria-live="polite">
        {variationCount} of 3 variation slots in use
      </p>
      <p className="jingle-future-note">
        Chord suggestions and chord changes are planned for a future version.
      </p>
    </aside>
  );
}

function NoteEditor({
  notes,
  selectedNoteId,
  onAdd,
  onClear,
  onUpdate,
  onToggleTie,
}: {
  notes: MusicalNote[];
  selectedNoteId: string | null;
  onAdd: (midi: number, durationTicks: number) => void;
  onClear: () => void;
  onUpdate: (id: string, midi: number, durationTicks: number) => void;
  onToggleTie: (id: string) => void;
}) {
  const selectedNote = notes.find((note) => note.id === selectedNoteId);
  const selectedIndex = selectedNote
    ? notes.findIndex((note) => note.id === selectedNote.id)
    : notes.length;
  const pitchBounds = getPitchBounds(notes, selectedIndex);
  const appendBounds = getPitchBounds(notes, notes.length);
  const pitchOptionBounds =
    selectedNote && selectedIndex === notes.length - 1
      ? {
          min: Math.max(pitchBounds.min, appendBounds.min),
          max: Math.min(pitchBounds.max, appendBounds.max),
        }
      : selectedNote
        ? pitchBounds
        : appendBounds;
  const pitchOptions = useMemo(
    () =>
      Array.from(
        {
          length: Math.max(
            0,
            pitchOptionBounds.max - pitchOptionBounds.min + 1,
          ),
        },
        (_, index) => pitchOptionBounds.min + index,
      ),
    [pitchOptionBounds.max, pitchOptionBounds.min],
  );
  const [selectedPitch, setSelectedPitch] = useState(60);
  const [selectedDuration, setSelectedDuration] = useState(8);
  const [message, setMessage] = useState('');
  const usedTicks = notes.reduce((sum, note) => sum + note.durationTicks, 0);
  const canTie =
    selectedNote &&
    notes.some(
      (note, index) =>
        note.id === selectedNote.id &&
        notes[index + 1]?.midi === selectedNote.midi,
    );

  function addNote() {
    if (
      selectedPitch < appendBounds.min ||
      selectedPitch > appendBounds.max ||
      selectedPitch < MIN_PITCH_MIDI ||
      selectedPitch > MAX_PITCH_MIDI
    ) {
      setMessage('Choose a pitch within an octave of the last note to add it.');
      return;
    }
    if (usedTicks + selectedDuration > MAX_MELODY_TICKS) {
      setMessage('The four-bar score is full. Shorten or clear notes to continue.');
      return;
    }
    onAdd(selectedPitch, selectedDuration);
    setMessage('');
  }

  function updateSelected() {
    if (!selectedNote) return;
    if (
      selectedPitch < pitchBounds.min ||
      selectedPitch > pitchBounds.max
    ) {
      setMessage('Choose a pitch within an octave of the neighboring notes.');
      return;
    }
    const otherTicks = usedTicks - selectedNote.durationTicks;
    if (otherTicks + selectedDuration > MAX_MELODY_TICKS) {
      setMessage('That duration would exceed the four-bar score.');
      return;
    }
    onUpdate(selectedNote.id, selectedPitch, selectedDuration);
    setMessage('');
  }

  useEffect(() => {
    if (!selectedNote) {
      const lastPitch = notes[notes.length - 1]?.midi ?? 60;
      setSelectedPitch((currentPitch) =>
        pitchOptions.includes(currentPitch) ? currentPitch : lastPitch,
      );
      setSelectedDuration(8);
      return;
    }
    setSelectedPitch(selectedNote.midi);
    setSelectedDuration(selectedNote.durationTicks);
  }, [notes, pitchOptions, selectedNote]);

  return (
    <section className="jingle-editor" aria-label="Manual melody editor">
      <div className="jingle-editor-heading">
        <div>
          <p className="jingle-eyebrow">Write your own</p>
          <h2>Note editor</h2>
        </div>
        <span>
          {Number((usedTicks / 8).toFixed(2))}/{MAX_MELODY_TICKS / 8} beats used
        </span>
      </div>
      <div className="jingle-editor-fields">
        <label>
          Pitch
          <select
            value={selectedPitch}
            onChange={(event) => setSelectedPitch(Number(event.target.value))}
          >
            {pitchOptions.map((midi) => (
              <option key={midi} value={midi}>
                {getNoteName(midi)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Duration
          <select
            value={selectedDuration}
            onChange={(event) =>
              setSelectedDuration(Number(event.target.value))
            }
          >
            {selectedNote &&
              !noteDurations.some(
                (duration) => duration.ticks === selectedNote.durationTicks,
              ) && (
                <option value={selectedNote.durationTicks}>
                  Current custom duration
                </option>
              )}
            {noteDurations.map((duration) => (
              <option key={duration.ticks} value={duration.ticks}>
                {duration.label} note
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="jingle-primary-button" onClick={addNote}>
          Add note
        </button>
        {selectedNote && (
          <button
            type="button"
            className="jingle-secondary-button"
            onClick={updateSelected}
          >
            Update selected
          </button>
        )}
        {selectedNote && canTie && (
          <button
            type="button"
            className="jingle-secondary-button"
            onClick={() => onToggleTie(selectedNote.id)}
          >
            {selectedNote.tieToNext ? 'Remove tie' : 'Tie to next'}
          </button>
        )}
        <button type="button" className="jingle-clear-button" onClick={onClear}>
          Clear score
        </button>
      </div>
      <p className="jingle-editor-help">
        Select a note on the staff to edit it. A tie is available when the next
        note has the same pitch.
      </p>
      <p className="jingle-editor-message" role="status">
        {message}
      </p>
    </section>
  );
}

export default function JingleTweakerApp({
  theme,
}: {
  theme: 'light' | 'dark';
}) {
  const [original, setOriginal] = useState(createDefaultMelody);
  const [latestNotes, setLatestNotes] = useState(original);
  const [variations, setVariations] = useState<MelodyVariation[]>([]);
  const [nextVariantNumber, setNextVariantNumber] = useState(1);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [nextNoteId, setNextNoteId] = useState(original.length + 1);

  function updateOriginal(notes: MusicalNote[]) {
    setOriginal(notes);
    setLatestNotes(notes);
    setVariations([]);
  }

  function handleTweak(kind: VariationKind) {
    const nextNotes =
      kind === 'melody' ? tweakMelody(latestNotes) : tweakRhythm(latestNotes);
    const nextVariation = {
      notes: nextNotes,
      kind,
      number: nextVariantNumber,
    };
    setVariations((current) => [nextVariation, ...current].slice(0, 3));
    setLatestNotes(nextNotes);
    setNextVariantNumber(getNextVariantNumber);
    setSelectedNoteId(null);
  }

  function addNote(midi: number, durationTicks: number) {
    const note: MusicalNote = {
      id: `note-${nextNoteId}`,
      midi,
      durationTicks,
      tieToNext: false,
    };
    setNextNoteId((id) => id + 1);
    updateOriginal([...original, note]);
    setSelectedNoteId(note.id);
  }

  function updateNote(id: string, midi: number, durationTicks: number) {
    const noteIndex = original.findIndex((note) => note.id === id);
    if (noteIndex < 0) return;
    const pitchBounds = getPitchBounds(original, noteIndex);
    if (midi < pitchBounds.min || midi > pitchBounds.max) return;
    updateOriginal(
      original.map((note, index) => {
        if (index === noteIndex) {
          return {
            ...note,
            midi,
            durationTicks,
            tieToNext: midi === note.midi ? note.tieToNext : false,
          };
        }
        if (index === noteIndex - 1 && note.midi !== midi) {
          return { ...note, tieToNext: false };
        }
        return { ...note };
      }),
    );
  }

  function toggleTie(id: string) {
    const noteIndex = original.findIndex((note) => note.id === id);
    if (noteIndex < 0 || original[noteIndex + 1]?.midi !== original[noteIndex].midi) {
      return;
    }
    updateOriginal(
      original.map((note, index) =>
        index === noteIndex ? { ...note, tieToNext: !note.tieToNext } : { ...note },
      ),
    );
  }

  function clearScore() {
    updateOriginal([]);
    setSelectedNoteId(null);
  }

  const tracks = [
    { title: 'Original melody', notes: original, kind: undefined },
    ...variations.map((variation, index) => ({
      title: formatVariantNumber(variation.number),
      notes: variation.notes,
      kind: variation.kind,
      key: `variant-${variation.number}-${index}`,
    })),
  ];

  return (
    <section className="jingle-app content-section" data-theme={theme}>
      <header className="jingle-heading">
        <p className="jingle-eyebrow">A small music sketchbook</p>
        <h1>Jingle Tweaker</h1>
        <p>
          Start with a short four-bar melody, then make small changes to its
          pitches or rhythm and listen to where they lead.
        </p>
      </header>

      <div className="jingle-workspace">
        <div className="jingle-score-column">
          <NoteEditor
            notes={original}
            selectedNoteId={selectedNoteId}
            onAdd={addNote}
            onClear={clearScore}
            onUpdate={updateNote}
            onToggleTie={toggleTie}
          />
          {tracks.map((track, index) => (
            <section
              className="jingle-track-card"
              key={'key' in track ? track.key : track.title}
            >
              <div className="jingle-track-heading">
                <div>
                  {index === 0 ? (
                    <p className="jingle-eyebrow">Starting point</p>
                  ) : (
                    <p className="jingle-eyebrow">
                      {track.kind === 'melody' ? 'Pitch change' : 'Rhythm change'}
                    </p>
                  )}
                  <h2>{track.title}</h2>
                </div>
                {index > 0 && (
                  <span className="jingle-session-badge">Session only</span>
                )}
              </div>
              <MelodyTrack
                notes={track.notes}
                selectedNoteId={index === 0 ? selectedNoteId : null}
                onSelectNote={
                  index === 0
                    ? (note) => setSelectedNoteId(note.id)
                    : undefined
                }
                onSeekLabel={`${track.title} playback position`}
              />
            </section>
          ))}
          {variations.length === 0 && (
            <p className="jingle-empty-variations">
              Your next variation will appear here. Tweak the melody or rhythm
              to begin.
            </p>
          )}
        </div>

        <VariationToolbox
          onTweak={handleTweak}
          notes={latestNotes}
          variationCount={variations.length}
        />
      </div>
      <p className="jingle-measure-note">
        {BAR_COUNT} measures in 4/4 time · 120 BPM · Changes are kept in this
        page session only.
      </p>
    </section>
  );
}
