export interface AIAnalysisResponse<T> {
  result: T;
  model: string;
}

export async function runAIAnalysis<T>(
  task: 'extract_jd' | 'parse_resume' | 'placement_summary' | 'skill_match',
  payload: Record<string, unknown>
): Promise<AIAnalysisResponse<T>> {
  const res = await fetch('/api/ai/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ task, payload }),
  });

  const data = await res.json().catch(() => ({ error: 'Invalid server response.' }));
  if (!res.ok) {
    throw new Error(data.error || `AI request failed with status ${res.status}`);
  }
  return data as AIAnalysisResponse<T>;
}
