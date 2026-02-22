'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import type { SheetSection } from '@/types/database';
import { formatTime } from '@/utils/chord-renderer';

export type PlaybackState = 'idle' | 'loading' | 'playing' | 'paused' | 'stopped' | 'error';

export interface MidiPlayerState {
  playbackState: PlaybackState;
  currentTime: number;
  duration: number;
  currentTick: number;
  currentSectionIndex: number;
  bpm: number;
  playbackRate: number;
  isLooping: boolean;
  errorMessage: string | null;
  formattedCurrentTime: string;
  formattedDuration: string;
  progress: number;
  isSynthMode: boolean; // MIDI 없이 코드 합성 재생 중
}

export interface MidiPlayerActions {
  play: () => Promise<void>;
  pause: () => void;
  stop: () => void;
  seek: (seconds: number) => void;
  seekToSection: (section: SheetSection) => void;
  setBpm: (bpm: number) => void;
  setPlaybackRate: (rate: number) => void;
  toggleLoop: () => void;
  nextSection: () => void;
  prevSection: () => void;
}

// ── 코드 → 음표 매핑 ────────────────────────────────────
const CHORD_NOTES: Record<string, string[]> = {
  C: ['C3', 'E3', 'G3'], Cm: ['C3', 'Eb3', 'G3'], C7: ['C3', 'E3', 'G3', 'Bb3'],
  Cmaj7: ['C3', 'E3', 'G3', 'B3'], Cadd9: ['C3', 'E3', 'G3', 'D4'],
  Csus2: ['C3', 'G3', 'D4'], Csus4: ['C3', 'F3', 'G3'],
  D: ['D3', 'F#3', 'A3'], Dm: ['D3', 'F3', 'A3'], D7: ['D3', 'F#3', 'A3', 'C4'],
  Dmaj7: ['D3', 'F#3', 'A3', 'C#4'], Dm7: ['D3', 'F3', 'A3', 'C4'],
  Dsus2: ['D3', 'A3', 'E4'], Dsus4: ['D3', 'G3', 'A3'],
  E: ['E3', 'G#3', 'B3'], Em: ['E3', 'G3', 'B3'], E7: ['E3', 'G#3', 'B3', 'D4'],
  Emaj7: ['E3', 'G#3', 'B3', 'D#4'], Em7: ['E3', 'G3', 'B3', 'D4'],
  F: ['F3', 'A3', 'C4'], Fm: ['F3', 'Ab3', 'C4'], F7: ['F3', 'A3', 'C4', 'Eb4'],
  Fmaj7: ['F3', 'A3', 'C4', 'E4'],
  G: ['G3', 'B3', 'D4'], Gm: ['G3', 'Bb3', 'D4'], G7: ['G3', 'B3', 'D4', 'F4'],
  Gmaj7: ['G3', 'B3', 'D4', 'F#4'], Gadd9: ['G3', 'B3', 'D4', 'A4'],
  Gsus2: ['G3', 'D4', 'A4'], Gsus4: ['G3', 'C4', 'D4'],
  A: ['A3', 'C#4', 'E4'], Am: ['A3', 'C4', 'E4'], A7: ['A3', 'C#4', 'E4', 'G4'],
  Am7: ['A3', 'C4', 'E4', 'G4'], Amaj7: ['A3', 'C#4', 'E4', 'G#4'],
  Aadd9: ['A3', 'C#4', 'E4', 'B4'], Asus2: ['A3', 'E4', 'B4'], Asus4: ['A3', 'D4', 'E4'],
  B: ['B3', 'D#4', 'F#4'], Bm: ['B3', 'D4', 'F#4'], Bm7: ['B3', 'D4', 'F#4', 'A4'],
  B7: ['B3', 'D#4', 'F#4', 'A4'], Bmaj7: ['B3', 'D#4', 'F#4', 'A#4'],
  'F#': ['F#3', 'A#3', 'C#4'], 'F#m': ['F#3', 'A3', 'C#4'],
  'F#7': ['F#3', 'A#3', 'C#4', 'E4'], 'F#m7': ['F#3', 'A3', 'C#4', 'E4'],
  'F#maj7': ['F#3', 'A#3', 'C#4', 'F4'],
  'C#': ['C#4', 'F4', 'G#4'], 'C#m': ['C#4', 'E4', 'G#4'],
  'C#7': ['C#4', 'F4', 'G#4', 'B4'], 'C#m7': ['C#4', 'E4', 'G#4', 'B4'],
  'G#': ['G#3', 'C4', 'D#4'], 'G#m': ['G#3', 'B3', 'D#4'],
  'G#m7': ['G#3', 'B3', 'D#4', 'F#4'],
  'A#': ['A#3', 'D4', 'F4'], 'A#m': ['A#3', 'C#4', 'F4'],
  Bb: ['Bb3', 'D4', 'F4'], Bbm: ['Bb3', 'Db4', 'F4'],
  Bb7: ['Bb3', 'D4', 'F4', 'Ab4'], Bbmaj7: ['Bb3', 'D4', 'F4', 'A4'],
  Eb: ['Eb3', 'G3', 'Bb3'], Ebm: ['Eb3', 'Gb3', 'Bb3'],
  Ebmaj7: ['Eb3', 'G3', 'Bb3', 'D4'],
  Ab: ['Ab3', 'C4', 'Eb4'], Abm: ['Ab3', 'B3', 'Eb4'],
  Db: ['Db3', 'F3', 'Ab3'], Dbm: ['Db3', 'E3', 'Ab3'],
  Gb: ['Gb3', 'Bb3', 'Db4'], Gbm: ['Gb3', 'A3', 'Db4'],
  'D#': ['D#3', 'G3', 'A#3'], 'D#m': ['D#3', 'F#3', 'A#3'],
  Bdim: ['B3', 'D4', 'F4'], Cdim: ['C3', 'Eb3', 'Gb3'],
  Ddim: ['D3', 'F3', 'Ab3'], Edim: ['E3', 'G3', 'Bb3'],
  Fdim: ['F3', 'Ab3', 'B3'], Caug: ['C3', 'E3', 'G#3'],
  Gaug: ['G3', 'B3', 'D#4'],
  'G/B': ['B2', 'G3', 'B3', 'D4'], 'D/F#': ['F#2', 'D3', 'F#3', 'A3'],
  'C/E': ['E2', 'C3', 'E3', 'G3'], 'Am/G': ['G2', 'A3', 'C4', 'E4'],
  'F/A': ['A2', 'F3', 'A3', 'C4'], 'Em/G': ['G2', 'E3', 'G3', 'B3'],
};

