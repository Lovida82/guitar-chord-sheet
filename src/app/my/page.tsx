import { redirect } from 'next/navigation';

// /my → /favorites 리다이렉트
export default function MyPage() {
  redirect('/favorites');
}
