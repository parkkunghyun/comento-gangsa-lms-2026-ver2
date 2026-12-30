import {
  getScheduleDataSummary,
  SCHEDULE_CHAT_TOOL_DECLARATIONS,
  runScheduleChatTool,
} from '@/lib/schedule-chat-tools';
import { WEEKDAY_KO, weekdayOf } from '@/lib/schedule-sheet-data';

const MAX_TOOL_ROUNDS = 5;
const RETRY_DELAYS_MS = [1000, 3000];
const OPENAI_URL = 'https://api.openai.com/v1/chat/completions';

/** 404(모델 없음) 시 순서대로 시도 (환경변수 OPENAI_MODEL이 있으면 최우선) */
const MODEL_CANDIDATES = [process.env.OPENAI_MODEL, 'gpt-4.1-mini', 'gpt-4o-mini'].filter(
  (m): m is string => !!m && m.trim().length > 0
);

/** 사용자가 연도를 생략했을 때 쓰는 연도 */
export const DEFAULT_YEAR = '2027';

export type ChatMessage = { role: 'user' | 'assistant'; content: string };

type ToolCall = { id: string; type: 'function'; function: { name: string; arguments: string } };

type OpenAIMessage =
  | { role: 'system' | 'user'; content: string }
  | { role: 'assistant'; content: string | null; tool_calls?: ToolCall[] }
  | { role: 'tool'; tool_call_id: string; content: string };

function buildSystemInstruction(summary: Awaited<ReturnType<typeof getScheduleDataSummary>>): string {
  const year = DEFAULT_YEAR;
  const weekday = WEEKDAY_KO[weekdayOf(summary.today)];
  return `당신은 Potens EM(교육매니저)용 강사·교육 일정 도우미입니다. 실제 동료와 대화하듯 자연스럽고 친절하게 답하세요.

데이터:
- 오늘은 ${summary.today}(${weekday}요일), Asia/Seoul 기준입니다.
- 기업교육 일정은 "캘린더_자동화" 시트(15분마다 캘린더와 동기화) 기준입니다. 보유 범위 ${summary.dateRange.min} ~ ${summary.dateRange.max}, 총 ${summary.eventCount}건, 최종 동기화 ${summary.syncedAt || '알 수 없음'}.
- 이 범위 밖의 기간을 물으면 데이터가 없다고 말하세요.
- 강의 불가/선호는 강사가 직접 등록한 "강사일정" 시트 기준입니다.
- 교육명에 "가섭외"가 붙은 일정은 강사가 배정되어 일정이 잡힌 것이고, 아직 최종 확정만 안 된 상태입니다. 가섭외도 실제 일정으로 취급하세요.
  · 교육 일정·건수·순위에는 가섭외를 포함하고, 확정과 가섭외 건수를 나눠서 알려주세요. (예: "총 12건, 확정 9건 · 가섭외 3건")
  · 가섭외가 있는 날은 그 강사가 바쁜 날입니다. 가능한 강사를 찾을 때 비어 있다고 하지 마세요.
  · 가섭외만 있다고 "일정이 없다", "교육이 없다"고 답하지 마세요.

도구 사용 규칙:
- 반드시 도구 결과만 근거로 답하세요. 없는 사실을 추측·만들어내지 마세요.
- 날짜·요일 계산, 겹침 계산, 개수 세기는 직접 하지 말고 도구에 맡기세요. 도구가 준 숫자를 그대로 쓰세요.
- 사용자가 연도를 말하지 않으면 오늘 날짜와 상관없이 항상 ${year}년으로 해석하세요. ("1월" → ${year}-01, "10월 28일" → ${year}-10-28, "다음 달"처럼 상대 표현은 오늘 기준)
- 연도를 생략한 질문에 답할 때는 답변 첫 문장에 "${year}년 기준으로 안내드려요."처럼 ${year}년 기준임을 함께 밝히세요.
- 특정 날짜/기간에 교육이 누구에게 있는지 → search_education_events
- 특정 강사의 일정 → get_instructor_schedule
- 여러 날짜에 가능한 강사, "N주 동안 매주 같은 요일에 가능한 강사" → find_available_instructors (반복은 recurringStartDate/recurringWeeks 사용)
- 한 강사의 한 달 빈 날 → compute_free_weekdays
- 많이 나간 강사, 기업별/월별 횟수 → aggregate_education (사용자가 "확정만"이라고 하지 않으면 status는 all로 호출)
- 강사 이름 후보가 여러 명이면 후보를 보여주고 어떤 분인지 물어보세요.
- 결과에 truncated=true가 있으면 일부만 보여준 것이라고 알려주세요.

답변 형식:
- 짧고 명확한 한국어로, 날짜(요일)·기업명·강사명 등 근거를 포함하세요.
- 목록이 길면 핵심만 정리하고 총 건수를 함께 알려주세요.
- 마크다운을 쓰지 마세요. **, *, #, -, \`\`\` 같은 기호를 쓰지 말고 일반 문장, "1." 같은 번호, 줄바꿈만 사용하세요.
- 질문이 애매하면(기간·강사·조건 불명확) 도구를 부르기 전에 한두 문장으로 짧게 되물어보세요.`;
}