function getChordNotes(chord: string): string[] {
  if (CHORD_NOTES[chord]) return CHORD_NOTES[chord];
  // 분수 코드: G/B → G
  const base = chord.split('/')[0] ?? chord;
  if (CHORD_NOTES[base]) return CHORD_NOTES[base];
  // root만 추출해서 fallback
  const root = chord.match(/^[A-G][#b]?/)?.[0] ?? 'C';
  return CHORD_NOTES[root] ?? ['C3', 'E3', 'G3'];
}

// Tone.js 싱글턴 참조
let toneTransportRef: {
  start: () => void; stop: () => void; pause: () => void;
  seconds: number; bpm: { value: number };
} | null = null;

export function useMidiPlayer(
  midiUrl: string | null | undefined,
  sections: SheetSection[],
  initialBpm: number,
  onTickUpdate?: (tick: number) => void,
  onSectionChange?: (index: number) => void,
): MidiPlayerState & MidiPlayerActions {
  const [playbackState, setPlaybackState] = useState<PlaybackState>('idle');
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [currentTick, setCurrentTick] = useState(0);
  const [currentSectionIndex, setCurrentSectionIndex] = useState(0);
  const [bpm, setBpmState] = useState(initialBpm);
  const [playbackRate, setPlaybackRateState] = useState(1.0);
  const [isLooping, setIsLooping] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const playerRef = useRef<{
    player: { start: (time?: number) => void; stop: () => void; disconnect: () => void } | null;
    synth: { dispose: () => void } | null;
    part: { dispose: () => void } | null;
  }>({ player: null, synth: null, part: null });

  const animFrameRef = useRef<number | null>(null);
  const isInitializedRef = useRef(false);

  // 재생 진행 시간 업데이트
  const startProgressLoop = useCallback(() => {
    const loop = () => {
      if (toneTransportRef) {
        const t = toneTransportRef.seconds;
        setCurrentTime(t);
        const ticksPerBeat = 480;
        const tick = Math.floor((t * bpm * ticksPerBeat) / 60);
        setCurrentTick(tick);
        onTickUpdate?.(tick);
        const sectionIdx = sections.findIndex(
          (s) => tick >= s.startTick && tick <= s.endTick,
        );
        if (sectionIdx >= 0 && sectionIdx !== currentSectionIndex) {
          setCurrentSectionIndex(sectionIdx);
          onSectionChange?.(sectionIdx);
        }
      }
      animFrameRef.current = requestAnimationFrame(loop);
    };
    animFrameRef.current = requestAnimationFrame(loop);
  }, [bpm, sections, currentSectionIndex, onTickUpdate, onSectionChange]);

  const stopProgressLoop = useCallback(() => {
    if (animFrameRef.current !== null) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
  }, []);

  // MIDI 파일 기반 재생 초기화
  const initializeTone = useCallback(async () => {
    if (!midiUrl || isInitializedRef.current) return;
    setPlaybackState('loading');
    setErrorMessage(null);
    try {
      const [ToneModule, MidiModule] = await Promise.all([
        import('tone').catch(() => null),
        import('@tonejs/midi').catch(() => null),
      ]);
      if (!ToneModule || !MidiModule) throw new Error('Tone.js 또는 MIDI 파서를 로드할 수 없습니다.');

      const Tone = ToneModule;
      const { Midi } = MidiModule;
      await Tone.start();
      const midiData = await Midi.fromUrl(midiUrl);
      const totalSeconds = midiData.duration;
      setDuration(totalSeconds);

      Tone.getTransport().stop();
      Tone.getTransport().cancel();
      Tone.getTransport().bpm.value = bpm;
      toneTransportRef = Tone.getTransport();

      const synth = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'triangle' },
        envelope: { attack: 0.02, decay: 0.1, sustain: 0.5, release: 0.8 },
      }).toDestination();

      const notes: { time: number; note: string; duration: number; velocity: number }[] = [];
      for (const track of midiData.tracks) {
        for (const note of track.notes) {
          notes.push({ time: note.time, note: note.name, duration: note.duration, velocity: note.velocity });
        }
      }
      notes.sort((a, b) => a.time - b.time);

      const part = new Tone.Part((time, value) => {
        synth.triggerAttackRelease(value.note, value.duration, time, value.velocity);
      }, notes);
      part.start(0);

      playerRef.current = { player: null, synth, part };
      isInitializedRef.current = true;

      Tone.getTransport().scheduleOnce(() => {
        setPlaybackState('stopped');
        stopProgressLoop();
        setCurrentTime(0);
      }, `+${totalSeconds}`);

      setPlaybackState('stopped');
    } catch (err) {
      console.error('MIDI 초기화 오류:', err);
      setErrorMessage(err instanceof Error ? err.message : 'MIDI 파일을 로드할 수 없습니다.');
      setPlaybackState('error');
    }
  }, [midiUrl, bpm, stopProgressLoop]);

  // 코드 데이터 기반 합성 재생 초기화 (MIDI 없을 때)
  const initializeSynth = useCallback(async () => {
    if (isInitializedRef.current) return;
    setPlaybackState('loading');
    setErrorMessage(null);
    try {
      const Tone = await import('tone').catch(() => null);
      if (!Tone) throw new Error('Tone.js를 로드할 수 없습니다.');

      await Tone.start();
      Tone.getTransport().stop();
      Tone.getTransport().cancel();
      Tone.getTransport().bpm.value = bpm;
      toneTransportRef = Tone.getTransport();

      const synth = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'triangle' },
        envelope: { attack: 0.05, decay: 0.3, sustain: 0.5, release: 1.2 },
      }).toDestination();

      const TICKS_PER_BEAT = 480;
      const events: { time: number; notes: string[]; duration: number }[] = [];
      let totalDuration = 0;

      for (const section of sections) {
        for (const measure of section.measures) {
          for (let i = 0; i < measure.beats.length; i++) {
            const beat = measure.beats[i];
            if (!beat.chord) continue;

            const startSec = (beat.position * 60) / (bpm * TICKS_PER_BEAT);
            const nextBeat = measure.beats[i + 1];
            const nextPos = nextBeat?.position ?? (beat.position + TICKS_PER_BEAT);
            const durSec = ((nextPos - beat.position) * 60) / (bpm * TICKS_PER_BEAT);

            events.push({
              time: startSec,
              notes: getChordNotes(beat.chord),
              duration: Math.max(0.1, durSec - 0.05),
            });
            totalDuration = Math.max(totalDuration, startSec + durSec);
          }
        }
      }

      if (events.length === 0) throw new Error('재생할 코드 데이터가 없습니다.');

      const finalDuration = totalDuration || 30;
      setDuration(finalDuration);

      const part = new Tone.Part(
        (time: number, value: { notes: string[]; duration: number }) => {
          synth.triggerAttackRelease(value.notes, value.duration, time, 0.5);
        },
        events.map((e) => ({ time: e.time, notes: e.notes, duration: e.duration }))
      );
      part.start(0);

      playerRef.current = { player: null, synth, part };
      isInitializedRef.current = true;

      Tone.getTransport().scheduleOnce(() => {
        setPlaybackState('stopped');
        stopProgressLoop();
        setCurrentTime(0);
      }, `+${finalDuration}`);

      setPlaybackState('stopped');
    } catch (err) {
      console.error('코드 합성 초기화 오류:', err);
      setErrorMessage(err instanceof Error ? err.message : '코드 재생을 초기화할 수 없습니다.');
      setPlaybackState('error');
    }
  }, [bpm, sections, stopProgressLoop]);

  const play = useCallback(async () => {
    try {
      if (!isInitializedRef.current) {
        if (midiUrl) {
          await initializeTone();
        } else {
          await initializeSynth();
        }
      }
      const Tone = await import('tone').catch(() => null);
      if (!Tone) return;
      await Tone.start();
      Tone.getTransport().start();
      setPlaybackState('playing');
      startProgressLoop();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : '재생 오류');
      setPlaybackState('error');
    }
  }, [midiUrl, initializeTone, initializeSynth, startProgressLoop]);

  const pause = useCallback(async () => {
    const Tone = await import('tone').catch(() => null);
    if (!Tone) return;
    Tone.getTransport().pause();
    setPlaybackState('paused');
    stopProgressLoop();
  }, [stopProgressLoop]);

  const stop = useCallback(async () => {
    const Tone = await import('tone').catch(() => null);
    if (!Tone) return;
    Tone.getTransport().stop();
    Tone.getTransport().position = 0;
    setPlaybackState('stopped');
    setCurrentTime(0);
    setCurrentTick(0);
    stopProgressLoop();
  }, [stopProgressLoop]);

  const seek = useCallback(async (seconds: number) => {
    const Tone = await import('tone').catch(() => null);
    if (!Tone) return;
    Tone.getTransport().seconds = seconds;
    setCurrentTime(seconds);
  }, []);

  const seekToSection = useCallback(
    async (section: SheetSection) => {
      if (!toneTransportRef) return;
      const ticksPerBeat = 480;
      const seconds = (section.startTick * 60) / (bpm * ticksPerBeat);
      await seek(seconds);
      setCurrentSectionIndex(section.index);
      onSectionChange?.(section.index);
    },
    [bpm, seek, onSectionChange],
  );

  const setBpm = useCallback(async (newBpm: number) => {
    setBpmState(newBpm);
    const Tone = await import('tone').catch(() => null);
    if (Tone) Tone.getTransport().bpm.value = newBpm;
  }, []);

  const setPlaybackRate = useCallback(async (rate: number) => {
    setPlaybackRateState(rate);
    const Tone = await import('tone').catch(() => null);
    if (Tone) Tone.getTransport().bpm.value = bpm * rate;
  }, [bpm]);

  const toggleLoop = useCallback(() => setIsLooping((prev) => !prev), []);

  const nextSection = useCallback(async () => {
    const nextIdx = Math.min(currentSectionIndex + 1, sections.length - 1);
    if (sections[nextIdx]) await seekToSection(sections[nextIdx]);
  }, [currentSectionIndex, sections, seekToSection]);

  const prevSection = useCallback(async () => {
    const prevIdx = Math.max(currentSectionIndex - 1, 0);
    if (sections[prevIdx]) await seekToSection(sections[prevIdx]);
  }, [currentSectionIndex, sections, seekToSection]);

  useEffect(() => {
    return () => {
      stopProgressLoop();
      const { synth, part } = playerRef.current;
      if (synth) { try { synth.dispose(); } catch { /* noop */ } }
      if (part) { try { part.dispose(); } catch { /* noop */ } }
      isInitializedRef.current = false;
    };
  }, [stopProgressLoop]);

  const progress = duration > 0 ? currentTime / duration : 0;

  return {
    playbackState,
    currentTime,
    duration,
    currentTick,
    currentSectionIndex,
    bpm,
    playbackRate,
    isLooping,
    errorMessage,
    formattedCurrentTime: formatTime(currentTime),
    formattedDuration: formatTime(duration),
    progress,
    isSynthMode: !midiUrl,
    play,
    pause,
    stop,
    seek,
    seekToSection,
    setBpm,
    setPlaybackRate,
    toggleLoop,
    nextSection,
    prevSection,
  };
}
