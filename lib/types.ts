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
  /** risk-JD screening label: 물경력 위험 (ops-heavy) or 경계선 */
  flag?: string;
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

/** Deleted postings: id -> date deleted, or false once restored. */
export type HiddenMap = Record<string, string | false>;

/** Saramin rec_idx is the job id; Greeting careers postings get "g" + their opening id, JobKorea postings "jk" + their GI_Read number. */
export function jobId(job: Job): string {
  const m = job.url.match(/rec_idx=(\d+)/);
  if (m) return m[1];
  const g = job.url.match(/greetinghr\.com\/(?:[a-z]{2}\/)?o\/(\d+)/);
  if (g) return `g${g[1]}`;
  const k = job.url.match(/jobkorea\.co\.kr\/Recruit\/GI_Read\/(\d+)/i);
  return k ? `jk${k[1]}` : job.url;
}

/** Newest first: by collection date, then by posting id (Saramin rec_idx grows with posting time). */
export function compareNewest(a: Job, b: Job): number {
  return (b.collected ?? "").localeCompare(a.collected ?? "") || Number(jobId(b).replace(/\D/g, "")) - Number(jobId(a).replace(/\D/g, ""));
}

export function isStatus(v: unknown): v is Status {
  return typeof v === "string" && (STATUSES as readonly string[]).includes(v);
}
