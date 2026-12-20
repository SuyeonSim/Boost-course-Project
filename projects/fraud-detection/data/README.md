# 데이터

캐글 [IEEE-CIS Fraud Detection](https://www.kaggle.com/competitions/ieee-fraud-detection/data) 대회 데이터.
대회 규칙상 재배포할 수 없어 저장소에는 올리지 않음(`.gitignore`).

## 받는 방법
1. 캐글 대회 페이지에서 규칙(Rules)에 동의
2. 아래 명령으로 이 폴더에 받기

```bash
kaggle competitions download -c ieee-fraud-detection -p projects/fraud-detection/data
unzip projects/fraud-detection/data/ieee-fraud-detection.zip -d projects/fraud-detection/data
```

## 파일 (받은 뒤 직접 확인할 것)
| 파일 | 내용 |
|---|---|
| train_transaction.csv | 학습용 거래 정보 + `isFraud` 레이블 |
| train_identity.csv | 학습용 기기·네트워크 정보 (일부 거래만 있음) |
| test_transaction.csv | 제출용 거래 정보 |
| test_identity.csv | 제출용 기기·네트워크 정보 |
| sample_submission.csv | 제출 양식 (`TransactionID`, `isFraud`) |

두 테이블은 `TransactionID`로 붙인다.
