import './globals.css';
import Link from 'next/link';

export const metadata = { title: 'GoalStock', description: '초단기 목표 예측 · 안전한 토큰 플레이' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body className="text-white bg-neutral-950">
        <div className="max-w-4xl mx-auto p-6">
          <header className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Link href="/" className="text-xl font-sans">🎯 GoalStock</Link>
              <Link
                href="/create"
                className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-sans"
                title="목표 발행"
              >
                목표 발행
              </Link>
              <Link
                href="/login"
                className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-black font-sans"
                title="로그인/회원가입"
              >
                로그인
              </Link>
            </div>
            <span className="text-xs text-neutral-200">Asia/Seoul</span>
          </header>
          <p className="text-xs text-black mt-2">
            기본 잔액 <b>1000 토큰</b> · 매일 <b>100 토큰</b> 지급 · 등록자 수수료 <b>5%</b> 후 나머지 분배
          </p>
          <hr className="border-neutral-700 my-4" />
          {children}
        </div>
      </body>
    </html>
  );
}
