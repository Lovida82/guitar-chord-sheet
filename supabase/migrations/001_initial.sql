-- ============================================================
-- Guitar Code App - Initial Database Migration
-- Version: 001
-- Date: 2026-02-22
-- ============================================================
-- NOTE: 테이블 이름은 guitar_ 접두사를 사용합니다.
-- 동일 Supabase 프로젝트 내 eng_rpg_ 테이블과의 충돌을 방지합니다.
-- ============================================================

-- ============================================================
-- EXTENSIONS
-- ============================================================

-- UUID 생성을 위한 확장 (Supabase에서 기본 활성화됨)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 풀텍스트 검색을 위한 확장
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- ============================================================
-- TABLE: guitar_sheets (악보 캐시)
-- ============================================================

CREATE TABLE IF NOT EXISTS guitar_sheets (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title          TEXT NOT NULL,
  artist         TEXT NOT NULL,
  source         TEXT NOT NULL,
  source_url     TEXT,
  key            VARCHAR(10),
  bpm            INTEGER,
  time_signature VARCHAR(10) DEFAULT '4/4',
  difficulty     TEXT,
  instrument     TEXT DEFAULT 'guitar',
  sheet_data     JSONB NOT NULL DEFAULT '{}',
  midi_url       TEXT,
  cached_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at     TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '7 days'),
  play_count     INTEGER NOT NULL DEFAULT 0,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- 제약 조건
  CONSTRAINT guitar_sheets_source_check
    CHECK (source IN ('chordify', 'manual', 'user_upload')),
  CONSTRAINT guitar_sheets_difficulty_check
    CHECK (difficulty IS NULL OR difficulty IN ('beginner', 'intermediate', 'advanced')),
  CONSTRAINT guitar_sheets_instrument_check
    CHECK (instrument IS NULL OR instrument IN ('guitar', 'ukulele', 'both')),
  CONSTRAINT guitar_sheets_bpm_check
    CHECK (bpm IS NULL OR (bpm > 0 AND bpm < 500)),
  CONSTRAINT guitar_sheets_play_count_check
    CHECK (play_count >= 0),

  -- ISS-007 수정: upsert onConflict('title,artist') 동작에 필요한 UNIQUE 제약
  CONSTRAINT guitar_sheets_title_artist_unique
    UNIQUE (title, artist)
);

