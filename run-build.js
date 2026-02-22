/**
 * Next.js 빌드 래퍼
 * - fs.readlink EISDIR → EINVAL 패치 (V: 드라이브 호환)
 * - NODE_OPTIONS에 --require 설정으로 child worker에도 패치 전파
 */

require('./patch-fs.js');

// 자식 프로세스에도 패치 전파
// node_modules에 설치된 모듈 이름을 사용 (경로/공백 이슈 없음)
process.env.NODE_OPTIONS = '--require patch-fs-eisdir';

// Next.js CLI 실행
process.argv = [process.argv[0], process.argv[1], ...process.argv.slice(2)];
require('./node_modules/next/dist/bin/next');
