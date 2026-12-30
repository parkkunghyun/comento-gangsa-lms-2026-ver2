import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { runScheduleChat, parseChatHistory } from '@/lib/openai-schedule-chat';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'EM') {
      return NextResponse.json(
        { error: '인증되지 않았거나 권한이 없습니다.' },
        { status: 401 }
      );
    }

    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        {
          error:
            'OPENAI_API_KEY가 설정되지 않았습니다. 서버 환경변수에 OpenAI API 키를 추가해주세요.',
        },
        { status: 503 }
      );
    }

    const history = parseChatHistory(await request.json());
    if (!history.length) {
      return NextResponse.json({ error: '메시지를 입력해주세요.' }, { status: 400 });
    }

    const { answer } = await runScheduleChat(history);

    return NextResponse.json({
      success: true,
      answer,
    });
  } catch (error: any) {
    console.error('Schedule chat API error:', error);
    return NextResponse.json(
      { error: error?.message || '일정 채팅 처리 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
