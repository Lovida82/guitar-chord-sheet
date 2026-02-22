'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import type { SheetSection } from '@/types/database';
import { formatTime } from '@/utils/chord-renderer';

export type PlaybackState = 'idle' | 'loading' | 'playing' | 'paused' | 'stopped' | 'error';

export interface MidiPlayerState {
  playbackState: PlaybackState;
  currentTime: number;     // 초
  duration: number;        // 초
  currentTick: number;
  currentSectionIndex: number;
  bpm: number;
  playbackRate: number;    // 0.5 ~ 2.0
  isLooping: boolean;
  errorMessage: string | null;
  formattedCurrentTime: string;
  formattedDuration: string;
  progress: number;        // 0 ~ 1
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

// Tone.js 싱글턴 참조 (동적 임포트용)
let toneTransportRef: { start: () => void; stop: () => void; pause: () => void; seconds: number; bpm: { value: number }; } | null = null;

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

  // 재생 진행 시간 업데이트 (requestAnimationFrame)
  const startProgressLoop = useCallback(() => {
    const loop = () => {
      if (toneTransportRef) {
        const t = toneTransportRef.seconds;
        setCurrentTime(t);

        // tick 계산 (tick = seconds * bpm * ticksPerBeat / 60)
        const ticksPerBeat = 480;
        const tick = Math.floor((t * bpm * ticksPerBeat) / 60);
        setCurrentTick(tick);
        onTickUpdate?.(tick);

        // 현재 섹션 인덱스 계산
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

  // Tone.js 초기화 및 MIDI 로드
  const initializeTone = useCallback(async () => {
    if (!midiUrl || isInitializedRef.current) return;

    setPlaybackState('loading');
    setErrorMessage(null);

    try {
      // 동적 임포트 (클라이언트 전용)
      const [ToneModule, MidiModule] = await Promise.all([
        import('tone').catch(() => null),
        import('@tonejs/midi').catch(() => null),
      ]);

      if (!ToneModule || !MidiModule) {
        throw new Error('Tone.js 또는 MIDI 파서를 로드할 수 없습니다.');
      }

      const Tone = ToneModule;
      const { Midi } = MidiModule;

      // AudioContext 재개 (브라우저 정책)
      await Tone.start();

      // MIDI 파일 로드
      const midiData = await Midi.fromUrl(midiUrl);
      const totalSeconds = midiData.duration;
      setDuration(totalSeconds);

      // 기존 Transport 초기화
      Tone.getTransport().stop();
      Tone.getTransport().cancel();
      Tone.getTransport().bpm.value = bpm;

      toneTransportRef = Tone.getTransport();

      // PolySynth 생성
      const synth = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'triangle' },
        envelope: {
          attack: 0.02,
          decay: 0.1,
          sustain: 0.5,
          release: 0.8,
        },
      }).toDestination();

      // MIDI 트랙 → Tone.Part 변환
      const notes: { time: number; note: string; duration: number; velocity: number }[] = [];
      for (const track of midiData.tracks) {
        for (const note of track.notes) {
          notes.push({
            time: note.time,
            note: note.name,
            duration: note.duration,
            velocity: note.velocity,
          });
        }
      }

      // 노트를 시간 순으로 정렬
      notes.sort((a, b) => a.time - b.time);

      const part = new Tone.Part((time, value) => {
        synth.triggerAttackRelease(
          value.note,
          value.duration,
          time,
          value.velocity,
        );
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
    } catch (err: unknown) {
      console.error('MIDI 초기화 오류:', err);
      setErrorMessage(
        err instanceof Error ? err.message : 'MIDI 파일을 로드할 수 없습니다.',
      );
      setPlaybackState('error');
    }
  }, [midiUrl, bpm, stopProgressLoop]);

  const play = useCallback(async () => {
    if (!midiUrl) return;

    try {
      if (!isInitializedRef.current) {
        await initializeTone();
      }

      const Tone = await import('tone').catch(() => null);
      if (!Tone) return;

      await Tone.start();
      Tone.getTransport().start();
      setPlaybackState('playing');
      startProgressLoop();
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : '재생 오류');
      setPlaybackState('error');
    }
  }, [midiUrl, initializeTone, startProgressLoop]);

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
      // tick → seconds 변환
      const ticksPerBeat = 480;
      const seconds = (section.startTick * 60) / (bpm * ticksPerBeat);
      await seek(seconds);
      setCurrentSectionIndex(section.index);
      onSectionChange?.(section.index);
    },
    [bpm, seek, onSectionChange],
  );

  const setBpm = useCallback(
    async (newBpm: number) => {
      setBpmState(newBpm);
      const Tone = await import('tone').catch(() => null);
      if (Tone) {
        Tone.getTransport().bpm.value = newBpm;
      }
    },
    [],
  );

  const setPlaybackRate = useCallback(
    async (rate: number) => {
      setPlaybackRateState(rate);
      const Tone = await import('tone').catch(() => null);
      if (Tone) {
        Tone.getTransport().bpm.value = bpm * rate;
      }
    },
    [bpm],
  );

  const toggleLoop = useCallback(() => {
    setIsLooping((prev) => !prev);
  }, []);

  const nextSection = useCallback(async () => {
    const nextIdx = Math.min(currentSectionIndex + 1, sections.length - 1);
    if (sections[nextIdx]) {
      await seekToSection(sections[nextIdx]);
    }
  }, [currentSectionIndex, sections, seekToSection]);

  const prevSection = useCallback(async () => {
    const prevIdx = Math.max(currentSectionIndex - 1, 0);
    if (sections[prevIdx]) {
      await seekToSection(sections[prevIdx]);
    }
  }, [currentSectionIndex, sections, seekToSection]);

  // 언마운트 시 정리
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
