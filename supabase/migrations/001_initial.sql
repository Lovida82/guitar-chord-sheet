-- ============================================================
-- Guitar Code App - Initial Database Migration
-- Version: 001
-- Date: 2026-02-22
-- ============================================================

-- ============================================================
-- EXTENSIONS
-- ============================================================

-- UUID 생성을 위한 확장 (Supabase에서 기본 활성화됨)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 풀텍스트 검색을 위한 확장
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- ============================================================
-- TABLE: sheets (악보 캐시)
-- ============================================================

CREATE TABLE IF NOT EXISTS sheets (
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
  CONSTRAINT sheets_source_check
    CHECK (source IN ('chordify', 'manual', 'user_upload')),
  CONSTRAINT sheets_difficulty_check
    CHECK (difficulty IS NULL OR difficulty IN ('beginner', 'intermediate', 'advanced')),
  CONSTRAINT sheets_instrument_check
    CHECK (instrument IS NULL OR instrument IN ('guitar', 'ukulele', 'both')),
  CONSTRAINT sheets_bpm_check
    CHECK (bpm IS NULL OR (bpm > 0 AND bpm < 500)),
  CONSTRAINT sheets_play_count_check
    CHECK (play_count >= 0),

  -- ISS-007 수정: upsert onConflict('title,artist') 동작에 필요한 UNIQUE 제약
  CONSTRAINT sheets_title_artist_unique
    UNIQUE (title, artist)
);

-- sheets 인덱스
CREATE INDEX IF NOT EXISTS idx_sheets_title_trgm
  ON sheets USING GIN (title gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_sheets_artist_trgm
  ON sheets USING GIN (artist gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_sheets_title_fts
  ON sheets USING GIN (to_tsvector('simple', title));

CREATE INDEX IF NOT EXISTS idx_sheets_artist
  ON sheets (artist);

CREATE INDEX IF NOT EXISTS idx_sheets_expires
  ON sheets (expires_at)
  WHERE expires_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_sheets_source
  ON sheets (source);

CREATE INDEX IF NOT EXISTS idx_sheets_instrument
  ON sheets (instrument);

-- title + artist UNIQUE 인덱스 (upsert 충돌 해결용)
CREATE UNIQUE INDEX IF NOT EXISTS idx_sheets_title_artist_unique
  ON sheets (title, artist);

-- ============================================================
-- TABLE: lyrics_cache (가사 발음 캐시)
-- ============================================================

CREATE TABLE IF NOT EXISTS lyrics_cache (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sheet_id      UUID NOT NULL REFERENCES sheets(id) ON DELETE CASCADE,
  original      TEXT NOT NULL,
  converted     JSONB NOT NULL DEFAULT '{}',
  language_from TEXT NOT NULL DEFAULT 'ja',
  language_to   TEXT NOT NULL DEFAULT 'ko',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at    TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '30 days'),

  -- sheet_id + 언어 조합으로 유니크
  CONSTRAINT lyrics_cache_unique
    UNIQUE (sheet_id, language_from, language_to)
);

-- lyrics_cache 인덱스
CREATE INDEX IF NOT EXISTS idx_lyrics_cache_sheet
  ON lyrics_cache (sheet_id);

CREATE INDEX IF NOT EXISTS idx_lyrics_cache_expires
  ON lyrics_cache (expires_at);

-- ============================================================
-- TABLE: profiles (사용자 프로필)
-- Supabase Auth `auth.users`와 연동
-- ============================================================

CREATE TABLE IF NOT EXISTS profiles (
  id                    UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name          TEXT,
  preferred_instrument  TEXT,
  preferred_difficulty  TEXT,
  avatar_url            TEXT,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT profiles_instrument_check
    CHECK (preferred_instrument IS NULL OR preferred_instrument IN ('guitar', 'ukulele')),
  CONSTRAINT profiles_difficulty_check
    CHECK (preferred_difficulty IS NULL OR preferred_difficulty IN ('beginner', 'intermediate', 'advanced'))
);

-- ============================================================
-- TABLE: favorites (즐겨찾기)
-- ============================================================

CREATE TABLE IF NOT EXISTS favorites (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  sheet_id   UUID NOT NULL REFERENCES sheets(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- 사용자당 같은 악보 중복 방지
  CONSTRAINT favorites_unique UNIQUE (user_id, sheet_id)
);

-- favorites 인덱스
CREATE INDEX IF NOT EXISTS idx_favorites_user
  ON favorites (user_id);

CREATE INDEX IF NOT EXISTS idx_favorites_sheet
  ON favorites (sheet_id);

-- ============================================================
-- TABLE: audio_jobs (오디오→MIDI 변환 작업)
-- ============================================================

CREATE TABLE IF NOT EXISTS audio_jobs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID REFERENCES profiles(id) ON DELETE SET NULL,
  status        TEXT NOT NULL DEFAULT 'pending',
  audio_url     TEXT NOT NULL,
  midi_url      TEXT,
  error_message TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT audio_jobs_status_check
    CHECK (status IN ('pending', 'processing', 'done', 'error'))
);

-- audio_jobs 인덱스
CREATE INDEX IF NOT EXISTS idx_audio_jobs_user
  ON audio_jobs (user_id)
  WHERE user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_audio_jobs_status
  ON audio_jobs (status);

CREATE INDEX IF NOT EXISTS idx_audio_jobs_created
  ON audio_jobs (created_at DESC);

-- ============================================================
-- TRIGGERS: updated_at 자동 갱신
-- ============================================================

-- 범용 updated_at 트리거 함수
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- sheets
CREATE OR REPLACE TRIGGER sheets_updated_at
  BEFORE UPDATE ON sheets
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- profiles
CREATE OR REPLACE TRIGGER profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- audio_jobs
CREATE OR REPLACE TRIGGER audio_jobs_updated_at
  BEFORE UPDATE ON audio_jobs
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
-- TRIGGERS: 새 사용자 가입 시 profiles 자동 생성
-- ============================================================

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name, avatar_url)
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
CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();

