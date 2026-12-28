/** 강사 홈 대시보드용 날짜·금액 헬퍼 (브라우저 시간 기준) */

export const EXPENSE_REPORT_TYPEFORM_URL = 'https://comento.typeform.com/to/oj8MSYt8';

export const WEEKDAYS_KO = ['일', '월', '화', '수', '목', '금', '토'];

export function toYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** 정산 시트 날짜: YYYY-MM-DD, YY-M-D 등 */
export function parseSettlementDate(value: string): Date | null {
  const trimmed = (value || '').trim();
  const yy = trimmed.match(/^(\d{2})-(\d{1,2})-(\d{1,2})$/);
  const date = yy
    ? new Date(2000 + Number(yy[1]), Number(yy[2]) - 1, Number(yy[3]))
    : new Date(trimmed.length === 10 ? `${trimmed}T00:00:00` : trimmed);
  return isNaN(date.getTime()) ? null : date;
}

export function formatWon(amount: number): string {
  return `${new Intl.NumberFormat('ko-KR').format(Math.round(amount))}원`;
}

export function formatWonShort(amount: number): string {
  if (amount >= 10000) return `${Math.round(amount / 10000).toLocaleString('ko-KR')}만`;
  return amount.toLocaleString('ko-KR');
}

export function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

/** 오늘 기준 D-day 라벨 */
export function dDayLabel(target: string, today: string): string {
  const diff = Math.round(
    (new Date(`${target}T00:00:00`).getTime() - new Date(`${today}T00:00:00`).getTime()) / 86400000
  );
  if (diff === 0) return '오늘';
  if (diff === 1) return '내일';
  return `D-${diff}`;
}
