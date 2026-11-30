import { useCallback, useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import {
  BAR_COUNT,
  TICKS_PER_BAR,
  getMelodyDurationSeconds,
  getNoteName,
  noteDurations,
} from './domain';
import type { MusicalNote } from './domain';
import './JingleTweaker.css';

const BAR_WIDTH = 320;
const SCORE_WIDTH = BAR_WIDTH * BAR_COUNT;
const STAFF_TOP = 60;
const STAFF_BOTTOM = 100;
const STAFF_LINE_GAP = 10;
const NOTE_VALUES = [32, 16, 8, 4, 2, 1];
const NATURAL_PITCH_CLASSES = [0, 2, 4, 5, 7, 9, 11];

interface PlacedGlyph {
  eventIndex: number;
  startTick: number;
  durationTicks: number;
  note: MusicalNote;
}

function getGlyphs(notes: MusicalNote[]): PlacedGlyph[] {
  const glyphs: PlacedGlyph[] = [];
  let startTick = 0;

  notes.forEach((note, eventIndex) => {
    let remainingTicks = note.durationTicks;
    let cursor = startTick;
    while (remainingTicks > 0) {
      const measureRemaining = TICKS_PER_BAR - (cursor % TICKS_PER_BAR);
      let segmentRemaining = Math.min(remainingTicks, measureRemaining);
      while (segmentRemaining > 0) {
        const durationTicks =
          NOTE_VALUES.find((value) => value <= segmentRemaining) ?? 1;
        glyphs.push({ eventIndex, startTick: cursor, durationTicks, note });
        cursor += durationTicks;
        segmentRemaining -= durationTicks;
      }
      remainingTicks -= Math.min(remainingTicks, measureRemaining);
    }
    startTick += note.durationTicks;
  });

  return glyphs;
}

function getStaffY(midi: number): number {
  const pitchClass = ((midi % 12) + 12) % 12;
  const octave = Math.floor(midi / 12) - 1;
  const letterIndex = NATURAL_PITCH_CLASSES.reduce(
    (bestIndex, naturalPitch, index) =>
      naturalPitch <= pitchClass ? index : bestIndex,
    0,
  );
  const diatonicIndex = octave * 7 + letterIndex;
  const e4DiatonicIndex = 4 * 7 + 2;
  return STAFF_BOTTOM - (diatonicIndex - e4DiatonicIndex) * 5;
}

function isSharp(midi: number): boolean {
  const pitchClass = ((midi % 12) + 12) % 12;
  return !NATURAL_PITCH_CLASSES.includes(pitchClass);
}

function getX(startTick: number): number {
  const measure = Math.floor(startTick / TICKS_PER_BAR);
  const tickInMeasure = startTick % TICKS_PER_BAR;
  return measure * BAR_WIDTH + 48 + tickInMeasure * (264 / TICKS_PER_BAR);
}

function getLedgerLines(y: number): number[] {
  const lines: number[] = [];
  for (let ledgerY = STAFF_BOTTOM + STAFF_LINE_GAP; ledgerY <= y; ledgerY += STAFF_LINE_GAP) {
    lines.push(ledgerY);
  }
  for (
    let ledgerY = STAFF_TOP - STAFF_LINE_GAP;
    ledgerY >= y;
    ledgerY -= STAFF_LINE_GAP
  ) {
    lines.push(ledgerY);
  }
  return lines;
}

function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60);
  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
}

