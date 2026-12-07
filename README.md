# 취업 상황판

`data/ranked-jobs.json`(사람인 공고 평가 결과)을 읽어 보여주는 Next.js 대시보드.

```bash
npm install
npm run dev   # http://localhost:3000
```

- 공고 데이터: `data/ranked-jobs.json` — 요청마다 새로 읽으므로 파일을 바꾸고 새로고침하면 반영
- 지원 상태: `data/status.json`에 저장 (`{ "<rec_idx>": "지원" }`), 브라우저 localStorage에 백업
- 상태 저장은 서버 API(`/api/status`)를 쓰므로 `next dev` 또는 `next build && next start`로 실행
- **탭**: `탐색 중`(상태가 미지원인 공고) / `지원한 공고`(지원·서류통과·불합격). 상태를 바꾸면 해당 탭으로 옮겨져요
- **요구 연차 필터**: 전체 / 신입·인턴·계약직 / 1–2년차 / 3년차+ — `career_level`은 사람인 `경력` 값의 최소 연차 기준(신입·경력무관·신입/경력 → 신입)
- 각 공고에 요구 연차(`career_text`)와 마감일(`deadline`) 표시, 마감이 지난 공고는 "마감 지남"으로 표시

![테이블 보기](docs/dashboard-table.png)

## 아티팩트 버전 (링크로 열기)

claude.ai 아티팩트로도 발행되어 있어요. 데이터는 페이지에 내장되고, 지원 상태는 페이지가 스스로 새 버전을 발행해 저장해요.

```bash
npm run build:artifact   # data/*.json → artifact/job-dashboard.html
```

ranked-jobs.json을 갱신한 뒤 이 HTML을 다시 발행하면 아티팩트에 반영돼요.

## 수집 기준

데이터 분석이 핵심 업무인 공고를 분야와 상관없이 모아요(마케팅·CRM 외에 커머스·핀테크·게임·제조·헬스케어 등). 리포트 작성·정기 보고·대시보드 운영이 주 업무인 공고는 넣지 않아요.

## 점수 기준

직무 적합도×3 + 기술스택×2 + 경력연차 + 근무조건 + 성장성 (각 0~5점, 100점 환산).
A 80+ · B 60+ · C 40+ · D 40 미만. `keyword_coverage`는 career-ops `keyword-match.mjs` 결과.

## 심층조사 (공고별 보고서)

대시보드 각 공고의 **심층조사** 버튼 → career-ops `deep`(회사 6축) + `gonggo`(A-H: 요건 매칭, 이력서 수정 계획, STAR+R 면접 스토리, 공고 신뢰도) 기반 커스텀 보고서.

- 사전 보고서: `data/reports.json` (Claude Code가 웹 조사까지 해서 작성)
- 회사 조사 자료: `data/research.json` (출처 포함)
- 공고 본문: `data/jd/<rec_idx>.txt`
- 보고서가 없는 공고는 아티팩트 안에서 Claude가 공고 본문·이력서(`data/cv.md`, git 제외)로 즉석 분석하고, 결과를 아티팩트에 저장