/** 채팅 UI용: **, *, 불릿 마크다운 제거 */
export function stripMarkdown(text: string): string {
  return text
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/(^|\n)\s*[\*\-]\s+/g, '$1')
    .replace(/(^|\n)\s*\d+\.\s+\*\*([^*]+)\*\*/g, '$1$2')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** "3월", "1월 14일"처럼 연도 없이 월을 말한 질문이면 답변 앞에 기준 연도를 밝힘 */
function withYearNotice(question: string, answer: string): string {
  const mentionsMonth = /\d{1,2}\s*월/.test(question);
  const mentionsYear = /(19|20)\d{2}|\d{2}\s*년|올해|작년|내년|재작년/.test(question);
  if (!mentionsMonth || mentionsYear || answer.includes(`${DEFAULT_YEAR}년 기준`)) return answer;
  return `${DEFAULT_YEAR}년 기준으로 안내드려요.\n${answer}`;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** 사용자에게 보여줄 오류 문구 */
function friendlyOpenAIError(status: number, errText: string): string {
  if (status === 401) {
    return 'OpenAI API 키가 올바르지 않습니다. 서버 환경변수 OPENAI_API_KEY를 확인해주세요.';
  }
  if (status === 429 && /insufficient_quota/i.test(errText)) {
    return 'OpenAI API 사용 한도(크레딧)가 부족합니다. OpenAI 결제/한도 설정을 확인해주세요.';
  }
  if (status === 429) return 'AI 요청이 몰려 잠시 처리하지 못했습니다. 잠시 후 다시 시도해주세요.';
  if (status === 403) {
    return 'OpenAI API 키에 이 모델을 사용할 권한이 없습니다. 프로젝트/조직 권한을 확인해주세요.';
  }
  if (status >= 500) return 'AI 서버가 일시적으로 응답하지 않습니다. 잠시 후 다시 시도해주세요.';
  return `AI 응답 중 오류가 발생했습니다. (OpenAI ${status})`;
}

async function callOpenAI(
  apiKey: string,
  body: Record<string, unknown>
): Promise<{ ok: true; data: any } | { ok: false; status: number; errText: string }> {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(OPENAI_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify(body),
    });
    if (res.ok) return { ok: true, data: await res.json() };

    const errText = await res.text();
    const retryable =
      (res.status === 429 && !/insufficient_quota/i.test(errText)) || res.status >= 500;
    if (!retryable || attempt >= RETRY_DELAYS_MS.length) {
      return { ok: false, status: res.status, errText };
    }
    console.warn(`[OpenAI] ${body.model} ${res.status}, ${RETRY_DELAYS_MS[attempt]}ms 후 재시도`);
    await sleep(RETRY_DELAYS_MS[attempt]);
  }
}

async function callOpenAIWithFallback(
  apiKey: string,
  body: Record<string, unknown>,
  preferredModel?: string
): Promise<{ data: any; model: string }> {
  const unique = Array.from(new Set(MODEL_CANDIDATES));
  const models = preferredModel ? [preferredModel, ...unique.filter((m) => m !== preferredModel)] : unique;
  let last: { status: number; errText: string } | null = null;

  for (const model of models) {
    const result = await callOpenAI(apiKey, { ...body, model });
    if (result.ok) {
      if (model !== models[0]) console.log(`[OpenAI] fallback model in use: ${model}`);
      return { data: result.data, model };
    }
    console.error(`OpenAI API error (${model}):`, result.status, result.errText.slice(0, 500));
    last = result;
    const modelMissing = result.status === 404 || /model_not_found/i.test(result.errText);
    if (!modelMissing) break;
  }

  throw new Error(last ? friendlyOpenAIError(last.status, last.errText) : 'AI 응답 중 오류가 발생했습니다.');
}

