export type Grade = "A" | "B" | "C" | "D";

export interface Job {
  company: string;
  title: string;
  url: string;
  score: number;
  grade: Grade;
  reason: string;
  missing_keywords: string;
  /** career-ops keyword-match coverage (%), null when the JD body could not be scored */
  keyword_coverage?: number | null;
  /** where the JD came from: 본문, 본문(이미지), 외부검색, 이미지-미확인 */
  jd_source?: string;
  breakdown?: Record<string, number>;
  /** required experience bucket, from Saramin's 경력 field: 신입(신입·경력무관·신입/경력) / 1-2년 / 3년+ */
  career_level?: CareerLevel;
  /** Saramin's 경력 text, e.g. "경력 3~7년" */
  career_text?: string;
  /** YYYY-MM-DD, or text such as 채용시 */
  deadline?: string;
  collected?: string;
}

export const CAREER_LEVELS = ["신입", "1-2년", "3년+"] as const;
export type CareerLevel = (typeof CAREER_LEVELS)[number];

export const STATUSES = ["미지원", "지원", "서류통과", "불합격"] as const;
export type Status = (typeof STATUSES)[number];
export type StatusMap = Record<string, Status>;

/** Saramin rec_idx grows with posting time, so it doubles as the job id and the "latest" sort key. */
export function jobId(job: Job): string {
  const m = job.url.match(/rec_idx=(\d+)/);
  return m ? m[1] : job.url;
}

export function isStatus(v: unknown): v is Status {
  return typeof v === "string" && (STATUSES as readonly string[]).includes(v);
}
