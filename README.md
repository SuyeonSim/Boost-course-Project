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
