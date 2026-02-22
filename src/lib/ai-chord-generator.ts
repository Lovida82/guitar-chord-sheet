/**
 * AI 코드 진행 생성기
 *
 * 환경 변수에 설정된 API 키에 따라 자동 선택:
 *   OPENAI_API_KEY    → GPT-4o-mini
 *   ANTHROPIC_API_KEY → Claude Haiku
 *
 * 실제 노래의 코드 진행을 AI가 생성합니다.
 */

import https from 'https';
import type { ChordifyAPIResponse } from '@/lib/sheet-parser';

// ── 프롬프트 ───────────────────────────────────────────────

function buildPrompt(query: string): string {
  return `You are an expert guitarist and music theorist.

The user searched for: "${query}"

First, identify the song from this search query (it may contain song title, artist name, or both mixed together).
Then provide the COMPLETE chord progression for the ENTIRE song from start to finish.

TIMING RULE (critical):
- Each chord in "beats" represents ONE BAR (one measure) of 4/4 time
- Bar duration = 4 × (60 / BPM) seconds
- Example at BPM=80: each bar = 4 × 0.75 = 3.0 seconds
- Example at BPM=72: each bar = 4 × 0.833 = 3.33 seconds

Return ONLY a valid JSON object (no markdown, no explanation):
{
  "title": "exact song title",
  "artist": "exact artist name",
  "key": "key signature (e.g. Am, C, G, F#m, Bb)",
  "bpm": 80,
  "timeSignature": "4/4",
  "sections": [
    {
      "label": "Intro",
      "startTime": 0,
      "endTime": 24,
      "beats": [
        { "time": 0,    "chord": "Am", "confidence": 0.95 },
        { "time": 3,    "chord": "F",  "confidence": 0.9 },
        { "time": 6,    "chord": "C",  "confidence": 0.9 },
        { "time": 9,    "chord": "G",  "confidence": 0.9 },
        { "time": 12,   "chord": "Am", "confidence": 0.95 },
        { "time": 15,   "chord": "F",  "confidence": 0.9 },
        { "time": 18,   "chord": "C",  "confidence": 0.9 },
        { "time": 21,   "chord": "G",  "confidence": 0.9 }
      ]
    }
  ],
  "lyrics": ["line1", "line2", "line3", "line4"]
}

Rules:
- Use real chord names (Am, F#m, Cadd9, G/B, Dsus4, Bm7 etc.)
- Each beat "time" = bar_number × bar_duration, where bar_duration = 4 × (60/BPM)
- Each section must have exactly 8 bars (8 entries in beats array)
- CRITICAL: Include ALL sections of the complete song in order — the song must be 3-5 minutes long:
  Intro → Verse 1 → Pre-Chorus 1 → Chorus 1 → Verse 2 → Pre-Chorus 2 → Chorus 2 → Bridge → Chorus 3 → Outro
  (omit Pre-Chorus if not present; minimum 7 sections)
- sections[].endTime = last beat time + bar_duration
- startTime of each section = endTime of previous section (no gaps)
- "key" must match the actual root key (e.g. if chords are C#m-A-E-B, key is "C#m")
- Include 4–6 lyric lines from the actual song
- If you cannot identify any real song, return: {"error": "unknown"}`;
}

// ── Node.js https 모듈로 HTTP POST ───────────────────────

