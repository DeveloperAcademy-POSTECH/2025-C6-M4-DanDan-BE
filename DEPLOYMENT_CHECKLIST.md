# 배포 전 체크리스트 (2025년 11월 6일)

## ✅ 완료된 작업

### 1. 시즌 히스토리 API 리팩토링
- [x] 월별 주차 시스템으로 변경
- [x] 페이지네이션 추가 (page, limit)
- [x] DTO 구조 개선 (currentWeek, pastWeeks 분리)
- [x] 빌드 테스트 완료

### 2. 날짜 유틸리티 함수 추가
- [x] `getWeekOfMonth()` - 월별 주차 계산
- [x] `getNextMonday()` - 다음 월요일 계산
- [x] 기타 유틸 함수들

---

## 🔍 배포 전 확인사항

### 1. 데이터베이스 확인
현재 운영 중인 Period 데이터 확인:

```bash
# 프로덕션 서버 접속 후
docker exec -it <postgres-container> psql -U <username> -d pohang_walk
```

```sql
-- 현재 Period 확인
SELECT
  id,
  week_index,
  TO_CHAR(start_date, 'YYYY-MM-DD (Dy)') as start_date,
  TO_CHAR(end_date, 'YYYY-MM-DD (Dy)') as end_date,
  status
FROM conquest_period
ORDER BY start_date DESC
LIMIT 5;
```

**예상 결과:**
- 기존 Period들: week_index가 순차적으로 증가 (1, 2, 3, ...)
- **새 배포 후 첫 Period**: 해당 월의 주차로 계산됨

### 2. API 테스트

배포 후 다음 API들이 정상 작동하는지 확인:

```bash
# 1. 현재 Period 조회 (weekIndex 확인)
curl -X GET https://www.singyupark.cloud:8443/conquest/current-period

# 2. 시즌 히스토리 조회 (페이지네이션 확인)
curl -X GET "https://www.singyupark.cloud:8443/conquest/users/{userId}/history?page=1&limit=10" \
  -H "Authorization: Bearer {access_token}"

# 3. 마이페이지 조회
curl -X GET https://www.singyupark.cloud:8443/user/mypage \
  -H "Authorization: Bearer {access_token}"
```

### 3. 스케줄러 로그 확인

다음 월요일 05:00 스케줄러 실행 후 로그 확인:

```bash
# 컨테이너 로그 확인
docker logs <app-container> --tail 100 -f

# 확인할 내용:
# - "Step 3: Starting new period..." 로그
# - "New period created: {id} (Week {weekIndex})" 로그
# - weekIndex가 해당 월의 주차인지 확인
```

---

## ⚠️ 주의사항

### weekIndex 불일치 발생 가능성

**시나리오:**
```
기존 Period:
- 2025-11-03 (월) → weekIndex = 1 (전역 카운터)
- 2025-11-10 (월) → weekIndex = 2 (전역 카운터)

새 배포 후:
- 2025-11-17 (월) → weekIndex = 3 (11월 3주차) ✅ 일치
- 2025-11-24 (월) → weekIndex = 4 (11월 4주차) ✅ 일치
- 2025-12-01 (월) → weekIndex = 1 (12월 1주차) ⚠️ 전역 카운터라면 5였을 것
```

**영향:**
- ✅ 기능상 문제 없음 (weekIndex는 표시용)
- ⚠️ 히스토리에서 "1주차"가 두 번 보일 수 있음 (11월 1주차, 12월 1주차)

**해결 방법:**
- 히스토리 API 응답에 월 정보도 함께 표시 (이미 startDate에 포함됨)
- 프론트엔드에서 "2025년 11월 1주차", "2025년 12월 1주차"로 표시

---

## 🚀 배포 절차

### 1. 코드 커밋 및 푸시
```bash
git add .
git commit -m "feat(conquest): 월별 주차 시스템으로 변경 및 시즌 히스토리 API 리팩토링

- weekIndex를 전역 카운터에서 월별 주차로 변경
- 날짜 유틸리티 함수 추가 (getWeekOfMonth, getNextMonday 등)
- 시즌 히스토리 API 페이지네이션 추가
- DTO 구조 개선 (currentWeek, pastWeeks 분리)
- MyMapResponseDto 추가

🤖 Generated with [Claude Code](https://claude.com/claude-code)

Co-Authored-By: Claude <noreply@anthropic.com>"

git push origin main
```

### 2. CI/CD 확인
- GitHub Actions CI 성공 확인
- CD 자동 배포 확인 (Blue-Green)

### 3. 배포 후 검증
- [ ] 헬스 체크: `https://www.singyupark.cloud:8443/health`
- [ ] API 응답 확인 (위의 "API 테스트" 참고)
- [ ] Swagger 문서 확인: `https://www.singyupark.cloud:8443/api-docs`

### 4. 다음 월요일 05:00 모니터링
- [ ] 스케줄러 정상 실행 확인
- [ ] 새 Period의 weekIndex 확인
- [ ] 로그 에러 없는지 확인

---

## 📝 롤백 절차 (문제 발생 시)

```bash
# 프로덕션 서버 접속
cd /path/to/Ch6-DANDAN-BE
./scripts/rollback.sh
```

---

## 📊 모니터링 대시보드

배포 후 1주일간 모니터링:

- [ ] 일일 API 응답 시간 확인
- [ ] 에러 로그 확인
- [ ] 사용자 피드백 수집
- [ ] DB 쿼리 성능 확인

---

## ✅ 배포 완료 확인

- [ ] 프로덕션 배포 완료
- [ ] API 정상 작동 확인
- [ ] 스케줄러 정상 작동 확인
- [ ] 사용자 피드백 없음 (3일 경과)

**배포 완료일:** _______________

**배포자:** _______________

**비고:** _______________
