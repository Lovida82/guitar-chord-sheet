'use client';

import { useState, useRef, useCallback, useId } from 'react';
import ConversionProgress from './ConversionProgress';

type UploadState = 'idle' | 'selected' | 'validating' | 'converting' | 'done' | 'error';

const ACCEPTED_TYPES = ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/x-wav', 'audio/wave'];
const ACCEPTED_EXTENSIONS = ['.mp3', '.wav', '.ogg'];
const MAX_FILE_SIZE_MB = 20;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;
const MAX_DURATION_MINUTES = 10;

interface AudioUploaderProps {
  onConversionComplete?: (midiUrl: string) => void;
  linkedSheetId?: string;
}

interface FileInfo {
  file: File;
  duration?: number;
  sizeLabel: string;
  durationLabel?: string;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export default function AudioUploader({
  onConversionComplete,
  linkedSheetId,
}: AudioUploaderProps) {
  const [uploadState, setUploadState] = useState<UploadState>('idle');
  const [isDragOver, setIsDragOver] = useState(false);
  const [fileInfo, setFileInfo] = useState<FileInfo | null>(null);
  const [progress, setProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resultMidiUrl, setResultMidiUrl] = useState<string | null>(null);
  const [jobId, setJobId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const inputId = useId();

  const validateFile = useCallback((file: File): Promise<FileInfo> => {
    return new Promise((resolve, reject) => {
      // MIME 타입 또는 확장자 검사
      const ext = file.name.toLowerCase().split('.').pop() ?? '';
      const isValidType = ACCEPTED_TYPES.includes(file.type) || ACCEPTED_EXTENSIONS.includes(`.${ext}`);
      if (!isValidType) {
        reject(new Error('MP3, WAV, OGG 파일만 지원합니다.'));
        return;
      }

      // 크기 검사
      if (file.size > MAX_FILE_SIZE_BYTES) {
        reject(new Error(`파일 크기는 ${MAX_FILE_SIZE_MB}MB 이하여야 합니다.`));
        return;
      }

      // 길이 검사 (오디오 메타데이터)
      const url = URL.createObjectURL(file);
      const audio = new Audio();
      audio.onloadedmetadata = () => {
        URL.revokeObjectURL(url);
        if (audio.duration > MAX_DURATION_MINUTES * 60) {
          reject(new Error(`${MAX_DURATION_MINUTES}분 이하의 파일만 지원합니다.`));
          return;
        }
        resolve({
          file,
          duration: audio.duration,
          sizeLabel: formatFileSize(file.size),
          durationLabel: formatDuration(audio.duration),
        });
      };
      audio.onerror = () => {
        URL.revokeObjectURL(url);
        // 길이를 확인할 수 없는 경우 통과
        resolve({
          file,
          sizeLabel: formatFileSize(file.size),
        });
      };
      audio.src = url;
    });
  }, []);

  const handleFileSelect = useCallback(
    async (file: File) => {
      setUploadState('validating');
      setErrorMessage(null);
      setProgress(0);
      setResultMidiUrl(null);

      try {
        const info = await validateFile(file);
        setFileInfo(info);
        setUploadState('selected');
      } catch (err: unknown) {
        setErrorMessage(err instanceof Error ? err.message : '파일 검증 오류');
        setUploadState('error');
      }
    },
    [validateFile],
  );

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDragOver(false);
      const file = e.dataTransfer.files[0];
      if (file) void handleFileSelect(file);
    },
    [handleFileSelect],
  );

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void handleFileSelect(file);
  };

  const startConversion = useCallback(async () => {
    if (!fileInfo?.file) return;
    setUploadState('converting');
    setProgress(5);
    setErrorMessage(null);

    try {
      const formData = new FormData();
      formData.append('file', fileInfo.file);
      if (linkedSheetId) formData.append('songId', linkedSheetId);

      // 업로드 및 변환 시작
      const res = await fetch('/api/convert/audio-to-midi', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? '변환 요청 실패');
      }

      const data = await res.json();
      const newJobId: string = data.jobId;
      setJobId(newJobId);
      setProgress(15);

      // 폴링으로 상태 확인
      let pollCount = 0;
      pollingRef.current = setInterval(async () => {
        pollCount++;
        setProgress(Math.min(15 + pollCount * 5, 90));

        try {
          const statusRes = await fetch(`/api/convert/audio-to-midi/${newJobId}`);
          if (!statusRes.ok) return;

          const statusData = await statusRes.json();

          if (statusData.status === 'done' && statusData.midiUrl) {
            clearInterval(pollingRef.current!);
            setProgress(100);
            setResultMidiUrl(statusData.midiUrl);
            setUploadState('done');
            onConversionComplete?.(statusData.midiUrl);
          } else if (statusData.status === 'error') {
            clearInterval(pollingRef.current!);
            throw new Error(statusData.errorMessage ?? '변환 실패');
          }
        } catch (err: unknown) {
          if (err instanceof Error && err.message !== '변환 중') {
            clearInterval(pollingRef.current!);
            setErrorMessage(err.message);
            setUploadState('error');
          }
        }

        // 타임아웃 (5분)
        if (pollCount > 60) {
          clearInterval(pollingRef.current!);
          setErrorMessage('변환 시간이 초과되었습니다. 다시 시도해 주세요.');
          setUploadState('error');
        }
      }, 5000);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : '변환 오류');
      setUploadState('error');
    }
  }, [fileInfo, linkedSheetId, onConversionComplete]);

  const handleReset = useCallback(() => {
    if (pollingRef.current) clearInterval(pollingRef.current);
    setUploadState('idle');
    setFileInfo(null);
    setProgress(0);
    setErrorMessage(null);
    setResultMidiUrl(null);
    setJobId(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, []);

  const handleRetry = useCallback(() => {
    if (fileInfo) {
      void startConversion();
    } else {
      handleReset();
    }
  }, [fileInfo, startConversion, handleReset]);

  return (
    <div className="w-full">
      {/* 드롭존 */}
      {(uploadState === 'idle' || uploadState === 'selected') && (
        <>
          <div
            className={`dropzone h-48 md:h-56 lg:h-64 ${isDragOver ? 'drag-over' : ''}`}
            onDrop={handleDrop}
            onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
            onDragLeave={() => setIsDragOver(false)}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            aria-label="오디오 파일 업로드 영역"
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click(); }}
          >
            <div className="flex flex-col items-center gap-3 px-4">
              <div
                className={`w-14 h-14 rounded-full flex items-center justify-center ${
                  isDragOver ? 'bg-primary-200' : 'bg-gray-100'
                } transition-colors`}
              >
                <UploadIcon
                  className={`w-7 h-7 ${isDragOver ? 'text-primary-600' : 'text-gray-400'}`}
                />
              </div>
              <div className="text-center">
                <p className="font-medium text-gray-700">
                  {isDragOver ? '여기에 놓으세요!' : '파일을 드래그앤드롭하거나'}
                </p>
                {!isDragOver && (
                  <p className="text-sm text-gray-500 mt-1">
                    <span className="text-primary-500 underline cursor-pointer">파일 선택하기</span>를 클릭하세요
                  </p>
                )}
              </div>
              <p className="text-xs text-gray-400">
                MP3, WAV, OGG 지원 | 최대 {MAX_FILE_SIZE_MB}MB | 최대 {MAX_DURATION_MINUTES}분
              </p>
            </div>
          </div>

          <input
            ref={fileInputRef}
            id={inputId}
            type="file"
            accept={ACCEPTED_EXTENSIONS.join(',')}
            className="sr-only"
            onChange={handleFileInputChange}
            aria-label="오디오 파일 선택"
          />

          {/* 선택된 파일 정보 */}
          {uploadState === 'selected' && fileInfo && (
            <div className="mt-4 p-4 bg-gray-50 border border-gray-200 rounded-xl">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <AudioFileIcon className="w-5 h-5 text-primary-600" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{fileInfo.file.name}</p>
                    <p className="text-xs text-gray-500">
                      {fileInfo.sizeLabel}
                      {fileInfo.durationLabel && ` · ${fileInfo.durationLabel}`}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleReset}
                  className="flex-shrink-0 p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-200 rounded-full transition-colors"
                  aria-label="파일 제거"
                >
                  <XSmallIcon className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={startConversion}
                className="mt-4 w-full py-2.5 bg-primary-500 text-white font-semibold rounded-lg hover:bg-primary-600 transition-colors"
                aria-label="변환 시작"
              >
                변환 시작
              </button>
            </div>
          )}
        </>
      )}

      {/* 변환 진행 상태 */}
      <ConversionProgress
        status={uploadState}
        progress={progress}
        errorMessage={errorMessage}
        resultMidiUrl={resultMidiUrl}
        fileName={fileInfo?.file.name}
        onRetry={handleRetry}
        onReset={handleReset}
      />
    </div>
  );
}

function UploadIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
    </svg>
  );
}

function AudioFileIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z" />
    </svg>
  );
}

function XSmallIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
    </svg>
  );
}
