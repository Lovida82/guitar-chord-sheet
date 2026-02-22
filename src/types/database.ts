/**
 * Supabase Database 타입 정의
 * Supabase CLI로 자동 생성 가능: npx supabase gen types typescript --local
 * 아래는 수동 작성한 초기 버전.
 */

export type Difficulty = 'beginner' | 'intermediate' | 'advanced';
export type Instrument = 'guitar' | 'ukulele' | 'both';
export type SheetSource = 'chordify' | 'manual' | 'user_upload';
export type AudioJobStatus = 'pending' | 'processing' | 'done' | 'error';

export interface Beat {
  position: number;
  chord?: string;
  lyric?: string;
}

export interface Measure {
  index: number;
  beats: Beat[];
}

export interface SheetSection {
  index: number;
  label: string;
  measures: Measure[];
  startTick: number;
  endTick: number;
}

export interface LyricLine {
  sectionIndex: number;
  text: string;
  pronunciation?: string;
}

export interface SheetData {
  sections: SheetSection[];
  chords: string[];
  lyrics?: LyricLine[];
}

export interface LyricToken {
  surface: string;
  reading: string;
  korean: string;
}

export interface LyricConvertLine {
  original: string;
  pronunciation: string;
  tokens: LyricToken[];
}

export interface LyricsConvertResult {
  lines: LyricConvertLine[];
}

export interface ChordFingering {
  chordName: string;
  instrument: 'guitar' | 'ukulele';
  frets: number[];
  fingers: number[];
  barres?: { fret: number; fromString: number; toString: number }[];
  baseFret?: number;
}

// --- Supabase Row Types ---

export interface SheetRow {
  id: string;
  title: string;
  artist: string;
  source: SheetSource;
  source_url: string | null;
  key: string | null;
  bpm: number | null;
  time_signature: string | null;
  difficulty: Difficulty | null;
  instrument: Instrument | null;
  sheet_data: SheetData;
  midi_url: string | null;
  cached_at: string;
  expires_at: string | null;
  play_count: number;
  created_at: string;
  updated_at: string;
}

export interface LyricsCacheRow {
  id: string;
  sheet_id: string;
  original: string;
  converted: LyricsConvertResult;
  language_from: string;
  language_to: string;
  created_at: string;
  expires_at: string;
}

export interface ProfileRow {
  id: string;
  display_name: string | null;
  preferred_instrument: 'guitar' | 'ukulele' | null;
  preferred_difficulty: Difficulty | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface FavoriteRow {
  id: string;
  user_id: string;
  sheet_id: string;
  created_at: string;
}

export interface AudioJobRow {
  id: string;
  user_id: string | null;
  status: AudioJobStatus;
  audio_url: string;
  midi_url: string | null;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}

// --- Supabase Database 타입 (supabase-js용) ---

export interface Database {
  public: {
    Tables: {
      guitar_sheets: {
        Row: SheetRow;
        Insert: Omit<SheetRow, 'id' | 'cached_at' | 'play_count' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<SheetRow, 'id' | 'created_at'>>;
      };
      guitar_lyrics_cache: {
        Row: LyricsCacheRow;
        Insert: Omit<LyricsCacheRow, 'id' | 'created_at'>;
        Update: Partial<Omit<LyricsCacheRow, 'id' | 'created_at'>>;
      };
      guitar_profiles: {
        Row: ProfileRow;
        Insert: Omit<ProfileRow, 'created_at' | 'updated_at'>;
        Update: Partial<Omit<ProfileRow, 'id' | 'created_at'>>;
      };
      guitar_favorites: {
        Row: FavoriteRow;
        Insert: Omit<FavoriteRow, 'id' | 'created_at'>;
        Update: never;
      };
      guitar_audio_jobs: {
        Row: AudioJobRow;
        Insert: Omit<AudioJobRow, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<AudioJobRow, 'id' | 'created_at'>>;
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      difficulty: Difficulty;
      instrument: Instrument;
      audio_job_status: AudioJobStatus;
    };
  };
}

// --- API 응답 타입 ---

export interface SheetSummary {
  id: string;
  title: string;
  artist: string;
  key: string;
  bpm: number;
  difficulty: Difficulty;
  source: string;
  thumbnailUrl?: string;
  instrument: Instrument;
  cached: boolean;
}

export interface SheetDetail extends SheetSummary {
  timeSignature: string;
  sourceUrl?: string;
  sheetData: SheetData;
  midiUrl?: string;
  cachedAt: string;
  expiresAt?: string;
  playCount: number;
}

export interface SearchResponse {
  results: SheetSummary[];
  total: number;
  page: number;
  cached: boolean;
  query: string;
}

export interface SheetDetailResponse {
  sheet: SheetDetail;
  chordFingerings: Record<string, ChordFingering>;
}

export interface LyricsConvertResponse {
  lines: LyricConvertLine[];
  cached: boolean;
}

export interface ChordConversion {
  original: string;
  converted: string;
  changed: boolean;
  fingering?: ChordFingering;
}

export interface ChordConvertResponse {
  conversions: ChordConversion[];
  difficulty: string;
}

export interface AudioToMidiJobResponse {
  jobId: string;
  status: 'pending' | 'processing';
  message: string;
}

export interface AudioJobStatusResponse {
  jobId: string;
  status: AudioJobStatus;
  midiUrl?: string;
  errorMessage?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FavoriteResponse {
  id: string;
  userId: string;
  sheetId: string;
  createdAt: string;
}

export interface ErrorResponse {
  error: string;
  code?: 'VALIDATION_ERROR' | 'NOT_FOUND' | 'EXTERNAL_API_ERROR' | 'UNAUTHORIZED' | 'RATE_LIMIT';
  details?: unknown;
}