function useMelodyPlayback(notes: MusicalNote[]) {
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [error, setError] = useState('');
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourcesRef = useRef<OscillatorNode[]>([]);
  const intervalRef = useRef<number | null>(null);
  const playbackStartRef = useRef(0);
  const startOffsetRef = useRef(0);
  const totalTime = getMelodyDurationSeconds(notes);

  const stopSources = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    const activeSources = sourcesRef.current;
    sourcesRef.current = [];
    activeSources.forEach((source) => source.stop());
  }, []);

  async function playFrom(offset: number) {
    if (totalTime <= 0) return;
    stopSources();

    try {
      const context =
        audioContextRef.current ??
        new AudioContext({ latencyHint: 'interactive' });
      audioContextRef.current = context;
      await context.resume();
      const safeOffset = Math.min(Math.max(offset, 0), totalTime);
      const baseTime = context.currentTime + 0.04;
      playbackStartRef.current = context.currentTime;
      startOffsetRef.current = safeOffset;

      let noteStart = 0;
      for (let index = 0; index < notes.length; index += 1) {
        const firstNote = notes[index];
        let groupTicks = firstNote.durationTicks;
        let lastIndex = index;
        while (
          notes[lastIndex].tieToNext &&
          notes[lastIndex + 1]?.midi === firstNote.midi
        ) {
          lastIndex += 1;
          groupTicks += notes[lastIndex].durationTicks;
        }
        const groupStart = noteStart;
        const groupEnd = groupStart + groupTicks * (60 / 120 / 8);
        if (groupEnd > safeOffset) {
          const startAt = Math.max(groupStart, safeOffset);
          const duration = groupEnd - startAt;
          const oscillator = context.createOscillator();
          const gain = context.createGain();
          const when = baseTime + startAt - safeOffset;
          const frequency = 440 * 2 ** ((firstNote.midi - 69) / 12);
          oscillator.type = 'triangle';
          oscillator.frequency.setValueAtTime(frequency, when);
          gain.gain.setValueAtTime(0, when);
          gain.gain.linearRampToValueAtTime(0.16, when + Math.min(0.02, duration / 3));
          gain.gain.setValueAtTime(0.16, when + Math.max(0.02, duration - 0.025));
          gain.gain.linearRampToValueAtTime(0, when + duration);
          oscillator.connect(gain);
          gain.connect(context.destination);
          oscillator.onended = () => {
            sourcesRef.current = sourcesRef.current.filter(
              (source) => source !== oscillator,
            );
          };
          sourcesRef.current.push(oscillator);
          oscillator.start(when);
          oscillator.stop(when + duration);
        }
        noteStart = groupEnd;
        index = lastIndex;
      }

      setCurrentTime(safeOffset);
      setError('');
      setIsPlaying(true);
      intervalRef.current = window.setInterval(() => {
        const elapsed = context.currentTime - playbackStartRef.current;
        const nextTime = Math.min(
          startOffsetRef.current + elapsed,
          totalTime,
        );
        setCurrentTime(nextTime);
        if (nextTime >= totalTime) {
          stopSources();
          setCurrentTime(totalTime);
          setIsPlaying(false);
        }
      }, 40);
    } catch (playbackError) {
      stopSources();
      setIsPlaying(false);
      setError(
        playbackError instanceof Error
          ? `Audio playback failed: ${playbackError.message}`
          : 'Audio playback failed.',
      );
    }
  }

  useEffect(
    () => () => {
      stopSources();
      void audioContextRef.current?.close();
    },
    [stopSources],
  );

  useEffect(() => {
    stopSources();
    setIsPlaying(false);
    setCurrentTime(0);
  }, [notes, stopSources]);

  function togglePlayback() {
    if (isPlaying) {
      stopSources();
      setIsPlaying(false);
      return;
    }
    const offset = currentTime >= totalTime ? 0 : currentTime;
    void playFrom(offset);
  }

  function seek(seconds: number) {
    setCurrentTime(seconds);
    if (isPlaying) void playFrom(seconds);
  }

  return {
    currentTime,
    error,
    isPlaying,
    seek,
    togglePlayback,
    totalTime,
  };
}

