'use client';

import { useState, useEffect, useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatWon, formatWonShort, monthKey, parseSettlementDate } from '@/lib/instructor-dashboard';

interface SettlementData {
  mentorName: string;
  className: string;
  time: string;
  amount: string;
  settlementDate: string;
}

interface GroupedSettlement {
  date: string;
  classes: SettlementData[];
  totalAmount: number;
}

const NAVY = '#15237A';
const ORANGE = '#F26300';

const toNumber = (amount: string | number) =>
  typeof amount === 'number' ? amount : parseFloat(String(amount).replace(/,/g, '')) || 0;

function formatDate(value: string): string {
  const date = parseSettlementDate(value);
  if (!date) return value;
  return date.toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' });
}

export default function InstructorSettlementPage() {
  const [groupedSettlements, setGroupedSettlements] = useState<GroupedSettlement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedDates, setExpandedDates] = useState<Set<string>>(new Set());

  useEffect(() => {
    const loadSettlements = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch('/api/instructor/settlement');
        if (!response.ok) {
          throw new Error('정산 데이터를 불러올 수 없습니다.');
        }
        const data = await response.json();
        setGroupedSettlements(data.settlements || []);
      } catch (err) {
        console.error('Error loading settlements:', err);
        setError(err instanceof Error ? err.message : '오류가 발생했습니다.');
      } finally {
        setLoading(false);
      }
    };

    loadSettlements();
  }, []);

  const currentMonth = monthKey(new Date());

  const monthlyData = useMemo(() => {
    const monthlyMap: Record<string, number> = {};
    groupedSettlements.forEach((group) => {
      const date = parseSettlementDate(group.date);
      if (!date) return;
      const key = monthKey(date);
      monthlyMap[key] = (monthlyMap[key] || 0) + group.totalAmount;
    });
    return Object.keys(monthlyMap)
      .sort()
      .slice(-12)
      .map((key) => {
        const [year, month] = key.split('-');
        return { key, label: `${year.slice(2)}.${parseInt(month)}월`, amount: monthlyMap[key] };
      });
  }, [groupedSettlements]);

  const totalAmount = useMemo(
    () => groupedSettlements.reduce((sum, group) => sum + group.totalAmount, 0),
    [groupedSettlements]
  );
  const thisMonthAmount = monthlyData.find((m) => m.key === currentMonth)?.amount || 0;
  const averageMonthly = monthlyData.length ? totalAmount / monthlyData.length : 0;

  const toggle = (date: string) => {
    setExpandedDates((prev) => {
      const next = new Set(prev);
      if (next.has(date)) next.delete(date);
      else next.add(date);
      return next;
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-black/10 border-t-potens-navy" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-100 bg-red-50 px-5 py-10 text-center text-sm text-red-600">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-potens-black">내 정산</h2>
        <p className="mt-1 text-sm text-[#6b6b72]">본인 정산 내역을 확인할 수 있습니다.</p>
      </div>

      {groupedSettlements.length === 0 ? (
        <div className="rounded-2xl border border-black/[0.07] bg-white py-16 text-center text-sm text-[#8a8a8f]">
          정산 내역이 없습니다.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <div className="rounded-2xl border border-potens-navy bg-potens-navy p-5 text-white">
              <p className="text-xs font-medium text-white/70">전체 정산 금액</p>
              <p className="mt-2 text-2xl font-bold tracking-tight tabular-nums">{formatWon(totalAmount)}</p>
            </div>
            <div className="rounded-2xl border border-black/[0.07] bg-white p-5">
              <p className="text-xs font-medium text-[#8a8a8f]">이번 달 정산</p>
              <p className="mt-2 text-2xl font-bold tracking-tight tabular-nums text-potens-orange">
                {formatWon(thisMonthAmount)}
              </p>
            </div>
            <div className="rounded-2xl border border-black/[0.07] bg-white p-5">
              <p className="text-xs font-medium text-[#8a8a8f]">정산 횟수</p>
              <p className="mt-2 text-2xl font-bold tracking-tight tabular-nums text-potens-black">
                {groupedSettlements.length}회
              </p>
            </div>
            <div className="rounded-2xl border border-black/[0.07] bg-white p-5">
              <p className="text-xs font-medium text-[#8a8a8f]">월 평균</p>
              <p className="mt-2 text-2xl font-bold tracking-tight tabular-nums text-potens-black">
                {formatWon(averageMonthly)}
              </p>
            </div>
          </div>

          {monthlyData.length > 0 && (
            <section className="rounded-2xl border border-black/[0.07] bg-white p-5">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-[15px] font-semibold tracking-tight text-potens-black">월별 정산 금액</h3>
                <span className="flex items-center gap-3 text-[11px] text-[#6b6b72]">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-potens-navy" />
                    지난 달
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-potens-orange" />
                    이번 달
                  </span>
                </span>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyData} margin={{ top: 22, right: 4, left: -8, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke="#efeff2" />
                    <XAxis
                      dataKey="label"
                      tickLine={false}
                      axisLine={false}
                      interval={0}
                      tick={{ fontSize: 11, fill: '#8a8a8f' }}
                    />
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
                      {monthlyData.map((m) => (
                        <Cell key={m.key} fill={m.key === currentMonth ? ORANGE : NAVY} />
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
            </section>
          )}

          <section className="rounded-2xl border border-black/[0.07] bg-white p-5">
            <h3 className="mb-3 text-[15px] font-semibold tracking-tight text-potens-black">정산 상세 내역</h3>
            <ul className="divide-y divide-black/[0.05]">
              {groupedSettlements.map((group) => {
                const isExpanded = expandedDates.has(group.date);
                return (
                  <li key={group.date}>
                    <button
                      type="button"
                      onClick={() => toggle(group.date)}
                      className="flex w-full items-center gap-3 rounded-xl px-2 py-3.5 text-left transition-colors hover:bg-black/[0.02]"
                    >
                      <svg
                        className={`h-4 w-4 shrink-0 text-[#9a9aa0] transition-transform ${isExpanded ? 'rotate-90' : ''}`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-potens-black">{formatDate(group.date)}</p>
                        <p className="mt-0.5 text-xs text-[#8a8a8f]">{group.classes.length}개 클래스</p>
                      </div>
                      <p className="shrink-0 text-base font-bold tabular-nums text-potens-navy">
                        {formatWon(group.totalAmount)}
                      </p>
                    </button>

                    {isExpanded && (
                      <ul className="mb-3 ml-9 space-y-1.5">
                        {group.classes.map((item, itemIndex) => (
                          <li
                            key={itemIndex}
                            className="flex items-center justify-between gap-3 rounded-xl bg-[#f7f7f9] px-4 py-3"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm text-potens-black">{item.className || '클래스명 없음'}</p>
                              {item.time && <p className="mt-0.5 text-xs text-[#8a8a8f]">시간: {item.time}</p>}
                            </div>
                            <p className="shrink-0 text-sm font-semibold tabular-nums text-potens-black">
                              {formatWon(toNumber(item.amount))}
                            </p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
