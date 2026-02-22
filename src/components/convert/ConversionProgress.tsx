'use client';

type ConversionStatus = 'idle' | 'selected' | 'validating' | 'converting' | 'done' | 'error';

interface ConversionProgressProps {
  status: ConversionStatus;
  progress: number; // 0-100
  errorMessage?: string | null;
  resultMidiUrl?: string | null;
  fileName?: string;
  onRetry?: () => void;
  onReset?: () => void;
}

export default function ConversionProgress({
  status,
  progress,
  errorMessage,
  resultMidiUrl,
  fileName,
  onRetry,
  onReset,
}: ConversionProgressProps) {
  if (status === 'idle' || status === 'selected') return null;

  return (
    <div className="mt-6 space-y-4" role="region" aria-label="변환 진행 상태" aria-live="polite">
      {/* 진행 중 */}
      {(status === 'validating' || status === 'converting') && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-gray-700">
              {status === 'validating' ? '파일 검증 중...' : '변환 중...'}
            </p>
            <span className="text-sm font-mono text-gray-500">{progress}%</span>
          </div>

          {/* 진행 바 */}
          <div
            className="w-full h-3 bg-gray-200 rounded-full overflow-hidden"
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="변환 진행률"
          >
            <div
              className="h-full bg-primary-500 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>

          {status === 'converting' && progress < 100 && (
            <p className="text-xs text-gray-400 text-center">
              {fileName && (
                <span>
                  &ldquo;{fileName}&rdquo; 변환 중
                  {progress > 0 && ` (${100 - progress}% 남음)`}
                </span>
              )}
            </p>
          )}
        </div>
      )}

      {/* 완료 */}
      {status === 'done' && (
        <div className="p-4 bg-green-50 border border-green-200 rounded-xl">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0">
              <CheckIcon className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="font-semibold text-green-800">변환 완료!</p>
              <p className="text-sm text-green-600">{fileName && `"${fileName}" 변환이 완료되었습니다.`}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {resultMidiUrl && (
              <>
                <a
                  href={resultMidiUrl}
                  download
                  className="flex items-center gap-1.5 px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 transition-colors"
                  aria-label="MIDI 파일 다운로드"
                >
                  <DownloadIcon className="w-4 h-4" />
                  MIDI 다운로드
                </a>
              </>
            )}
            {onReset && (
              <button
                type="button"
                onClick={onReset}
                className="px-4 py-2 border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors"
              >
                새 파일 변환
              </button>
            )}
          </div>
        </div>
      )}

      {/* 오류 */}
      {status === 'error' && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 bg-red-500 rounded-full flex items-center justify-center flex-shrink-0">
              <XIcon className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="font-semibold text-red-800">변환 실패</p>
              <p className="text-sm text-red-600">{errorMessage ?? '변환 중 오류가 발생했습니다.'}</p>
            </div>
          </div>

          <div className="flex gap-2">
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 transition-colors"
              >
                재시도
              </button>
            )}
            {onReset && (
              <button
                type="button"
                onClick={onReset}
                className="px-4 py-2 border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors"
              >
                새 파일 선택
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
    </svg>
  );
}

function DownloadIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
    </svg>
  );
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
    </svg>
  );
}
