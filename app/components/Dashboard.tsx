"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { STATUSES, compareNewest, jobId, type CareerLevel, type Grade, type Job, type Status, type HiddenMap, type StatusMap } from "@/lib/types";

const LS_KEY = "job-dashboard:status";
const GRADES: Grade[] = ["A", "B", "C", "D"];
type SortKey = "score" | "company" | "latest";
type View = "table" | "card";
type Tab = "explore" | "applied" | "hidden";
const CAREER_FILTERS: [CareerLevel | "all", string][] = [["all", "전체"], ["신입", "신입·인턴·계약직"], ["1-2년", "1–2년차"], ["3년+", "3년차+"]];

function todayKST(): string {
  return new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
}

function MetaLine({ job }: { job: Job }) {
  const bits: React.ReactNode[] = [];
  if (job.career_text) bits.push(job.career_text);
  const d = job.deadline;
  if (d) {
    const isDate = /^\d{4}-\d{2}-\d{2}$/.test(d);
    const short = isDate ? d.slice(5).replace("-", "/") : d;
    bits.push(isDate && d < todayKST() ? <span key="x" className="closed">마감 {short} 지남</span> : `마감 ${short}`);
  }
  if (!bits.length) return null;
  return <div className="meta">{bits.map((b, i) => <span key={i}>{i > 0 && " · "}{b}</span>)}</div>;
}

function readLocal(): StatusMap {
  try {
    return JSON.parse(localStorage.getItem(LS_KEY) || "{}");
  } catch {
    return {};
  }
}

function DeleteButton({ job, hidden, onToggle }: { job: Job; hidden: boolean; onToggle: (job: Job, on: boolean) => void }) {
  return hidden ? (
    <button className="del restore" onClick={() => onToggle(job, false)}>복원</button>
  ) : (
    <button className="del" onClick={() => onToggle(job, true)} aria-label={`${job.company} 공고 삭제`}>삭제</button>
  );
}

function GradeBadge({ grade }: { grade: Grade }) {
  return <span className={`badge grade-${grade}`}>{grade}</span>;
}

function ScoreBar({ score, coverage }: { score: number; coverage?: number | null }) {
  return (
    <div>
      <div className="score">
        <div className="bar" aria-hidden>
          <div className="fill" style={{ width: `${Math.max(0, Math.min(100, score))}%` }} />
        </div>
        <span className="num">{score.toFixed(1)}</span>
      </div>
      {coverage != null && <div className="cov">키워드 일치 {coverage}%</div>}
    </div>
  );
}

function FlagTag({ flag }: { flag?: string }) {
  if (!flag) return null;
  const warn = flag === "물경력 위험";
  return <span className={`tag flag ${warn ? "fw" : "fb"}`}>{warn ? "⚠ " : ""}{flag}</span>;
}

function SourceTag({ source }: { source?: string }) {
  if (!source || !/미확인|외부/.test(source)) return null;
  return <span className="tag">{/미확인/.test(source) ? "본문 미확인" : "외부 정보 기준"}</span>;
}

function StatusSelect({ value, onChange }: { value: Status; onChange: (s: Status) => void }) {
  return (
    <select
      className={`status status-${STATUSES.indexOf(value)}`}
      value={value}
      onChange={(e) => onChange(e.target.value as Status)}
      aria-label="지원 상태"
    >
      {STATUSES.map((s) => (
        <option key={s} value={s}>
          {s}
        </option>
      ))}
    </select>
  );
}

