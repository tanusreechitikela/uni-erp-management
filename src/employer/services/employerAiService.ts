export type EmployerAITask =
  | 'draft_jd'
  | 'improve_jd'
  | 'extract_skills'
  | 'suggest_screening'
  | 'summarize_job'
  | 'check_missing_job'
  | 'summarize_candidate'
  | 'summarize_resume'
  | 'compare_candidates'
  | 'interview_questions'
  | 'summarize_feedback'
  | 'performance_summary'
  | 'pipeline_bottlenecks'
  | 'draft_message'
  | 'schedule_plan';

export interface EmployerAIResult {
  title: string;
  summary: string;
  criteriaUsed: string[];
  draftText: string;
  highlights: string[];
  extractedItems: string[];
  cautions: string[];
  humanReviewNote: string;
}

export interface EmployerAIResponse {
  result: EmployerAIResult;
  model: string;
  live: boolean;
}

export async function runEmployerAI(
  task: EmployerAITask,
  payload: Record<string, unknown>
): Promise<EmployerAIResponse> {
  const res = await fetch('/api/ai/employer', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ task, payload }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `AI request failed (${res.status})`) as Error & { code?: string };
    err.code = data.code;
    throw err;
  }

  return data as EmployerAIResponse;
}

export async function checkEmployerAIHealth(): Promise<{ aiConfigured: boolean }> {
  try {
    const res = await fetch('/api/health');
    if (!res.ok) return { aiConfigured: false };
    const data = await res.json();
    return { aiConfigured: Boolean(data.aiConfigured) };
  } catch {
    return { aiConfigured: false };
  }
}
