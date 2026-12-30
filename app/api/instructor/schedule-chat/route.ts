import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getInstructorEmailCellByLoginEmail, parseEmailCell } from '@/lib/google-sheets';
import { runInstructorChat } from '@/lib/instructor-chat';
import { parseChatHistory } from '@/lib/openai-schedule-chat';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'INSTRUCTOR') {
      return NextResponse.json(
        { error: '인증되지 않았거나 권한이 없습니다.' },
        { status: 401 }
      );
    }

    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        { error: 'AI 도우미가 아직 준비되지 않았습니다. 관리자에게 문의해주세요.' },
        { status: 503 }
      );
    }

    const history = parseChatHistory(await request.json());
    if (!history.length) {
      return NextResponse.json({ error: '메시지를 입력해주세요.' }, { status: 400 });
    }

    // 조회 대상은 클라이언트 입력이 아니라 로그인 쿠키의 강사로 고정
    const emailCell = await getInstructorEmailCellByLoginEmail(user.email);
    let emails = parseEmailCell(emailCell || user.email);
    if (emails.length === 0) emails = [user.email.trim().toLowerCase()];
    emails = emails.map((e) => e.toLowerCase());

    const { answer } = await runInstructorChat(history, { name: user.name, emails });

    return NextResponse.json({ success: true, answer });
  } catch (error: any) {
    console.error('Instructor schedule chat API error:', error);
    return NextResponse.json(
      { error: error?.message || '일정 채팅 처리 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