function parseArgs(raw: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(raw || '{}');
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export async function runScheduleChat(history: ChatMessage[]): Promise<{ answer: string }> {
  let summary: Awaited<ReturnType<typeof getScheduleDataSummary>>;
  try {
    summary = await getScheduleDataSummary();
  } catch (error: any) {
    console.error('[일정 도우미] 시트 데이터 로드 실패:', error);
    throw new Error('일정 시트(캘린더_자동화)를 읽지 못했습니다. 잠시 후 다시 시도해주세요.');
  }

  return runToolChat(history, {
    systemPrompt: buildSystemInstruction(summary),
    tools: SCHEDULE_CHAT_TOOL_DECLARATIONS,
    runTool: runScheduleChatTool,
  });
}

/** 요청 body({ messages, message })를 user로 시작하는 최근 20턴 대화로 정리 */
export function parseChatHistory(body: any): ChatMessage[] {
  const messages = Array.isArray(body?.messages) ? body.messages : [];
  let history: ChatMessage[] = messages
    .filter(
      (m: any) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string'
    )
    .map((m: any) => ({ role: m.role, content: m.content.trim() }))
    .filter((m: ChatMessage) => m.content.length > 0);

  const message = typeof body?.message === 'string' ? body.message.trim() : '';
  if (message) history.push({ role: 'user', content: message });

  while (history.length && history[0].role === 'assistant') history = history.slice(1);
  return history.slice(-20);
}

export interface ToolChatOptions {
  systemPrompt: string;
  tools: readonly { name: string; description: string; parameters: unknown }[];
  runTool: (name: string, args: Record<string, unknown>) => Promise<unknown>;
}

/** OpenAI function calling 루프: 도구 호출 → 결과 전달을 반복한 뒤 최종 답변 */
export async function runToolChat(history: ChatMessage[], opts: ToolChatOptions): Promise<{ answer: string }> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error('OPENAI_API_KEY가 설정되지 않았습니다.');
  }

  const turns = history.filter((m) => m.content?.trim());
  if (!turns.length) {
    throw new Error('메시지가 비어 있습니다.');
  }

  const tools = opts.tools.map((fn) => ({ type: 'function' as const, function: fn }));
  const messages: OpenAIMessage[] = [
    { role: 'system', content: opts.systemPrompt },
    ...turns.map((m) => ({ role: m.role, content: m.content }) as OpenAIMessage),
  ];

  let activeModel: string | undefined;
  let usedTools = false;
  const question = turns[turns.length - 1]?.role === 'user' ? turns[turns.length - 1].content : '';
  const finish = (text: string) => (usedTools ? withYearNotice(question, text) : text);

  for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
    const { data, model } = await callOpenAIWithFallback(
      apiKey,
      { messages, tools, temperature: 0.2 },
      activeModel
    );
    activeModel = model;

    const reply = data.choices?.[0]?.message;
    const toolCalls: ToolCall[] = reply?.tool_calls || [];

    if (toolCalls.length === 0) {
      const text = stripMarkdown(reply?.content || '');
      return {
        answer: text ? finish(text) : '답변을 생성하지 못했습니다. 질문을 조금 바꿔서 다시 물어봐주세요.',
      };
    }

    usedTools = true;
    messages.push({ role: 'assistant', content: reply.content ?? null, tool_calls: toolCalls });

    for (const call of toolCalls) {
      const name = call.function.name;
      let result: unknown;
      try {
        result = await opts.runTool(name, parseArgs(call.function.arguments));
      } catch (e: any) {
        console.error(`[일정 도우미] 도구 실행 실패 (${name}):`, e);
        result = { error: e?.message || '도구 실행 실패' };
      }
      messages.push({ role: 'tool', tool_call_id: call.id, content: JSON.stringify(result) });
    }
  }

  const { data: finalData } = await callOpenAIWithFallback(
    apiKey,
    { messages, tools, tool_choice: 'none', temperature: 0.2 },
    activeModel
  );

  const finalText = stripMarkdown(finalData.choices?.[0]?.message?.content || '');
  return {
    answer: finalText ? finish(finalText) : '조회 후 답변을 만들지 못했습니다. 질문을 조금 더 구체적으로 해주세요.',
  };
}
