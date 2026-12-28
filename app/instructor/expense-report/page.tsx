'use client';

import { EXPENSE_REPORT_TYPEFORM_URL } from '@/lib/instructor-dashboard';

const STEPS = [
  { title: '작성하기 버튼 클릭', description: '타입폼 제출 페이지가 새 창으로 열립니다.' },
  { title: '안내에 따라 내용 입력', description: '타입폼의 질문 순서대로 지출 내용을 작성해주세요.' },
  { title: '제출 완료', description: '마지막 화면에서 제출 버튼을 눌러야 접수됩니다.' },
];

export default function InstructorExpenseReportPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-potens-black">지출결의서 작성</h2>
        <p className="mt-1 text-sm text-[#6b6b72]">대학/기업교육 지출결의서를 타입폼에서 작성·제출할 수 있습니다.</p>
      </div>

      <div className="flex flex-col items-start justify-between gap-5 rounded-2xl bg-potens-navy p-7 text-white sm:flex-row sm:items-center">
        <div>
          <p className="text-lg font-semibold">지출결의서를 제출해주세요</p>
          <p className="mt-1 text-sm text-white/70">교육 진행 후 발생한 비용은 지출결의서로 정산됩니다.</p>
        </div>
        <a
          href={EXPENSE_REPORT_TYPEFORM_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-potens-navy transition-colors hover:bg-white/90"
        >
          지출결의서 작성하기
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
            />
          </svg>
        </a>
      </div>

      <ol className="grid gap-3 sm:grid-cols-3">
        {STEPS.map((step, i) => (
          <li key={step.title} className="rounded-2xl border border-black/[0.07] p-5">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-potens-orange/10 text-xs font-bold text-potens-orange">
              {i + 1}
            </span>
            <p className="mt-3 text-sm font-semibold text-potens-black">{step.title}</p>
            <p className="mt-1 text-xs leading-relaxed text-[#6b6b72]">{step.description}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
