export type Grade = "A" | "B" | "C" | "D";

export interface Job {
  company: string;
  title: string;
  url: string;
  score: number;
  grade: Grade;
  reason: string;
  missing_keywords: string;
}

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
