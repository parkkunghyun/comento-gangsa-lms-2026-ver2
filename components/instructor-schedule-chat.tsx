'use client';

import { ScheduleChat } from '@/components/em-schedule-chat';

export default function InstructorScheduleChat() {
  return (
    <ScheduleChat
      config={{
        endpoint: '/api/instructor/schedule-chat',
        storageKey: 'instructor-schedule-chat-position',
        subtitle: '내 교육 일정·정산 Q&A',
        greeting:
          '안녕하세요. 강사님 본인의 교육 일정과 장소, 기업별 남은 회차, 일정 겹침, 정산 금액, 지출결의서, 사이트 사용법을 물어보시면 찾아드릴게요. 연도를 안 적어주시면 2027년 기준으로 볼게요.',
        exampleChips: [
          '다음 교육 언제, 어디야?',
          '이번 달 정산 금액 얼마야?',
          '강의 불가 날이랑 겹친 교육 있어?',
          '기업별로 남은 교육 몇 번이야?',
        ],
      }}
    />
  );
}