function httpsPost(
  hostname: string,
  path: string,
  headers: Record<string, string>,
  body: string,
  timeoutMs = 25000
): Promise<string> {
  return new Promise((resolve, reject) => {
    const req = https.request(
      { hostname, path, method: 'POST', headers },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk: Buffer) => chunks.push(chunk));
        res.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
        res.on('error', reject);
      }
    );
    req.setTimeout(timeoutMs, () => {
      req.destroy();
      reject(new Error(`HTTPS timeout after ${timeoutMs}ms`));
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

// ── OpenAI 호출 ────────────────────────────────────────────

async function callOpenAI(prompt: string): Promise<string | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  const body = JSON.stringify({
    model: 'gpt-4o',
    messages: [{ role: 'user', content: prompt }],
    response_format: { type: 'json_object' },
    max_tokens: 2000,
    temperature: 0.2,
  });

  try {
    const raw = await httpsPost(
      'api.openai.com',
      '/v1/chat/completions',
      {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'Content-Length': Buffer.byteLength(body).toString(),
      },
      body
    );
    const data = JSON.parse(raw) as {
      choices?: Array<{ message?: { content?: string } }>;
      error?: { message: string };
    };
    if (data.error) {
      console.error('[ai-chord] OpenAI API error:', data.error.message);
      return null;
    }
    return data.choices?.[0]?.message?.content ?? null;
  } catch (err) {
    console.error('[ai-chord] OpenAI call failed:', (err as Error).message);
    return null;
  }
}

// ── Claude (Anthropic) 호출 ────────────────────────────────

async function callClaude(prompt: string): Promise<string | null> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return null;

  const body = JSON.stringify({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 2000,
    messages: [{ role: 'user', content: prompt }],
  });

  try {
    const raw = await httpsPost(
      'api.anthropic.com',
      '/v1/messages',
      {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'Content-Length': Buffer.byteLength(body).toString(),
      },
      body
    );
    const data = JSON.parse(raw) as {
      content?: Array<{ text?: string }>;
      error?: { message: string };
    };
    if (data.error) {
      console.error('[ai-chord] Claude API error:', data.error.message);
      return null;
    }
    return data.content?.[0]?.text ?? null;
  } catch (err) {
    console.error('[ai-chord] Claude call failed:', (err as Error).message);
    return null;
  }
}

// ── JSON 파싱 + 검증 ──────────────────────────────────────

function parseAIResponse(raw: string): ChordifyAPIResponse | null {
  try {
    // 마크다운 코드 블록 제거 (Claude가 가끔 감쌈)
    const cleaned = raw
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```\s*$/i, '')
      .trim();

    const obj = JSON.parse(cleaned) as Record<string, unknown>;

    // 오류 응답 체크
    if (obj.error) {
      console.warn('[ai-chord] AI returned error:', obj.error);
      return null;
    }

    // 필수 필드 검증
    if (!obj.title || !obj.sections || !Array.isArray(obj.sections)) {
      console.warn('[ai-chord] Invalid AI response structure');
      return null;
    }

    const sections = (obj.sections as Array<Record<string, unknown>>).map((s) => ({
      label: String(s.label ?? 'Section'),
      startTime: Number(s.startTime ?? 0),
      endTime: Number(s.endTime ?? 0),
      beats: ((s.beats as Array<Record<string, unknown>>) ?? []).map((b) => ({
        time: Number(b.time ?? 0),
        chord: String(b.chord ?? ''),
        confidence: Number(b.confidence ?? 0.9),
      })).filter((b) => b.chord),
    })).filter((s) => s.beats.length > 0);

    if (sections.length === 0) return null;

    return {
      title: String(obj.title),
      artist: String(obj.artist ?? ''),
      key: String(obj.key ?? ''),
      bpm: Number(obj.bpm ?? 120),
      timeSignature: String(obj.timeSignature ?? '4/4'),
      sections,
      lyrics: Array.isArray(obj.lyrics)
        ? (obj.lyrics as unknown[]).map(String)
        : undefined,
    };
  } catch (err) {
    console.error('[ai-chord] JSON parse failed:', err);
    return null;
  }
}

// ── 메인 함수 ─────────────────────────────────────────────

export async function generateChordsWithAI(
  query: string,
): Promise<ChordifyAPIResponse | null> {
  console.info(`[ai-chord] Generating chords for query: "${query}"`);

  const prompt = buildPrompt(query);

  // OpenAI 우선, 없으면 Claude
  let raw: string | null = null;
  if (process.env.OPENAI_API_KEY) {
    raw = await callOpenAI(prompt);
    if (raw) console.info('[ai-chord] Used OpenAI GPT-4o-mini');
  }
  if (!raw && process.env.ANTHROPIC_API_KEY) {
    raw = await callClaude(prompt);
    if (raw) console.info('[ai-chord] Used Claude Haiku');
  }

  if (!raw) {
    if (!process.env.OPENAI_API_KEY && !process.env.ANTHROPIC_API_KEY) {
      console.warn('[ai-chord] No AI API key configured (OPENAI_API_KEY or ANTHROPIC_API_KEY)');
    } else {
      console.warn('[ai-chord] AI call failed or returned no content');
    }
    return null;
  }

  return parseAIResponse(raw);
}

/** AI API 키가 설정되어 있는지 확인 */
export function isAIAvailable(): boolean {
  return !!(process.env.OPENAI_API_KEY || process.env.ANTHROPIC_API_KEY);
}
