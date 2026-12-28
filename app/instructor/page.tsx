'use client';

import { useEffect, useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import {
  EXPENSE_REPORT_TYPEFORM_URL,
  WEEKDAYS_KO,
  dDayLabel,
  formatWon,
  formatWonShort,
  monthKey,
  parseSettlementDate,
  toYmd,
} from '@/lib/instructor-dashboard';

interface CalendarEvent {
  id: string;
  summary: string;
  start: { dateTime?: string; date?: string };
  location?: string;
  description?: string;
  isPersonal?: boolean;
}

interface SettlementGroup {
  date: string;
  classes: { className: string; amount: string }[];
  totalAmount: number;
}

interface ExpenseReport {
  month: string;
  uploadDate: string;
  fileName: string;
  webViewLink: string;
}

interface EducationItem {
  id: string;
  date: string;
  title: string;
  time: string;
  location: string;
}

type Load<T> = { status: 'loading' } | { status: 'error' } | { status: 'ready'; data: T };

const NAVY = '#15237A';
const ORANGE = '#F26300';

function eventDate(e: CalendarEvent): string {
  return (e.start.date || e.start.dateTime || '').slice(0, 10);
}

function useJson<T>(url: string, pick: (json: any) => T): Load<T> {
  const [state, setState] = useState<Load<T>>({ status: 'loading' });
  useEffect(() => {
    let alive = true;
    fetch(url)
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((json) => alive && setState({ status: 'ready', data: pick(json) }))
      .catch(() => alive && setState({ status: 'error' }));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url]);
  return state;
}

function Card({
  title,
  action,
  className = '',
  children,
}: {
  title?: string;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={`rounded-2xl border border-black/[0.07] bg-white p-5 ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-2">
          {title && <h3 className="text-[15px] font-semibold tracking-tight text-potens-black">{title}</h3>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

function MoreLink({ href, label = '전체 보기' }: { href: string; label?: string }) {
  return (
    <a
      href={href}
      className="inline-flex items-center gap-0.5 text-xs font-medium text-[#8a8a8f] transition-colors hover:text-potens-black"
    >
      {label}
      <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
      </svg>
    </a>
  );
}

function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-black/[0.05] ${className}`} />;
}

function StatCard({
  label,
  value,
  sub,
  accent,
  loading,
}: {
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  accent?: boolean;
  loading?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border p-5 ${
        accent ? 'border-potens-navy bg-potens-navy text-white' : 'border-black/[0.07] bg-white'
      }`}
    >
      <p className={`text-xs font-medium ${accent ? 'text-white/70' : 'text-[#8a8a8f]'}`}>{label}</p>
      {loading ? (
        <Skeleton className={`mt-3 h-7 w-24 ${accent ? 'bg-white/20' : ''}`} />
      ) : (
        <p
          className={`mt-2 text-2xl font-bold tracking-tight tabular-nums ${
            accent ? 'text-white' : 'text-potens-black'
          }`}
        >
          {value}
        </p>
      )}
      {sub && !loading && (
        <p className={`mt-1 truncate text-xs ${accent ? 'text-white/70' : 'text-[#8a8a8f]'}`}>{sub}</p>
      )}
    </div>
  );
}

export default function InstructorHomePage() {
  const today = useMemo(() => new Date(), []);
  const todayStr = toYmd(today);
  const thisMonth = monthKey(today);

  const calendarUrl = useMemo(() => {
    const from = new Date(today.getFullYear(), today.getMonth(), 1);
    const to = new Date(today.getFullYear(), today.getMonth() + 3, 0, 23, 59, 59);
    return `/api/instructor/calendar?timeMin=${encodeURIComponent(from.toISOString())}&timeMax=${encodeURIComponent(
      to.toISOString()
    )}`;
  }, [today]);

  const me = useJson<string>('/api/auth/me', (j) => j?.user?.name || '');
  const calendar = useJson<CalendarEvent[]>(calendarUrl, (j) => j.events || []);
  const settlement = useJson<SettlementGroup[]>('/api/instructor/settlement', (j) => j.settlements || []);
  const expense = useJson<ExpenseReport[]>('/api/instructor/expense-report', (j) =>
    (j.months || []).flatMap((m: string) => j.reportsByMonth?.[m] || [])
  );

  const schedule = useMemo(() => {
    if (calendar.status !== 'ready') return null;
    const education: EducationItem[] = [];
    const blocked = new Set<string>();
    const preferred = new Set<string>();
    for (const e of calendar.data) {
      const date = eventDate(e);
      if (!date) continue;
      if (e.isPersonal) {
        (e.description === '강의 선호' ? preferred : blocked).add(date);
        continue;
      }
      education.push({
        id: e.id,
        date,
        title: e.summary || '교육',
        time: e.start.dateTime ? e.start.dateTime.slice(11, 16) : '종일',
        location: e.location || '',
      });
    }
    education.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    const thisMonthItems = education.filter((e) => e.date.startsWith(thisMonth));
    return {
      educationDates: new Set(education.map((e) => e.date)),
      blocked,
      preferred,
      thisMonthTotal: thisMonthItems.length,
      thisMonthRemaining: thisMonthItems.filter((e) => e.date >= todayStr).length,
      upcoming: education.filter((e) => e.date >= todayStr),
    };
  }, [calendar, thisMonth, todayStr]);

  const money = useMemo(() => {
    if (settlement.status !== 'ready') return null;
    const byMonth = new Map<string, number>();
    let total = 0;
    for (const g of settlement.data) {
      const d = parseSettlementDate(g.date);
      if (!d) continue;
      const key = monthKey(d);
      byMonth.set(key, (byMonth.get(key) || 0) + g.totalAmount);
      total += g.totalAmount;
    }
    const chart = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(today.getFullYear(), today.getMonth() - 5 + i, 1);
      const key = monthKey(d);
      return { key, label: `${d.getMonth() + 1}월`, amount: byMonth.get(key) || 0 };
    });
    const prevKey = monthKey(new Date(today.getFullYear(), today.getMonth() - 1, 1));
    return {
      total,
      count: settlement.data.length,
      thisMonth: byMonth.get(thisMonth) || 0,
      lastMonth: byMonth.get(prevKey) || 0,
      chart,
    };
  }, [settlement, thisMonth, today]);

  const next = schedule?.upcoming[0];
  const monthDiff = money ? money.thisMonth - money.lastMonth : 0;

  const miniCalendar = useMemo(() => {
    const first = new Date(today.getFullYear(), today.getMonth(), 1);
    return Array.from(
      { length: 42 },
      (_, i) => new Date(first.getFullYear(), first.getMonth(), 1 - first.getDay() + i)
    );
  }, [today]);

  return (
    <div className="space-y-5">
      {/* 인사 + 빠른 실행 */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-[#8a8a8f]">
            {today.getMonth() + 1}월 {today.getDate()}일 {WEEKDAYS_KO[today.getDay()]}요일
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-potens-black">
            {me.status === 'ready' && me.data ? `${me.data} 강사님, 안녕하세요` : '안녕하세요'}
          </h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href="/instructor/calendar" className="potens-btn-secondary">
            강의 불가 일정 등록
          </a>
          <a href={EXPENSE_REPORT_TYPEFORM_URL} target="_blank" rel="noopener noreferrer" className="potens-btn-primary">
            지출결의서 제출
          </a>
        </div>
      </div>

      {/* 핵심 지표 */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard
          accent
          label="다음 교육"
          loading={calendar.status === 'loading'}
          value={next ? dDayLabel(next.date, todayStr) : '예정 없음'}
          sub={
            next
              ? `${Number(next.date.slice(5, 7))}/${Number(next.date.slice(8, 10))} · ${next.title}`
              : calendar.status === 'error'
                ? '일정을 불러오지 못했습니다'
                : '3개월 내 예정된 교육이 없습니다'
          }
        />
        <StatCard
          label="이번 달 교육"
          loading={calendar.status === 'loading'}
          value={schedule ? `${schedule.thisMonthTotal}건` : '-'}
          sub={schedule ? `남은 교육 ${schedule.thisMonthRemaining}건` : undefined}
        />
        <StatCard
          label="이번 달 정산"
          loading={settlement.status === 'loading'}
          value={money ? formatWon(money.thisMonth) : '-'}
          sub={
            money ? (
              <span className={monthDiff > 0 ? 'text-potens-orange' : ''}>
                지난달 대비 {monthDiff >= 0 ? '+' : '-'}
                {formatWon(Math.abs(monthDiff))}
              </span>
            ) : undefined
          }
        />
        <StatCard
          label="누적 정산"
          loading={settlement.status === 'loading'}
          value={money ? formatWon(money.total) : '-'}
          sub={money ? `정산 ${money.count}회` : undefined}
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        {/* 다가오는 교육 */}
        <Card
          title="다가오는 교육"
          action={<MoreLink href="/instructor/calendar" label="캘린더" />}
          className="xl:col-span-2"
        >
          {!schedule ? (
            calendar.status === 'error' ? (
              <p className="py-8 text-center text-sm text-[#8a8a8f]">일정을 불러오지 못했습니다.</p>
            ) : (
              <div className="space-y-2">
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} className="h-14 w-full" />
                ))}
              </div>
            )
          ) : schedule.upcoming.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#8a8a8f]">3개월 안에 예정된 교육이 없습니다.</p>
          ) : (
            <ul className="divide-y divide-black/[0.05]">
              {schedule.upcoming.slice(0, 5).map((e) => {
                const d = new Date(`${e.date}T00:00:00`);
                const isToday = e.date === todayStr;
                return (
                  <li key={`${e.id}-${e.date}`} className="flex items-center gap-4 py-3 first:pt-0 last:pb-0">
                    <div
                      className={`flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl ${
                        isToday ? 'bg-potens-orange text-white' : 'bg-[#f3f4f9] text-potens-navy'
                      }`}
                    >
                      <span className="text-[10px] font-medium leading-none opacity-80">{d.getMonth() + 1}월</span>
                      <span className="mt-0.5 text-base font-bold leading-none">{d.getDate()}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-potens-black">{e.title}</p>
                      <p className="mt-0.5 truncate text-xs text-[#8a8a8f]">
                        {WEEKDAYS_KO[d.getDay()]}요일 · {e.time}
                        {e.location && ` · ${e.location}`}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                        isToday ? 'bg-potens-orange/10 text-potens-orange' : 'bg-black/[0.04] text-[#4a4a4f]'
                      }`}
                    >
                      {dDayLabel(e.date, todayStr)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        {/* 이번 달 미니 캘린더 */}
        <Card title={`${today.getMonth() + 1}월 일정`} action={<MoreLink href="/instructor/calendar" label="수정" />}>
          <div className="grid grid-cols-7 gap-y-1 text-center">
            {WEEKDAYS_KO.map((w, i) => (
              <span key={w} className={`pb-1 text-[11px] font-medium ${i === 0 ? 'text-red-400' : 'text-[#9a9aa0]'}`}>
                {w}
              </span>
            ))}
            {miniCalendar.map((d) => {
              const ymd = toYmd(d);
              const inMonth = d.getMonth() === today.getMonth();
              const hasEdu = schedule?.educationDates.has(ymd);
              const isBlocked = schedule?.blocked.has(ymd);
              const isPreferred = schedule?.preferred.has(ymd);
              const isToday = ymd === todayStr;
              return (
                <div key={ymd} className="flex flex-col items-center py-0.5">
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-[13px] tabular-nums ${
                      !inMonth
                        ? 'text-black/20'
                        : hasEdu
                          ? 'bg-potens-navy font-semibold text-white'
                          : isPreferred
                            ? 'bg-emerald-50 font-medium text-emerald-700'
                            : isBlocked
                              ? 'text-[#b4b4b8] line-through decoration-potens-orange decoration-2'
                              : 'text-[#3a3a3f]'
                    } ${isToday && inMonth ? 'ring-2 ring-potens-orange ring-offset-1' : ''}`}
                  >
                    {d.getDate()}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 border-t border-black/[0.05] pt-3 text-[11px] text-[#6b6b72]">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-potens-navy" />
              교육
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-200" />
              강의 선호
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-0.5 w-3 bg-potens-orange" />
              강의 불가
            </span>
          </div>
        </Card>

        {/* 월별 정산 */}
        <Card
          title="월별 정산 금액"
          action={<MoreLink href="/instructor/settlement" label="정산 내역" />}
          className="xl:col-span-2"
        >
          {!money ? (
            settlement.status === 'error' ? (
              <p className="py-16 text-center text-sm text-[#8a8a8f]">정산 데이터를 불러오지 못했습니다.</p>
            ) : (
              <Skeleton className="h-56 w-full" />
            )
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={money.chart} margin={{ top: 22, right: 4, left: -8, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="#efeff2" />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#8a8a8f' }} />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    width={48}
                    tick={{ fontSize: 11, fill: '#9a9aa0' }}
                    tickFormatter={formatWonShort}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(21,35,122,0.04)' }}
                    contentStyle={{ borderRadius: 12, border: '1px solid rgba(0,0,0,0.07)', fontSize: 12 }}
                    formatter={(v: number) => [formatWon(v), '정산 금액']}
                  />
                  <Bar dataKey="amount" radius={[8, 8, 0, 0]} maxBarSize={44}>
                    {money.chart.map((m) => (
                      <Cell key={m.key} fill={m.key === thisMonth ? ORANGE : NAVY} />
                    ))}
                    <LabelList
                      dataKey="amount"
                      position="top"
                      formatter={(v: number) => (v ? formatWonShort(v) : '')}
                      style={{ fontSize: 11, fill: '#4a4a4f', fontWeight: 600 }}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        {/* 지출결의서 */}
        <Card title="지출결의서" action={<MoreLink href="/instructor/expense-report" label="안내" />}>
          <a
            href={EXPENSE_REPORT_TYPEFORM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-center gap-3 rounded-xl bg-[#f3f4f9] p-4 transition-colors hover:bg-[#e9ebf5]"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-potens-navy text-white">
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.75}
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-potens-navy">지출결의서 작성하기</p>
              <p className="text-xs text-[#6b6b72]">타입폼에서 바로 제출할 수 있어요</p>
            </div>
            <svg
              className="h-4 w-4 text-potens-navy transition-transform group-hover:translate-x-0.5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </a>

          <p className="mb-2 mt-5 text-xs font-medium text-[#8a8a8f]">최근 제출 기록</p>
          {expense.status === 'loading' ? (
            <Skeleton className="h-16 w-full" />
          ) : expense.status === 'error' || expense.data.length === 0 ? (
            <p className="rounded-xl border border-dashed border-black/[0.1] py-5 text-center text-xs text-[#9a9aa0]">
              {expense.status === 'error' ? '기록을 불러오지 못했습니다.' : '아직 제출 기록이 없습니다.'}
            </p>
          ) : (
            <ul className="space-y-1.5">
              {expense.data.slice(0, 3).map((r, i) => (
                <li key={`${r.fileName}-${i}`}>
                  <a
                    href={r.webViewLink || undefined}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-xs hover:bg-black/[0.03]"
                  >
                    <span className="truncate text-potens-black">{r.month || r.fileName}</span>
                    <span className="shrink-0 text-[#9a9aa0]">{r.uploadDate.slice(0, 10)}</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
