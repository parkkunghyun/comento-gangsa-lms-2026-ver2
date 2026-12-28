'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

type LoginType = 'instructor' | 'em';

const FEATURES = [
  {
    title: '일정 한눈에',
    description: '강의 가능·불가 일정과 교육 일정을 캘린더로 바로 확인합니다.',
    icon: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z',
  },
  {
    title: '정산까지 한 곳에서',
    description: '교육 이력과 정산 금액, 지출결의서를 따로 찾지 않아도 됩니다.',
    icon: 'M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z',
  },
  {
    title: 'AI 일정 도우미',
    description: '"다음 달 화요일에 가능한 강사"처럼 물어보면 바로 찾아드려요.',
    icon: 'M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z',
  },
];

const FIELDS: Record<
  LoginType,
  { id: string; label: string; type: string; placeholder: string; maxLength?: number }[]
> = {
  instructor: [
    { id: 'email', label: '이메일', type: 'email', placeholder: 'yubin@comento.co.kr' },
    { id: 'pinCode', label: '핀코드', type: 'password', placeholder: '핀코드를 입력하세요', maxLength: 10 },
  ],
  em: [
    { id: 'emId', label: '아이디', type: 'text', placeholder: '예) comento 또는 이창환' },
    { id: 'pinCode', label: '비밀번호', type: 'password', placeholder: '비밀번호를 입력하세요', maxLength: 50 },
  ],
};

export default function LoginPage() {
  const router = useRouter();
  const [loginType, setLoginType] = useState<LoginType>('instructor');
  const [values, setValues] = useState({ email: '', emId: '', pinCode: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const switchType = (type: LoginType) => {
    setLoginType(type);
    setError('');
    setValues((v) => ({ ...v, emId: type === 'em' ? v.emId : '', pinCode: '' }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          emId: loginType === 'em' ? values.emId : undefined,
          email: loginType === 'instructor' ? values.email : undefined,
          pinCode: values.pinCode || undefined,
          role: loginType === 'em' ? 'EM' : undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || '로그인에 실패했습니다.');
        setLoading(false);
        return;
      }

      if (data.role === 'INSTRUCTOR') {
        router.push('/instructor');
      } else if (data.role === 'EM') {
        router.push('/em');
      }
    } catch {
      setError('로그인 처리 중 오류가 발생했습니다.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white lg:grid lg:grid-cols-[1.05fr_1fr]">
      {/* 왼쪽: 서비스 소개 */}
      <section className="relative hidden overflow-hidden bg-[#f5f5f7] lg:flex lg:flex-col lg:justify-between lg:p-14">
        <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-potens-navy/[0.07] blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 right-0 h-[28rem] w-[28rem] rounded-full bg-potens-orange/[0.08] blur-3xl" />

        <a href="/login" className="relative flex items-center gap-3.5">
          <img src="/logo.svg" alt="Potens" className="h-16 w-auto" />
          <span className="potens-brand text-[28px] leading-none">Potens</span>
        </a>

        <div className="relative max-w-md">
          <div className="mb-6 flex gap-1.5">
            <span className="h-1 w-8 rounded-full bg-potens-navy" />
            <span className="h-1 w-8 rounded-full bg-black/10" />
          </div>
          <h1 className="text-[34px] font-bold leading-[1.25] tracking-tight text-potens-black">
            강사 섭외부터 정산까지,
            <br />
            한 곳에서 관리하세요
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed text-[#6b6b72]">
            포텐스닷 강사와 교육매니저가 함께 쓰는 강사 ADMIN입니다.
            <br />
            일정 확인, 섭외, 정산을 한 화면에서 이어서 처리합니다.
          </p>

          <ul className="mt-10 space-y-3">
            {FEATURES.map((f) => (
              <li
                key={f.title}
                className="flex items-start gap-3.5 rounded-2xl border border-black/[0.05] bg-white/70 p-4 backdrop-blur-sm"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-potens-black text-white">
                  <svg className="h-[18px] w-[18px]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d={f.icon} />
                  </svg>
                </span>
                <div>
                  <p className="text-sm font-semibold text-potens-black">{f.title}</p>
                  <p className="mt-0.5 text-[13px] leading-relaxed text-[#6b6b72]">{f.description}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-[#9a9aa0]">© Potens. 강사 ADMIN</p>
      </section>

      {/* 오른쪽: 로그인 */}
      <section className="flex min-h-screen items-center justify-center px-6 py-12">
        <div className="w-full max-w-[380px]">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <img src="/logo.svg" alt="Potens" className="h-14 w-auto" />
            <span className="potens-brand text-2xl leading-none">Potens</span>
          </div>

          <h2 className="text-2xl font-bold tracking-tight text-potens-black">로그인</h2>
          <p className="mt-1.5 text-sm text-[#6b6b72]">로그인 유형을 선택하고 정보를 입력해주세요.</p>

          <div className="relative mt-7 flex rounded-full bg-[#f1f1f3] p-1">
            <div
              className={`absolute bottom-1 top-1 w-[calc(50%-4px)] rounded-full bg-white shadow-sm transition-transform duration-300 ease-out ${
                loginType === 'em' ? 'translate-x-full' : 'translate-x-0'
              }`}
            />
            {(['instructor', 'em'] as const).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => switchType(type)}
                className={`relative z-10 flex-1 rounded-full py-2.5 text-sm font-medium transition-colors duration-200 ${
                  loginType === type ? 'text-potens-black' : 'text-[#8a8a8f] hover:text-potens-black'
                }`}
              >
                {type === 'instructor' ? '강사 로그인' : 'EM 로그인'}
              </button>
            ))}
          </div>

          <form className="mt-6" onSubmit={handleSubmit}>
            <div className="space-y-4">
              {FIELDS[loginType].map((field) => (
                <div key={`${loginType}-${field.id}`}>
                  <label htmlFor={field.id} className="mb-1.5 block text-[13px] font-medium text-potens-black">
                    {field.label}
                  </label>
                  <input
                    id={field.id}
                    name={field.id}
                    type={field.type}
                    required
                    maxLength={field.maxLength}
                    value={values[field.id as keyof typeof values]}
                    onChange={(e) => setValues((v) => ({ ...v, [field.id]: e.target.value }))}
                    placeholder={field.placeholder}
                    className="potens-input h-12"
                  />
                </div>
              ))}
            </div>

            {error && (
              <div className="mt-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3">
                <p className="text-[13px] text-red-600">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="potens-btn-primary mt-6 h-12 w-full text-[15px] active:scale-[0.99]"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  로그인 중...
                </span>
              ) : (
                '로그인'
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-[#9a9aa0]">
            {loginType === 'instructor'
              ? '핀코드를 잊으셨다면 담당 교육매니저에게 문의해주세요.'
              : '계정 정보는 EM로그인 시트에서 관리됩니다.'}
          </p>
        </div>
      </section>
    </div>
  );
}