-- ============================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================

-- sheets: 공개 읽기, 서비스 롤만 쓰기
ALTER TABLE sheets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "sheets_public_read"
  ON sheets FOR SELECT
  USING (true);

-- lyrics_cache: 공개 읽기
ALTER TABLE lyrics_cache ENABLE ROW LEVEL SECURITY;

CREATE POLICY "lyrics_cache_public_read"
  ON lyrics_cache FOR SELECT
  USING (true);

-- profiles: 공개 읽기, 본인만 수정
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles_public_read"
  ON profiles FOR SELECT
  USING (true);

CREATE POLICY "profiles_insert_own"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_update_own"
  ON profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- favorites: 본인만 CRUD
ALTER TABLE favorites ENABLE ROW LEVEL SECURITY;

CREATE POLICY "favorites_select_own"
  ON favorites FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "favorites_insert_own"
  ON favorites FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "favorites_delete_own"
  ON favorites FOR DELETE
  USING (auth.uid() = user_id);

-- audio_jobs: 본인 작업만 조회
ALTER TABLE audio_jobs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "audio_jobs_select_own"
  ON audio_jobs FOR SELECT
  USING (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "audio_jobs_insert_own"
  ON audio_jobs FOR INSERT
  WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

-- ============================================================
-- STORAGE BUCKETS (Supabase Storage)
-- ============================================================
-- 아래 설정은 Supabase Dashboard에서 수동으로 설정하거나
-- Supabase CLI를 통해 적용합니다.
-- 참고용 주석으로 남겨둡니다.

-- bucket: midi-files (공개)
-- INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
-- VALUES ('midi-files', 'midi-files', true, 5242880, ARRAY['audio/midi', 'audio/x-midi'])
-- ON CONFLICT (id) DO NOTHING;

-- bucket: audio-uploads (비공개)
-- INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
-- VALUES ('audio-uploads', 'audio-uploads', false, 20971520,
--   ARRAY['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg', 'audio/x-wav'])
-- ON CONFLICT (id) DO NOTHING;

-- bucket: converted-midi (비공개, 서명 URL)
-- INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
-- VALUES ('converted-midi', 'converted-midi', false, 5242880, ARRAY['audio/midi', 'audio/x-midi'])
-- ON CONFLICT (id) DO NOTHING;

-- ============================================================
-- MAINTENANCE: 만료된 캐시 자동 삭제 (pg_cron 사용 시)
-- ============================================================
-- Supabase pg_cron 확장이 활성화된 경우:
-- SELECT cron.schedule('cleanup-expired-sheets', '0 2 * * *',
--   $$DELETE FROM sheets WHERE expires_at < NOW()$$);
-- SELECT cron.schedule('cleanup-expired-lyrics', '0 2 * * *',
--   $$DELETE FROM lyrics_cache WHERE expires_at < NOW()$$);

-- ============================================================
-- COMMENTS (문서화)
-- ============================================================

COMMENT ON TABLE sheets IS '악보 캐시 테이블. 외부 API 응답을 정규화하여 저장. expires_at 기반 TTL 관리.';
COMMENT ON TABLE lyrics_cache IS '일본어 가사 한국어 발음 변환 결과 캐시. 30일 TTL.';
COMMENT ON TABLE profiles IS '사용자 프로필. auth.users와 1:1 연동. 악기/난이도 설정 저장.';
COMMENT ON TABLE favorites IS '사용자 즐겨찾기. user_id + sheet_id UNIQUE 제약으로 중복 방지.';
COMMENT ON TABLE audio_jobs IS '오디오→MIDI 변환 작업 큐. status 폴링 또는 webhook으로 완료 확인.';

COMMENT ON COLUMN sheets.sheet_data IS '정규화된 악보 JSON. SheetData 인터페이스 참조: src/types/database.ts';
COMMENT ON COLUMN sheets.source IS 'chordify | manual | user_upload';
COMMENT ON COLUMN sheets.difficulty IS 'beginner | intermediate | advanced';
COMMENT ON COLUMN sheets.instrument IS 'guitar | ukulele | both';
COMMENT ON COLUMN audio_jobs.status IS 'pending | processing | done | error';
