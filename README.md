# 취업 상황판

`data/ranked-jobs.json`(사람인 공고 평가 결과)을 읽어 보여주는 Next.js 대시보드.

```bash
npm install
npm run dev   # http://localhost:3000
```

- 공고 데이터: `data/ranked-jobs.json` — 요청마다 새로 읽으므로 파일을 바꾸고 새로고침하면 반영
- 지원 상태: `data/status.json`에 저장 (`{ "<rec_idx>": "지원" }`), 브라우저 localStorage에 백업
- 상태 저장은 서버 API(`/api/status`)를 쓰므로 `next dev` 또는 `next build && next start`로 실행

![테이블 보기](docs/dashboard-table.png)

## 아티팩트 버전 (링크로 열기)

claude.ai 아티팩트로도 발행되어 있어요. 데이터는 페이지에 내장되고, 지원 상태는 페이지가 스스로 새 버전을 발행해 저장해요.

```bash
npm run build:artifact   # data/*.json → artifact/job-dashboard.html
```

ranked-jobs.json을 갱신한 뒤 이 HTML을 다시 발행하면 아티팩트에 반영돼요.

## 점수 기준

직무 적합도×3 + 기술스택×2 + 경력연차 + 근무조건 + 성장성 (각 0~5점, 100점 환산).
A 80+ · B 60+ · C 40+ · D 40 미만. `keyword_coverage`는 career-ops `keyword-match.mjs` 결과.