export function MelodyTrack({
  notes,
  selectedNoteId,
  onSelectNote,
  onSeekLabel,
}: {
  notes: MusicalNote[];
  selectedNoteId: string | null;
  onSelectNote?: (note: MusicalNote) => void;
  onSeekLabel: string;
}) {
  const playback = useMelodyPlayback(notes);
  const glyphs = getGlyphs(notes);
  const rangeId = `playback-${onSeekLabel
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')}`;

  function handleNoteKeyDown(
    event: KeyboardEvent<SVGGElement>,
    note: MusicalNote,
  ) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelectNote?.(note);
    }
  }

  return (
    <div className="jingle-track-content">
      <div className="jingle-score-scroll">
        <svg
          className="jingle-score"
          viewBox={`0 0 ${SCORE_WIDTH} 152`}
          role="group"
          aria-label={`Treble-clef, ${BAR_COUNT}-bar melody containing ${notes.length} notes`}
        >
          {Array.from({ length: 5 }, (_, index) => {
            const y = STAFF_TOP + index * STAFF_LINE_GAP;
            return (
              <line
                className="jingle-staff-line"
                key={`staff-${y}`}
                x1="0"
                y1={y}
                x2={SCORE_WIDTH}
                y2={y}
              />
            );
          })}
          {Array.from({ length: BAR_COUNT }, (_, index) => (
            <g key={`bar-${index}`}>
              <line
                className="jingle-bar-line"
                x1={index * BAR_WIDTH}
                y1={STAFF_TOP}
                x2={index * BAR_WIDTH}
                y2={STAFF_BOTTOM}
              />
              <text className="jingle-measure-number" x={index * BAR_WIDTH + 8} y="25">
                {index + 1}
              </text>
            </g>
          ))}
          <line
            className="jingle-bar-line"
            x1={SCORE_WIDTH}
            y1={STAFF_TOP}
            x2={SCORE_WIDTH}
            y2={STAFF_BOTTOM}
          />
          <text className="jingle-treble-clef" x="10" y="97" aria-hidden="true">
            𝄞
          </text>
          {glyphs.map((glyph, index) => {
            const x = getX(glyph.startTick);
            const y = getStaffY(glyph.note.midi);
            const noteHeadX = x + 7;
            const noteHeadY = y;
            const isOpen = glyph.durationTicks >= 16;
            const hasStem = glyph.durationTicks < 32;
            const flagCount =
              glyph.durationTicks <= 4
                ? Math.log2(4 / glyph.durationTicks) + 1
                : 0;
            const nextGlyph = glyphs[index + 1];
            const continuesSameNote =
              nextGlyph?.eventIndex === glyph.eventIndex;
            const continuesTie =
              glyph.note.tieToNext &&
              nextGlyph?.eventIndex === glyph.eventIndex + 1;
            const selected = glyph.note.id === selectedNoteId;
            const durationLabel =
              noteDurations.find(
                (duration) => duration.ticks === glyph.durationTicks,
              )?.label ?? `${glyph.durationTicks} thirty-second-note units`;
            const tied = continuesSameNote || continuesTie;

            return (
              <g
                className={`jingle-note${selected ? ' is-selected' : ''}${onSelectNote ? ' is-interactive' : ''}`}
                key={`${glyph.note.id}-${glyph.startTick}`}
                role={onSelectNote ? 'button' : undefined}
                tabIndex={onSelectNote ? 0 : undefined}
                aria-label={`${getNoteName(glyph.note.midi)}, ${durationLabel} note${tied ? ', tied to the next note' : ''}`}
                onClick={() => onSelectNote?.(glyph.note)}
                onKeyDown={(event) => handleNoteKeyDown(event, glyph.note)}
              >
                <rect
                  className="jingle-note-hit-area"
                  x={noteHeadX - 12}
                  y={y - 40}
                  width="24"
                  height="52"
                />
                {getLedgerLines(y).map((ledgerY) => (
                  <line
                    className="jingle-ledger-line"
                    key={`ledger-${ledgerY}`}
                    x1={noteHeadX - 9}
                    y1={ledgerY}
                    x2={noteHeadX + 9}
                    y2={ledgerY}
                  />
                ))}
                {isSharp(glyph.note.midi) && (
                  <text className="jingle-accidental" x={noteHeadX - 17} y={y + 5}>
                    ♯
                  </text>
                )}
                {hasStem && (
                  <line
                    className="jingle-note-stem"
                    x1={noteHeadX + 5}
                    y1={y}
                    x2={noteHeadX + 5}
                    y2={y - 34}
                  />
                )}
                {Array.from({ length: flagCount }, (_, flagIndex) => (
                  <path
                    className="jingle-note-flag"
                    d={`M ${noteHeadX + 5} ${y - 33 + flagIndex * 5} C ${noteHeadX + 20} ${y - 26 + flagIndex * 5}, ${noteHeadX + 18} ${y - 16 + flagIndex * 5}, ${noteHeadX + 8} ${y - 12 + flagIndex * 5}`}
                    key={`flag-${flagIndex}`}
                  />
                ))}
                <ellipse
                  className="jingle-note-head"
                  cx={noteHeadX}
                  cy={noteHeadY}
                  rx="6.5"
                  ry="4.5"
                  transform={`rotate(-20 ${noteHeadX} ${noteHeadY})`}
                  data-open={isOpen}
                />
                {(continuesSameNote || continuesTie) && nextGlyph && (
                  <path
                    className="jingle-tie-line"
                    d={`M ${noteHeadX + 4} ${y + 7} Q ${(noteHeadX + getX(nextGlyph.startTick) + 7) / 2} ${y + 20} ${getX(nextGlyph.startTick) + 3} ${getStaffY(nextGlyph.note.midi) + 7}`}
                  />
                )}
              </g>
            );
          })}
          {notes.length === 0 && (
            <text className="jingle-score-empty" x="55" y="85">
              Add notes to start your melody
            </text>
          )}
        </svg>
      </div>
      <div className="jingle-player">
        <button
          type="button"
          className="jingle-play-button"
          onClick={playback.togglePlayback}
          disabled={playback.totalTime === 0}
          aria-label={playback.isPlaying ? 'Pause melody' : 'Play melody'}
        >
          {playback.isPlaying ? 'Pause' : 'Play'}
        </button>
        <label className="jingle-slider-label" htmlFor={rangeId}>
          <span className="visually-hidden">{onSeekLabel}</span>
          <input
            id={rangeId}
            type="range"
            min="0"
            max={Math.max(playback.totalTime, 0.1)}
            step="0.05"
            value={Math.min(playback.currentTime, playback.totalTime)}
            onChange={(event) => playback.seek(Number(event.target.value))}
            disabled={playback.totalTime === 0}
          />
        </label>
        <output className="jingle-time">
          {formatTime(playback.currentTime)} / {formatTime(playback.totalTime)}
        </output>
      </div>
      {playback.error && (
        <p className="jingle-playback-error" role="alert">
          {playback.error}
        </p>
      )}
    </div>
  );
}