-- guitar_sheets 인덱스
CREATE INDEX IF NOT EXISTS idx_guitar_sheets_title_trgm
  ON guitar_sheets USING GIN (title gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_guitar_sheets_artist_trgm
  ON guitar_sheets USING GIN (artist gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_guitar_sheets_title_fts
  ON guitar_sheets USING GIN (to_tsvector('simple', title));

CREATE INDEX IF NOT EXISTS idx_guitar_sheets_artist
  ON guitar_sheets (artist);

CREATE INDEX IF NOT EXISTS idx_guitar_sheets_expires
  ON guitar_sheets (expires_at)
  WHERE expires_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_guitar_sheets_source
  ON guitar_sheets (source);

CREATE INDEX IF NOT EXISTS idx_guitar_sheets_instrument
  ON guitar_sheets (instrument);

-- title + artist UNIQUE 인덱스 (upsert 충돌 해결용)
CREATE UNIQUE INDEX IF NOT EXISTS idx_guitar_sheets_title_artist_unique
  ON guitar_sheets (title, artist);

-- ============================================================
-- TABLE: guitar_lyrics_cache (가사 발음 캐시)
-- ============================================================

CREATE TABLE IF NOT EXISTS guitar_lyrics_cache (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sheet_id      UUID NOT NULL REFERENCES guitar_sheets(id) ON DELETE CASCADE,
  original      TEXT NOT NULL,
  converted     JSONB NOT NULL DEFAULT '{}',
  language_from TEXT NOT NULL DEFAULT 'ja',
  language_to   TEXT NOT NULL DEFAULT 'ko',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at    TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '30 days'),

  -- sheet_id + 언어 조합으로 유니크
  CONSTRAINT guitar_lyrics_cache_unique
    UNIQUE (sheet_id, language_from, language_to)
);

-- guitar_lyrics_cache 인덱스
CREATE INDEX IF NOT EXISTS idx_guitar_lyrics_cache_sheet
  ON guitar_lyrics_cache (sheet_id);

CREATE INDEX IF NOT EXISTS idx_guitar_lyrics_cache_expires
  ON guitar_lyrics_cache (expires_at);

-- ============================================================
-- TABLE: guitar_profiles (사용자 프로필)
-- Supabase Auth `auth.users`와 연동
-- ============================================================

CREATE TABLE IF NOT EXISTS guitar_profiles (
  id                    UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name          TEXT,
  preferred_instrument  TEXT,
  preferred_difficulty  TEXT,
  avatar_url            TEXT,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT guitar_profiles_instrument_check
    CHECK (preferred_instrument IS NULL OR preferred_instrument IN ('guitar', 'ukulele')),
  CONSTRAINT guitar_profiles_difficulty_check
    CHECK (preferred_difficulty IS NULL OR preferred_difficulty IN ('beginner', 'intermediate', 'advanced'))
);

-- ============================================================
-- TABLE: guitar_favorites (즐겨찾기)
-- ============================================================

CREATE TABLE IF NOT EXISTS guitar_favorites (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES guitar_profiles(id) ON DELETE CASCADE,
  sheet_id   UUID NOT NULL REFERENCES guitar_sheets(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- 사용자당 같은 악보 중복 방지
  CONSTRAINT guitar_favorites_unique UNIQUE (user_id, sheet_id)
);

-- guitar_favorites 인덱스
CREATE INDEX IF NOT EXISTS idx_guitar_favorites_user
  ON guitar_favorites (user_id);

CREATE INDEX IF NOT EXISTS idx_guitar_favorites_sheet
  ON guitar_favorites (sheet_id);

-- ============================================================
-- TABLE: guitar_audio_jobs (오디오→MIDI 변환 작업)
-- ============================================================

CREATE TABLE IF NOT EXISTS guitar_audio_jobs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID REFERENCES guitar_profiles(id) ON DELETE SET NULL,
  status        TEXT NOT NULL DEFAULT 'pending',
  audio_url     TEXT NOT NULL,
  midi_url      TEXT,
  error_message TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT guitar_audio_jobs_status_check
    CHECK (status IN ('pending', 'processing', 'done', 'error'))
);

-- guitar_audio_jobs 인덱스
CREATE INDEX IF NOT EXISTS idx_guitar_audio_jobs_user
  ON guitar_audio_jobs (user_id)
  WHERE user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_guitar_audio_jobs_status
  ON guitar_audio_jobs (status);

CREATE INDEX IF NOT EXISTS idx_guitar_audio_jobs_created
  ON guitar_audio_jobs (created_at DESC);

-- ============================================================
-- TRIGGERS: updated_at 자동 갱신
-- ============================================================

-- 범용 updated_at 트리거 함수 (guitar_ 전용)
CREATE OR REPLACE FUNCTION guitar_update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- guitar_sheets
CREATE OR REPLACE TRIGGER guitar_sheets_updated_at
  BEFORE UPDATE ON guitar_sheets
  FOR EACH ROW
  EXECUTE FUNCTION guitar_update_updated_at_column();

-- guitar_profiles
CREATE OR REPLACE TRIGGER guitar_profiles_updated_at
  BEFORE UPDATE ON guitar_profiles
  FOR EACH ROW
  EXECUTE FUNCTION guitar_update_updated_at_column();

-- guitar_audio_jobs
CREATE OR REPLACE TRIGGER guitar_audio_jobs_updated_at
  BEFORE UPDATE ON guitar_audio_jobs
  FOR EACH ROW
  EXECUTE FUNCTION guitar_update_updated_at_column();

-- ============================================================
-- TRIGGERS: 새 사용자 가입 시 guitar_profiles 자동 생성
-- ============================================================

CREATE OR REPLACE FUNCTION handle_guitar_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.guitar_profiles (id, display_name, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    NEW.raw_user_meta_data->>'avatar_url'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- auth.users INSERT 시 트리거 (Supabase Auth 연동)
-- NOTE: on_auth_user_created 트리거가 이미 있을 경우 (eng_rpg_ 서비스),
-- 트리거 이름을 다르게 사용해야 합니다.
CREATE OR REPLACE TRIGGER on_guitar_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_guitar_new_user();

-- ============================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================

-- guitar_sheets: 공개 읽기, 서비스 롤만 쓰기
ALTER TABLE guitar_sheets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "guitar_sheets_public_read"
  ON guitar_sheets FOR SELECT
  USING (true);

-- guitar_lyrics_cache: 공개 읽기
ALTER TABLE guitar_lyrics_cache ENABLE ROW LEVEL SECURITY;

CREATE POLICY "guitar_lyrics_cache_public_read"
  ON guitar_lyrics_cache FOR SELECT
  USING (true);

-- guitar_profiles: 공개 읽기, 본인만 수정
ALTER TABLE guitar_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "guitar_profiles_public_read"
  ON guitar_profiles FOR SELECT
  USING (true);

CREATE POLICY "guitar_profiles_insert_own"
  ON guitar_profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "guitar_profiles_update_own"
  ON guitar_profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- guitar_favorites: 본인만 CRUD
ALTER TABLE guitar_favorites ENABLE ROW LEVEL SECURITY;

CREATE POLICY "guitar_favorites_select_own"
  ON guitar_favorites FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "guitar_favorites_insert_own"
  ON guitar_favorites FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "guitar_favorites_delete_own"
  ON guitar_favorites FOR DELETE
  USING (auth.uid() = user_id);

-- guitar_audio_jobs: 본인 작업만 조회
ALTER TABLE guitar_audio_jobs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "guitar_audio_jobs_select_own"
  ON guitar_audio_jobs FOR SELECT
  USING (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "guitar_audio_jobs_insert_own"
  ON guitar_audio_jobs FOR INSERT
  WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

-- ============================================================
-- STORAGE BUCKETS (Supabase Storage)
-- ============================================================
-- 아래 설정은 Supabase Dashboard에서 수동으로 설정하거나
-- Supabase CLI를 통해 적용합니다.
-- 참고용 주석으로 남겨둡니다.

-- bucket: guitar-midi-files (공개)
-- INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
-- VALUES ('guitar-midi-files', 'guitar-midi-files', true, 5242880, ARRAY['audio/midi', 'audio/x-midi'])
-- ON CONFLICT (id) DO NOTHING;

-- bucket: guitar-audio-uploads (비공개)
-- INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
-- VALUES ('guitar-audio-uploads', 'guitar-audio-uploads', false, 20971520,
--   ARRAY['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg', 'audio/x-wav'])
-- ON CONFLICT (id) DO NOTHING;

-- bucket: guitar-converted-midi (비공개, 서명 URL)
-- INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
-- VALUES ('guitar-converted-midi', 'guitar-converted-midi', false, 5242880, ARRAY['audio/midi', 'audio/x-midi'])
-- ON CONFLICT (id) DO NOTHING;

-- ============================================================
-- MAINTENANCE: 만료된 캐시 자동 삭제 (pg_cron 사용 시)
-- ============================================================
-- Supabase pg_cron 확장이 활성화된 경우:
-- SELECT cron.schedule('guitar-cleanup-expired-sheets', '0 2 * * *',
--   $$DELETE FROM guitar_sheets WHERE expires_at < NOW()$$);
-- SELECT cron.schedule('guitar-cleanup-expired-lyrics', '0 2 * * *',
--   $$DELETE FROM guitar_lyrics_cache WHERE expires_at < NOW()$$);

-- ============================================================
-- COMMENTS (문서화)
-- ============================================================

COMMENT ON TABLE guitar_sheets IS '악보 캐시 테이블. 외부 API 응답을 정규화하여 저장. expires_at 기반 TTL 관리.';
COMMENT ON TABLE guitar_lyrics_cache IS '일본어 가사 한국어 발음 변환 결과 캐시. 30일 TTL.';
COMMENT ON TABLE guitar_profiles IS '사용자 프로필. auth.users와 1:1 연동. 악기/난이도 설정 저장.';
COMMENT ON TABLE guitar_favorites IS '사용자 즐겨찾기. user_id + sheet_id UNIQUE 제약으로 중복 방지.';
COMMENT ON TABLE guitar_audio_jobs IS '오디오→MIDI 변환 작업 큐. status 폴링 또는 webhook으로 완료 확인.';

COMMENT ON COLUMN guitar_sheets.sheet_data IS '정규화된 악보 JSON. SheetData 인터페이스 참조: src/types/database.ts';
COMMENT ON COLUMN guitar_sheets.source IS 'chordify | manual | user_upload';
COMMENT ON COLUMN guitar_sheets.difficulty IS 'beginner | intermediate | advanced';
COMMENT ON COLUMN guitar_sheets.instrument IS 'guitar | ukulele | both';
COMMENT ON COLUMN guitar_audio_jobs.status IS 'pending | processing | done | error';