export default function Dashboard() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [statuses, setStatuses] = useState<StatusMap>({});
  const [saveError, setSaveError] = useState(false);
  const [hidden, setHiddenMap] = useState<HiddenMap>({});
  const [toast, setToast] = useState<{ id: string; on: boolean; company: string } | null>(null);

  const [view, setView] = useState<View>("table");
  const [sort, setSort] = useState<SortKey>("score");
  const [grades, setGrades] = useState<Set<Grade>>(new Set(GRADES));
  const [query, setQuery] = useState("");
  const [career, setCareer] = useState<CareerLevel | "all">("all");
  const [tab, setTab] = useState<Tab>("explore");

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/jobs", { cache: "no-store" });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || res.statusText);
        setJobs(data as Job[]);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }

      // status.json is the source of truth; localStorage fills gaps (e.g. file reset) and covers a failed save.
      const local = readLocal();
      let server: StatusMap = {};
      try {
        const res = await fetch("/api/status", { cache: "no-store" });
        if (res.ok) server = await res.json();
        const missing = Object.fromEntries(Object.entries(local).filter(([k]) => !(k in server)));
        if (Object.keys(missing).length) {
          await fetch("/api/status", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ statuses: missing }),
          });
        }
      } catch {
        setSaveError(true);
      }
      try {
        const res = await fetch("/api/hidden", { cache: "no-store" });
        if (res.ok) setHiddenMap(await res.json());
      } catch {
        setSaveError(true);
      }
      const merged = { ...local, ...server };
      localStorage.setItem(LS_KEY, JSON.stringify(merged));
      setStatuses(merged);
    })();
  }, []);

  const updateStatus = useCallback(async (id: string, status: Status) => {
    setStatuses((prev) => {
      const next = { ...prev, [id]: status };
      localStorage.setItem(LS_KEY, JSON.stringify(next));
      return next;
    });
    try {
      const res = await fetch("/api/status", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      setSaveError(!res.ok);
    } catch {
      setSaveError(true);
    }
  }, []);

  const setHidden = useCallback(async (job: Job, on: boolean) => {
    const id = jobId(job);
    setHiddenMap((prev) => ({ ...prev, [id]: on ? todayKST() : false }));
    setToast({ id, on, company: job.company });
    try {
      const res = await fetch("/api/hidden", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, hidden: on }),
      });
      setSaveError(!res.ok);
    } catch {
      setSaveError(true);
    }
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);

  const liveJobs = useMemo(() => jobs.filter((j) => !hidden[jobId(j)]), [jobs, hidden]);

  const summary = useMemo(() => {
    const jobs = liveJobs;
    const counts: Record<Grade, number> = { A: 0, B: 0, C: 0, D: 0 };
    let sum = 0;
    for (const j of jobs) {
      counts[j.grade] = (counts[j.grade] ?? 0) + 1;
      sum += j.score;
    }
    const applied = jobs.filter((j) => (statuses[jobId(j)] ?? "미지원") !== "미지원").length;
    return { counts, avg: jobs.length ? sum / jobs.length : 0, applied, total: jobs.length };
  }, [liveJobs, statuses]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = jobs.filter((j) => {
      const isHidden = !!hidden[jobId(j)];
      if ((tab === "hidden") !== isHidden) return false;
      const isApplied = (statuses[jobId(j)] ?? "미지원") !== "미지원";
      if (tab !== "hidden" && (tab === "applied") !== isApplied) return false;
      if (career !== "all" && j.career_level !== career) return false;
      if (!grades.has(j.grade)) return false;
      if (!q) return true;
      return [j.company, j.title, j.reason, j.missing_keywords].some((f) => f.toLowerCase().includes(q));
    });
    return list.sort((a, b) => {
      if (sort === "company") return a.company.replace(/\(주\)|㈜/g, "").localeCompare(b.company.replace(/\(주\)|㈜/g, ""), "ko");
      if (sort === "latest") return compareNewest(a, b);
      return b.score - a.score;
    });
  }, [jobs, grades, query, sort, statuses, tab, career, hidden]);
  const hiddenCount = jobs.length - liveJobs.length;

  const toggleGrade = (g: Grade) =>
    setGrades((prev) => {
      const next = new Set(prev);
      if (next.has(g)) next.delete(g);
      else next.add(g);
      return next;
    });

  return (
    <main className="wrap">
      <header className="top">
        <div>
          <h1>취업 상황판</h1>
          <p className="sub">사람인 공고 · 이력서 기준 평가 결과</p>
        </div>
        {saveError && <span className="warn">서버 저장 실패 · 브라우저에 임시 저장됨</span>}
      </header>

      <section className="stats">
        <div className="stat">
          <div className="label">총 공고</div>
          <div className="value">{summary.total}</div>
        </div>
        {GRADES.map((g) => (
          <div className="stat" key={g}>
            <div className="label">
              <GradeBadge grade={g} /> 등급
            </div>
            <div className="value">{summary.counts[g]}</div>
          </div>
        ))}
        <div className="stat">
          <div className="label">평균 점수</div>
          <div className="value">{summary.avg.toFixed(1)}</div>
        </div>
        <div className="stat">
          <div className="label">지원 진행</div>
          <div className="value">{summary.applied}</div>
        </div>
      </section>

      <nav className="tabs" role="tablist" aria-label="공고 구분">
        {(["explore", "applied", "hidden"] as Tab[]).filter((k) => k !== "hidden" || hiddenCount > 0 || tab === "hidden").map((k) => (
          <button key={k} role="tab" aria-selected={tab === k} className={`${tab === k ? "on" : ""}${k === "hidden" ? " tdel" : ""}`} onClick={() => setTab(k)}>
            {k === "explore" ? "탐색 중" : k === "applied" ? "지원한 공고" : "삭제됨"}
            <span className="n">{k === "explore" ? summary.total - summary.applied : k === "applied" ? summary.applied : hiddenCount}</span>
          </button>
        ))}
      </nav>

      <section className="toolbar">
        <input
          className="search"
          placeholder="회사, 직무, 키워드 검색"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="seg careers" role="group" aria-label="요구 연차 필터">
          {CAREER_FILTERS.map(([k, label]) => (
            <button key={k} className={career === k ? "on" : ""} onClick={() => setCareer(k)} aria-pressed={career === k}>
              {label}
            </button>
          ))}
        </div>
        <div className="seg" role="group" aria-label="등급 필터">
          {GRADES.map((g) => (
            <button key={g} className={grades.has(g) ? "on" : ""} onClick={() => toggleGrade(g)} aria-pressed={grades.has(g)}>
              {g}
            </button>
          ))}
        </div>
        <select className="select" value={sort} onChange={(e) => setSort(e.target.value as SortKey)} aria-label="정렬">
          <option value="score">점수순</option>
          <option value="company">회사순</option>
          <option value="latest">최신순</option>
        </select>
        <div className="seg" role="group" aria-label="보기 방식">
          <button className={view === "table" ? "on" : ""} onClick={() => setView("table")}>
            테이블
          </button>
          <button className={view === "card" ? "on" : ""} onClick={() => setView("card")}>
            카드
          </button>
        </div>
      </section>

      {loading && <p className="empty">불러오는 중…</p>}
      {error && <p className="empty err">{error}</p>}
      {!loading && !error && visible.length === 0 && (
        <p className="empty">
          {tab === "hidden" ? "삭제한 공고가 없어요." : tab === "applied" && summary.applied === 0 ? "아직 지원한 공고가 없어요. 상태를 '지원'으로 바꾸면 여기로 옮겨져요." : "조건에 맞는 공고가 없어요."}
        </p>
      )}

      {!loading && !error && visible.length > 0 && view === "table" && (
        <div className="tablewrap">
          <table>
            <thead>
              <tr>
                <th style={{ width: 48 }}>등급</th>
                <th>회사 · 직무</th>
                <th style={{ width: 150 }}>점수</th>
                <th>매칭 이유</th>
                <th>부족 키워드</th>
                <th style={{ width: 112 }}>상태</th>
                <th style={{ width: 72 }}></th>
              </tr>
            </thead>
            <tbody>
              {visible.map((j) => {
                const id = jobId(j);
                return (
                  <tr key={id}>
                    <td><GradeBadge grade={j.grade} /></td>
                    <td>
                      <div className="company">{j.company}</div>
                      <div className="title">{j.title}</div>
                      <MetaLine job={j} />
                      <FlagTag flag={j.flag} /> <SourceTag source={j.jd_source} />
                    </td>
                    <td><ScoreBar score={j.score} coverage={j.keyword_coverage} /></td>
                    <td className="muted">{j.reason}</td>
                    <td className="muted">{j.missing_keywords}</td>
                    <td><StatusSelect value={statuses[id] ?? "미지원"} onChange={(s) => updateStatus(id, s)} /></td>
                    <td>
                      <div className="acts">
                        <a className="link" href={j.url} target="_blank" rel="noreferrer">원본 ↗</a>
                        <DeleteButton job={j} hidden={!!hidden[id]} onToggle={setHidden} />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {!loading && !error && visible.length > 0 && view === "card" && (
        <div className="cards">
          {visible.map((j) => {
            const id = jobId(j);
            return (
              <article className="card" key={id}>
                <div className="card-head">
                  <GradeBadge grade={j.grade} />
                  <div className="card-titles">
                    <div className="company">{j.company}</div>
                    <div className="title">{j.title}</div>
                    <MetaLine job={j} />
                    <FlagTag flag={j.flag} /> <SourceTag source={j.jd_source} />
                  </div>
                </div>
                <ScoreBar score={j.score} coverage={j.keyword_coverage} />
                <dl>
                  <dt>매칭 이유</dt>
                  <dd>{j.reason}</dd>
                  <dt>부족 키워드</dt>
                  <dd>{j.missing_keywords}</dd>
                </dl>
                <div className="card-foot">
                  <StatusSelect value={statuses[id] ?? "미지원"} onChange={(s) => updateStatus(id, s)} />
                  <div className="acts row">
                    <a className="link" href={j.url} target="_blank" rel="noreferrer">원본 공고 ↗</a>
                    <DeleteButton job={j} hidden={!!hidden[id]} onToggle={setHidden} />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
      {toast && (
        <div className="toast" role="status">
          <span>{toast.company} 공고를 {toast.on ? "삭제했어요" : "복원했어요"}</span>
          <button
            onClick={() => {
              const job = jobs.find((j) => jobId(j) === toast.id);
              if (job) setHidden(job, !toast.on);
              setToast(null);
            }}
          >
            되돌리기
          </button>
        </div>
      )}
    </main>
  );
}
